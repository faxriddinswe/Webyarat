// Generates synthetic Telegram channel exports (no real data). Run: node scripts/gen-fixtures.ts
import { mkdirSync, writeFileSync } from "node:fs";

let seed = 12345;
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T>(a: T[]): T => a[Math.floor(rnd() * a.length)]!;

const TOPICS: Record<string, { titles: string[]; s: string[] }> = {
  talim: {
    titles: [
      "Oʻqish odatini qanday shakllantirish mumkin",
      "Nega koʻp odam kurslarni tugatmaydi",
      "Xotirani mustahkamlashning oddiy usullari",
      "Yangi til oʻrganishda eng katta xato",
      "Dars tayyorlashda vaqtni tejash",
    ],
    s: [
      "Oʻqish odati kuchdan emas, tizimdan boshlanadi.",
      "Talaba har kuni yigirma daqiqa kitob oʻqisa, yil oxirida oʻnlab kitob tugatadi.",
      "Takrorlash xotirani mustahkamlaydigan eng samarali usul hisoblanadi.",
      "Oʻqituvchi savol berganda, javobni oʻylab koʻrish uchun vaqt qoldirgan maʼqul.",
      "Imtihondan oldingi tun uxlamaslik natijani yomonlashtiradi.",
      "Maktab va universitet oʻrtasidagi farq mustaqil oʻrganishda koʻrinadi.",
      "Dars jadvalini oldindan tuzgan oʻquvchi ortiqcha stressdan qutuladi.",
      "Yangi soʻzlarni gap ichida yodlash ularni uzoq saqlashga yordam beradi.",
    ],
  },
  biznes: {
    titles: [
      "Kichik biznes uchun birinchi yuz kun",
      "Narxni qanday belgilash kerak",
      "Mijoz bilan ishlashdagi uch qoida",
      "Pul oqimini nazorat qilish",
      "Hamkor tanlashda eʼtibor beriladigan jihatlar",
    ],
    s: [
      "Boshlovchi tadbirkor eng koʻp narx belgilashda xato qiladi.",
      "Daromad va foyda bir narsa emas, buni aniq ajratish kerak.",
      "Mijozning shikoyati — mahsulotni yaxshilash uchun bepul maslahat.",
      "Xarajatlarni yozib borish biznesni boshqarishning birinchi qadami.",
      "Savdo hajmi oshgani sari ombor hisobi murakkablashadi.",
      "Hamkor bilan shartnomani yozma tuzish keyingi bahslarning oldini oladi.",
      "Reklamaga sarflangan pul qaytishini hisoblab borish zarur.",
      "Soliq hisobotini oxirgi kunga qoldirmaslik tinchlik beradi.",
    ],
  },
  texnologiya: {
    titles: [
      "Sunʼiy intellekt bilan ishlash: amaliy maslahatlar",
      "Parollarni xavfsiz saqlash usullari",
      "Dasturlashni qaysi tildan boshlash kerak",
      "Telefon batareyasini uzoq saqlash",
      "Bulutli xotira: nimaga eʼtibor berish kerak",
    ],
    s: [
      "Sunʼiy intellekt vositalari kundalik ishni tezlashtiradi, lekin tekshirishni talab qiladi.",
      "Har bir xizmat uchun alohida parol ishlatish xavfsizlikning asosi.",
      "Dasturlashni oʻrganishda kichik loyiha qilish nazariyadan foydaliroq.",
      "Telefonni muntazam yangilab turish xavfsizlik teshiklarini yopadi.",
      "Maʼlumotlarning zaxira nusxasi yoʻqolishdan saqlaydi.",
      "Brauzer kengaytmalarini ortiqcha oʻrnatish tezlikni pasaytiradi.",
      "Algoritm — masalani hal qilish uchun aniq qadamlar ketma-ketligi.",
      "Server va mijoz oʻrtasidagi soʻrovlar tarmoq orqali yuboriladi.",
    ],
  },
  salomatlik: {
    titles: [
      "Uyqu sifatini yaxshilash uchun kichik odatlar",
      "Kuniga qancha suv ichish kerak",
      "Ofisda ishlovchilar uchun mashqlar",
      "Toʻgʻri ovqatlanishning oddiy tamoyillari",
      "Stressni kamaytiruvchi nafas mashqi",
    ],
    s: [
      "Uxlashdan bir soat oldin ekranga qarashni kamaytirish uyquni yaxshilaydi.",
      "Kun davomida kichik tanaffuslar bilan yurish bel ogʻrigʻini kamaytiradi.",
      "Nonushtani tashlab ketish koʻpchilikda kunning ikkinchi yarmida ochlikni oshiradi.",
      "Sabzavot va mevaga boy ovqat hazm tizimiga yordam beradi.",
      "Chuqur nafas olish yurak urishini sekinlashtiradi.",
      "Muntazam sayr qilish kayfiyatni koʻtaradi.",
      "Shifokorga oʻz vaqtida murojaat qilish kasallikni oldini oladi.",
      "Ortiqcha shakar iste'mol qilish tishlarga ham taʼsir qiladi.",
    ],
  },
  sayohat: {
    titles: [
      "Samarqandga bir kunlik sayohat rejasi",
      "Yoʻlga chiqishdan oldin tekshiriladigan narsalar",
      "Tog'da yurishning xavfsizlik qoidalari",
      "Kichik shaharlarning katta fazilatlari",
      "Poyezdda sayohat qilishning afzalliklari",
    ],
    s: [
      "Samarqandda ertalabki soatlarda Registon maydoni tinch va yorugʻ boʻladi.",
      "Hujjatlar nusxasini alohida sumkada olib yurish foydali.",
      "Tog'ga chiqishdan oldin ob-havo bashoratini tekshirish shart.",
      "Mahalliy bozorlar shahar hayotini tanishtirishning eng yaxshi joyi.",
      "Poyezd oynasidan manzara tomosha qilish dam olishning bir turi.",
      "Sayohat byudjetini oldindan rejalashtirish kutilmagan xarajatlardan saqlaydi.",
      "Mehmonxona oʻrniga oilaviy uyda qolish sayohatni yanada jonli qiladi.",
    ],
  },
  hayot: {
    titles: [
      "Vaqt haqida oddiy kuzatuvlar",
      "Bir yil ichida oʻrgangan uch saboq",
      "Nega kechikish odatiy holga aylanadi",
      "Mehnat va dam olish muvozanati",
      "Kichik gʻalabalarni nishonlash",
    ],
    s: [
      "Vaqt qadrini odamlar odatda yoʻqotgandan keyin tushunadi.",
      "Katta oʻzgarish kichik, muntazam qadamlardan boshlanadi.",
      "Kechikish koʻpincha irodasizlikdan emas, rejasizlikdan kelib chiqadi.",
      "Doʻstlar bilan suhbat kayfiyatni koʻtaradigan oddiy davo.",
      "Xato qilishdan qoʻrqmaslik oʻsishning bir sharti.",
      "Har kuni kechqurun bir kunni sarhisob qilish foydali odat.",
      "Minnatdorlik his qilish hayotga boshqacha qarashga olib keladi.",
    ],
  },
};
const TOPIC_KEYS = Object.keys(TOPICS);
const ADS = [
  "Yangi kursga yozilganlarga 30% chegirma! Buyurtma uchun @sotuv_admin ga yozing. Obuna boʻling va promokod oling.",
  "Reklama: telefon aksessuarlari katta chegirmada. Narxi 150 000 soʻm. Batafsil: https://example.com/aksessuar",
  "#reklama Bizning homiyimiz — yangi onlayn doʻkon. Buyurtma berish uchun havolaga oʻting https://shop.example.uz/",
  "Продаётся квартира. Скидка до конца месяца. Подпишитесь на наш канал и получите промокод на заказ.",
  "Roʻyxatdan oʻting va bepul darsga qatnashing: https://t.me/example_course @admin_support 99 000 soʻm",
];
const ANNOUNCE = [
  "Ertaga jonli efir boʻladi, kuzatib boring.",
  "Kanal yangi manzilga koʻchdi, yangilanishlarni kuzating.",
  "Bugun dam olish kuni, yangi post ertaga chiqadi.",
];

function makePost(i: number, ts: Date) {
  const date = ts.toISOString().slice(0, 19);
  const r = rnd();
  const base = {
    id: i,
    type: "message",
    date,
    date_unixtime: String(Math.floor(ts.getTime() / 1000)),
  };
  if (r < 0.04) return { ...base, text: pick(ANNOUNCE), text_entities: [] };
  if (r < 0.1) return { ...base, text: pick(ADS), text_entities: [] };
  if (r < 0.14)
    return {
      ...base,
      forwarded_from: "Boshqa kanal",
      text: "Boshqa kanaldan koʻchirilgan uzun maqola matni, u bizning kanalimizga tegishli emas.",
      text_entities: [],
    };
  if (r < 0.17)
    return {
      ...base,
      photo: "(File not included)",
      media_type: undefined,
      text: "",
      text_entities: [],
    };
  const key = pick(TOPIC_KEYS);
  const t = TOPICS[key]!;
  const n = 3 + Math.floor(rnd() * 5);
  const sentences = Array.from({ length: n }, () => pick(t.s));
  const title = pick(t.titles);
  const style = rnd();
  if (style < 0.5) {
    // first line is the title
    const text = `${title}\n\n${sentences.join(" ")}`;
    return withEntities(base, text, title, key);
  }
  if (style < 0.75) {
    // one paragraph, no title line → first sentence becomes the title
    return withEntities(base, sentences.join(" "), null, key);
  }
  // array text with formatting
  const arr: unknown[] = [
    { type: "bold", text: title },
    "\n\n",
    sentences[0] + " ",
    { type: "italic", text: sentences[1] ?? "" },
    " ",
    { type: "text_link", text: "Batafsil", href: "https://example.com/" + key },
    "\n\n",
    { type: "hashtag", text: "#" + key },
  ];
  const plain = arr.map((x) => (typeof x === "string" ? x : (x as { text: string }).text)).join("");
  return { ...base, text: arr, text_entities: [{ type: "plain", text: plain }] };
}
function withEntities(base: object, text: string, _title: string | null, key: string) {
  const tag = rnd() < 0.5 ? `\n\n#${key}` : "";
  const full = text + tag;
  return { ...base, text: full, text_entities: [{ type: "plain", text: full }] };
}

function build(count: number, name: string, withTricks: boolean) {
  const messages: unknown[] = [
    { id: 1, type: "service", date: "2019-01-01T10:00:00", action: "create_channel", title: name },
  ];
  const start = Date.UTC(2019, 0, 5);
  const end = Date.UTC(2026, 11, 14);
  for (let i = 0; i < count; i++) {
    const ts = new Date(start + ((end - start) * i) / count + Math.floor(rnd() * 3600_000));
    messages.push(makePost(i + 2, ts));
  }
  if (withTricks) {
    messages.push({
      id: 9000,
      type: "message",
      date: "2026-12-01T09:00:00",
      text: "Qisqa post",
      text_entities: [],
    });
    messages.push({
      id: 9001,
      type: "message",
      date: "2026-12-02T09:00:00",
      text: "bugun ertalab shahar chetidagi kichik bogʻda sayr qildim va juda koʻp narsani oʻylab koʻrdim, bu haqda keyingi postda yozaman.",
      text_entities: [],
    });
  }
  return { name, type: "public_channel", id: 1234567890, messages };
}

mkdirSync("fixtures", { recursive: true });
writeFileSync("fixtures/small.json", JSON.stringify(build(30, "Sinov kanali", true), null, 1));
writeFileSync("fixtures/medium.json", JSON.stringify(build(800, "Sinov kanali", false)));
writeFileSync("fixtures/large.json", JSON.stringify(build(3000, "Sinov kanali", false)));
console.log("fixtures written");
