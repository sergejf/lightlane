import { createHash } from 'node:crypto';
import { COUNTRIES } from '../online/countries';
import { cleanName, isReserved } from '../online/names';
import { jsonBody, Refuse, type Deps, type Req, type Route } from './app';
import { DAY } from './limits';

export const KEY = /^[A-Za-z0-9_-]{43}$/; // 32 random bytes in base64url
export interface Player { id: number; name: string | null; country: string | null; hidden: boolean }

/** The hash of the caller's key, which is all the server ever keeps of it. */
export function keyOf(req: Req): Buffer {
  const key = req.headers['x-lightlane-key'];
  if (!key || !KEY.test(key)) throw new Refuse(401, 'nokey');
  return hashOf(key);
}
export const hashOf = (key: string): Buffer => createHash('sha256').update(key).digest();

export const findPlayer = async (d: Deps, hash: Buffer): Promise<Player | null> =>
  (await d.db.query<Player>('select id, name, country, hidden from player where key_hash = $1', [hash]))[0] ?? null;

/** The caller's player, made on first need if the caps allow one more. */
export async function needPlayer(d: Deps, req: Req): Promise<Player> {
  const hash = keyOf(req);
  const known = await findPlayer(d, hash);
  if (known) return known;
  if (await d.size() >= 1) throw new Refuse(503, 'full', 'ST5');
  if (!d.limiter.take(`new:${req.ip}`, d.limits.newPlayersPerAddressDay, DAY)) throw new Refuse(429, 'slow', 'NP1');
  // one statement, so that players arriving together cannot pass the day's or the total cap between a check and an insert
  const [made] = await d.db.query<Player>(
    `with day as (
       insert into daily (day, what, n) values (current_date, 'players', 1)
       on conflict (day, what) do update set n = daily.n + 1 where daily.n < $2 returning n)
     insert into player (key_hash) select $1 from day where (select count(*) from player) < $3
     on conflict (key_hash) do nothing returning id, name, country, hidden`,
    [hash, d.limits.newPlayersDay, d.limits.players]);
  if (made) return made;
  const raced = await findPlayer(d, hash); // the same key arriving twice at once
  if (raced) return raced;
  const [{ n }] = await d.db.query<{ n: number }>('select count(*)::int as n from player');
  throw n >= d.limits.players ? new Refuse(503, 'full', 'NP2') : new Refuse(429, 'slow', 'NP3');
}

export const playerRoutes = (d: Deps): Route[] => [
  ['GET', /^\/api\/me$/, async req => {
    const p = await findPlayer(d, keyOf(req));
    const [w] = p ? await d.db.query<{ wish: boolean }>('select wish from player where id = $1', [p.id]) : [];
    // `player` tells the holder of a key whether it is a known player (a key pasted from another device), without making one
    return { status: 200, body: { player: p?.id ?? null, name: p?.name ?? null, country: p?.country ?? null, wish: w?.wish ?? false } };
  }],
  // a new key for the same player: the way out when a key may have leaked. The old key stops being anyone
  ['POST', /^\/api\/me\/key$/, async req => {
    const old = keyOf(req);
    const { next } = jsonBody(req);
    if (typeof next !== 'string' || !KEY.test(next) || hashOf(next).equals(old)) throw new Refuse(400, 'bad');
    const p = await findPlayer(d, old); // never makes a player: a key nobody has used has nothing to move
    if (!p) throw new Refuse(404, 'notfound');
    if (!d.limiter.take(`key:${p.id}`, d.limits.keyChangesPlayerDay, DAY)) throw new Refuse(429, 'slow', 'KY1');
    const fresh = hashOf(next);
    // "and key_hash = $3": of two requests racing with the same old key only one finds it still there. Never onto a key that is someone's already
    const moved = await d.db.query('update player set key_hash = $2 where id = $1 and key_hash = $3 and not exists (select 1 from player where key_hash = $2) returning id', [p.id, fresh, old]);
    // nothing moved: the old key is still theirs, so the new one was taken; or the old key is gone, so the other request won
    if (!moved.length) throw (await findPlayer(d, old)) ? new Refuse(409, 'taken') : new Refuse(404, 'notfound');
    return { status: 200, body: { ok: true } };
  }],
  // "I'd play this": counted once per player, in one statement; the total outlives the player
  ['POST', /^\/api\/wish\/friend$/, async req => {
    keyOf(req);
    if (await d.size() >= 3) throw new Refuse(503, 'full', 'ST9');
    const p = await needPlayer(d, req);
    await d.db.query(
      `with w as (update player set wish = true where id = $1 and not wish returning 1)
       insert into tally (what, n) select 'friend', 1 from w on conflict (what) do update set n = tally.n + 1`, [p.id]);
    return { status: 200, body: { ok: true } };
  }],
  ['PUT', /^\/api\/me$/, async req => {
    keyOf(req);
    const body = jsonBody(req);
    let name: string | null = null, country: string | null = null;
    if (body.name !== null) {
      name = cleanName(body.name, 16);
      country = typeof body.country === 'string' && COUNTRIES.includes(body.country) ? body.country : null;
      if (!name || isReserved(name) || !country) throw new Refuse(400, 'bad');
    }
    if (await d.size() >= 3) throw new Refuse(503, 'full', 'ST6');
    const p = await needPlayer(d, req);
    if (!d.limiter.take(`rename:${p.id}`, d.limits.renamesPlayerDay, DAY)) throw new Refuse(429, 'slow', 'RN1');
    await d.db.query('update player set name = $2, country = $3 where id = $1', [p.id, name, country]);
    return { status: 200, body: { name, country } };
  }],
];
