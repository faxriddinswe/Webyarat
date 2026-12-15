"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import type { TopicRef } from "@/ai/schemas";
import { Button, Card } from "./ui";

export function TopicPanel({
  topics,
  counts,
  onRename,
  onMerge,
  onDelete,
  onAdd,
}: {
  topics: TopicRef[];
  counts: Map<string, number>;
  onRename: (slug: string, name: string) => void;
  onMerge: (from: string, into: string) => void;
  onDelete: (slug: string) => void;
  onAdd: (name: string) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  return (
    <Card className="h-fit">
      <h2 className="font-medium">Mavzular · {topics.length}</h2>
      {topics.length === 0 && (
        <p className="text-muted mt-2 text-sm">
          Mavzular yoʻq: maqolalar faqat yillar boʻyicha tartiblanadi. Xohlasangiz mavzu qoʻshing.
        </p>
      )}
      <ul className="mt-3 grid gap-1">
        {topics.map((t) => (
          <li key={t.slug} className="hover:bg-surface-2 rounded-lg">
            <div className="flex min-h-11 items-center justify-between gap-2 px-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{t.name}</span>
              <span className="text-muted">{counts.get(t.slug) ?? 0}</span>
              <button
                aria-label={`${t.name} mavzusini tahrirlash`}
                className="text-text-2 hover:bg-surface flex size-9 items-center justify-center rounded-md"
                onClick={() => {
                  setEditing(editing === t.slug ? null : t.slug);
                  setDraft(t.name);
                  setConfirmDelete(null);
                }}
              >
                <Pencil size={15} />
              </button>
            </div>
            {editing === t.slug && (
              <div className="grid gap-2 px-2 pb-3">
                <input
                  aria-label="Mavzu nomi"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  className="border-border bg-bg min-h-11 rounded-lg border px-3 text-sm"
                />
                <Button
                  variant="secondary"
                  onClick={() => {
                    onRename(t.slug, draft);
                    setEditing(null);
                  }}
                >
                  Nomni saqlash
                </Button>
                {topics.length > 1 && (
                  <select
                    aria-label="Boshqa mavzuga birlashtirish"
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        onMerge(t.slug, e.target.value);
                        setEditing(null);
                      }
                    }}
                    className="border-border bg-bg min-h-11 rounded-lg border px-2 text-sm"
                  >
                    <option value="">Boshqasiga birlashtirish…</option>
                    {topics
                      .filter((o) => o.slug !== t.slug)
                      .map((o) => (
                        <option key={o.slug} value={o.slug}>
                          {o.name}
                        </option>
                      ))}
                  </select>
                )}
                {confirmDelete === t.slug ? (
                  <Button
                    onClick={() => {
                      onDelete(t.slug);
                      setEditing(null);
                      setConfirmDelete(null);
                    }}
                  >
                    Ha, oʻchirish
                  </Button>
                ) : (
                  <Button variant="ghost" onClick={() => setConfirmDelete(t.slug)}>
                    Mavzuni oʻchirish
                  </Button>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      {adding ? (
        <form
          className="mt-2 grid gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            onAdd(newName);
            setNewName("");
            setAdding(false);
          }}
        >
          <input
            aria-label="Yangi mavzu nomi"
            autoFocus
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="border-border bg-bg min-h-11 rounded-lg border px-3 text-sm"
          />
          <Button
            variant="secondary"
            onClick={() => document.getElementById("add-topic-submit")?.click()}
          >
            Qoʻshish
          </Button>
          <button id="add-topic-submit" type="submit" className="sr-only" tabIndex={-1}>
            Qoʻshish
          </button>
        </form>
      ) : (
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setAdding(true)}>
          + Mavzu qoʻshish
        </Button>
      )}
    </Card>
  );
}
