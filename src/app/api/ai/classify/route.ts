import { classifyOp } from "@/ai/ops";
import { classifyReqSchema } from "@/ai/schemas";
import { handleAi } from "@/server/ai-handler";

export async function POST(req: Request) {
  return handleAi(req, classifyReqSchema, async (gen, b) => ({
    results: await classifyOp(gen, b.items, b.topics),
  }));
}
