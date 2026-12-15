import type { Metadata } from "next";
import { H2, Shot, StaticPage } from "@/components/StaticPage";

export const metadata: Metadata = {
  title: "Qanday ishlaydi — Blogen",
  description:
    "Telegram kanalingizdan sayt yasash: eksport, yuklash, internetga joylash va yangilash.",
};

const FAQ: [string, string][] = [
  [
    "Rasmlar va videolar saytga chiqadimi?",
    "Yoʻq. Blogen faqat matnli postlar bilan ishlaydi, shuning uchun eksport paytida media belgilarini olib tashlang va faqat result.json ni yuklang.",
  ],
  [
    "Reklama va eʼlonlar saytga tushib qolmaydimi?",
    "Uch bosqichli tekshiruv bor: qoidalar (qisqa postlar, forward, reklama teglari va soʻzlari), AI tekshiruvi va oxirida sizning koʻrib chiqishingiz. Hech narsa siz tasdiqlamaguncha chiqmaydi.",
  ],
  [
    "AI ishlamasa nima boʻladi?",
    "Sayt baribir yaratiladi: “Mavzularsiz davom etish” tugmasini bosing. Maqolalar mavzusiz, faqat yillar boʻyicha tartiblanadi. Bepul AI limiti tugasa, oʻzingizning bepul Gemini kalitingizni ham kiritishingiz mumkin.",
  ],
  [
    "Bu xizmat pullikmi?",
    "Yoʻq, butunlay bepul. Vercel Drop ham bepul joylashtirish imkonini beradi.",
  ],
  [
    "Fayl qanchalik katta boʻlishi mumkin?",
    "Kamida 100 MB gacha JSON fayllar brauzeringizda qayta ishlanadi. Katta fayllar bir necha daqiqa olishi mumkin.",
  ],
  [
    "Saytni qanday oʻchirib tashlayman?",
    "Vercel hisobingizdagi loyihani oʻchirasiz. Blogen hech qanday nusxa saqlamaydi.",
  ],
];

export default function Page() {
  return (
    <StaticPage title="Qanday ishlaydi">
      <p>
        Blogen Telegram kanalingiz postlaridan tez va chiroyli maqolalar saytini yasaydi. Hammasi
        brauzeringizda bajariladi, natija esa bitta zip fayl.
      </p>
      <ol className="grid list-decimal gap-2 pl-6">
        <li>Telegram Desktop&apos;dan kanalni JSON qilib eksport qiling.</li>
        <li>result.json faylini yuklang va sayt nomi, muallif ismini yozing.</li>
        <li>
          Natijani koʻrib chiqing: kerakli postlarni chiqaring yoki chiqarib tashlang, mavzularni
          tahrirlang.
        </li>
        <li>Zip faylni yuklab oling va Vercel Drop orqali internetga joylang.</li>
      </ol>

      <H2>result.json qanday olinadi</H2>
      <ol className="grid list-decimal gap-2 pl-6">
        <li>Telegram Desktop ilovasida kanalingizni oching.</li>
        <li>Yuqori oʻng burchakdagi ⋮ tugmasini bosing.</li>
        <li>“Export chat history” ni tanlang.</li>
        <li>Photos, Videos, Files kabi media belgilarini olib tashlang.</li>
        <li>Format sifatida “Machine-readable JSON” ni tanlab, “Export” ni bosing.</li>
      </ol>
      <Shot label="Export chat history oynasi" />

      <H2>Vercel Drop bilan joylash</H2>
      <ol className="grid list-decimal gap-2 pl-6">
        <li>
          <a
            className="text-accent underline"
            href="https://vercel.com/drop"
            target="_blank"
            rel="noopener noreferrer"
          >
            vercel.com/drop
          </a>{" "}
          sahifasini oching.
        </li>
        <li>Yuklab olingan zip faylni sahifaga tashlang.</li>
        <li>Loyiha nomini yozing va Deploy tugmasini bosing.</li>
        <li>Tayyor havolani ulashing yoki keyinroq oʻz domeningizni ulang.</li>
      </ol>
      <Shot label="Vercel Drop sahifasi" />

      <H2>Saytni yangilash</H2>
      <p>
        Kanalga yangi postlar qoʻshilganda yangi result.json bilan saytni qayta yasang va yangi
        zipni Vercel&apos;ga yuklang.
      </p>

      <H2>Koʻp soʻraladigan savollar</H2>
      <div className="grid gap-2">
        {FAQ.map(([q, a]) => (
          <details key={q} className="border-border bg-surface rounded-lg border p-4">
            <summary className="text-text min-h-6 cursor-pointer font-medium">{q}</summary>
            <p className="mt-2">{a}</p>
          </details>
        ))}
      </div>
    </StaticPage>
  );
}
