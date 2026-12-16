"use client";

import { Check, CheckCircle2, FileJson, Lock } from "lucide-react";
import { useRef, useState } from "react";
import { ExportShot, ExportSteps } from "./ExportGuide";
import { Button, Card, StickyAction } from "./ui";

const inputCls =
  "min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text placeholder:text-muted";

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} kB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export interface SiteMeta {
  name: string;
  author: string;
  description: string;
  siteUrl: string;
}

export interface SavedInfo {
  name: string;
  count: number;
  savedAt: number;
}

export function UploadStep({
  onStart,
  saved,
  onResume,
  onDiscard,
}: {
  onStart: (m: SiteMeta, file: File) => void;
  saved: SavedInfo | null;
  onResume: () => void;
  onDiscard: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [author, setAuthor] = useState("");
  const [desc, setDesc] = useState("");
  const [siteUrl, setSiteUrl] = useState("");
  const [owner, setOwner] = useState(false);
  const [drag, setDrag] = useState(false);
  const missing = [
    !file && "result.json faylini tanlang",
    !name.trim() && "sayt nomini yozing",
    !author.trim() && "muallif ismini yozing",
    !owner && "“Bu kanal meniki…” katakchasini belgilang",
  ].filter((m): m is string => Boolean(m));
  const ready = missing.length === 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="font-serif text-3xl leading-tight font-semibold md:text-4xl">
          Telegram kanalingizni chiroyli saytga aylantiring
        </h1>
        <p className="text-text-2 mt-3 max-w-xl">
          Kanalingizni eksport qiling, result.json faylini yuklang — bir necha daqiqada tayyor sayt
          zip faylini oling.
        </p>

        <ul className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
          {["Bepul", "Brauzeringizda ishlaydi", "Natija — bitta zip fayl"].map((t) => (
            <li
              key={t}
              className="bg-accent-soft text-accent-soft-text flex items-center gap-1.5 rounded-full px-3 py-1"
            >
              <Check size={14} aria-hidden /> {t}
            </li>
          ))}
        </ul>

        <details className="border-border bg-surface mt-5 rounded-xl border p-4 lg:hidden">
          <summary className="min-h-6 cursor-pointer font-medium">
            result.json qanday olinadi?
          </summary>
          <div className="mt-4">
            <ExportSteps />
          </div>
          <ExportShot className="mt-4" />
        </details>

        {saved && (
          <Card className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm">
              <strong>Oldingi ish topildi:</strong> {saved.name} · {saved.count} maqola ·{" "}
              {new Date(saved.savedAt).toLocaleString("uz")}
            </p>
            <div className="flex gap-2">
              <Button onClick={onResume}>Davom etish</Button>
              <Button variant="secondary" onClick={onDiscard}>
                Yangisini boshlash
              </Button>
            </div>
          </Card>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            const f = e.dataTransfer.files[0];
            if (f) setFile(f);
          }}
          className={`mt-6 flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-8 text-center ${
            drag ? "border-accent bg-accent-soft" : "border-border-dashed bg-surface"
          }`}
        >
          {file ? (
            <CheckCircle2 size={36} className="text-accent" aria-hidden />
          ) : (
            <FileJson size={32} className="text-accent" aria-hidden />
          )}
          {file ? (
            <div role="status" className="grid gap-1">
              <p className="text-accent-soft-text bg-accent-soft rounded-full px-3 py-1 text-sm font-semibold">
                ✓ Fayl qabul qilindi
              </p>
              <p className="font-medium break-all">{file.name}</p>
              <p className="text-muted text-xs">{formatSize(file.size)}</p>
            </div>
          ) : (
            <p className="font-medium">result.json faylini shu yerga tashlang</p>
          )}
          <Button variant="secondary" onClick={() => inputRef.current?.click()}>
            {file ? "Boshqa fayl tanlash" : "Faylni tanlash"}
          </Button>
          <p className="text-muted text-xs">Faqat .json · rasm va boshqa fayllar kerak emas</p>
          <input
            ref={inputRef}
            type="file"
            accept=".json,application/json"
            className="sr-only"
            aria-label="result.json faylini tanlash"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </div>

        <div className="mt-6 grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            Sayt nomi
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Muallif ismi
            <input
              className={inputCls}
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Qisqa tavsif
            <textarea
              rows={3}
              className={`${inputCls} py-2`}
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
            <span className="text-muted text-xs font-normal">bosh sahifada chiqadi</span>
          </label>
          <details className="border-border bg-surface rounded-lg border p-3 text-sm">
            <summary className="min-h-6 cursor-pointer font-medium">Qoʻshimcha sozlamalar</summary>
            <label className="mt-3 grid gap-1.5 font-medium">
              Sayt manzili (ixtiyoriy)
              <input
                className={inputCls}
                value={siteUrl}
                placeholder="https://aziz-rahimov.vercel.app"
                inputMode="url"
                onChange={(e) => setSiteUrl(e.target.value)}
              />
              <span className="text-muted text-xs font-normal">
                Toʻldirsangiz sitemap.xml va canonical havolalar yaratiladi
              </span>
            </label>
          </details>
          <label className="flex min-h-11 items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={owner}
              onChange={(e) => setOwner(e.target.checked)}
              className="mt-0.5 size-5 accent-[var(--accent)]"
            />
            Bu kanal meniki yoki kanal egasidan ruxsatim bor
          </label>
        </div>

        <div className="mt-6 pb-20 md:pb-0">
          {!ready && (
            <p className="text-text-2 mb-3 text-sm" role="status">
              Davom etish uchun: {missing.join(", ")}.
            </p>
          )}
          <StickyAction>
            <Button
              disabled={!ready}
              onClick={() =>
                file &&
                onStart(
                  {
                    name: name.trim(),
                    author: author.trim(),
                    description: desc.trim(),
                    siteUrl: siteUrl.trim(),
                  },
                  file,
                )
              }
              className="w-full md:w-auto"
            >
              Saytni yaratish
            </Button>
          </StickyAction>
        </div>
      </div>

      <aside className="grid content-start gap-4">
        <Card className="hidden lg:block">
          <h2 className="font-serif text-lg font-semibold">result.json qanday olinadi</h2>
          <div className="mt-3">
            <ExportSteps />
          </div>
          <ExportShot className="mt-4" />
        </Card>
        <Card className="text-text-2 flex gap-3 text-sm">
          <Lock size={18} className="text-accent mt-0.5 shrink-0" aria-hidden />
          <p>
            Faylingiz kompyuteringizda qayta ishlanadi. Mavzularni ajratish uchun AI&apos;ga faqat
            postlarning sarlavhasi va boshlanishi yuboriladi.
          </p>
        </Card>
      </aside>
    </div>
  );
}
