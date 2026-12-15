import { z } from "zod";

export const MAX_EXCERPT = 300;
export const MAX_BATCH = 50;
export const MAX_TAXONOMY_SAMPLE = 150;

export const aiItemSchema = z.object({
  id: z.number().int(),
  title: z.string().max(300),
  excerpt: z.string().max(MAX_EXCERPT),
});
export type AiItem = z.infer<typeof aiItemSchema>;

export const topicRefSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  name: z.string().min(1).max(60),
  description: z.string().max(200).optional(),
});
export type TopicRef = z.infer<typeof topicRefSchema>;

export const taxonomyReqSchema = z.object({
  items: z.array(aiItemSchema).min(1).max(MAX_TAXONOMY_SAMPLE),
});
export const classifyReqSchema = z.object({
  items: z.array(aiItemSchema).min(1).max(MAX_BATCH),
  topics: z.array(topicRefSchema).min(1).max(30),
});
export const splitReqSchema = z.object({
  topic: topicRefSchema,
  items: z.array(aiItemSchema).min(1).max(MAX_BATCH),
});

/** Model output formats (validated strictly; anything else is discarded). */
export const taxonomyOutSchema = z.object({
  topics: z
    .array(z.object({ name: z.string().min(2).max(40), description: z.string().max(200) }))
    .min(3)
    .max(14),
});
export const splitOutSchema = z.object({
  topics: z
    .array(z.object({ name: z.string().min(2).max(40), description: z.string().max(200) }))
    .min(2)
    .max(3),
});
export const classifyOutSchema = z.object({
  results: z.array(
    z.object({
      id: z.number().int(),
      kind: z.enum(["article", "announcement", "ad"]),
      topics: z.array(z.string()).max(6),
    }),
  ),
});

export type Kind = "article" | "announcement" | "ad";
export interface Classification {
  id: number;
  kind: Kind;
  topics: string[];
}
export interface NewTopic {
  name: string;
  description: string;
}
