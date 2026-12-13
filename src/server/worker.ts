import { parentPort } from 'node:worker_threads';
import { decodeReplay, maxTicks, runReplay } from '../sim/replay';
import { TUNING } from '../sim/tuning';
import type { TrackDef } from '../sim/types';
import { judgeTrack } from '../tracks/judge';

// The worker: one job per message, a replay to verify or an uploaded track to judge. Both are bounded by a tick budget; the server kills it if it still takes too long.
parentPort!.on('message', (job: { kind: 'replay'; def: TrackDef; replay: Uint8Array } | { kind: 'check'; rows: string[]; force?: boolean }) => {
  try {
    parentPort!.postMessage({ ok: true, result: job.kind === 'check' ? judgeTrack(job.rows, job.force) : runReplay(job.def, decodeReplay(job.replay, maxTicks(job.def)), TUNING) });
  } catch {
    parentPort!.postMessage({ ok: false });
  }
});
