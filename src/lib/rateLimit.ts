// src/lib/rateLimit.ts
//
// Minimal in-memory rate limiter to slow down brute-force attempts against
// /api/admin/login. Good enough for a single-instance deployment.
// NOTE: this resets on server restart and isn't shared across multiple
// server instances — if you deploy on a multi-instance / serverless
// platform (e.g. Vercel with multiple regions), swap this for a shared
// store like Redis (e.g. Upstash) for real protection at scale.

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 8;

export function checkRateLimit(key: string): { allowed: boolean; retryAfterSeconds?: number } {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true };
  }

  if (bucket.count >= MAX_ATTEMPTS) {
    return { allowed: false, retryAfterSeconds: Math.ceil((bucket.resetAt - now) / 1000) };
  }

  bucket.count += 1;
  return { allowed: true };
}

export function resetRateLimit(key: string) {
  buckets.delete(key);
}
