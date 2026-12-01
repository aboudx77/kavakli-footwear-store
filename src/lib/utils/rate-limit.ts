interface RateLimitBucket {
  timestamps: number[];
}

export interface RateLimitConfig {
  readonly limit: number;
  readonly windowMs: number;
}

export interface RateLimitResult {
  readonly allowed: boolean;
  readonly remaining: number;
  readonly resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __kavakliRateLimiter?: Map<string, RateLimitBucket>;
};

function getBuckets(): Map<string, RateLimitBucket> {
  if (!globalForRateLimit.__kavakliRateLimiter) {
    globalForRateLimit.__kavakliRateLimiter = new Map();
  }
  return globalForRateLimit.__kavakliRateLimiter;
}

export function resetRateLimits(): void {
  getBuckets().clear();
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  return realIp || '127.0.0.1';
}

/**
 * Sliding-window in-memory rate limiter safe across dev HMR reloads.
 */
export function checkRateLimit(
  key: string,
  config: RateLimitConfig
): RateLimitResult {
  const now = Date.now();
  const cutoff = now - config.windowMs;
  const buckets = getBuckets();

  // Opportunistic cleanup to keep bucket growth bounded
  if (buckets.size > 1000) {
    for (const [bucketKey, bucket] of buckets.entries()) {
      const fresh = bucket.timestamps.filter((ts) => ts > cutoff);
      if (fresh.length === 0) {
        buckets.delete(bucketKey);
      } else {
        bucket.timestamps = fresh;
      }
    }
  }

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

  if (bucket.timestamps.length >= config.limit) {
    const oldest = bucket.timestamps[0] ?? now;
    buckets.set(key, bucket);
    return {
      allowed: false,
      remaining: 0,
      resetAt: oldest + config.windowMs,
    };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  return {
    allowed: true,
    remaining: Math.max(0, config.limit - bucket.timestamps.length),
    resetAt: now + config.windowMs,
  };
}

export function getRetryAfterSeconds(resetAt: number): number {
  return Math.max(1, Math.ceil((resetAt - Date.now()) / 1000));
}
