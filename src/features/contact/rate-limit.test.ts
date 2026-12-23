import { describe, expect, it } from "vitest";
import { FixedWindowRateLimiter, getClientKey } from "@/features/contact/rate-limit";

describe("FixedWindowRateLimiter", () => {
  it("allows up to the configured limit and then rejects with retry timing", () => {
    let now = 1_000_000;
    const limiter = new FixedWindowRateLimiter({
      windowMs: 60_000,
      maxRequests: 3,
      now: () => now,
    });
    expect(limiter.consume("a")).toEqual({ allowed: true, retryAfterSeconds: 0, remaining: 2 });
    expect(limiter.consume("a")).toEqual({ allowed: true, retryAfterSeconds: 0, remaining: 1 });
    expect(limiter.consume("a")).toEqual({ allowed: true, retryAfterSeconds: 0, remaining: 0 });
    expect(limiter.consume("a")).toEqual({ allowed: false, retryAfterSeconds: 60, remaining: 0 });
    now += 30_000;
    expect(limiter.consume("a")).toEqual({ allowed: false, retryAfterSeconds: 30, remaining: 0 });
    now += 30_000;
    expect(limiter.consume("a")).toEqual({ allowed: true, retryAfterSeconds: 0, remaining: 2 });
  });

  it("tracks separate keys independently", () => {
    const limiter = new FixedWindowRateLimiter({
      windowMs: 1_000,
      maxRequests: 1,
      now: () => 0,
    });
    expect(limiter.consume("a").allowed).toBe(true);
    expect(limiter.consume("a").allowed).toBe(false);
    expect(limiter.consume("b").allowed).toBe(true);
  });

  it("never reports a retry delay below one second", () => {
    let now = 0;
    const limiter = new FixedWindowRateLimiter({
      windowMs: 500,
      maxRequests: 1,
      now: () => now,
    });
    limiter.consume("k");
    now = 490;
    const result = limiter.consume("k");
    expect(result.allowed).toBe(false);
    expect(result.retryAfterSeconds).toBe(1);
  });

  it("prunes expired buckets and evicts the oldest key at capacity", () => {
    let now = 0;
    const limiter = new FixedWindowRateLimiter({
      windowMs: 1_000,
      maxRequests: 1,
      now: () => now,
      maxKeys: 2,
    });
    expect(limiter.consume("a").allowed).toBe(true);
    expect(limiter.consume("b").allowed).toBe(true);
    // Admitting "c" at capacity evicts the oldest active bucket ("a").
    expect(limiter.consume("c").allowed).toBe(true);
    expect(limiter.consume("c").allowed).toBe(false);
    // "a" was evicted (and "b" was evicted while pruning for "c").
    expect(limiter.consume("a").allowed).toBe(true);
    now = 5_000;
    expect(limiter.consume("a").allowed).toBe(true);
    expect(limiter.consume("b").allowed).toBe(true);
    expect(limiter.consume("c").allowed).toBe(true);
  });
});

describe("getClientKey", () => {
  it("uses the first forwarded address", () => {
    const headers = new Headers({ "x-forwarded-for": " 203.0.113.9 , 10.0.0.1" });
    expect(getClientKey(headers)).toBe("203.0.113.9");
  });

  it("falls back to x-real-ip and then a stable placeholder", () => {
    expect(getClientKey(new Headers({ "x-real-ip": " 198.51.100.4 " }))).toBe("198.51.100.4");
    expect(getClientKey(new Headers())).toBe("unknown");
    expect(getClientKey(new Headers({ "x-forwarded-for": " , " }))).toBe("unknown");
  });
});
