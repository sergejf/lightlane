/**
 * Anonymous usage counts, sent to PostHog (EU): which screens are opened, how races end. No cookie and nothing stored in
 * the browser: a visit gets a random id that lives as long as the page. Never who the player is: no key, name or player
 * number, no free text. PostHog is told to keep no person and to look up no location.
 */
export type Props = Record<string, string | number | boolean>;
export type Track = (event: string, props?: Props) => void;

const URL = 'https://eu.i.posthog.com/i/v0/e/';
const NEVER = /key|name|player/i;

export function createTracker(key: string | undefined, send: (url: string, body: string) => void, visit: string, quiet: boolean): Track {
  return (event, props = {}) => {
    if (!key || quiet) return;
    for (const [k, v] of Object.entries(props)) {
      if (NEVER.test(k) || (typeof v !== 'number' && typeof v !== 'boolean' && !(typeof v === 'string' && v.length <= 40))) return;
    }
    try {
      send(URL, JSON.stringify({ api_key: key, event, distinct_id: visit, properties: { ...props, $process_person_profile: false, $geoip_disable: true, $session_id: visit } }));
    } catch { /* counting must never get in the game's way */ }
  };
}

let browser: Track | undefined;
/** The page's tracker. Silent on the laptop and in tests (no project key) and for browsers that ask not to be tracked. */
export const track: Track = (event, props) => {
  browser ??= createTracker(
    import.meta.env.VITE_POSTHOG_KEY as string | undefined,
    (url, body) => { void fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true, credentials: 'omit' }).catch(() => {}); },
    crypto.randomUUID(),
    navigator.doNotTrack === '1' || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true,
  );
  browser(event, { $host: location.host, ...props }); // the site's name, so that one PostHog project can hold several sites and tell them apart
};
