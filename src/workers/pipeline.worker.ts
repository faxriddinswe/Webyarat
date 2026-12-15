/// <reference lib="webworker" />
import { runPipeline, type Progress } from "@/core/pipeline";
import { UserFacingError, type PipelineResult } from "@/core/types";

export type WorkerIn = { type: "run"; file: File };
export type WorkerOut =
  | { type: "progress"; progress: Progress }
  | { type: "done"; result: PipelineResult }
  | { type: "error"; message: string };

const post = (m: WorkerOut) => self.postMessage(m);

self.onmessage = async (e: MessageEvent<WorkerIn>) => {
  try {
    post({ type: "progress", progress: { stage: "read", done: 0, total: 1 } });
    const raw = await e.data.file.text();
    const result = runPipeline(raw, undefined, (progress) => post({ type: "progress", progress }));
    post({ type: "done", result });
  } catch (err) {
    const message =
      err instanceof UserFacingError ? err.message : "Faylni oʻqishda xatolik yuz berdi";
    post({ type: "error", message });
  }
};
