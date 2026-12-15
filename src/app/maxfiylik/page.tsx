import type { Metadata } from "next";
import { H2, StaticPage } from "@/components/StaticPage";

export const metadata: Metadata = {
  title: "Maxfiylik — Blogen",
  description: "Blogen maʼlumotlaringiz bilan nima qilishi va nima qilmasligi haqida.",
};

export default function Page() {
  return (
    <StaticPage title="Maxfiylik">
      <H2>Faylingiz kompyuteringizda qoladi</H2>
      <p>
        result.json fayli va postlarning toʻliq matni hech qachon bizning serverga yuborilmaydi.
        Hamma ishlov (oʻqish, filtrlash, oʻxshashlikni hisoblash, sayt va zip yasash) brauzeringizda
        bajariladi.
      </p>

      <H2>AI&apos;ga nima yuboriladi</H2>
      <p>
        Mavzularni ajratish va reklamani aniqlash uchun faqat postning sarlavhasi va boshidagi
        taxminan 300 belgi yuboriladi. Standart rejimda soʻrov bizning server orqali Google
        Gemini&apos;ga boradi. Google bepul daraja shartlariga koʻra soʻrovlarni oʻz mahsulotlarini
        yaxshilash uchun ishlatishi mumkin, shartlarni Google saytida tekshirib koʻring.
        “Mavzularsiz davom etish” tanlansa, AI&apos;ga hech narsa yuborilmaydi.
      </p>

      <H2>Oʻz Gemini kalitingiz</H2>
      <p>
        Bepul limit tugaganda oʻz kalitingizni kiritishingiz mumkin. Kalit faqat brauzeringiz
        xotirasida ishlatiladi va soʻrovlar brauzerdan toʻgʻridan-toʻgʻri Google&apos;ga ketadi,
        bizning serverga hech qachon yuborilmaydi. “Shu qurilmada eslab qolish” belgilansagina u shu
        qurilma xotirasida (localStorage) saqlanadi.
      </p>

      <H2>Nimalar saqlanadi</H2>
      <ul className="grid list-disc gap-2 pl-6">
        <li>Hisob yoki roʻyxatdan oʻtish yoʻq. Kuzatuv va tahlil vositalari yoʻq.</li>
        <li>
          Suiiste&apos;moldan himoya uchun serverda kunlik AI chaqiruvlar sonigina hisoblanadi: IP
          manzilning qaytarib boʻlmaydigan hashi bilan, 48 soatdan keyin oʻchadi. Post matnlari
          yozilmaydi va loglanmaydi.
        </li>
        <li>
          Ish davomida koʻrib chiqish holati qurilmangizdagi brauzer xotirasida (IndexedDB)
          saqlanadi, sahifa yangilansa yoʻqolmasligi uchun. “Yangi sayt yasash” uni tozalaydi.
        </li>
      </ul>

      <H2>Yaratilgan sayt</H2>
      <p>
        Zip ichidagi sayt oddiy statik fayllardan iborat: hech qanday tashqi skript, shrift yoki
        kuzatuvchi yoʻq. Uni oʻzingiz joylaysiz va u sizniki.
      </p>
    </StaticPage>
  );
}
