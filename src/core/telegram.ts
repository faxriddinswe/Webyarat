import { z } from "zod";
import { UserFacingError } from "./types";

const entitySchema = z.union([
  z.string(),
  z.object({ type: z.string(), text: z.string(), href: z.string().optional() }).loose(),
]);

const messageSchema = z
  .object({
    id: z.number(),
    type: z.string(),
    date: z.string().optional(),
    text: z.union([z.string(), z.array(entitySchema)]).optional(),
  })
  .loose();

const exportSchema = z.object({
  name: z.string().optional(),
  type: z.string(),
  messages: z.array(z.unknown()),
});

export type TgEntity = z.infer<typeof entitySchema>;
export interface TgMessage {
  id: number;
  date?: string;
  text: string | TgEntity[];
  forwarded: boolean;
}

export const NOT_TELEGRAM = "Bu fayl Telegram export fayliga oʻxshamaydi";
export const NOT_CHANNEL =
  "Bu export kanalniki emas. Telegram Desktop'da aynan kanalni eksport qiling.";
export const NO_POSTS = "Faylda matnli postlar topilmadi.";

export function parseExportJson(raw: string): { name: string; messages: TgMessage[] } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new UserFacingError(NOT_TELEGRAM);
  }
  const top = exportSchema.safeParse(data);
  if (!top.success) throw new UserFacingError(NOT_TELEGRAM);
  if (!top.data.type.includes("channel")) throw new UserFacingError(NOT_CHANNEL);

  const messages: TgMessage[] = [];
  for (const m of top.data.messages) {
    const r = messageSchema.safeParse(m);
    if (!r.success || r.data.type !== "message" || r.data.text === undefined) continue;
    const rec = r.data as Record<string, unknown>;
    messages.push({
      id: r.data.id,
      date: r.data.date,
      text: r.data.text,
      forwarded: rec.forwarded_from !== undefined || rec.forwarded_from_id !== undefined,
    });
  }
  return { name: top.data.name ?? "", messages };
}
