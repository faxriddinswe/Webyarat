import { describe, expect, it } from "vitest";
import { classifyOp, InvalidAiOutput, taxonomyOp, type Generate } from "./ops";
import { applyAi, newSession, runAi } from "./orchestrate";
import { AiError, createProxyProvider, type AiProvider } from "./providers";
import type { Post } from "@/core/types";
import { checkLimits, MemoryStore, tashkentDay } from "@/server/ratelimit";
import { handleAi } from "@/server/ai-handler";
import { classifyReqSchema } from "./schemas";

const topics = [
  { slug: "a", name: "Alfa mavzu" },
  { slug: "b", name: "Beta mavzu" },
];
const items = [1, 2, 3].map((id) => ({ id, title: `T${id}`, excerpt: "matn" }));

describe("ops: validation and retry", () => {
  it("retries once on invalid JSON and then succeeds", async () => {
    let n = 0;
    const gen: Generate = async () =>
      ++n === 1
        ? "not json"
        : JSON.stringify({
            topics: [1, 2, 3].map((i) => ({ name: `Mavzu ${i} nomi`, description: "d" })),
          });
    const out = await taxonomyOp(gen, items);
    expect(n).toBe(2);
    expect(out.map((t) => t.slug)).toEqual(["mavzu-1-nomi", "mavzu-2-nomi", "mavzu-3-nomi"]);
  });
  it("throws after two invalid outputs", async () => {
    await expect(taxonomyOp(async () => '{"nope":1}', items)).rejects.toBeInstanceOf(
      InvalidAiOutput,
    );
  });
  it("rejects unknown topics, caps at 3, fills missing ids", async () => {
    const gen: Generate = async () =>
      JSON.stringify({
        results: [
          { id: 1, kind: "article", topics: ["a", "zzz", "b", "a"] },
          { id: 2, kind: "ad", topics: ["a"] },
          { id: 99, kind: "article", topics: ["a"] },
        ],
      });
    const r = await classifyOp(gen, items, topics);
    expect(r).toEqual([
      { id: 1, kind: "article", topics: ["a", "b"] },
      { id: 2, kind: "ad", topics: [] },
      { id: 3, kind: "article", topics: [] },
    ]);
  });
});

function mkPosts(n: number): Post[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    ts: 0,
    title: `Sarlavha ${i + 1}`,
    bodyMd: "",
    plainText: `Sarlavha ${i + 1} matn matn`,
    excerpt: "",
    minutes: 1,
    forwarded: false,
    excluded: null,
    topics: [],
  }));
}

function fakeProvider(over: Partial<AiProvider> = {}): AiProvider {
  return {
    kind: "server",
    taxonomy: async () => [
      { slug: "big", name: "Katta mavzu" },
      { slug: "small", name: "Kichik mavzu" },
    ],
    // posts 1..24 → big, others → small; every 10th is an ad
    classify: async (batch, tp) =>
      batch.map((i) => ({
        id: i.id,
        kind: i.id % 10 === 0 ? "ad" : "article",
        topics:
          i.id % 10 === 0
            ? []
            : tp.length === 2 && tp[0]!.slug === "big"
              ? [i.id <= 24 ? "big" : "small"]
              : [tp[i.id % tp.length]!.slug],
      })),
    split: async () => [
      { slug: "x", name: "Birinchi qism" },
      { slug: "y", name: "Ikkinchi qism" },
    ],
    ...over,
  };
}

describe("runAi", () => {
  const base = { batchSize: 10, maxShare: 0.25 };
  it("classifies, excludes ads, and splits an oversized topic", async () => {
    const posts = mkPosts(40);
    const session = newSession();
    const progress: number[] = [];
    await runAi({
      ...base,
      posts,
      provider: fakeProvider(),
      session,
      onProgress: (p) => progress.push(p.done),
    });
    const out = applyAi(posts, session);
    expect(out.filter((p) => p.excluded === "ai-ad").length).toBe(4);
    const kept = out.filter((p) => !p.excluded);
    const share = (slug: string) =>
      kept.filter((p) => p.topics.includes(slug)).length / kept.length;
    expect(session.topics!.some((t) => t.slug === "big")).toBe(false);
    expect(Math.max(...session.topics!.map((t) => share(t.slug)))).toBeLessThanOrEqual(0.6);
    expect(progress.at(-1)).toBeGreaterThanOrEqual(4);
  });
  it("surfaces quota errors and resumes with another provider without redoing batches", async () => {
    const posts = mkPosts(40);
    const session = newSession();
    let calls = 0;
    const quota = fakeProvider({
      classify: async (batch) => {
        if (++calls > 2) throw new AiError("quota");
        return batch.map((i) => ({ id: i.id, kind: "article" as const, topics: ["small"] }));
      },
    });
    await expect(runAi({ ...base, posts, provider: quota, session })).rejects.toMatchObject({
      code: "quota",
    });
    expect(session.classified.size).toBe(20);
    let seen = 0;
    const own = fakeProvider({
      kind: "own-key",
      classify: async (b) => {
        seen += b.length;
        return b.map((i) => ({ id: i.id, kind: "article" as const, topics: ["small"] }));
      },
    });
    await runAi({ ...base, posts, provider: own, session, maxShare: 1 });
    expect(seen).toBe(20);
    expect(session.classified.size).toBe(40);
  });
  it("retries transient errors with backoff", async () => {
    let n = 0;
    const flaky = fakeProvider({
      taxonomy: async () => {
        if (++n < 3) throw new AiError("network");
        return [{ slug: "a", name: "Alfa" }];
      },
    });
    const waits: number[] = [];
    await runAi({
      ...base,
      posts: mkPosts(5),
      provider: flaky,
      session: newSession(),
      maxShare: 1,
      sleep: async (ms) => void waits.push(ms),
    });
    expect(waits).toEqual([1500, 3000]);
  });
  it("skips invalid batches instead of failing", async () => {
    const bad = fakeProvider({
      classify: async () => {
        throw new AiError("invalid");
      },
    });
    const s = newSession();
    await runAi({ ...base, posts: mkPosts(20), provider: bad, session: s, maxShare: 1 });
    expect(s.skippedBatches).toBe(2);
  });
});

describe("proxy provider", () => {
  it("maps 429 to a quota error", async () => {
    const p = createProxyProvider(async () => new Response("{}", { status: 429 }));
    await expect(p.taxonomy(items)).rejects.toMatchObject({ code: "quota" });
  });
});

describe("rate limits", () => {
  it("uses the Asia/Tashkent calendar day", () => {
    expect(tashkentDay(new Date("2026-12-15T18:59:00Z"))).toBe("2026-12-15");
    expect(tashkentDay(new Date("2026-12-15T19:00:00Z"))).toBe("2026-12-16");
  });
  it("enforces per-IP and global caps", async () => {
    const store = new MemoryStore();
    const now = new Date("2026-12-15T10:00:00Z");
    const lim = { perIp: 2, global: 3 };
    expect((await checkLimits(store, "1.1.1.1", lim, now)).ok).toBe(true);
    expect((await checkLimits(store, "1.1.1.1", lim, now)).ok).toBe(true);
    expect(await checkLimits(store, "1.1.1.1", lim, now)).toEqual({ ok: false, scope: "ip" });
    expect((await checkLimits(store, "2.2.2.2", lim, now)).ok).toBe(false);
  });
});

describe("route handler", () => {
  const body = JSON.stringify({ items, topics });
  const req = (b: string) =>
    new Request("http://x/api", {
      method: "POST",
      body: b,
      headers: { "x-forwarded-for": "9.9.9.9" },
    });
  const gen: Generate = async () =>
    JSON.stringify({ results: items.map((i) => ({ id: i.id, kind: "article", topics: ["a"] })) });
  const deps = { generate: gen, store: new MemoryStore(), env: { AI_CALLS_PER_IP_PER_DAY: "2" } };
  const run = (g: Generate, b: { items: typeof items; topics: typeof topics }) =>
    classifyOp(g, b.items, b.topics);

  it("validates input and enforces size limits", async () => {
    expect((await handleAi(req("nope"), classifyReqSchema, run, deps)).status).toBe(400);
    const big = JSON.stringify({
      items: Array.from({ length: 51 }, (_, i) => ({ id: i, title: "t", excerpt: "e" })),
      topics,
    });
    expect((await handleAi(req(big), classifyReqSchema, run, deps)).status).toBe(400);
    const long = JSON.stringify({
      items: [{ id: 1, title: "t", excerpt: "x".repeat(301) }],
      topics,
    });
    expect((await handleAi(req(long), classifyReqSchema, run, deps)).status).toBe(400);
  });
  it("returns 429 after the per-IP limit", async () => {
    const d = { ...deps, store: new MemoryStore() };
    expect((await handleAi(req(body), classifyReqSchema, run, d)).status).toBe(200);
    expect((await handleAi(req(body), classifyReqSchema, run, d)).status).toBe(200);
    const r = await handleAi(req(body), classifyReqSchema, run, d);
    expect(r.status).toBe(429);
    expect(await r.json()).toMatchObject({ code: "limit", scope: "ip" });
  });
});
