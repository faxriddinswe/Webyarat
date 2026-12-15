"use client";

import { Search, X } from "lucide-react";
import { useState } from "react";
import { MOCK_EXCLUDED, MOCK_PUBLISHED, MOCK_TOPICS, type MockPost } from "@/lib/mock";
import { Button, Card, Pill, StickyAction } from "./ui";

export function ReviewStep({ onNext }: { onNext: () => void }) {
  const [tab, setTab] = useState<"pub" | "exc">("pub");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<MockPost | null>(null);
  const list = (tab === "pub" ? MOCK_PUBLISHED : MOCK_EXCLUDED).filter((p) =>
    `${p.title} ${p.excerpt}`.toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-3xl font-semibold">Natijani koʻrib chiqing</h1>
        <StickyAction>
          <Button onClick={onNext} className="w-full md:w-auto">
            Saytni yasash
          </Button>
        </StickyAction>
      </div>

      <div className="mt-6 grid gap-6 pb-20 md:pb-0 lg:grid-cols-[260px_1fr]">
        <Card className="h-fit">
          <h2 className="font-medium">Mavzular · {MOCK_TOPICS.length}</h2>
          <ul className="mt-3 grid gap-1">
            {MOCK_TOPICS.map((t) => (
              <li
                key={t.slug}
                className="hover:bg-surface-2 flex min-h-11 items-center justify-between rounded-lg px-2 text-sm"
              >
                <span>{t.name}</span>
                <span className="text-muted">{t.count}</span>
              </li>
            ))}
          </ul>
          <Button variant="ghost" className="mt-2 w-full">
            + Mavzu qoʻshish
          </Button>
        </Card>

        <div>
          <div className="flex flex-wrap items-center gap-3">
            <div role="tablist" className="bg-surface-2 inline-flex rounded-lg p-1 text-sm">
              {(
                [
                  ["pub", `Saytga chiqadi · ${MOCK_PUBLISHED.length}`],
                  ["exc", `Chiqarib tashlandi · ${MOCK_EXCLUDED.length}`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  role="tab"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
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
                onChange={(e) => setQ(e.target.value)}
                placeholder="Qidirish"
                aria-label="Qidirish"
                className="border-border bg-surface min-h-11 w-full rounded-lg border pr-3 pl-9 text-sm"
              />
            </label>
          </div>

          <ul className="mt-4 grid gap-2">
            {list.map((p) => (
              <li
                key={p.id}
                className="border-border bg-surface flex flex-wrap items-center gap-3 rounded-xl border p-4"
              >
                <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(p)}>
                  <span className="text-muted block text-xs">{p.date}</span>
                  {tab === "pub" ? (
                    <span className="block font-serif text-lg font-medium">{p.title}</span>
                  ) : (
                    <span className="text-text-2 block text-sm">{p.excerpt}</span>
                  )}
                  <span className="mt-1 flex flex-wrap gap-1.5">
                    {tab === "pub" ? (
                      p.topics.map((t) => <Pill key={t}>{t}</Pill>)
                    ) : (
                      <Pill warn>{p.reason}</Pill>
                    )}
                  </span>
                </button>
                <Button variant="secondary">{tab === "pub" ? "Chiqarish" : "Qaytarish"}</Button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-30 flex justify-end bg-black/40"
          onClick={() => setOpen(null)}
        >
          <aside
            role="dialog"
            aria-label="Post"
            onClick={(e) => e.stopPropagation()}
            className="border-border bg-surface h-full w-full max-w-md overflow-y-auto border-l p-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-medium">Postni tahrirlash</h2>
              <button
                aria-label="Yopish"
                className="flex size-11 items-center justify-center"
                onClick={() => setOpen(null)}
              >
                <X size={20} />
              </button>
            </div>
            <label className="mt-4 grid gap-1.5 text-sm font-medium">
              Sarlavha
              <input
                defaultValue={open.title}
                className="border-border bg-bg min-h-11 rounded-lg border px-3"
              />
            </label>
            <p className="text-text-2 mt-4 text-sm">{open.excerpt}</p>
          </aside>
        </div>
      )}
    </div>
  );
}
