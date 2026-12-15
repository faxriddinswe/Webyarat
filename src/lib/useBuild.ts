"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SiteInput } from "@/site/model";
import type { BuildOut } from "@/workers/build.worker";

export interface BuildState {
  status: "idle" | "building" | "ready" | "error";
  progress: number;
  blob: Blob | null;
  error: string | null;
}

const IDLE: BuildState = { status: "idle", progress: 0, blob: null, error: null };

export function useBuild() {
  const [state, setState] = useState<BuildState>(IDLE);
  const ref = useRef<Worker | null>(null);

  const stop = useCallback(() => {
    ref.current?.terminate();
    ref.current = null;
  }, []);

  const start = useCallback(
    (site: SiteInput) => {
      stop();
      setState({ ...IDLE, status: "building" });
      const w = new Worker(new URL("../workers/build.worker.ts", import.meta.url), {
        type: "module",
      });
      ref.current = w;
      w.onmessage = (e: MessageEvent<BuildOut>) => {
        const m = e.data;
        if (m.type === "progress")
          setState((s) => ({ ...s, progress: m.total ? m.done / m.total : 0 }));
        else if (m.type === "zip") {
          setState({
            status: "ready",
            progress: 1,
            blob: new Blob([m.data], { type: "application/zip" }),
            error: null,
          });
          stop();
        } else {
          setState({ ...IDLE, status: "error", error: m.message });
          stop();
        }
      };
      w.onerror = () => {
        setState({ ...IDLE, status: "error", error: "Saytni yasashda xatolik yuz berdi" });
        stop();
      };
      w.postMessage({ type: "build", site });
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
