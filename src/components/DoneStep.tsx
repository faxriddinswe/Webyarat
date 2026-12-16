import { CheckCircle2, Download, ExternalLink, Loader2, TriangleAlert } from "lucide-react";
import type { BuildState } from "@/lib/useBuild";
import { Button, Card } from "./ui";

const DEPLOY: { title: string; body: string }[] = [
  {
    title: "Zip faylni yuklab oling",
    body: "Yuqoridagi “Zip faylni yuklab olish” tugmasini bosing. Fayl kompyuteringizdagi Downloads (Yuklamalar) papkasiga tushadi. Uni ochish yoki oʻzgartirish shart emas.",
  },
  {
    title: "Vercel’da bepul hisob oching",
    body: "vercel.com/signup sahifasiga kiring va Hobby (shaxsiy, bepul) rejasini tanlang. Google, GitHub yoki email orqali roʻyxatdan oʻtish mumkin. Karta soʻralmaydi. Hisobingiz bor boʻlsa, shunchaki kiring.",
  },
  {
    title: "Vercel Drop sahifasini oching",
    body: "Quyidagi “Vercel Drop’ni ochish” tugmasini bosing (yoki brauzerda vercel.com/drop manzilini yozing). Bu sahifa tayyor fayllarni sudrab tashlab joylash uchun moʻljallangan.",
  },
  {
    title: "Zipni sahifaga tashlang",
    body: "Yuklab olingan zip faylni sichqoncha bilan sahifadagi maydonga sudrab tashlang. Agar zip qabul qilinmasa, uni oldin oching (ustiga ikki marta bosing yoki “Extract / Arxivdan chiqarish” ni tanlang) va hosil boʻlgan papkani tashlang.",
  },
  {
    title: "Loyiha nomini yozing va Deploy ni bosing",
    body: "Nom lotin harflarida, boʻsh joysiz boʻlsin (masalan: mening-blogim). Shu nom saytingiz manziliga aylanadi. Band boʻlsa, Vercel boshqa nom soʻraydi. Soʻng “Deploy” tugmasini bosing.",
  },
  {
    title: "Bir daqiqa kuting va havolani oling",
    body: "Vercel saytni joylaydi (odatda 20–60 soniya). Tugagach nomi.vercel.app koʻrinishidagi havola chiqadi. Uni bossangiz, saytingiz ochiladi. Shu havolani boshqalarga ulashishingiz mumkin.",
  },
  {
    title: "Saytni tekshiring",
    body: "Bosh sahifa, bitta maqola, qidiruv va xaritani oching. Telefonda ham oching: brauzer menyusidan saytni ilova sifatida oʻrnatish mumkin.",
  },
];
const DEPLOY_EXTRA: { title: string; body: string }[] = [
  {
    title: "Oʻz domeningizni ulash (ixtiyoriy)",
    body: "Domen (masalan, mening-blogim.uz) pullik va alohida sotib olinadi. Sotib olgach: Vercel panelida loyihani oching → Settings → Domains → domenni yozing va Vercel koʻrsatgan DNS yozuvlarini domen sotuvchisida kiriting.",
  },
  {
    title: "Yangi postlar qoʻshilganda yangilash",
    body: "Telegram’dan yangi result.json eksport qiling, bu sahifada saytni qayta yasang va yangi zipni yana Vercel Drop’ga tashlang. Eski nusxa alohida loyiha boʻlib qolsa, Vercel panelidan uni oʻchirib tashlashingiz mumkin.",
  },
  {
    title: "Sitemap va Google uchun",
    body: "Sayt manzili chiqqach, boshiga qaytib “Qoʻshimcha sozlamalar”ga shu manzilni yozing va saytni qayta yasang. Shunda sitemap.xml va canonical havolalar qoʻshiladi, bu qidiruv tizimlariga yordam beradi.",
  },
];
const DEPLOY_ALT =
  "Vercel ishlamasa: app.netlify.com/drop sahifasi ham xuddi shunday ishlaydi. U ham bepul, zip yoki papkani tashlash kifoya.";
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
        <section className="mt-10" aria-labelledby="deploy-title">
          <h2 id="deploy-title" className="font-serif text-2xl font-semibold">
            Internetga joylash: qadamma-qadam
          </h2>
          <p className="text-text-2 mt-2 text-sm">
            Taxminan 5 daqiqa vaqt ketadi. Dasturlash bilimi va pul kerak emas.
          </p>
          <ol className="mt-5 grid gap-4">
            {DEPLOY.map((st, i) => (
              <li key={st.title} className="flex gap-4">
                <span className="bg-accent-soft text-accent-soft-text flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-medium">{st.title}</h3>
                  <p className="text-text-2 mt-1 text-sm leading-relaxed">{st.body}</p>
                  {i === 2 && (
                    <a
                      href="https://vercel.com/drop"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-accent text-on-accent mt-3 inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-5 text-sm font-medium hover:opacity-90"
                    >
                      Vercel Drop’ni ochish <ExternalLink size={16} aria-hidden />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <h2 className="mt-10 font-serif text-xl font-semibold">Keyingi qadamlar</h2>
          <div className="mt-4 grid gap-3">
            {DEPLOY_EXTRA.map((st) => (
              <Card key={st.title}>
                <h3 className="font-medium">{st.title}</h3>
                <p className="text-text-2 mt-1 text-sm leading-relaxed">{st.body}</p>
              </Card>
            ))}
          </div>
          <p className="text-muted mt-4 text-sm">{DEPLOY_ALT}</p>
        </section>
      </div>
      <aside className="grid content-start gap-4">
        <Card>
          <h2 className="font-medium">Saytda nimalar bor</h2>
          <ul className="text-text-2 mt-2 grid list-disc gap-1 pl-5 text-sm">
            {INCLUDES.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </Card>
      </aside>
    </div>
  );
}
