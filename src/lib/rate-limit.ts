import "server-only";

export interface RateLimitConfig {
  readonly maxRequests: number;
  readonly windowMs: number;
  readonly maxTrackedKeys?: number;
  readonly now?: () => number;
}

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

export interface RateLimiter {
  check: (key: string) => RateLimitResult;
  reset: () => void;
}

const DEFAULT_MAX_TRACKED_KEYS = 2_000;
const MAX_KEY_LENGTH = 64;

export function createRateLimiter(config: RateLimitConfig): RateLimiter {
  const {
    maxRequests,
    windowMs,
    maxTrackedKeys = DEFAULT_MAX_TRACKED_KEYS,
    now = (): number => Date.now(),
  } = config;

  const buckets = new Map<string, number[]>();

  const pruneStaleEntries = (currentTime: number): void => {
    const windowStart = currentTime - windowMs;
    for (const [key, timestamps] of buckets.entries()) {
      const recent = timestamps.filter((ts) => ts > windowStart);
      if (recent.length === 0) {
        buckets.delete(key);
      } else if (recent.length !== timestamps.length) {
        buckets.set(key, recent);
      }
    }
  };

  const check = (rawKey: string): RateLimitResult => {
    const key = rawKey.trim().slice(0, MAX_KEY_LENGTH) || "anonymous";
    const currentTime = now();
    const windowStart = currentTime - windowMs;

    if (buckets.size >= maxTrackedKeys && !buckets.has(key)) {
      pruneStaleEntries(currentTime);
      if (buckets.size >= maxTrackedKeys) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) {
          buckets.delete(oldestKey);
        }
      }
    }

    const existing = buckets.get(key) ?? [];
    const recent = existing.filter((ts) => ts > windowStart);

    if (recent.length >= maxRequests) {
      const oldestInWindow = recent[0] ?? currentTime;
      const retryAfterMs = Math.max(
        1_000,
        oldestInWindow + windowMs - currentTime,
      );
      buckets.set(key, recent);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.ceil(retryAfterMs / 1_000),
      };
    }

    recent.push(currentTime);
    buckets.set(key, recent);

    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  };

  const reset = (): void => {
    buckets.clear();
  };

  return { check, reset };
}

function normalizeIpCandidate(rawValue: string | null): string | null {
  return rawValue?.trim().slice(0, MAX_KEY_LENGTH) || null;
}

/**
 * Prefers the single-IP headers set by Vercel over spoofable leftmost
 * `x-forwarded-for` values. Falls back to the rightmost proxy-appended entry.
 * `cf-connecting-ip` is ignored: without Cloudflare in front, clients can set it.
 */
export function extractClientKey(headers: Headers): string {
  const rightmostForwardedIp = headers
    .get("x-forwarded-for")
    ?.split(",")
    .findLast((part) => part.trim().length > 0);

  return (
    normalizeIpCandidate(headers.get("x-vercel-forwarded-for")) ??
    normalizeIpCandidate(headers.get("x-real-ip")) ??
    normalizeIpCandidate(rightmostForwardedIp ?? null) ??
    "anonymous"
  );
}
