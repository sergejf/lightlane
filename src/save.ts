/** What the game remembers between visits, in localStorage. */
export interface Save {
  v: 2; // 2: the tracks became generated ones, so best times from v1 belong to other tracks
  reached: number; // highest track index reached in arcade
  bestTimes: Record<number, number>; // practice: track index -> seconds
  bestScore: number;
  bestDistance: number; // endurance: rows from the start
  opponent: number; // match: computer level 1..5; moves with wins and losses
  volume: number;
  music: boolean;
  muted: boolean;
  reducedMotion: boolean | null; // null = follow the system setting
}

export const DEFAULTS: Readonly<Save> = { v: 2, reached: 0, bestTimes: {}, bestScore: 0, bestDistance: 0, opponent: 3, volume: 0.8, music: true, muted: false, reducedMotion: null };

const KEY = 'lightlane.save';
const TRACK_COUNT = 12;
const isTrack = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < TRACK_COUNT;
const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Never throws: storage may be missing, blocked, or hold anything. Bad fields fall back one by one. */
export function loadSave(storage: Pick<Storage, 'getItem'> | null): Save {
  const save: Save = { ...DEFAULTS, bestTimes: {} };
  let raw: unknown;
  try {
    raw = JSON.parse(storage?.getItem(KEY) ?? 'null');
  } catch {
    return save;
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return save;
  const r = raw as Record<string, unknown>;
  if (isTrack(r.reached)) save.reached = r.reached;
  if (isNum(r.bestScore) && r.bestScore >= 0) save.bestScore = r.bestScore;
  if (isNum(r.bestDistance) && r.bestDistance >= 0) save.bestDistance = r.bestDistance;
  if (Number.isInteger(r.opponent) && (r.opponent as number) >= 1 && (r.opponent as number) <= 5) save.opponent = r.opponent as number;
  if (isNum(r.volume) && r.volume >= 0 && r.volume <= 1) save.volume = r.volume;
  if (typeof r.music === 'boolean') save.music = r.music;
  if (typeof r.muted === 'boolean') save.muted = r.muted;
  if (typeof r.reducedMotion === 'boolean') save.reducedMotion = r.reducedMotion;
  if (r.v === 2 && typeof r.bestTimes === 'object' && r.bestTimes !== null) {
    for (const [k, t] of Object.entries(r.bestTimes)) {
      if (isTrack(Number(k)) && isNum(t) && t > 0) save.bestTimes[Number(k)] = t;
    }
  }
  return save;
}

/** Never throws: a full or blocked storage just means nothing is remembered. */
export function storeSave(storage: Pick<Storage, 'setItem'> | null, save: Save): void {
  try {
    storage?.setItem(KEY, JSON.stringify(save));
  } catch {
    // nothing to do
  }
}

/** The computer's level for the next match: one up after you win (winner 0), one down after you lose. */
export const nextOpponent = (level: number, winner: 0 | 1 | -1): number =>
  Math.max(1, Math.min(5, level + (winner === 0 ? 1 : winner === 1 ? -1 : 0)));
