import { Check, Loader2 } from "lucide-react";
import { MOCK_TOPICS } from "@/lib/mock";
import { Button, Card } from "./ui";

type State = "done" | "running" | "waiting";
const ITEMS: { label: string; state: State; note?: string }[] = [
  { label: "result.json oʻqildi", state: "done", note: "1 240 xabar · 2019–2026" },
  { label: "Qisqa postlar ajratildi", state: "done" },
  { label: "Reklama va eʼlonlar filtri", state: "done" },
  {
    label: "AI mavzularga ajratmoqda va reklamani tekshirmoqda",
    state: "running",
    note: "14 / 25 toʻplam",
  },
  { label: "Bilimlar xaritasi bogʻlanishlari", state: "waiting" },
  { label: "Sahifalar yasalmoqda", state: "waiting" },
];

export function AnalysisStep({ onNext, onCancel }: { onNext: () => void; onCancel: () => void }) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Tahlil qilinmoqda</h1>
        <ul className="mt-6 grid gap-3">
          {ITEMS.map((it) => (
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
                ) : it.state === "running" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : null}
              </span>
              <div className="flex-1">
                <p className={it.state === "waiting" ? "text-muted" : "font-medium"}>{it.label}</p>
                {it.note && <p className="text-muted text-sm">{it.note}</p>}
                {it.state === "running" && (
                  <div
                    role="progressbar"
                    aria-valuenow={56}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="bg-surface-2 mt-2 h-2 overflow-hidden rounded-full"
                  >
                    <div className="bg-accent h-full w-[56%]" />
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex gap-3">
          <Button variant="secondary" onClick={onCancel}>
            Bekor qilish
          </Button>
          <Button onClick={onNext}>Davom etish</Button>
        </div>
      </div>
      <aside className="grid content-start gap-4">
        <Card>
          <h2 className="font-serif text-lg font-semibold">Topilgan mavzular</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {MOCK_TOPICS.map((t) => (
              <li
                key={t.slug}
                className="bg-accent-soft text-accent-soft-text rounded-full px-3 py-1 text-sm"
              >
                {t.name}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="text-text-2 text-sm">
          AI ishlamasa ham sayt yaratiladi: maqolalar mavzusiz, faqat yillar boʻyicha tartiblanadi.
        </Card>
      </aside>
    </div>
  );
}
