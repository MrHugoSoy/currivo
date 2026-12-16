import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

let redis: Redis | null = null;
try {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL,
      token: process.env.UPSTASH_REDIS_REST_TOKEN,
    });
  }
} catch { /* no-op */ }

function makeLimiter(
  prefix: string,
  requests: number,
  window: Parameters<typeof Ratelimit.slidingWindow>[1] = "1 h",
): Ratelimit | null {
  if (!redis) return null;
  return new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(requests, window),
    analytics: true,
    prefix,
  });
}

export const generateLimiter     = makeLimiter("resumika:generate", 5);
// Anonymous users can get a fresh user id by clearing storage, so their free
// CV is also capped per IP per day.
export const anonGenerateLimiter = makeLimiter("resumika:generate-anon", 3, "24 h");
export const trackLimiter        = makeLimiter("resumika:track", 120);
export const coverLetterLimiter  = makeLimiter("resumika:cover-letter", 5);
export const checkoutLimiter     = makeLimiter("resumika:checkout", 10);
export const welcomeEmailLimiter = makeLimiter("resumika:welcome-email", 10);
export const giftRedeemLimiter   = makeLimiter("resumika:gift-redeem", 10);

export function getIP(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : "anonymous";
}

export async function isRateLimited(
  limiter: Ratelimit | null,
  ip: string,
): Promise<{ blocked: boolean; limit: number; remaining: number }> {
  if (!limiter) return { blocked: false, limit: 0, remaining: 0 };
  try {
    const { success, limit, remaining } = await limiter.limit(ip);
    return { blocked: !success, limit, remaining };
  } catch {
    return { blocked: false, limit: 0, remaining: 0 };
  }
}
