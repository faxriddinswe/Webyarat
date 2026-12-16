import { CheckCircle2, Download, ExternalLink, Loader2, TriangleAlert } from "lucide-react";
import type { BuildState } from "@/lib/useBuild";
import { Button, Card } from "./ui";

const DEPLOY = [
  "Zip faylni yuklab oling",
  "Quyidagi “Vercel Drop’ni ochish” tugmasini bosing",
  "Zipni tashlang, loyiha nomini yozing va Deploy tugmasini bosing",
  "Havolani ulashing, keyinroq oʻz domeningizni ulang",
];
const INCLUDES = [
  "Bosh sahifa, maqolalar, mavzular, yillar",
  "Bilimlar xaritasi va qidiruv",
  "Yorugʻ / qorongʻi mavzu, shrift oʻlchami",
  "Oʻxshash maqolalar",
  "Ilova sifatida oʻrnatish va oflayn oʻqish",
];

export function DoneStep({
  stats,
  build,
  fileName,
  onBack,
  onReset,
}: {
  stats: { articles: number; topics: number; years: number };
  build: BuildState;
  fileName: string;
  onBack: () => void;
  onReset: () => void;
}) {
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div>
        <CheckCircle2 size={44} className="text-accent" aria-hidden />
        <h1 className="mt-3 font-serif text-3xl font-semibold">
          {build.status === "building" ? "Sayt yasalmoqda" : "Saytingiz tayyor"}
        </h1>
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            [String(stats.articles), "maqola"],
            [String(stats.topics), "mavzu"],
            [String(stats.years), "yil"],
          ].map(([n, l]) => (
            <Card key={l} className="text-center">
              <div className="font-serif text-3xl font-semibold">{n}</div>
              <div className="text-muted text-sm">{l}</div>
            </Card>
          ))}
        </div>
        {build.status === "building" && (
          <p className="text-text-2 mt-6 flex items-center gap-2" role="status">
            <Loader2 size={18} className="animate-spin" /> Sayt yasalmoqda…{" "}
            {Math.round(build.progress * 100)}%
          </p>
        )}
        {build.status === "error" && (
          <p
            role="alert"
            className="bg-warn-bg text-warn-text mt-6 flex items-center gap-2 rounded-lg p-3"
          >
            <TriangleAlert size={18} /> {build.error}
          </p>
        )}
        {build.status === "ready" && build.blob && (
          <>
            <a
              href={URL.createObjectURL(build.blob)}
              download={fileName}
              className="bg-accent text-on-accent mt-6 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg px-6 text-sm font-medium hover:opacity-90 md:w-auto"
            >
              <Download size={18} /> Zip faylni yuklab olish
            </a>
            <p className="text-muted mt-2 text-sm">{fileName}</p>
          </>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onBack}>
            Orqaga, tahrirlash
          </Button>
          <Button variant="secondary" onClick={onReset}>
            Yangi sayt yasash
          </Button>
        </div>
      </div>
      <aside className="grid content-start gap-4">
        <Card>
          <h2 className="font-serif text-lg font-semibold">Internetga joylash · 2 daqiqa</h2>
          <ol className="text-text-2 mt-3 grid gap-2 text-sm">
            {DEPLOY.map((t, i) => (
              <li key={t} className="flex gap-3">
                <span className="bg-accent-soft text-accent-soft-text flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>
          <a
            href="https://vercel.com/drop"
            target="_blank"
            rel="noopener noreferrer"
            className="border-border bg-surface-2 text-text hover:bg-surface mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border px-5 text-sm font-medium"
          >
            Vercel Drop’ni ochish <ExternalLink size={16} aria-hidden />
          </a>
        </Card>
        <Card>
          <h2 className="font-medium">Saytda nimalar bor</h2>
          <ul className="text-text-2 mt-2 grid list-disc gap-1 pl-5 text-sm">
            {INCLUDES.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Card>
        <Card className="text-text-2 text-sm">
          Kanalga yangi postlar qoʻshilganda yangi result.json bilan saytni qayta yasang va yangi
          zipni Vercel&apos;ga yuklang.
        </Card>
      </aside>
    </div>
  );
}
