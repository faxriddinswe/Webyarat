import Image from "next/image";

export const EXPORT_STEPS = [
  "Telegram Desktop ilovasida kanalni oching",
  "Yuqoridagi ⋮ tugmasini bosing va “Export chat history” ni tanlang",
  "Hech narsani belgilamang (rasm, video, fayllarning hammasi oʻchiq tursin). Format — JSON, From — the oldest message, to — present boʻlsin",
  "Pastdagi “Export” tugmasini bosing",
  "Hosil boʻlgan result.json faylini shu yerga yuklang",
];

export function ExportSteps() {
  return (
    <ol className="text-text-2 grid gap-3 text-sm">
      {EXPORT_STEPS.map((t, i) => (
        <li key={t} className="flex gap-3">
          <span className="bg-accent-soft text-accent-soft-text flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold">
            {i + 1}
          </span>
          {t}
        </li>
      ))}
    </ol>
  );
}

export function ExportShot({ className = "" }: { className?: string }) {
  return (
    <figure className={className}>
      <Image
        src="/guide/telegram-export.png"
        width={594}
        height={746}
        sizes="(min-width: 1024px) 320px, 90vw"
        alt="Telegram Desktop’dagi “Chat export settings” oynasi: Photos, Videos va boshqa katakchalar belgilanmagan, Format — JSON, From — the oldest message, to — present"
        className="border-border h-auto w-full rounded-lg border"
      />
      <figcaption className="text-muted mt-2 text-xs">
        Oynada hech narsa belgilanmagan, format JSON, davr — boshidan hozirgacha. Soʻng “Export” ni
        bosing.
      </figcaption>
    </figure>
  );
}
