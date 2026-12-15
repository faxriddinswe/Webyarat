import { describe, expect, it } from "vitest";
import { formatUzDate, parseTelegramDate } from "./dates";
import { slugify, uniqueSlug } from "./slug";
import { capitalize, cutAtWord, firstSentence, normalizeApostrophes } from "./text";

describe("dates", () => {
  it("formats Uzbek dates", () => {
    expect(formatUzDate(parseTelegramDate("2026-12-14T10:11:12")!)).toBe("14-dekabr, 2026");
    expect(formatUzDate(parseTelegramDate("2020-01-05T00:00:00")!)).toBe("5-yanvar, 2020");
  });
  it("rejects bad dates", () => {
    expect(parseTelegramDate("yesterday")).toBeNull();
    expect(parseTelegramDate(undefined)).toBeNull();
  });
});

describe("slugs", () => {
  it("removes apostrophes and lowercases", () => {
    expect(slugify("Oʻzbekiston: Gʻoya va ‘fikr’!")).toBe("ozbekiston-goya-va-fikr");
  });
  it("transliterates Cyrillic", () => {
    expect(slugify("Ўзбекистон ҳақида")).toBe("ozbekiston-haqida");
  });
  it("falls back when empty", () => {
    expect(slugify("!!!")).toBe("maqola");
  });
  it("makes unique slugs", () => {
    const used = new Set<string>();
    expect([uniqueSlug("a", used), uniqueSlug("a", used), uniqueSlug("a", used)]).toEqual([
      "a",
      "a-2",
      "a-3",
    ]);
  });
});

describe("text helpers", () => {
  it("normalizes apostrophes", () => {
    expect(normalizeApostrophes("oʻ ʼ ’ ` '")).toBe("o' ' ' ' '");
  });
  it("capitalizes first letter, even after punctuation", () => {
    expect(capitalize("oʻqish")).toBe("Oʻqish");
    expect(capitalize("«yaxshi»")).toBe("«Yaxshi»");
  });
  it("cuts at a word boundary", () => {
    expect(cutAtWord("bir ikki uch toʻrt besh", 12)).toBe("bir ikki…");
    expect(cutAtWord("qisqa", 12)).toBe("qisqa");
  });
  it("splits first sentence and ignores abbreviations", () => {
    expect(firstSentence("Bu 5 kg. mahsulot. Keyingi gap.").sentence).toBe("Bu 5 kg. mahsulot.");
    expect(firstSentence("A. Rahimov kitob yozdi. Ikkinchi.").sentence).toBe(
      "A. Rahimov kitob yozdi.",
    );
    expect(firstSentence("Qanday? Mana shunday.").sentence).toBe("Qanday?");
    expect(firstSentence("Nuqtasiz matn").rest).toBe("");
  });
});
