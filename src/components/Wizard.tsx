"use client";

import { useCallback, useState } from "react";
import { yearOf } from "@/core/dates";
import type { Post } from "@/core/types";
import { toSiteInput, zipFileName } from "@/lib/site-input";
import { useAnalysis } from "@/lib/useAnalysis";
import { useBuild } from "@/lib/useBuild";
import { AnalysisStep } from "./AnalysisStep";
import { DoneStep } from "./DoneStep";
import { Header } from "./Header";
import { ReviewStep } from "./ReviewStep";
import { UploadStep, type SiteMeta } from "./UploadStep";

export function Wizard() {
  const [step, setStep] = useState(0);
  const [meta, setMeta] = useState<SiteMeta | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const analysis = useAnalysis((r) => {
    setPosts(r.posts);
    setStep(2);
  });
  const { start, reset } = analysis;
  const build = useBuild();

  const begin = useCallback(
    (m: SiteMeta) => {
      setMeta(m);
      setStep(1);
      start(m.file);
    },
    [start],
  );

  const toggle = useCallback(
    (id: number) =>
      setPosts((ps) =>
        ps.map((p) => (p.id === id ? { ...p, excluded: p.excluded ? null : "manual" } : p)),
      ),
    [],
  );
  const rename = useCallback(
    (id: number, title: string) =>
      setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, title } : p))),
    [],
  );

  const published = posts.filter((p) => !p.excluded);
  const stats = {
    articles: published.length,
    topics: new Set(published.flatMap((p) => p.topics)).size,
    years: new Set(published.map((p) => yearOf(p.ts))).size,
  };

  return (
    <>
      <Header step={step} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {step === 0 && <UploadStep onStart={begin} />}
        {step === 1 && (
          <AnalysisStep
            analysis={analysis.state}
            onCancel={() => {
              reset();
              setStep(0);
            }}
          />
        )}
        {step === 2 && (
          <ReviewStep
            posts={posts}
            onToggle={toggle}
            onRename={rename}
            onNext={() => {
              if (!meta) return;
              build.start(toSiteInput(meta, posts));
              setStep(3);
            }}
          />
        )}
        {step === 3 && (
          <DoneStep
            stats={stats}
            build={build.state}
            fileName={zipFileName(meta?.name ?? "sayt")}
            onBack={() => {
              build.reset();
              setStep(2);
            }}
            onReset={() => {
              reset();
              build.reset();
              setPosts([]);
              setMeta(null);
              setStep(0);
            }}
          />
        )}
      </main>
      <span hidden data-site={meta?.name} />
    </>
  );
}
