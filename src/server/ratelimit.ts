import { Redis } from "@upstash/redis";

export interface CounterStore {
  /** Atomically increments and returns the new value; the key expires after ttlSeconds. */
  incr(key: string, ttlSeconds: number): Promise<number>;
}

export class MemoryStore implements CounterStore {
  private data = new Map<string, number>();
  async incr(key: string): Promise<number> {
    const v = (this.data.get(key) ?? 0) + 1;
    this.data.set(key, v);
    return v;
  }
}

export class UpstashStore implements CounterStore {
  constructor(private redis: Redis) {}
  async incr(key: string, ttlSeconds: number): Promise<number> {
    const v = await this.redis.incr(key);
    if (v === 1) await this.redis.expire(key, ttlSeconds);
    return v;
  }
}

/** Calendar day in Asia/Tashkent (resets at local midnight), e.g. "2026-12-15". */
export function tashkentDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tashkent",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

async function hashIp(ip: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  return Array.from(new Uint8Array(buf).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
}

export type LimitResult = { ok: true } | { ok: false; scope: "ip" | "global" };

export async function checkLimits(
  store: CounterStore,
  ip: string,
  limits: { perIp: number; global: number },
  now: Date = new Date(),
): Promise<LimitResult> {
  const day = tashkentDay(now);
  const ttl = 60 * 60 * 48;
  const globalCount = await store.incr(`ai:global:${day}`, ttl);
  if (globalCount > limits.global) return { ok: false, scope: "global" };
  const ipCount = await store.incr(`ai:ip:${day}:${await hashIp(ip)}`, ttl);
  if (ipCount > limits.perIp) return { ok: false, scope: "ip" };
  return { ok: true };
}

let memory: MemoryStore | null = null;

export function makeStore(env: {
  UPSTASH_REDIS_REST_URL?: string;
  UPSTASH_REDIS_REST_TOKEN?: string;
}): CounterStore {
  if (env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN) {
    return new UpstashStore(
      new Redis({ url: env.UPSTASH_REDIS_REST_URL, token: env.UPSTASH_REDIS_REST_TOKEN }),
    );
  }
  // Dev fallback only: per-instance counters. Configure Upstash in production.
  memory ??= new MemoryStore();
  return memory;
}
