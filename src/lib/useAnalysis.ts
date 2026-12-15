"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WorkerOut } from "@/workers/pipeline.worker";
import type { PipelineResult } from "@/core/types";
import type { Progress } from "@/core/pipeline";

export interface AnalysisState {
  status: "idle" | "running" | "done" | "error";
  progress: Progress | null;
  result: PipelineResult | null;
  error: string | null;
}

const IDLE: AnalysisState = { status: "idle", progress: null, result: null, error: null };

export function useAnalysis(onDone: (r: PipelineResult) => void) {
  const [state, setState] = useState<AnalysisState>(IDLE);
  const workerRef = useRef<Worker | null>(null);
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });

  const stop = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  const start = useCallback(
    (file: File) => {
      stop();
      setState({ ...IDLE, status: "running" });
      const worker = new Worker(new URL("../workers/pipeline.worker.ts", import.meta.url), {
        type: "module",
      });
      workerRef.current = worker;
      worker.onmessage = (e: MessageEvent<WorkerOut>) => {
        const m = e.data;
        if (m.type === "progress") setState((s) => ({ ...s, progress: m.progress }));
        else if (m.type === "done") {
          setState({ status: "done", progress: null, result: m.result, error: null });
          doneRef.current(m.result);
          stop();
        } else {
          setState({ ...IDLE, status: "error", error: m.message });
          stop();
        }
      };
      worker.onerror = () => {
        setState({ ...IDLE, status: "error", error: "Faylni oʻqishda xatolik yuz berdi" });
        stop();
      };
      worker.postMessage({ type: "run", file });
    },
    [stop],
  );

  const reset = useCallback(() => {
    stop();
    setState(IDLE);
  }, [stop]);

  useEffect(() => stop, [stop]);
  return { state, start, reset };
}
