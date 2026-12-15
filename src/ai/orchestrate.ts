import { slugify, uniqueSlug } from "@/core/slug";
import type { Post } from "@/core/types";
import { AiError, type AiProvider } from "./providers";
import type { AiItem, Classification, TopicRef } from "./schemas";

export interface AiSession {
  topics: TopicRef[] | null;
  classified: Map<number, Classification>;
  balanced: boolean;
  skippedBatches: number;
}

export const newSession = (): AiSession => ({
  topics: null,
  classified: new Map(),
  balanced: false,
  skippedBatches: 0,
});

export interface AiProgress {
  done: number;
  total: number;
}

export interface AiRunOptions {
  posts: Post[];
  provider: AiProvider;
  session: AiSession;
  batchSize: number;
  maxShare: number;
  signal?: AbortSignal;
  onProgress?: (p: AiProgress) => void;
  onTopics?: (t: TopicRef[]) => void;
  sleep?: (ms: number) => Promise<void>;
}

export function toAiItem(p: Post): AiItem {
  const body = p.plainText.replace(/\s+/g, " ").trim();
  const afterTitle = body.startsWith(p.title) ? body.slice(p.title.length).trim() : body;
  return { id: p.id, title: p.title.slice(0, 300), excerpt: (afterTitle || body).slice(0, 300) };
}

function sample<T>(arr: T[], n: number): T[] {
  if (arr.length <= n) return arr;
  return Array.from({ length: n }, (_, i) => arr[Math.floor((i * arr.length) / n)]!);
}

function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

const defaultSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function withRetry<T>(fn: () => Promise<T>, opts: AiRunOptions): Promise<T> {
  const sleep = opts.sleep ?? defaultSleep;
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (opts.signal?.aborted) throw new AiError("aborted");
      if (e instanceof AiError && e.retryable && attempt < 3) {
        await sleep(1500 * 2 ** attempt);
        continue;
      }
      throw e;
    }
  }
}

/**
 * Taxonomy → classification in batches → balance rule. Resumable via `session`
 * (e.g. after switching to the user's own key when the shared quota ran out).
 */
export async function runAi(opts: AiRunOptions): Promise<AiSession> {
  const { posts, provider, session, batchSize, signal } = opts;
  const candidates = posts.filter((p) => !p.excluded);
  const items = candidates.map(toAiItem);
  const progress = (done: number, total: number) => opts.onProgress?.({ done, total });

  if (!session.topics) {
    session.topics = await withRetry(() => provider.taxonomy(sample(items, 150), signal), opts);
  }
  opts.onTopics?.(session.topics);

  const todo = chunk(
    items.filter((i) => !session.classified.has(i.id)),
    batchSize,
  );
  const alreadyDone = Math.ceil((items.length - todo.flat().length) / batchSize);
  let total = alreadyDone + todo.length;
  progress(alreadyDone, total);
  let done = alreadyDone;
  for (const batch of todo) {
    try {
      const res = await withRetry(() => provider.classify(batch, session.topics!, signal), opts);
      for (const r of res) session.classified.set(r.id, r);
    } catch (e) {
      if (e instanceof AiError && e.code === "invalid") {
        for (const i of batch)
          session.classified.set(i.id, { id: i.id, kind: "article", topics: [] });
        session.skippedBatches++;
      } else throw e;
    }
    progress(++done, total);
  }

  if (!session.balanced) {
    try {
      total = await balance(opts, total, done, progress);
    } catch (e) {
      if (e instanceof AiError && e.code === "aborted") throw e;
      /* balancing is best-effort: keep the unbalanced result */
    }
    session.balanced = true;
  }
  return session;
}

async function balance(
  opts: AiRunOptions,
  total: number,
  done: number,
  progress: (d: number, t: number) => void,
): Promise<number> {
  const { session, provider, signal, batchSize } = opts;
  const byId = new Map(opts.posts.map((p) => [p.id, p]));
  const articles = [...session.classified.values()].filter((c) => c.kind === "article");
  if (articles.length < 20) return total;

  const counts = new Map<string, number>();
  for (const a of articles) for (const t of a.topics) counts.set(t, (counts.get(t) ?? 0) + 1);
  const oversized = [...counts.entries()]
    .filter(([, n]) => n / articles.length > opts.maxShare)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([slug]) => slug);

  for (const slug of oversized) {
    const topic = session.topics!.find((t) => t.slug === slug);
    if (!topic) continue;
    const members = articles
      .filter((a) => a.topics.includes(slug))
      .map((a) => byId.get(a.id)!)
      .filter(Boolean);
    const memberItems = members.map(toAiItem);
    const batches = chunk(memberItems, batchSize);
    total += 1 + batches.length;
    progress(done, total);

    const sub = await withRetry(() => provider.split(topic, sample(memberItems, 50), signal), opts);
    progress(++done, total);
    const taken = new Set(session.topics!.map((t) => t.slug));
    const subs = sub.map((s) => ({ ...s, slug: uniqueSlug(slugify(s.name, 50), taken) }));

    const reassigned = new Map<number, string[]>();
    for (const batch of batches) {
      const res = await withRetry(() => provider.classify(batch, subs, signal), opts);
      for (const r of res) if (r.topics.length) reassigned.set(r.id, r.topics);
      progress(++done, total);
    }
    for (const a of articles) {
      if (!a.topics.includes(slug)) continue;
      const next = reassigned.get(a.id);
      a.topics = [...new Set([...a.topics.filter((t) => t !== slug), ...(next ?? [])])].slice(0, 3);
    }
    session.topics = [...session.topics!.filter((t) => t.slug !== slug), ...subs];
    opts.onTopics?.(session.topics);
  }
  return total;
}

/** Applies AI results to posts: ads/announcements are excluded, topics are set. */
export function applyAi(posts: Post[], session: AiSession): Post[] {
  const valid = new Set((session.topics ?? []).map((t) => t.slug));
  return posts.map((p) => {
    const c = session.classified.get(p.id);
    if (!c || p.excluded) return p;
    if (c.kind === "ad") return { ...p, excluded: "ai-ad" };
    if (c.kind === "announcement") return { ...p, excluded: "ai-announcement" };
    return { ...p, topics: c.topics.filter((t) => valid.has(t)) };
  });
}
