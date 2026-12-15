"use client";

import { Check, Loader2, TriangleAlert } from "lucide-react";
import { useState } from "react";
import type { AnalysisState } from "@/lib/useAnalysis";
import { KEY_STORAGE, type AiState } from "@/lib/useAi";
import { Button, Card } from "./ui";

type ItemState = "done" | "running" | "waiting";

function eta(ai: AiState): string {
  if (ai.done < 2 || ai.total === 0) return "";
  const per = (Date.now() - ai.startedAt) / ai.done;
  const sec = Math.max(1, Math.round((per * (ai.total - ai.done)) / 1000));
  return sec >= 60
    ? ` · taxminan ${Math.ceil(sec / 60)} daqiqa qoldi`
    : ` · taxminan ${sec} soniya qoldi`;
}

function KeyPanel({
  ai,
  onKey,
  onRetry,
  onSkip,
}: {
  ai: AiState;
  onKey: (key: string, remember: boolean) => void;
  onRetry: () => void;
  onSkip: () => void;
}) {
  const [key, setKey] = useState(() => {
    try {
      return localStorage.getItem(KEY_STORAGE) ?? "";
    } catch {
      return "";
    }
  });
  const [remember, setRemember] = useState(false);
  const message =
    ai.status === "quota"
      ? "Bugungi bepul AI limiti tugadi. Ertaga qayta urinib koʻring yoki oʻz Gemini kalitingizni kiriting."
      : ai.status === "auth"
        ? "Gemini kaliti qabul qilinmadi. Kalitni tekshirib, qayta kiriting."
        : "AI bilan bogʻlanishda xatolik yuz berdi. Qayta urinib koʻring yoki mavzularsiz davom eting.";
  return (
    <div
      role="alert"
      className="border-border bg-warn-bg text-warn-text mt-6 rounded-xl border p-4"
    >
      <div className="flex gap-3">
        <TriangleAlert size={20} className="shrink-0" aria-hidden />
        <p>{message}</p>
      </div>
      {ai.status !== "failed" && (
        <div className="text-text mt-4 grid gap-3">
          <label className="grid gap-1.5 text-sm font-medium">
            Gemini API kaliti
            <input
              type="password"
              autoComplete="off"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              className="border-border bg-surface min-h-11 rounded-lg border px-3"
            />
          </label>
          <label className="flex min-h-11 items-center gap-3 text-sm">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="size-5 accent-[var(--accent)]"
            />
            Shu qurilmada eslab qolish
          </label>
          <p className="text-text-2 text-xs">
            Kalit faqat brauzeringizda ishlatiladi va bizning serverga yuborilmaydi.{" "}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noopener noreferrer"
              className="text-accent underline"
            >
              Bepul kalitni qanday olish mumkin
            </a>
          </p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {ai.status !== "failed" && (
          <Button disabled={key.trim().length < 10} onClick={() => onKey(key.trim(), remember)}>
            Kalit bilan davom etish
          </Button>
        )}
        {ai.status === "failed" && <Button onClick={onRetry}>Qayta urinish</Button>}
        <Button variant="secondary" onClick={onSkip}>
          Mavzularsiz davom etish
        </Button>
      </div>
    </div>
  );
}

export function AnalysisStep({
  analysis,
  ai,
  onCancel,
  onKey,
  onRetry,
  onSkip,
}: {
  analysis: AnalysisState;
  ai: AiState;
  onCancel: () => void;
  onKey: (key: string, remember: boolean) => void;
  onRetry: () => void;
  onSkip: () => void;
}) {
  const stage = analysis.progress?.stage;
  const parsed = analysis.status === "done";
  const idx = parsed ? 3 : stage === "filter" ? 2 : stage === "parse" ? 1 : 0;
  const state = (i: number): ItemState => (i < idx ? "done" : i === idx ? "running" : "waiting");
  const aiActive = parsed && ai.status !== "idle";
  const aiPct = ai.total > 0 ? Math.round((ai.done / ai.total) * 100) : 0;
  const p = analysis.progress;
  const pct = p && p.total > 0 ? Math.round((p.done / p.total) * 100) : 0;

  const items: { label: string; state: ItemState; note?: string; pct?: number }[] = [
    { label: "result.json oʻqildi", state: state(0) },
    { label: "Qisqa postlar ajratildi", state: state(1) },
    { label: "Reklama va eʼlonlar filtri", state: state(2), pct },
    {
      label: "AI mavzularga ajratmoqda va reklamani tekshirmoqda",
      state: aiActive ? "running" : "waiting",
      note:
        aiActive && ai.status === "running"
          ? ai.total > 0
            ? `${ai.done} / ${ai.total} toʻplam${eta(ai)}`
            : "Mavzular aniqlanmoqda…"
          : undefined,
      pct: aiActive ? aiPct : undefined,
    },
    { label: "Bilimlar xaritasi bogʻlanishlari", state: "waiting" },
    { label: "Sahifalar yasalmoqda", state: "waiting" },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Tahlil qilinmoqda</h1>
        {analysis.status === "error" && (
          <div
            role="alert"
            className="border-border bg-warn-bg text-warn-text mt-6 flex gap-3 rounded-xl border p-4"
          >
            <TriangleAlert size={20} className="shrink-0" aria-hidden />
            <p>{analysis.error}</p>
          </div>
        )}
        {ai.status !== "idle" && ai.status !== "running" && (
          <KeyPanel ai={ai} onKey={onKey} onRetry={onRetry} onSkip={onSkip} />
        )}
        <ul className="mt-6 grid gap-3">
          {items.map((it) => {
            const running =
              it.state === "running" && (analysis.status === "running" || ai.status === "running");
            return (
              <li
                key={it.label}
                className="border-border bg-surface flex items-start gap-3 rounded-xl border p-4"
              >
                <span
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full ${
                    it.state === "done"
                      ? "bg-accent text-on-accent"
                      : it.state === "running"
                        ? "bg-accent-soft text-accent-soft-text"
                        : "bg-surface-2 text-muted"
                  }`}
                >
                  {it.state === "done" ? (
                    <Check size={14} />
                  ) : running ? (
                    <Loader2 size={14} className="animate-spin" />
                  ) : null}
                </span>
                <div className="flex-1">
                  <p className={it.state === "waiting" ? "text-muted" : "font-medium"}>
                    {it.label}
                  </p>
                  {it.note && <p className="text-muted text-sm">{it.note}</p>}
                  {running && it.pct !== undefined && (
                    <div
                      role="progressbar"
                      aria-valuenow={it.pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      className="bg-surface-2 mt-2 h-2 overflow-hidden rounded-full"
                    >
                      <div
                        className="bg-accent h-full transition-[width]"
                        style={{ width: `${it.pct}%` }}
                      />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onCancel}>
            {analysis.status === "error" ? "Orqaga" : "Bekor qilish"}
          </Button>
          {ai.status === "running" && (
            <Button variant="ghost" onClick={onSkip}>
              Mavzularsiz davom etish
            </Button>
          )}
        </div>
      </div>
      <aside className="grid content-start gap-4">
        <Card>
          <h2 className="font-serif text-lg font-semibold">Topilgan mavzular</h2>
          {ai.topics.length === 0 ? (
            <p className="text-muted mt-2 text-sm">Mavzular shu yerda paydo boʻladi.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {ai.topics.map((t) => (
                <li
                  key={t.slug}
                  className="bg-accent-soft text-accent-soft-text rounded-full px-3 py-1 text-sm"
                >
                  {t.name}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="text-text-2 text-sm">
          AI ishlamasa ham sayt yaratiladi: maqolalar mavzusiz, faqat yillar boʻyicha tartiblanadi.
        </Card>
      </aside>
    </div>
  );
}
