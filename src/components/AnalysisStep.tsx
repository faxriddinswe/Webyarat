import { Check, Loader2, TriangleAlert } from "lucide-react";
import type { AnalysisState } from "@/lib/useAnalysis";
import { Button, Card } from "./ui";

type ItemState = "done" | "running" | "waiting";

export function AnalysisStep({
  analysis,
  onCancel,
}: {
  analysis: AnalysisState;
  onCancel: () => void;
}) {
  const stage = analysis.progress?.stage;
  const finished = analysis.status === "done";
  const idx = finished ? 3 : stage === "filter" ? 2 : stage === "parse" ? 1 : 0;
  const state = (i: number): ItemState => (i < idx ? "done" : i === idx ? "running" : "waiting");
  const items: { label: string; state: ItemState; note?: string }[] = [
    { label: "result.json oʻqildi", state: state(0) },
    { label: "Qisqa postlar ajratildi", state: state(1) },
    { label: "Reklama va eʼlonlar filtri", state: state(2) },
  ];
  const p = analysis.progress;
  const pct = p && p.total > 0 ? Math.round((p.done / p.total) * 100) : 0;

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
        <ul className="mt-6 grid gap-3">
          {items.map((it) => (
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
                ) : it.state === "running" && analysis.status === "running" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : null}
              </span>
              <div className="flex-1">
                <p className={it.state === "waiting" ? "text-muted" : "font-medium"}>{it.label}</p>
                {it.state === "running" && analysis.status === "running" && (
                  <div
                    role="progressbar"
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="bg-surface-2 mt-2 h-2 overflow-hidden rounded-full"
                  >
                    <div
                      className="bg-accent h-full transition-[width]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex gap-3">
          <Button variant="secondary" onClick={onCancel}>
            {analysis.status === "error" ? "Orqaga" : "Bekor qilish"}
          </Button>
        </div>
      </div>
      <aside className="grid content-start gap-4">
        <Card className="text-text-2 text-sm">
          Fayl kompyuteringizda qayta ishlanadi va hech qayerga yuklanmaydi.
        </Card>
        <Card className="text-text-2 text-sm">
          AI ishlamasa ham sayt yaratiladi: maqolalar mavzusiz, faqat yillar boʻyicha tartiblanadi.
        </Card>
      </aside>
    </div>
  );
}
