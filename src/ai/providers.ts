import { GeminiError, geminiGenerate } from "./gemini";
import { classifyOp, InvalidAiOutput, splitOp, taxonomyOp, type Generate } from "./ops";
import type { AiItem, Classification, TopicRef } from "./schemas";

export type AiErrorCode = "quota" | "auth" | "unavailable" | "invalid" | "network" | "aborted";

export class AiError extends Error {
  constructor(
    public readonly code: AiErrorCode,
    public readonly source: "server" | "own-key" = "server",
  ) {
    super(`ai:${code}`);
  }
  get retryable(): boolean {
    return this.code === "network" || this.code === "unavailable";
  }
}

export interface AiProvider {
  readonly kind: "server" | "own-key";
  taxonomy(items: AiItem[], signal?: AbortSignal): Promise<TopicRef[]>;
  classify(items: AiItem[], topics: TopicRef[], signal?: AbortSignal): Promise<Classification[]>;
  split(topic: TopicRef, items: AiItem[], signal?: AbortSignal): Promise<TopicRef[]>;
}

/** Default: our Next.js routes call Gemini with the server key (rate limited). */
export function createProxyProvider(fetchImpl: typeof fetch = fetch): AiProvider {
  async function call<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
    let res: Response;
    try {
      res = await fetchImpl(`/api/ai/${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
        signal,
      });
    } catch {
      if (signal?.aborted) throw new AiError("aborted");
      throw new AiError("network");
    }
    if (res.ok) return (await res.json()) as T;
    if (res.status === 429 || res.status === 503) throw new AiError("quota");
    const code = ((await res.json().catch(() => ({}))) as { code?: string }).code;
    if (code === "invalid_output") throw new AiError("invalid");
    throw new AiError(res.status >= 500 ? "unavailable" : "invalid");
  }
  return {
    kind: "server",
    taxonomy: async (items, s) =>
      (await call<{ topics: TopicRef[] }>("taxonomy", { items }, s)).topics,
    classify: async (items, topics, s) =>
      (await call<{ results: Classification[] }>("classify", { items, topics }, s)).results,
    split: async (topic, items, s) =>
      (await call<{ topics: TopicRef[] }>("split-topic", { topic, items }, s)).topics,
  };
}

/** Fallback: the user's own free Gemini key, used straight from the browser (never sent to our server). */
export function createDirectProvider(
  apiKey: string,
  model: string,
  fetchImpl: typeof fetch = fetch,
): AiProvider {
  const gen =
    (signal?: AbortSignal): Generate =>
    (system, prompt) =>
      geminiGenerate({ apiKey, model, system, prompt, signal, fetchImpl });

  async function wrap<T>(fn: () => Promise<T>, signal?: AbortSignal): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      if (signal?.aborted) throw new AiError("aborted", "own-key");
      if (e instanceof InvalidAiOutput) throw new AiError("invalid", "own-key");
      if (e instanceof GeminiError) {
        if (e.code === "quota") throw new AiError("quota", "own-key");
        if (e.code === "auth" || e.code === "bad-request") throw new AiError("auth", "own-key");
        throw new AiError(e.status === 0 ? "network" : "unavailable", "own-key");
      }
      throw e;
    }
  }
  return {
    kind: "own-key",
    taxonomy: (items, s) => wrap(() => taxonomyOp(gen(s), items), s),
    classify: (items, topics, s) => wrap(() => classifyOp(gen(s), items, topics), s),
    split: (topic, items, s) => wrap(() => splitOp(gen(s), topic, items), s),
  };
}
