import type { Action, AppState } from '../app';
import { track as count } from '../online/analytics';
import type { Api, Posted, Result, TrackLoad } from '../online/api';
import { bragLine, challengeText, dareOutcome, type Dare } from '../online/challenge';
import { countryFromLanguage } from '../online/countries';
import { better, shown, testLine } from '../online/format';
import { limitText } from '../online/refusals';
import { raceRun, TUNE_LEVEL, type RaceRun } from '../run';
import { raceResult } from '../sim/game';
import { parseTrack } from '../sim/track';
import type { Tuning } from '../sim/tuning';
import type { Game, Track } from '../sim/types';
import { homeLabel } from '../ui/menus';
import { askName } from '../ui/nameBox';
import { voteBox } from '../ui/voteBox';
import type { ModePlay } from './mode';

type TrackDare = Dare & { track: number };
type Cheer = 'best' | 'top10' | 'record';

/** A race on an online track, or a private test of one's own, and all that follows it: posting, rank, name, rating, challenge. */
export interface RaceMode extends ModePlay {
  /** Loads a track and resolves to the call that starts racing it. `best` is the player's best there, if the caller knows it. */
  prepare(id: number, ghost: boolean, best: Result | null): Promise<() => void>;
  /** The track last raced; undefined if there is none, or if it was a private test, which has no place in the public lists. */
  publicTrack(): number | undefined;
  /** Takes the rating questions away: the result is no longer on screen. */
  closeVote(): void;
}
export interface RaceDeps {
  ui: HTMLElement; // for the name and rating boxes
  T: Tuning;
  api: Pick<Api, 'track' | 'ghost' | 'challenger' | 'submit' | 'report' | 'vote' | 'setMe'>;
  /** Whether runs may go to the server: not with changed physics. */
  posting: boolean;
  /** The challenge in the page's address: a track, and the player who sent it; 0 = none. */
  link: { t: number; by: number };
  dispatch(a: Action): void;
  redraw(): void;
  /** Whether a race's result is on screen now. */
  onResult(): boolean;
  /** Whether the run on screen, of any mode, has a ghost. */
  ghostShown(): boolean;
  hint(text: string): void;
  cheer(kind: Cheer): void;
  /** The sender of the challenge is known. */
  dared(d: TrackDare): void;
}

/** The race in hand: its track, the attempt at it, and what the server said about the run. */
interface Race {
  load: TrackLoad; track: Track; rows: number; // rows = the track's length
  best: Result | null; // this player's best on the track, as far as this browser knows
  record: Uint8Array | null; // the record's replay, when it was asked for
  run: RaceRun | null; // the attempt being driven, or the last one
  mine: Result | null; posted: Posted | null; status: string; // after the run: its result, the server's answer, and the line that says how posting went
}

const postedLine = (p: Posted): string => (p.rank ? (p.improved ? `Rank ${p.rank}` : `Your best stays at rank ${p.rank}`) : '');
const postedCheer = (p: Posted): Cheer | null => (p.record ? 'record' : p.top10 ? 'top10' : p.improved ? 'best' : null);
function refusedLine(e: Error): string {
  const limit = limitText(e);
  return limit ? `Your result was not posted. ${limit}`
    : e.message === 'bad' ? 'The server could not confirm this run: it was not posted.'
    : 'Could not reach the server: your result was not posted.';
}
/** A public track, a posted result: something to brag about and to send. */
const shareable = (r: Race): r is Race & { posted: Posted; best: Result } => !!r.posted?.rank && !!r.best && !r.load.private;
const brag = (r: Race) => shareable(r) ? bragLine({ finished: r.best.rows >= r.rows, rank: r.posted.rank, players: r.posted.players, finishers: r.posted.finishers }) : null;

export function createRace({ ui, T, api, posting, link, dispatch, redraw, onResult, ghostShown, hint, cheer, dared }: RaceDeps): RaceMode {
  let race: Race | null = null;
  let game: Game; // the last run's. Not always that of `race`: a slow track may arrive while another is being raced
  let dare: TrackDare | null = null; // the challenge the link came with, once the server has named its sender's result
  let copiedFor: Race | null = null; // the race whose challenge was just copied: its button says so
  let voting: { close(): void } | null = null; // the two questions under a race result

  // the link was a challenge: ask whose, and show it on the track (no ghost of their run: that would give the way through away)
  if (link.t && link.by) api.challenger(link.t, link.by).then(d => { dare = { name: d.name, rows: d.rows, ticks: d.ticks, track: link.t }; dared(dare); }, () => {});

  function closeVote() { voting?.close(); voting = null; }

  function copyChallenge(r: Race) {
    if (!shareable(r)) return;
    const done = r.best.rows >= r.rows ? 1 : 0, url = `${location.origin}${location.pathname}?t=${r.load.id}&by=${r.posted.player}`;
    const text = challengeText({ track: r.load.name, rows: r.rows, mine: r.best, finished: r.posted.finishers - done, players: r.posted.players - 1, url });
    (navigator.clipboard?.writeText(text) ?? Promise.reject(new Error('no clipboard'))).then(() => { copiedFor = r; }, () => { r.status = `Copy this link and send it: ${url}`; })
      .then(() => { if (race === r && onResult()) redraw(); });
  }

  /** What follows a posted run: the banner, then the name box, then the rating questions. */
  function celebrated(r: Race, posted: Posted) {
    const kind = postedCheer(posted);
    if (kind && race === r) cheer(kind);
    // a top 10 deserves a name on it: ask, unless they already have one; declining leaves them Anonymous until the next top 10
    // then, if they drove enough of it to judge: how hard, how good. After the banner and the name box have had their moment; not if they already raced on.
    const still = () => race === r && r.posted === posted && onResult();
    const ask = () => { if (posted.canVote && still()) { closeVote(); voting = voteBox(ui, posted.vote, (stars, hard) => api.vote(r.load.id, stars, hard)); } };
    if (posted.top10 && !posted.named) setTimeout(() => {
      if (still()) void askName(ui, countryFromLanguage(navigator.language), (name, country) => api.setMe(name, country)).then(ask);
    }, 2400);
    else setTimeout(ask, kind ? 2400 : 0);
  }

  return {
    get canRestart() { return !!race?.run; },
    closeVote,
    publicTrack: () => (race && !race.load.private ? race.load.id : undefined),
    async prepare(id, ghost, best) {
      const [load, record] = await Promise.all([api.track(id), ghost ? api.ghost(id).catch(() => null) : null]); // no ghost is no reason not to race
      let track: Track;
      try { track = parseTrack(load.def); } catch { throw new Error('down'); } // never trust a payload to be a track
      return () => {
        race = { load, track, rows: track.finishZ - track.startZ, best, record, run: null, mine: null, posted: null, status: '' };
        dispatch({ type: 'start', ghost });
        if (ghost && !ghostShown()) hint('No ghost for this track yet');
      };
    },
    newRun(s) {
      const r = race!; // the flow starts a race only from the call that prepare() gives, or again from its result
      r.mine = r.posted = null;
      r.status = '';
      r.run = raceRun({ def: r.load.def, track: r.track, level: TUNE_LEVEL[r.load.tune], record: s.ghost ? r.record : null }, T);
      game = r.run.game;
      return r.run;
    },
    label: () => game.track.name,
    /** Posts the run if it beats what this browser knows of the player's best. The server replays it and answers with its own result. */
    ended() {
      const r = race;
      if (!r?.run) return;
      const { falls, ghost, replay } = r.run;
      const mine = r.mine = raceResult(game);
      // every race on a public track is told to the server for the track's statistics, posted as a result or not. Not a private test, not a tuning session
      const told = { rows: Math.max(0, Math.min(r.rows, Math.floor(mine.rows))), finished: mine.finished, falls: [...falls] };
      const tell = () => { if (posting && !r.load.private) api.report(r.load.id, told); };
      if (posting) count('race_end', { track: r.load.id, finished: told.finished, falls: told.falls.length, private: !!r.load.private, ghost: !!ghost });
      if (!posting || mine.rows < 1 || !better(mine, r.best)) { r.status = r.best ? `Your best: ${shown(r.best, r.rows)}` : ''; tell(); return; }
      r.status = 'Checking your run…';
      api.submit(r.load.id, replay()).then(posted => {
        r.posted = posted;
        if (posted.improved) r.best = { rows: posted.rows, ticks: posted.ticks };
        if (r.load.private) { // a private test: nobody to beat, and what matters is whether it opens publishing
          r.status = !posted.rank ? '' : testLine(r.best?.rows ?? 0, r.rows, !!r.load.unproven);
          return;
        }
        r.status = postedLine(posted);
        celebrated(r, posted);
      }, (e: Error) => { r.status = refusedLine(e); }).finally(() => {
        tell(); // after the result, so that a player's first ever race is from someone the server knows
        if (race === r && r.mine === mine && onResult()) redraw();
      });
    },
    view(s: AppState) {
      const r = race!, copied = copiedFor === r;
      return {
        title: game.phase === 'finished' ? 'FINISHED' : game.stranded ? 'OUT OF JUMPS' : 'OUT OF TIME',
        lines: [r.load.name, game.stranded && 'No jumps left to cross the gap', r.mine && `Your result: ${shown(r.mine, r.rows)}`, r.status,
          dare?.track === r.load.id && r.mine && dareOutcome(dare, r.best ?? r.mine, r.rows), brag(r)].filter((l): l is string => !!l),
        buttons: [{ label: 'Race again', onPress: () => dispatch({ type: 'start', ghost: s.ghost }) }, { label: homeLabel(s), onPress: () => dispatch({ type: 'continue' }) },
          ...(shareable(r) ? [{ label: copied ? '✓ Challenge copied' : 'Copy challenge', sub: copied ? 'Paste it in a message' : 'Dare a friend to beat you', onPress: () => copyChallenge(r) }] : [])],
        focus: copied ? 2 : 0,
      };
    },
  };
}
