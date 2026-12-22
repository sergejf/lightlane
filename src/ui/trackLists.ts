import type { ListName } from '../online/api';
import { button, h } from './dom';

// The two lists every difficulty has, as the Online tracks and Match screens show them. T goes from one to the other.
export const LISTS: readonly ListName[] = ['top', 'new'];
export const otherList = (l: ListName): ListName => (l === 'top' ? 'new' : 'top');

/** The two big buttons above the tracks; `on` is the list shown, `fresh` how many tracks are new, once that is known. */
export const listButtons = (on: ListName, fresh: number | undefined, pick: (l: ListName) => void): HTMLButtonElement[] => LISTS.map(l => {
  const b = button(l === on ? 'on' : '', () => pick(l), h('kbd', '', 'T'),
    h('b', '', l === 'top' ? '★ TOP RATED' : `✦ NEW THIS MONTH${fresh === undefined ? '' : ` (${fresh})`}`),
    h('small', '', l === 'top' ? "The players' favourites, best first" : 'Published in the last 30 days, newest first'));
  b.setAttribute('aria-pressed', String(l === on));
  return b;
});

/** Marks a new track among the top rated; in the other list all of them are new. */
export const newBadge = (isNew: boolean, on: ListName): HTMLElement | null => (isNew && on === 'top' ? h('i', 'new', 'NEW') : null);
