interface RateLimitEntry { readonly count: number; readonly resetAt: number; }

const entries = new Map<string, RateLimitEntry>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS = 3;

/** MVP-only limiter. Replace with a shared edge/store limiter before multi-instance production deployment. */
export function allowCoachRequest(key: string, now = Date.now()): boolean {
  const existing = entries.get(key);
  if (!existing || existing.resetAt <= now) {
    entries.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  if (existing.count >= MAX_REQUESTS) return false;
  entries.set(key, { count: existing.count + 1, resetAt: existing.resetAt });
  return true;
}
