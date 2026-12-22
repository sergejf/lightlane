/** What the game remembers between visits, in localStorage. */
export interface Save {
  v: 2;
  reached: number; // highest track index reached in the tutorial
  bestScore: number;
  opponent: number; // match: the rival last chosen, 1..5
  vs: [number, number][]; // match: wins and losses against each of the five rivals
  volume: number;
  music: boolean;
  sounds: boolean; // sound effects, apart from the music
  muted: boolean;
  soundAsked: boolean; // the player has said what they want to hear: the title screen stops suggesting sound
  reducedMotion: boolean | null; // null = follow the system setting
}

export const DEFAULTS: Readonly<Save> = { v: 2, reached: 0, bestScore: 0, opponent: 3, vs: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], volume: 0.8, music: false, sounds: false, muted: false, soundAsked: false, reducedMotion: null };

const KEY = 'lightlane.save';
const TRACK_COUNT = 12;
const isTrack = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < TRACK_COUNT;
const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

/** Never throws: storage may be missing, blocked, or hold anything. Bad fields fall back one by one. */
export function loadSave(storage: Pick<Storage, 'getItem'> | null): Save {
  const save: Save = { ...DEFAULTS, vs: DEFAULTS.vs.map(r => [...r] as [number, number]) };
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
  if (Number.isInteger(r.opponent) && (r.opponent as number) >= 1 && (r.opponent as number) <= 5) save.opponent = r.opponent as number;
  const count = (n: unknown) => Number.isInteger(n) && (n as number) >= 0;
  if (Array.isArray(r.vs) && r.vs.length === 5 && r.vs.every(p => Array.isArray(p) && p.length === 2 && p.every(count))) save.vs = r.vs.map(p => [p[0], p[1]]);
  if (isNum(r.volume) && r.volume >= 0 && r.volume <= 1) save.volume = r.volume;
  if (typeof r.music === 'boolean') save.music = r.music;
  if (typeof r.sounds === 'boolean') save.sounds = r.sounds;
  if (typeof r.muted === 'boolean') save.muted = r.muted;
  if (typeof r.soundAsked === 'boolean') save.soundAsked = r.soundAsked;
  if (typeof r.reducedMotion === 'boolean') save.reducedMotion = r.reducedMotion;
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

/** Whether the title screen suggests turning the sound on: the game is silent and the player has not chosen that. */
export const soundHint = (s: Pick<Save, 'music' | 'sounds' | 'soundAsked'>): boolean => !s.music && !s.sounds && !s.soundAsked;
