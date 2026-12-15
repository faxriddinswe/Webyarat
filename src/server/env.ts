import { z } from "zod";

const num = (def: number) => z.coerce.number().positive().default(def);

const schema = z.object({
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().optional(),
  UPSTASH_REDIS_REST_URL: z.string().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  AI_CALLS_PER_IP_PER_DAY: num(80),
  AI_GLOBAL_CALLS_PER_DAY: num(1200),
  AI_BATCH_SIZE: num(50),
  MIN_POST_CHARS: num(50),
  TOPIC_MAX_SHARE: z.coerce.number().min(0.05).max(1).default(0.25),
});

export type ServerEnv = z.infer<typeof schema>;

export function getEnv(source: Record<string, string | undefined> = process.env): ServerEnv {
  return schema.parse(source);
}
