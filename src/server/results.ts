import { decodeReplay, maxTicks, SIM_VERSION } from '../sim/replay';
import { provenSeconds } from '../tracks/judge';
import { Refuse, type Deps, type Route } from './app';
import { HOUR } from './limits';
import { keyOf, needPlayer } from './players';
import { countsOf, needTrack, rankOf, trackDef, viewerOf } from './tracks';

export const resultRoutes = (d: Deps): Route[] => {
  const verifying = new Set<string>(); // players with a replay in the queue: one at a time each
  return [
    ['POST', /^\/api\/tracks\/(\d{1,9})\/results$/, async (req, [id]) => {
      const who = keyOf(req).toString('hex');
      const t = await needTrack(d.db, id, await viewerOf(d, req)); // a private track takes test runs from its author and does not exist for anyone else
      if (verifying.has(who)) throw new Refuse(429, 'slow', 'RP1');
      verifying.add(who);
      try {
        const def = trackDef(t);
        try { decodeReplay(req.body, maxTicks(def)); } catch { throw new Refuse(400, 'bad'); } // cheap, before a player or any work is made of it
        if (await d.size() >= 2) throw new Refuse(503, 'full', 'ST7');
        const p = await needPlayer(d, req);
        if (!d.limiter.take(`replay:${p.id}`, d.limits.replaysPlayerHour, HOUR)) throw new Refuse(429, 'slow', 'RP2'); // counted per real player: a made-up key costs the limiter nothing
        const run = await d.jobs.run({ def, replay: req.body }); // the result is the server's own; nothing the client claims is read
        const answer = { ...run, improved: false, rank: 0, record: false, top10: false, named: p.name !== null, canVote: false, vote: null as { stars: number; hard: number } | null,
          player: p.id, players: 0, finishers: 0 }; // who they are in a challenge link, and what there is to brag about
        if (run.rows < 1) return { status: 200, body: answer };

        // The maker may have put a new file in place while this run was in the queue: it then belongs to a track that is gone. Every write below asks again.
        // shortcut: a file landing in the same instant as the write itself can still slip past; close it with a transaction if it is ever seen
        const same = 'exists (select 1 from track where id = $1 and body is not distinct from $2::text for share)';
        // one statement: a new row only within the caps, an existing row only when beaten
        const [kept] = await d.db.query(
          `insert into result (player, track, rows, ticks, sim, flagged)
           select $3, $1, $4, $5, $6, $7
           where ${same} and (exists (select 1 from result where player = $3 and track = $1)
              or ((select count(*) from result) < $8
                  and (select count(*) from result where player = $3 and first > now() - interval '1 day') < $9))
           on conflict (player, track) do update
             set rows = excluded.rows, ticks = excluded.ticks, sim = excluded.sim, flagged = excluded.flagged, at = now()
             where excluded.rows > result.rows or (excluded.rows = result.rows and excluded.ticks < result.ticks)
           returning rows`,
          [t.id, t.body, p.id, run.rows, run.ticks, SIM_VERSION, run.finished && run.ticks <= t.expert_ticks * 1.01, d.limits.results, d.limits.firstResultsPlayerDay]);
        if (!kept && !(await d.db.query(`select 1 where ${same}`, [t.id, t.body])).length) throw new Refuse(400, 'bad');
        const [best] = await d.db.query<{ rows: number; ticks: number; hidden: boolean }>('select rows, ticks, hidden from result where player = $1 and track = $2', [p.id, t.id]);
        if (!best) { // no row was made: a cap said no
          const [{ n }] = await d.db.query<{ n: number }>('select count(*)::int as n from result');
          throw n >= d.limits.results ? new Refuse(503, 'full', 'RS1') : new Refuse(429, 'slow', 'RS2');
        }
        if (t.private) await d.db.query('update track set touched = now() where id = $1', [t.id]); // a test is use: it is kept another six months
        // an overruled track's maker has finished it: that first finish is its proof, and sets its clock as the expert's time does for other tracks
        if (t.private && run.finished && t.expert_ticks === 0) {
          await d.db.query('update track set expert_ticks = $3, seconds = case when rows > 1000 then seconds else $4 end where id = $1 and body = $2 and private and expert_ticks = 0', [t.id, t.body, run.ticks, provenSeconds(run.ticks)]);
        }
        answer.rank = await rankOf(d.db, t.id, p.id);
        const counts = await countsOf(d.db, t.id, t.rows);
        answer.players = counts.players; answer.finishers = counts.finished;
        answer.canVote = !t.private && t.author !== p.id && best.rows * 4 >= t.rows && !best.hidden; // the same rule the vote route applies
        if (answer.canVote) answer.vote = (await d.db.query<{ stars: number; hard: number }>('select stars, hard from vote where player = $1 and track = $2', [p.id, t.id]))[0] ?? null;
        if (!kept) return { status: 200, body: answer };
        answer.improved = true;
        answer.record = answer.rank === 1;
        answer.top10 = answer.rank <= 10;
        // the record fell: someone took rank 1 where others have raced (a maker alone on their track does not make it fall). Verified, unlike the race reports
        if (answer.record && !t.private && counts.players > 1) await d.db.query('insert into stats as s (track, records) values ($1, 1) on conflict (track) do update set records = s.records + 1', [t.id]);
        if (answer.record && !p.hidden) {
          // shortcut: two records landing in the same instant could leave the slower one's ghost; the next record corrects it
          if (req.body.length <= d.limits.ghostBytes) {
            await d.db.query(
              `insert into ghost (track, player, sim, replay) select $1, $3, $4, $5 where ${same}
               on conflict (track) do update set player = excluded.player, sim = excluded.sim, replay = excluded.replay`,
              [t.id, t.body, p.id, SIM_VERSION, Buffer.from(req.body)]);
          } else await d.db.query('delete from ghost where track = $1', [t.id]);
        }
        return { status: 200, body: answer };
      } finally {
        verifying.delete(who);
      }
    }],
  ];
};
