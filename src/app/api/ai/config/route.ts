import { connection } from "next/server";
import { getEnv } from "@/server/env";

/** Public, non-secret settings the browser needs (model name is read from env, never hard-coded). */
export async function GET() {
  await connection(); // read env per request, never at build time
  const env = getEnv();
  return Response.json({
    model: env.GEMINI_MODEL ?? null,
    serverAi: Boolean(env.GEMINI_API_KEY && env.GEMINI_MODEL),
    batchSize: Math.min(50, env.AI_BATCH_SIZE),
    maxShare: env.TOPIC_MAX_SHARE,
    minChars: env.MIN_POST_CHARS,
  });
}
