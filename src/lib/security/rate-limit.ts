import type { NextRequest } from 'next/server';
import { AppError } from '@/lib/api/errors';

export class RateLimitedError extends AppError {
  readonly retryAfterSeconds: number;

  constructor(retryAfterSeconds: number, message = 'Too many requests. Please slow down.') {
    super('RATE_LIMITED', message, 429);
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

interface BucketEntry {
  timestamps: number[];
}

const stores = new Map<string, Map<string, BucketEntry>>();

/**
 * Lightweight sliding-window rate limiter per process.
 * For multi-region/serverless production scale on Vercel, pair with Vercel WAF or Upstash Redis.
 */
export function checkRateLimit(params: {
  namespace: string;
  key: string;
  limit: number;
  windowMs: number;
}): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
  const { namespace, key, limit, windowMs } = params;
  const now = Date.now();
  const cutoff = now - windowMs;

  let nsMap = stores.get(namespace);
  if (!nsMap) {
    nsMap = new Map();
    stores.set(namespace, nsMap);
  }

  const entry = nsMap.get(key) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > cutoff);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    nsMap.set(key, entry);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  entry.timestamps.push(now);
  nsMap.set(key, entry);
  return {
    allowed: true,
    remaining: Math.max(0, limit - entry.timestamps.length),
    retryAfterSeconds: 0,
  };
}

export function getClientIpKey(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return request.headers.get('x-real-ip') ?? 'unknown-ip';
}

export function enforceRateLimit(params: {
  namespace: string;
  key: string;
  limit: number;
  windowMs: number;
}): void {
  const res = checkRateLimit(params);
  if (!res.allowed) {
    throw new RateLimitedError(res.retryAfterSeconds);
  }
}

export function clearRateLimitStoresForTest(): void {
  stores.clear();
}
