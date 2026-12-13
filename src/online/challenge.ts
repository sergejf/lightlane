import type { Result } from './api';
import { better, shown } from './format';

/** What a challenge link names: its sender's result on the track. */
export interface Dare extends Result { name: string | null }

/**
 * The message a player pastes to challenge someone: what they did, how few others managed, and the link.
 * `finished` and `players` count the other players, not the sender.
 */
export function challengeText(o: { track: string; rows: number; mine: Result | null; finished: number; players: number; url: string }): string {
  const done = !!o.mine && o.mine.rows >= o.rows;
  const did = !o.mine ? `Try “${o.track}” on Lightlane.` : done ? `I finished “${o.track}” on Lightlane in ${shown(o.mine, o.rows)}.` : `I got to row ${o.mine.rows} of ${o.rows} on “${o.track}” on Lightlane.`;
  const others = o.players === 0 ? 'Nobody else has tried it yet.'
    : o.finished === 0 && o.players === 1 ? 'The only other player has not finished it.'
    : o.finished === 0 ? `None of the ${o.players} other players has finished it.`
    : `${o.finished * 2 <= o.players ? 'Only ' : ''}${o.finished} of ${o.players} other ${o.players === 1 ? 'player has' : 'players have'} finished it.`;
  return `${did} ${others} ${!o.mine ? 'Can you finish it?' : done ? 'Can you beat me?' : 'Can you get further?'}\n${o.url}`;
}

/** After a race: the one fact worth passing on, or null when there is none. `players` and `finishers` include this player. */
export function bragLine(p: { finished: boolean; rank: number; players: number; finishers: number }): string | null {
  if (p.finished && p.finishers === 1) return 'You are the first player to finish this track!';
  if (p.finished && p.finishers * 2 <= p.players) return `Only ${p.finishers} of ${p.players} players have finished this track.`;
  const beaten = p.players > 1 ? Math.round((p.players - p.rank) / (p.players - 1) * 100) : 0;
  return beaten >= 50 ? (p.finished ? `You beat ${beaten}% of players.` : `You got further than ${beaten}% of players.`) : null;
}

/** A challenge as its receiver reads it on the track. */
export const dareLine = (d: Dare, trackRows: number): string =>
  `${d.name ?? 'A player'} challenges you: ${d.rows >= trackRows ? `beat ${shown(d, trackRows)}` : `get past row ${d.rows}`}`;
/** And after they raced it. */
export const dareOutcome = (d: Dare, mine: Result, trackRows: number): string =>
  better(mine, d) ? `You beat ${d.name ?? 'the challenger'}’s challenge!` : `${d.name ?? 'The challenger'} is still ahead: ${shown(d, trackRows)}`;
