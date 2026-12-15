import type { ZodType } from "zod";
import { GeminiError, geminiGenerate } from "@/ai/gemini";
import { InvalidAiOutput, type Generate } from "@/ai/ops";
import { getEnv } from "./env";
import { checkLimits, makeStore, type CounterStore } from "./ratelimit";

const MAX_BODY_BYTES = 200_000;

export interface HandlerDeps {
  store?: CounterStore;
  generate?: Generate;
  env?: Record<string, string | undefined>;
}

function json(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return fwd || req.headers.get("x-real-ip") || "unknown";
}

/** Shared flow: size guard → zod validation → rate limit → run op with our key. Never logs post content. */
export async function handleAi<Req, Res>(
  req: Request,
  schema: ZodType<Req>,
  run: (gen: Generate, body: Req) => Promise<Res>,
  deps: HandlerDeps = {},
): Promise<Response> {
  const env = getEnv(deps.env);
  const len = Number(req.headers.get("content-length") ?? "0");
  if (len > MAX_BODY_BYTES) return json({ code: "too_large" }, 413);

  let raw: unknown;
  try {
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return json({ code: "too_large" }, 413);
    raw = JSON.parse(text);
  } catch {
    return json({ code: "bad_request" }, 400);
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return json({ code: "bad_request" }, 400);

  const apiKey = env.GEMINI_API_KEY;
  const model = env.GEMINI_MODEL;
  if (!deps.generate && (!apiKey || !model)) return json({ code: "not_configured" }, 503);

  try {
    const limit = await checkLimits(deps.store ?? makeStore(env), clientIp(req), {
      perIp: env.AI_CALLS_PER_IP_PER_DAY,
      global: env.AI_GLOBAL_CALLS_PER_DAY,
    });
    if (!limit.ok) return json({ code: "limit", scope: limit.scope }, 429);
  } catch {
    return json({ code: "server_error" }, 500);
  }

  const generate: Generate =
    deps.generate ??
    ((system, prompt) => geminiGenerate({ apiKey: apiKey!, model: model!, system, prompt }));
  try {
    return json(await run(generate, parsed.data));
  } catch (err) {
    if (err instanceof GeminiError && err.code === "quota")
      return json({ code: "gemini_quota" }, 429);
    if (err instanceof InvalidAiOutput) return json({ code: "invalid_output" }, 502);
    if (err instanceof GeminiError) return json({ code: "upstream" }, 502);
    return json({ code: "server_error" }, 500);
  }
}
