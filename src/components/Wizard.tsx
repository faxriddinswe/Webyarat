"use client";

import { useCallback, useEffect, useState } from "react";
import type { TopicRef } from "@/ai/schemas";
import { yearOf } from "@/core/dates";
import type { Post } from "@/core/types";
import { clearSession, loadSession, saveSession, type SavedSession } from "@/lib/persist";
import { toSiteInput, zipFileName } from "@/lib/site-input";
import { addTopic, deleteTopic, mergeTopics, renameTopic } from "@/lib/topics";
import { useAi } from "@/lib/useAi";
import { useAnalysis } from "@/lib/useAnalysis";
import { useBuild } from "@/lib/useBuild";
import { AnalysisStep } from "./AnalysisStep";
import { DoneStep } from "./DoneStep";
import { Footer } from "./Footer";
import { Header } from "./Header";
import { ReviewStep } from "./ReviewStep";
import { UploadStep, type SiteMeta } from "./UploadStep";

export function Wizard() {
  const [step, setStep] = useState(0);
  const [meta, setMeta] = useState<SiteMeta | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [topics, setTopics] = useState<TopicRef[]>([]);
  const [saved, setSaved] = useState<SavedSession | null>(null);

  useEffect(() => {
    void loadSession().then(setSaved);
  }, []);

  // Persist review state (debounced) so a refresh does not lose work.
  useEffect(() => {
    if (step < 2 || !meta || posts.length === 0) return;
    const t = setTimeout(() => void saveSession({ meta, posts, topics, savedAt: Date.now() }), 800);
    return () => clearTimeout(t);
  }, [step, meta, posts, topics]);

  const ai = useAi((finalPosts, finalTopics) => {
    setPosts(finalPosts);
    setTopics(finalTopics);
    setStep(2);
  });
  const analysis = useAnalysis((r) => {
    setPosts(r.posts);
    void ai.begin(r.posts);
  });
  const { start, reset } = analysis;
  const build = useBuild();

  const begin = useCallback(
    (m: SiteMeta, file: File) => {
      setMeta(m);
      setSaved(null);
      setStep(1);
      start(file);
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
  const setPostTopics = useCallback(
    (id: number, t: string[]) =>
      setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, topics: t } : p))),
    [],
  );

  const published = posts.filter((p) => !p.excluded);
  const stats = {
    articles: published.length,
    topics: new Set(published.flatMap((p) => p.topics)).size,
    years: new Set(published.map((p) => yearOf(p.ts))).size,
  };

  const cancel = () => {
    ai.cancel();
    reset();
    setStep(0);
  };

  return (
    <>
      <Header step={step} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {step === 0 && (
          <UploadStep
            onStart={begin}
            saved={
              saved
                ? {
                    name: saved.meta.name,
                    count: saved.posts.filter((p) => !p.excluded).length,
                    savedAt: saved.savedAt,
                  }
                : null
            }
            onResume={() => {
              if (!saved) return;
              setMeta(saved.meta);
              setPosts(saved.posts);
              setTopics(saved.topics);
              setStep(2);
            }}
            onDiscard={() => {
              void clearSession();
              setSaved(null);
            }}
          />
        )}
        {step === 1 && (
          <AnalysisStep
            analysis={analysis.state}
            ai={ai.state}
            onCancel={cancel}
            onKey={(k, remember) => void ai.useOwnKey(k, remember)}
            onRetry={ai.retry}
            onSkip={ai.skip}
          />
        )}
        {step === 2 && (
          <ReviewStep
            posts={posts}
            topics={topics}
            onToggle={toggle}
            onRename={rename}
            onPostTopics={setPostTopics}
            onRenameTopic={(slug, name) => setTopics((t) => renameTopic(t, slug, name))}
            onMergeTopic={(from, into) => {
              const r = mergeTopics(topics, posts, from, into);
              setTopics(r.topics);
              setPosts(r.posts);
            }}
            onDeleteTopic={(slug) => {
              const r = deleteTopic(topics, posts, slug);
              setTopics(r.topics);
              setPosts(r.posts);
            }}
            onAddTopic={(name) => setTopics((t) => addTopic(t, name))}
            onNext={() => {
              if (!meta) return;
              build.start(toSiteInput(meta, posts, topics));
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
              cancel();
              build.reset();
              void clearSession();
              setPosts([]);
              setTopics([]);
              setMeta(null);
            }}
          />
        )}
      </main>
      <Footer />
    </>
  );
}
