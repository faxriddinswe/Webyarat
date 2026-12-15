import { splitOp } from "@/ai/ops";
import { splitReqSchema } from "@/ai/schemas";
import { handleAi } from "@/server/ai-handler";

export async function POST(req: Request) {
  return handleAi(req, splitReqSchema, async (gen, b) => ({
    topics: await splitOp(gen, b.topic, b.items),
  }));
}
