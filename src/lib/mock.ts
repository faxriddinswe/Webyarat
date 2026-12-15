export interface MockPost {
  id: number;
  date: string;
  title: string;
  topics: string[];
  excerpt: string;
  reason?: string;
}

export const MOCK_TOPICS = [
  { slug: "talim", name: "Taʼlim va ilm", count: 42 },
  { slug: "biznes", name: "Biznes va pul", count: 37 },
  { slug: "texnologiya", name: "Texnologiya", count: 29 },
  { slug: "hayot", name: "Hayot va fikrlar", count: 21 },
];

export const MOCK_PUBLISHED: MockPost[] = [
  {
    id: 1,
    date: "14-dekabr, 2026",
    title: "Nega koʻp odam oʻqishni boshlab, tugatmaydi",
    topics: ["Taʼlim va ilm"],
    excerpt: "Oʻqish odati kuchdan emas, tizimdan boshlanadi.",
  },
  {
    id: 2,
    date: "2-dekabr, 2026",
    title: "Kichik biznes uchun birinchi yuz kun",
    topics: ["Biznes va pul"],
    excerpt: "Boshlovchi tadbirkor eng koʻp qaysi xatolarga yoʻl qoʻyadi.",
  },
  {
    id: 3,
    date: "20-noyabr, 2026",
    title: "Sunʼiy intellekt bilan ishlash: amaliy maslahatlar",
    topics: ["Texnologiya", "Taʼlim va ilm"],
    excerpt: "Kundalik ishda AI vositalarini qanday oqilona ishlatish mumkin.",
  },
];

export const MOCK_EXCLUDED: MockPost[] = [
  {
    id: 11,
    date: "1-dekabr, 2026",
    title: "",
    topics: [],
    excerpt: "Yangi kursga yozilganlarga 30% chegirma! Obuna boʻling…",
    reason: "Reklama soʻzlari",
  },
  {
    id: 12,
    date: "28-noyabr, 2026",
    title: "",
    topics: [],
    excerpt: "Ertaga jonli efir boʻladi.",
    reason: "50 belgidan qisqa",
  },
];
