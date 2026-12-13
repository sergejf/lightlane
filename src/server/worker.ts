import { parentPort } from 'node:worker_threads';
import { decodeReplay, maxTicks, runReplay } from '../sim/replay';
import { TUNING } from '../sim/tuning';
import type { TrackDef } from '../sim/types';

// The replay worker: one job per message. The work is bounded by the ticks the track allows; the server kills it if it still takes too long.
parentPort!.on('message', (job: { def: TrackDef; replay: Uint8Array }) => {
  try {
    parentPort!.postMessage({ ok: true, result: runReplay(job.def, decodeReplay(job.replay, maxTicks(job.def)), TUNING) });
  } catch {
    parentPort!.postMessage({ ok: false });
  }
});
