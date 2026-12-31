import { Redis } from "@upstash/redis";
import { env } from "./env";

const isConfigured = Boolean(env.upstashRedisRestUrl && env.upstashRedisRestToken);

export const redis: Redis | null = isConfigured
  ? new Redis({
      url: env.upstashRedisRestUrl,
      token: env.upstashRedisRestToken,
    })
  : null;

export const isRedisConfigured = isConfigured;

export async function cacheGet<T>(key: string): Promise<T | null> {
  if (!redis) return null;
  try {
    return await redis.get<T>(key);
  } catch (err) {
    console.warn(`[redis] GET failed for key "${key}":`, (err as Error).message);
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttlSeconds = 60): Promise<void> {
  if (!redis) return;
  try {
    await redis.set(key, value, { ex: ttlSeconds });
  } catch (err) {
    console.warn(`[redis] SET failed for key "${key}":`, (err as Error).message);
  }
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (!redis || keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch (err) {
    console.warn(`[redis] DEL failed for keys "${keys.join(", ")}":`, (err as Error).message);
  }
}
