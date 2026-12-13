import { Refuse } from './app';
import { createJobs, type WorkerLike } from './jobs';

const job = (n: number) => ({ def: { name: `t${n}`, seconds: 1, rows: [] }, replay: new Uint8Array(0) });
/** A worker the test answers by hand. */
function fake() {
  const made: { got: any[]; answer(m: unknown): void; fail(): void; dead: boolean }[] = [];
  const spawn = (): WorkerLike => {
    const on: Record<string, (m: any) => void> = {};
    const w = { got: [] as any[], dead: false, answer: (m: unknown) => on.message(m), fail: () => on.error(new Error('crashed')) };
    made.push(w);
    return { postMessage: m => { w.got.push(m); }, on: (event, cb) => { on[event] = cb; }, terminate: () => { w.dead = true; } };
  };
  return { made, spawn };
}
const result = { rows: 5, ticks: 9, finished: false };
const tick = () => new Promise(r => setImmediate(r));

test('jobs run one at a time, in order, on one worker', async () => {
  const f = fake(), jobs = createJobs(f.spawn);
  const a = jobs.run(job(1)), b = jobs.run(job(2));
  expect(f.made[0].got.map(j => j.def.name)).toEqual(['t1']);
  f.made[0].answer({ ok: true, result });
  expect(await a).toEqual(result);
  await tick();
  expect(f.made[0].got.map(j => j.def.name)).toEqual(['t1', 't2']);
  f.made[0].answer({ ok: true, result: { ...result, rows: 6 } });
  expect((await b).rows).toBe(6);
  expect(f.made).toHaveLength(1);
});
test('a replay the worker refuses is bad', async () => {
  const f = fake(), jobs = createJobs(f.spawn);
  const a = jobs.run(job(1));
  f.made[0].answer({ ok: false });
  await expect(a).rejects.toMatchObject({ status: 400, code: 'bad' });
});
test('with one running and three waiting, the next job is refused as busy', async () => {
  const f = fake(), jobs = createJobs(f.spawn);
  const held = [1, 2, 3, 4].map(n => jobs.run(job(n)));
  await expect(jobs.run(job(5))).rejects.toMatchObject({ status: 503, code: 'busy' });
  for (let n = 0; n < 4; n++) { f.made[0].answer({ ok: true, result }); await held[n]; await tick(); }
  await expect(Promise.all(held)).resolves.toHaveLength(4);
});
test('a job that outlives its limit has its worker terminated, and the next job gets a new one', async () => {
  vi.useFakeTimers();
  const f = fake(), jobs = createJobs(f.spawn, 3, 30_000);
  const a = jobs.run(job(1)), b = jobs.run(job(2));
  const failed = expect(a).rejects.toBeInstanceOf(Refuse);
  await vi.advanceTimersByTimeAsync(30_000);
  await failed;
  expect(f.made[0].dead).toBe(true);
  expect(f.made[1].got.map(j => j.def.name)).toEqual(['t2']);
  f.made[1].answer({ ok: true, result });
  expect(await b).toEqual(result);
  vi.useRealTimers();
});
test('a worker that crashes fails its job and is replaced', async () => {
  const f = fake(), jobs = createJobs(f.spawn);
  const a = jobs.run(job(1));
  f.made[0].fail();
  await expect(a).rejects.toMatchObject({ code: 'bad' });
  const b = jobs.run(job(2));
  f.made[1].answer({ ok: true, result });
  expect(await b).toEqual(result);
});

test('a track check goes through the same queue and gives back the verdict, even a rejection', async () => {
  const f = fake(), jobs = createJobs(f.spawn);
  const held = jobs.run(job(1)), v = jobs.check(['.....']);
  expect(f.made[0].got).toHaveLength(1);
  f.made[0].answer({ ok: true, result });
  await held; await tick();
  expect(f.made[0].got[1]).toEqual({ kind: 'check', rows: ['.....'] });
  f.made[0].answer({ ok: true, result: { ok: false, stage: 2, reasons: ['no'] } });
  expect(await v).toEqual({ ok: false, stage: 2, reasons: ['no'] });
});
test('checks and replays share the three waiting places', async () => {
  const f = fake(), jobs = createJobs(f.spawn);
  void jobs.run(job(1)).catch(() => {}); void jobs.check([]).catch(() => {}); void jobs.run(job(2)).catch(() => {}); void jobs.check([]).catch(() => {});
  await expect(jobs.check([])).rejects.toMatchObject({ status: 503, code: 'busy' });
});
test('a check that never answers is killed after the time limit', async () => {
  vi.useFakeTimers();
  const f = fake(), jobs = createJobs(f.spawn, 3, 1000);
  const v = jobs.check([]).catch(e => e);
  vi.advanceTimersByTime(1001);
  expect(await v).toMatchObject({ code: 'bad' });
  expect(f.made[0].dead).toBe(true);
  vi.useRealTimers();
});
