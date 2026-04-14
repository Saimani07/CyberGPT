// lib/utils/rate-limit.ts
// Simple in-memory rate limiter for API route protection
// For production: replace with Upstash Redis rate limiter

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Clean up expired entries every 5 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetAt < now) {
        store.delete(key);
      }
    }
  }, 5 * 60 * 1000);
}

export interface RateLimitConfig {
  /** Max requests per window */
  limit: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  resetAt: number;
  limit: number;
}

/**
 * Check and increment rate limit for an identifier (e.g. user ID or IP).
 * Returns whether the request is allowed.
 */
export function rateLimit(
  identifier: string,
  config: RateLimitConfig = { limit: 20, windowMs: 60 * 1000 }
): RateLimitResult {
  const now = Date.now();
  const key = `rl:${identifier}`;

  let entry = store.get(key);

  // Reset if window expired
  if (!entry || entry.resetAt < now) {
    entry = {
      count: 0,
      resetAt: now + config.windowMs,
    };
    store.set(key, entry);
  }

  entry.count++;

  const remaining = Math.max(0, config.limit - entry.count);
  const success = entry.count <= config.limit;

  return {
    success,
    remaining,
    resetAt: entry.resetAt,
    limit: config.limit,
  };
}

// ── Per-route configs ──────────────────────────────────────────────────────────

export const RATE_LIMITS = {
  /** Chat streaming: 20 req/min per user */
  chat: { limit: 20, windowMs: 60 * 1000 },
  /** Auth: 10 req/15 min per IP */
  auth: { limit: 10, windowMs: 15 * 60 * 1000 },
  /** General API: 60 req/min per user */
  api: { limit: 60, windowMs: 60 * 1000 },
} as const;
