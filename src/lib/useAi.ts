"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AiError,
  createDirectProvider,
  createProxyProvider,
  type AiProvider,
} from "@/ai/providers";
import { applyAi, newSession, runAi, type AiSession } from "@/ai/orchestrate";
import type { TopicRef } from "@/ai/schemas";
import type { Post } from "@/core/types";

export type AiStatus = "idle" | "running" | "quota" | "auth" | "failed";

export interface AiState {
  status: AiStatus;
  done: number;
  total: number;
  startedAt: number;
  topics: TopicRef[];
  /** Why the shared AI is not usable (shown in the key panel). */
  unavailable: boolean;
}

const IDLE: AiState = {
  status: "idle",
  done: 0,
  total: 0,
  startedAt: 0,
  topics: [],
  unavailable: false,
};
export const KEY_STORAGE = "blogen.geminiKey";

interface Config {
  model: string | null;
  serverAi: boolean;
  batchSize: number;
  maxShare: number;
}

export function useAi(onFinish: (posts: Post[], topics: TopicRef[]) => void) {
  const [state, setState] = useState<AiState>(IDLE);
  const session = useRef<AiSession>(newSession());
  const posts = useRef<Post[]>([]);
  const config = useRef<Config | null>(null);
  const abort = useRef<AbortController | null>(null);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });

  const run = useCallback(async (provider: AiProvider) => {
    const cfg = config.current!;
    abort.current?.abort();
    const ctl = new AbortController();
    abort.current = ctl;
    setState((s) => ({
      ...s,
      status: "running",
      startedAt: Date.now(),
      done: 0,
      unavailable: false,
    }));
    try {
      await runAi({
        posts: posts.current,
        provider,
        session: session.current,
        batchSize: cfg.batchSize,
        maxShare: cfg.maxShare,
        signal: ctl.signal,
        onProgress: (p) => setState((s) => ({ ...s, done: p.done, total: p.total })),
        onTopics: (topics) => setState((s) => ({ ...s, topics })),
      });
      const applied = applyAi(posts.current, session.current);
      const used = new Set(applied.filter((p) => !p.excluded).flatMap((p) => p.topics));
      finish.current(
        applied,
        (session.current.topics ?? []).filter((t) => used.has(t.slug)),
      );
    } catch (e) {
      if (ctl.signal.aborted) return;
      const code = e instanceof AiError ? e.code : "failed";
      setState((s) => ({
        ...s,
        status: code === "quota" ? "quota" : code === "auth" ? "auth" : "failed",
      }));
    }
  }, []);

  const begin = useCallback(
    async (p: Post[]) => {
      posts.current = p;
      session.current = newSession();
      setState(IDLE);
      try {
        const res = await fetch("/api/ai/config");
        config.current = (await res.json()) as Config;
      } catch {
        config.current = { model: null, serverAi: false, batchSize: 50, maxShare: 0.25 };
      }
      if (!config.current.serverAi) {
        setState({ ...IDLE, status: "quota", unavailable: true });
        return;
      }
      await run(createProxyProvider());
    },
    [run],
  );

  const useOwnKey = useCallback(
    async (key: string, remember: boolean) => {
      const model = config.current?.model;
      if (!model) {
        setState((s) => ({ ...s, status: "failed" }));
        return;
      }
      try {
        if (remember) localStorage.setItem(KEY_STORAGE, key);
        else localStorage.removeItem(KEY_STORAGE);
      } catch {
        /* storage unavailable */
      }
      await run(createDirectProvider(key.trim(), model));
    },
    [run],
  );

  const retry = useCallback(() => void run(createProxyProvider()), [run]);

  /** "Mavzularsiz davom etish": no AI at all, rule-based filtering only. */
  const skip = useCallback(() => {
    abort.current?.abort();
    setState(IDLE);
    finish.current(posts.current, []);
  }, []);

  const cancel = useCallback(() => {
    abort.current?.abort();
    setState(IDLE);
  }, []);

  return { state, begin, useOwnKey, retry, skip, cancel };
}
