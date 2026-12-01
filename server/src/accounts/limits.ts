// The account limits, kept in server memory (D-031 (7): one instance; a restart forgets them). The clock is the app's
// `now`, so the tests move it. A key is an email or an IP address; either one stops the action.

/** Bucata 17 (review of PR #8): memory stays bounded. Expired keys are swept at most once a minute (not on every request), and
    above `maxKeys` the oldest-inserted keys are dropped: a flood of fresh keys can forget an old limit, never grow the map. */
const SWEEP_EVERY_MS = 60_000;
const MAX_KEYS = 10_000;
function dropOldest(map: Map<string, unknown>, max: number) {
  for (const k of map.keys()) { if (map.size <= max) return; map.delete(k); }
}

/** D-016: after 5 wrong sign-in attempts in 10 minutes for one key, sign-in waits 10 minutes for that key. */
export function signInLimit(now: () => Date, { max = 5, windowMs = 10 * 60_000, waitMs = 10 * 60_000, maxKeys = MAX_KEYS } = {}) {
  const failures = new Map<string, number[]>();
  const blockedUntil = new Map<string, number>();
  let nextSweep = 0;
  const sweep = (t: number) => {
    if (t >= nextSweep) {
      nextSweep = t + SWEEP_EVERY_MS;
      for (const [k, until] of blockedUntil) if (until <= t) blockedUntil.delete(k);
      for (const [k, list] of failures) if (list.every(f => f <= t - windowMs)) failures.delete(k);
    }
    // A key being blocked is kept the longest: the attempts that have not yet blocked anyone go first
    dropOldest(blockedUntil, maxKeys);
    dropOldest(failures, maxKeys - blockedUntil.size);
  };
  return {
    blocked(keys: string[]): boolean {
      const t = now().getTime();
      return keys.some(k => (blockedUntil.get(k) ?? 0) > t);
    },
    size: () => failures.size + blockedUntil.size,
    fail(keys: string[]): void {
      const t = now().getTime();
      for (const k of keys) {
        const recent = (failures.get(k) ?? []).filter(f => f > t - windowMs);
        recent.push(t);
        if (recent.length >= max) { blockedUntil.set(k, t + waitMs); failures.delete(k); }
        else failures.set(k, recent);
      }
      sweep(t);
    },
  };
}

/** D-041 (4): at most `max` requests per key in a sliding hour; `hit` counts the request and says whether it may go on.
    D-006, D-042: the reporting limits use other windows; `allowed` asks without counting, for a limit that counts only what
    was accepted (D-042 (8)) or that must ask every key before counting any. */
export function hourlyLimit(now: () => Date, max: number, windowMs = 60 * 60_000, maxKeys = MAX_KEYS) {
  const hits = new Map<string, number[]>();
  let nextSweep = 0;
  const sweep = (t: number) => {
    if (t >= nextSweep) {
      nextSweep = t + SWEEP_EVERY_MS;
      for (const [k, list] of hits) if (list.every(h => h <= t - windowMs)) hits.delete(k);
    }
    dropOldest(hits, maxKeys);
  };
  return {
    size: () => hits.size,
    allowed(key: string): boolean {
      const t = now().getTime();
      return (hits.get(key) ?? []).filter(h => h > t - windowMs).length < max;
    },
    /** Synchronously: if every key has room, counts one request on each and returns the function that gives the place back
        (for a limit that counts only what was accepted, D-042 (8)); null if a key is full. Concurrent requests cannot all pass. */
    reserve(keys: string[]): (() => void) | null {
      const t = now().getTime();
      sweep(t);
      const recent = keys.map(k => (hits.get(k) ?? []).filter(h => h > t - windowMs));
      if (recent.some(list => list.length >= max)) return null;
      keys.forEach((k, i) => { recent[i]!.push(t); hits.set(k, recent[i]!); });
      dropOldest(hits, maxKeys);
      return () => keys.forEach(k => {
        const list = hits.get(k);
        const i = list?.lastIndexOf(t) ?? -1;
        if (i >= 0) list!.splice(i, 1);
      });
    },
    hit(key: string): boolean {
      const t = now().getTime();
      sweep(t);
      const recent = (hits.get(key) ?? []).filter(h => h > t - windowMs);
      if (recent.length >= max) { hits.set(key, recent); return false; }
      recent.push(t);
      hits.set(key, recent);
      dropOldest(hits, maxKeys);
      return true;
    },
  };
}
