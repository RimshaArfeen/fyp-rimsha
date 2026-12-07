// lib/rate-limit.ts
// Tiny in-memory login throttle: 5 wrong passwords per email + IP, then 15 minutes of waiting.
// NOTE: memory is per server instance. It stops simple guessing on one server (and in
// development), but on serverless hosting use a shared store (Upstash Redis, for example).

const MAX_FAILS = 5;
const WINDOW_MS = 15 * 60_000;

type Entry = { fails: number; since: number };
const g = globalThis as unknown as { __loginAttempts?: Map<string, Entry> };
const attempts = (g.__loginAttempts ??= new Map<string, Entry>());

function current(key: string): Entry | null {
  const e = attempts.get(key);
  if (!e) return null;
  if (Date.now() - e.since > WINDOW_MS) {
    attempts.delete(key);
    return null;
  }
  return e;
}

export function isLocked(key: string): boolean {
  return (current(key)?.fails ?? 0) >= MAX_FAILS;
}

export function recordFailure(key: string): void {
  if (attempts.size > 5000) {
    for (const k of attempts.keys()) current(k); // drops expired entries
  }
  const e = current(key);
  if (e) e.fails += 1;
  else attempts.set(key, { fails: 1, since: Date.now() });
}

export function clearFailures(key: string): void {
  attempts.delete(key);
}
