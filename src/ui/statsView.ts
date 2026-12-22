import type { Stats } from '../online/api';
import { summary } from '../online/stats';
import { h, type Child } from './dom';
import { day, flag } from './tracksScreen';

const num = (n: number) => n.toLocaleString('en');
const stat = (label: string, value: string) => h('div', 'stat', h('small', '', label), h('b', '', value));

/** A row of bars, one per number. `said` is the chart in a sentence, for whoever cannot see it; `hot` marks the bars above 60% of the tallest. */
function bars(values: number[], cls: string, said: string, hot = false): HTMLElement {
  const max = Math.max(...values, 1);
  const el = h('div', `chart ${cls}`, ...values.map(v => {
    const b = h('i', hot && v > max * 0.6 ? 'hot' : '');
    b.style.height = `${Math.max(3, v / max * 100)}%`;
    b.title = num(v);
    return b;
  }));
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', said);
  return el;
}
const axis = (...marks: string[]) => h('div', 'axis', ...marks.map(m => h('span', '', m)));

/**
 * How a public track is played, for its maker: drawn inside the track's box in My tracks.
 * Nothing while it loads (the box must not jump twice), one line if it could not be loaded.
 */
export function statsView(s: Stats | 'loading' | 'failed', trackRows: number): Child[] {
  if (s === 'loading') return [];
  if (s === 'failed') return [h('div', 'note', 'The statistics could not be loaded.')];
  const { finishRate, perPlayer, worst } = summary(s, trackRows), votes = s.stars.reduce((a, b) => a + b, 0), most = Math.max(...s.stars, 1);
  const worstLine = worst ? `worst: rows ${num(worst.from)} to ${num(worst.to)}, ${worst.share}% of all falls` : '';
  const half = `row ${num(Math.round(trackRows / 2))}`;
  return [
    h('div', 'cap2', 'HOW IT IS PLAYED'),
    h('div', 'stats', stat('RACES', num(s.races)), stat('FINISH RATE', finishRate), stat('PER PLAYER', perPlayer), stat('RECORD FELL', `${num(s.records)} ${s.records === 1 ? 'time' : 'times'}`)),
    ...(s.races ? [
      h('div', 'cap2', 'WHERE BALLS FALL', worst ? h('em', '', worstLine) : null),
      bars(s.falls, 'falls', worst ? `Falls along the track, ${worstLine}` : 'No falls counted', true), axis('START', half, 'FINISH'),
      h('div', 'cap2', 'WHERE RUNS ENDED'),
      bars(s.ends, 'ends', `Where the runs that did not finish ended: ${num(s.races - s.finished)} of ${num(s.races)} races`), axis('START', half, 'FINISH'),
    ] : [h('div', 'note', `No races counted yet. Counting began on ${day(s.since)}.`)]),
    h('div', 'pair',
      s.races ? h('div', '', h('div', 'cap2', 'RACES PER DAY, LAST 30 DAYS'), bars(s.days, 'days', `Races per day over 30 days: ${num(s.days[s.days.length - 1])} today`), axis('30 DAYS AGO', 'TODAY')) : null,
      votes ? h('div', '', h('div', 'cap2', `STARS · ${votes} ${votes === 1 ? 'vote' : 'votes'}`),
        ...[5, 4, 3, 2, 1].map(n => { const b = h('i'); b.style.width = `${s.stars[n - 1] / most * 100}%`; return h('div', 'starrow', h('span', '', `${n}★`), h('span', 'track', b), h('span', '', String(s.stars[n - 1]))); })) : null),
    s.countries.length ? h('div', 'cap2', 'TOP COUNTRIES') : null,
    h('div', 'lands', ...s.countries.map(([c, n]) => h('span', '', flag(c), ' ', h('b', '', num(n)))),
      h('span', 'since', s.races ? `counted since ${day(s.since)}` : '', s.now ? h('span', 'live', ` ● ${s.now} racing now`) : null)),
    h('div', 'fine', "Races and falls are reported by players' browsers and are not checked. Players, votes and records are."),
  ];
}
