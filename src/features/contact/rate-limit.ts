export interface RateLimitResult {
  allowed: boolean;
  /** Seconds until the caller may try again (0 when allowed). */
  retryAfterSeconds: number;
  remaining: number;
}

/**
 * Small fixed-window rate limiter used by the contact API to slow down abuse.
 * It is deterministic (clock injectable) and self-pruning, which keeps it easy
 * to unit test. In a multi-instance deployment this limits per instance only.
 */
export class FixedWindowRateLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly now: () => number;
  private readonly maxKeys: number;

  constructor(options: { windowMs: number; maxRequests: number; now?: () => number; maxKeys?: number }) {
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
    this.now = options.now ?? Date.now;
    this.maxKeys = options.maxKeys ?? 5000;
  }

  consume(key: string): RateLimitResult {
    const now = this.now();
    this.prune(now);
    const bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      this.buckets.set(key, { count: 1, resetAt: now + this.windowMs });
      return { allowed: true, retryAfterSeconds: 0, remaining: this.maxRequests - 1 };
    }
    if (bucket.count >= this.maxRequests) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
        remaining: 0,
      };
    }
    bucket.count += 1;
    return { allowed: true, retryAfterSeconds: 0, remaining: this.maxRequests - bucket.count };
  }

  private prune(now: number): void {
    if (this.buckets.size < this.maxKeys) {
      for (const [key, bucket] of this.buckets) {
        if (bucket.resetAt <= now) this.buckets.delete(key);
      }
      return;
    }
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) this.buckets.delete(key);
    }
    // Still at capacity with active buckets: drop the oldest entry so memory is bounded.
    if (this.buckets.size >= this.maxKeys) {
      const oldestKey = this.buckets.keys().next().value;
      if (oldestKey !== undefined) this.buckets.delete(oldestKey);
    }
  }
}

/** Extracts a best-effort client identifier from proxy headers. */
export function getClientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}
