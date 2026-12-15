import { taxonomyOp } from "@/ai/ops";
import { taxonomyReqSchema } from "@/ai/schemas";
import { handleAi } from "@/server/ai-handler";

export async function POST(req: Request) {
  return handleAi(req, taxonomyReqSchema, async (gen, b) => ({
    topics: await taxonomyOp(gen, b.items),
  }));
}
