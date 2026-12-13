import { Refuse, type Jobs } from './app';
import { LIMITS } from './limits';

/** As much of a worker thread as the queue uses. */
export interface WorkerLike { postMessage(m: unknown): void; on(event: 'message' | 'error', cb: (m: any) => void): void; terminate(): unknown }

/**
 * Replays run on one worker thread, one at a time, so the server keeps answering and a replay that takes too long can be killed.
 * At most `waiting` jobs queue behind the running one; more are refused as busy.
 */
export function createJobs(spawn: () => WorkerLike, waiting = LIMITS.waiting, ms = LIMITS.jobMs): Jobs {
  let worker: WorkerLike | null = null, running = false;
  let settle: ((m: { ok: boolean; result?: unknown; dead?: boolean }) => void) | null = null;
  const queue: (() => void)[] = [];
  const drop = () => { worker?.terminate(); worker = null; };

  const exec = (job: unknown) => new Promise<any>((done, fail) => {
    if (!worker) {
      worker = spawn();
      worker.on('message', m => settle?.(m));
      worker.on('error', () => settle?.({ ok: false, dead: true }));
    }
    const timer = setTimeout(() => settle?.({ ok: false, dead: true }), ms);
    settle = m => {
      clearTimeout(timer);
      settle = null;
      if (m.dead) drop(); // stuck or crashed: the next job gets a fresh worker
      if (m.ok && m.result) done(m.result); else fail(new Refuse(400, 'bad'));
    };
    worker.postMessage(job);
  });

  // replays and track checks wait in the one line
  const line = (job: unknown) => {
    if (running && queue.length >= waiting) return Promise.reject(new Refuse(503, 'busy', 'BZ1'));
    return new Promise<any>((done, fail) => {
      const go = () => { running = true; exec(job).then(done, fail).finally(() => { running = false; queue.shift()?.(); }); };
      if (running) queue.push(go); else go();
    });
  };

  return {
    run: job => line({ kind: 'replay', ...job }),
    check: (rows, force) => line({ kind: 'check', rows, force }),
  };
}
