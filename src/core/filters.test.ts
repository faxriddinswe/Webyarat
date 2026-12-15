import { describe, expect, it } from "vitest";
import { ruleFilter } from "./filters";

const f = (plainText: string, forwarded = false) => ruleFilter({ plainText, forwarded });
const LONG =
  " Bu uzun maqola matni boʻlib, unda hech qanday reklama belgisi yoʻq, oddiy fikr bayoni.";

describe("ruleFilter", () => {
  it("excludes posts shorter than 50 chars (spaces and punctuation count)", () => {
    expect(f("Qisqa post.")).toBe("short");
    expect(f("a".repeat(49))).toBe("short");
    expect(f("a".repeat(50))).toBeNull();
  });
  it("excludes forwards", () => {
    expect(f("Boshqa kanaldan olingan uzun matn, hammasi joyida." + LONG, true)).toBe("forward");
  });
  it("detects ad hashtags with any apostrophe variant", () => {
    expect(f("Yangi mahsulot sotuvga chiqdi, batafsil ma’lumot." + LONG + " #Reklama")).toBe(
      "adtag",
    );
    expect(f("Katta tadbir haqida xabar beramiz." + LONG + " #eʼlon")).toBe("adtag");
    expect(f("Katta tadbir haqida xabar beramiz." + LONG + " #e'lon")).toBe("adtag");
    expect(f("Katta tadbir haqida xabar beramiz." + LONG + " #promo")).toBe("adtag");
    expect(f("Hamkorlik postimiz." + LONG + " #AD")).toBe("adtag");
  });
  it("does not treat longer hashtags as ad tags", () => {
    expect(f("Maqola matni." + LONG + " #adabiyot")).toBeNull();
  });
  it("detects ad keywords in Uzbek and Russian", () => {
    expect(f("Kursga yoziling va promokod oling, ajoyib imkoniyat sizni kutmoqda!")).toBe(
      "adwords",
    );
    expect(f("Bugun chegirma boshlandi, buyurtma berishga ulguring, vaqt kam qoldi!")).toBe(
      "adwords",
    );
    expect(f("Подпишитесь на наш канал, чтобы не пропустить новые материалы каждый день")).toBe(
      "adwords",
    );
    expect(f("Roʻyxatdan oʻting va bepul darsga qatnashing, joylar soni cheklangan.")).toBe(
      "adwords",
    );
  });
  it("a single weak keyword in a normal essay is not enough", () => {
    expect(
      f("Reklama haqida fikrlar: u mahsulotni emas, kayfiyatni sotadi va odamlar buni sezmaydi."),
    ).toBeNull();
  });
  it("detects link/mention/price heavy posts", () => {
    expect(f("@admin_uz https://t.me/kanal https://example.com 150 000 soʻm 20 $ @sotuv")).toBe(
      "links",
    );
  });
  it("keeps a normal article", () => {
    expect(
      f(
        "Oʻqish odati kuchdan emas, tizimdan boshlanadi. Har kuni yigirma daqiqa kitob oʻqish yetarli.",
      ),
    ).toBeNull();
  });
});
