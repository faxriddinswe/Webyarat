import { slugify, uniqueSlug } from "@/core/slug";
import { SYSTEM, classifyPrompt, splitPrompt, taxonomyPrompt } from "./prompts";
import {
  classifyOutSchema,
  splitOutSchema,
  taxonomyOutSchema,
  type AiItem,
  type Classification,
  type NewTopic,
  type TopicRef,
} from "./schemas";
import type { ZodType } from "zod";

/** Sends (system, prompt) to a model and returns raw JSON text. */
export type Generate = (system: string, prompt: string) => Promise<string>;

export class InvalidAiOutput extends Error {}

/** Parses + validates model JSON; discards invalid output and retries once. */
async function generateValid<T>(gen: Generate, prompt: string, schema: ZodType<T>): Promise<T> {
  for (let attempt = 0; attempt < 2; attempt++) {
    const raw = await gen(SYSTEM, prompt);
    try {
      const parsed = schema.safeParse(JSON.parse(raw));
      if (parsed.success) return parsed.data;
    } catch {
      /* invalid JSON → retry once */
    }
  }
  throw new InvalidAiOutput();
}

function cleanTopics(topics: NewTopic[], max: number, taken: Set<string> = new Set()): TopicRef[] {
  const seen = new Set<string>();
  const out: TopicRef[] = [];
  for (const t of topics) {
    const name = t.name.trim().replace(/\s+/g, " ");
    const key = name.toLowerCase();
    if (!name || seen.has(key)) continue;
    seen.add(key);
    out.push({
      slug: uniqueSlug(slugify(name, 50), taken),
      name,
      description: t.description.trim(),
    });
    if (out.length >= max) break;
  }
  return out;
}

export async function taxonomyOp(gen: Generate, items: AiItem[]): Promise<TopicRef[]> {
  const out = await generateValid(gen, taxonomyPrompt(items), taxonomyOutSchema);
  return cleanTopics(out.topics, 12);
}

export async function splitOp(
  gen: Generate,
  topic: TopicRef,
  items: AiItem[],
): Promise<TopicRef[]> {
  const out = await generateValid(gen, splitPrompt(topic, items), splitOutSchema);
  return cleanTopics(out.topics, 3, new Set([topic.slug]));
}

export async function classifyOp(
  gen: Generate,
  items: AiItem[],
  topics: TopicRef[],
): Promise<Classification[]> {
  const out = await generateValid(gen, classifyPrompt(items, topics), classifyOutSchema);
  const allowed = new Set(topics.map((t) => t.slug));
  const ids = new Set(items.map((i) => i.id));
  const byId = new Map<number, Classification>();
  for (const r of out.results) {
    if (!ids.has(r.id) || byId.has(r.id)) continue;
    const valid = [...new Set(r.topics.filter((s) => allowed.has(s)))].slice(0, 3);
    byId.set(r.id, { id: r.id, kind: r.kind, topics: r.kind === "article" ? valid : [] });
  }
  // Posts the model skipped are treated as plain articles without topics.
  return items.map((i) => byId.get(i.id) ?? { id: i.id, kind: "article", topics: [] });
}
