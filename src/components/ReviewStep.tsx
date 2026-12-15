"use client";

import { Search, X } from "lucide-react";
import type { TopicRef } from "@/ai/schemas";
import { topicCounts } from "@/lib/topics";
import { useMemo, useState } from "react";
import { formatUzDate } from "@/core/dates";
import { EXCLUDE_LABELS, type Post } from "@/core/types";
import { TopicPanel } from "./TopicPanel";
import { Button, Pill, StickyAction } from "./ui";

const PAGE = 100;

export function ReviewStep({
  posts,
  topics,
  onToggle,
  onRename,
  onPostTopics,
  onRenameTopic,
  onMergeTopic,
  onDeleteTopic,
  onAddTopic,
  onNext,
}: {
  posts: Post[];
  topics: TopicRef[];
  onToggle: (id: number) => void;
  onRename: (id: number, title: string) => void;
  onPostTopics: (id: number, topics: string[]) => void;
  onRenameTopic: (slug: string, name: string) => void;
  onMergeTopic: (from: string, into: string) => void;
  onDeleteTopic: (slug: string) => void;
  onAddTopic: (name: string) => void;
  onNext: () => void;
}) {
  const [tab, setTab] = useState<"pub" | "exc">("pub");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const [openId, setOpenId] = useState<number | null>(null);

  const { pub, exc } = useMemo(() => {
    const sorted = [...posts].sort((a, b) => b.ts - a.ts);
    return { pub: sorted.filter((p) => !p.excluded), exc: sorted.filter((p) => p.excluded) };
  }, [posts]);

  const needle = q.trim().toLowerCase();
  const list = (tab === "pub" ? pub : exc).filter(
    (p) => !needle || `${p.title} ${p.plainText}`.toLowerCase().includes(needle),
  );
  const counts = useMemo(() => topicCounts(topics, posts), [topics, posts]);
  const nameOf = (slug: string) => topics.find((t) => t.slug === slug)?.name ?? slug;
  const open = posts.find((p) => p.id === openId) ?? null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold">Natijani koʻrib chiqing</h1>
        <StickyAction>
          <Button onClick={onNext} disabled={pub.length === 0} className="w-full md:w-auto">
            Saytni yasash
          </Button>
        </StickyAction>
      </div>

      <div className="mt-6 grid gap-6 pb-20 md:pb-0 lg:grid-cols-[260px_1fr]">
        <TopicPanel
          topics={topics}
          counts={counts}
          onRename={onRenameTopic}
          onMerge={onMergeTopic}
          onDelete={onDeleteTopic}
          onAdd={onAddTopic}
        />
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <div role="tablist" className="bg-surface-2 inline-flex rounded-lg p-1 text-sm">
              {(
                [
                  ["pub", `Saytga chiqadi · ${pub.length}`],
                  ["exc", `Chiqarib tashlandi · ${exc.length}`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={tab === k}
                  onClick={() => {
                    setTab(k);
                    setLimit(PAGE);
                  }}
                  className={`min-h-9 rounded-md px-3 font-medium ${tab === k ? "bg-surface text-text" : "text-muted"}`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="relative min-w-48 flex-1">
              <Search size={16} className="text-muted absolute top-3.5 left-3" aria-hidden />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setLimit(PAGE);
                }}
                placeholder="Qidirish"
                aria-label="Qidirish"
                className="border-border bg-surface min-h-11 w-full rounded-lg border pr-3 pl-9 text-sm"
              />
            </label>
          </div>

          <ul className="mt-4 grid gap-2">
            {list.slice(0, limit).map((p) => (
              <li
                key={p.id}
                className="border-border bg-surface flex flex-wrap items-center gap-3 rounded-xl border p-4"
              >
                <button className="min-w-0 flex-1 text-left" onClick={() => setOpenId(p.id)}>
                  <span className="text-muted block text-xs">{formatUzDate(p.ts)}</span>
                  {tab === "pub" ? (
                    <span className="block font-serif text-lg font-medium">{p.title}</span>
                  ) : (
                    <span className="text-text-2 line-clamp-2 block text-sm">{p.plainText}</span>
                  )}
                  {p.excluded ? (
                    <span className="mt-1 flex">
                      <Pill warn>{EXCLUDE_LABELS[p.excluded]}</Pill>
                    </span>
                  ) : (
                    p.topics.length > 0 && (
                      <span className="mt-1 flex flex-wrap gap-1.5">
                        {p.topics.map((t) => (
                          <Pill key={t}>{nameOf(t)}</Pill>
                        ))}
                      </span>
                    )
                  )}
                </button>
                <Button variant="secondary" onClick={() => onToggle(p.id)}>
                  {tab === "pub" ? "Chiqarish" : "Qaytarish"}
                </Button>
              </li>
            ))}
            {list.length === 0 && (
              <li className="text-muted p-6 text-center">Hech narsa topilmadi</li>
            )}
          </ul>
          {list.length > limit && (
            <Button variant="ghost" className="mt-3 w-full" onClick={() => setLimit(limit + PAGE)}>
              Yana koʻrsatish ({list.length - limit})
            </Button>
          )}
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-30 flex justify-end bg-black/40"
          onClick={() => setOpenId(null)}
        >
          <aside
            role="dialog"
            aria-label="Post"
            onClick={(e) => e.stopPropagation()}
            className="border-border bg-surface h-full w-full max-w-md overflow-y-auto border-l p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-medium">{formatUzDate(open.ts)}</h2>
              <button
                aria-label="Yopish"
                className="flex size-11 items-center justify-center"
                onClick={() => setOpenId(null)}
              >
                <X size={20} />
              </button>
            </div>
            <label className="mt-4 grid gap-1.5 text-sm font-medium">
              Sarlavha
              <input
                value={open.title}
                onChange={(e) => onRename(open.id, e.target.value)}
                className="border-border bg-bg min-h-11 rounded-lg border px-3"
              />
            </label>
            {topics.length > 0 && (
              <fieldset className="mt-4">
                <legend className="text-sm font-medium">Mavzular</legend>
                <div className="mt-2 grid gap-1">
                  {topics.map((t) => (
                    <label key={t.slug} className="flex min-h-11 items-center gap-3 text-sm">
                      <input
                        type="checkbox"
                        className="size-5 accent-[var(--accent)]"
                        checked={open.topics.includes(t.slug)}
                        onChange={(e) =>
                          onPostTopics(
                            open.id,
                            e.target.checked
                              ? [...open.topics, t.slug]
                              : open.topics.filter((x) => x !== t.slug),
                          )
                        }
                      />
                      {t.name}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <p className="text-text-2 mt-4 text-sm whitespace-pre-wrap">{open.plainText}</p>
          </aside>
        </div>
      )}
    </div>
  );
}
