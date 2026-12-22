import type { Action } from '../app';
import type { Api } from '../online/api';
import { RIVALS } from '../rivals';
import { plainRun, TUNE_LEVEL } from '../run';
import type { Save } from '../save';
import { createBot, LEVELS } from '../sim/driver';
import { createGame, matchWinner, roundWinner } from '../sim/game';
import { parseTrack } from '../sim/track';
import type { Tuning } from '../sim/tuning';
import type { Game, Track } from '../sim/types';
import { difficultyNow } from '../tracks/index';
import { ONLINE } from '../ui/matchScreen';
import { numbered, seconds, type ModePlay } from './mode';

/** A match against a computer rival: best of three, on built-in or players' tracks. */
export interface Match extends ModePlay {
  /** All rounds are played: count the match and cheer a win. */
  over(): void;
  /** Fetches the players' tracks among these picks. Fails if one cannot be had. */
  load(picks: number[]): Promise<void>;
  /** The rival chosen for the next match, 1 to 5. */
  rival(): number;
  setRival(n: number): void;
  /** Wins and losses against a rival. */
  record(n: number): [number, number];
}
export interface MatchDeps {
  tracks: Track[];
  T: Tuning;
  api: Pick<Api, 'track'>;
  save: Pick<Save, 'opponent' | 'vs'>;
  persist(): void;
  dispatch(a: Action): void;
  cheerWin(): void;
  roundWonSound(): void;
}

const UNFINISHED = 99; // the time that stands for "did not finish"

export function createMatch({ tracks, T, api, save, persist, dispatch, cheerWin, roundWonSound }: MatchDeps): Match {
  let game: Game;
  let totals: [number, number] = [0, 0];
  let rounds: (0 | 1 | -1)[] = []; // who took each round so far
  let level = 3; // the rival of this match; the player may choose another for the next one meanwhile
  const fetched = new Map<number, { track: Track; tune: number }>(); // players' tracks, under the number the match screen picked them by

  const trackLabel = (i: number) => (i < tracks.length ? numbered(tracks[i], i) : fetched.get(i)!.track.name);
  const wins = (who: 0 | 1) => rounds.filter(r => r === who).length;
  const name = () => RIVALS[level - 1].name;
  const score = () => `${wins(0)} – ${wins(1)} ${name()}`;
  const times = (): [number, number] => [game.balls[0].finishTime ?? UNFINISHED, game.balls[1].finishTime ?? UNFINISHED];
  const setRival = (n: number) => { save.opponent = n; persist(); };
  const go = (label: string) => ({ label, onPress: () => dispatch({ type: 'continue' }) });

  return {
    canRestart: false,
    newRun(s) {
      if (s.round === 0) { totals = [0, 0]; rounds = []; level = save.opponent; }
      const rival = createBot(LEVELS[level - 1], s.track * 3 + s.round + 1); // seeded: its slips differ per round but repeat
      const players = fetched.get(s.track);
      game = createGame('match', players?.track ?? tracks[s.track], s.track, 2);
      return plainRun(game, players ? TUNE_LEVEL[players.tune] : difficultyNow(game), T, rival);
    },
    label: s => `Round ${s.round + 1} of 3 · You ${score()}`,
    ended() {
      const took = times();
      totals = [totals[0] + took[0], totals[1] + took[1]];
      rounds.push(roundWinner(took));
      if (rounds.at(-1) === 0) roundWonSound();
    },
    over() {
      const w = matchWinner(rounds, totals);
      if (w !== -1) { save.vs[level - 1][w]++; persist(); }
      if (w === 0) cheerWin();
    },
    async load(picks) {
      for (const p of picks) {
        if (p < ONLINE || fetched.has(p)) continue;
        const load = await api.track(p - ONLINE);
        fetched.set(p, { track: parseTrack(load.def), tune: load.tune });
      }
    },
    rival: () => save.opponent,
    setRival,
    record: n => save.vs[n - 1],
    view(s) {
      if (s.screen === 'matchResult') {
        const w = matchWinner(rounds, totals), [won, lost] = save.vs[level - 1], next = RIVALS[level];
        const again = (label: string, n: number) => ({ label, onPress: () => { setRival(n); dispatch({ type: 'rematch' }); } });
        return {
          title: w === 0 ? 'YOU WIN' : w === 1 ? `${name().toUpperCase()} WINS` : 'A TIE',
          lines: [
            `Rounds: you ${score()}${wins(0) === wins(1) && w !== -1 ? ' (decided on total time)' : ''}`,
            `Total time: you ${seconds(totals[0])}  ·  ${name()} ${seconds(totals[1])}`,
            `Your record against ${name()}: ${won} won, ${lost} lost`,
          ],
          buttons: [
            ...(w === 0 && next ? [again(`Next rival: ${next.name}  ▶`, level + 1)] : []),
            again('Rematch', level),
            { label: 'Change tracks or rival', onPress: () => dispatch({ type: 'match' }) },
            go('Back to the title'),
          ],
        };
      }
      const [you, rival] = times(), took = rounds.at(-1) ?? -1;
      const time = (t: number) => (t >= UNFINISHED ? 'did not finish' : seconds(t));
      return {
        title: took === 0 ? 'ROUND WON' : took === 1 ? 'ROUND LOST' : 'ROUND TIED',
        lines: [
          `Round ${s.round + 1} of 3 · ${trackLabel(game.trackIndex)}`,
          `You ${time(you)}  ·  ${name()} ${time(rival)}`,
          ...(took !== -1 && you < UNFINISHED && rival < UNFINISHED ? [`${took === 0 ? 'You were' : `${name()} was`} ${seconds(Math.abs(you - rival))} faster`] : []),
          `Rounds: you ${score()}`,
        ],
        buttons: [go(s.round < 2 ? `Round ${s.round + 2}: ${trackLabel(s.picks[s.round + 1])}` : 'See the result')],
      };
    },
  };
}
