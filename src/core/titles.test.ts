import { describe, expect, it } from "vitest";
import { toLines } from "./markdown";
import { extractTitle } from "./titles";

const t = (s: string) => extractTitle(toLines(s));

describe("extractTitle", () => {
  it("uses a short first line as title and removes it from the body", () => {
    const r = t("Oʻqish odati\n\nBirinchi gap shu. Ikkinchi gap.");
    expect(r.title).toBe("Oʻqish odati");
    expect(r.bodyMd).toBe("Birinchi gap shu. Ikkinchi gap.");
    expect(r.excerpt).toBe("Birinchi gap shu. Ikkinchi gap.");
  });
  it("takes only the first sentence when there is no title line", () => {
    const r = t(
      "Bugun yangi narsa oʻrgandim. U juda foydali boʻldi va men uni doʻstlarimga ham aytdim.",
    );
    expect(r.title).toBe("Bugun yangi narsa oʻrgandim.");
    expect(r.excerpt.startsWith("U juda")).toBe(true);
    expect(r.bodyMd.startsWith("U juda")).toBe(true);
  });
  it("never cuts a title mid-sentence without an ellipsis", () => {
    const long = "Bu juda uzun gap ".repeat(12).trim() + ". Keyingi gap.";
    const r = t(long);
    expect(r.title.length).toBeLessThanOrEqual(121);
    expect(r.title.endsWith("…")).toBe(true);
    expect(r.title).not.toMatch(/\s…$/);
  });
  it("capitalizes a lowercase title and excerpt", () => {
    const r = t("bugun ertalab sayr qildim. keyin uyga qaytdim va dam oldim.");
    expect(r.title[0]).toBe("B");
    expect(r.excerpt[0]).toBe("K");
  });
  it("long first line falls back to first sentence", () => {
    const line = "Mana " + "juda uzun sarlavha ".repeat(8) + "oxiri.";
    const r = t(line + "\nIkkinchi qator matni.");
    expect(r.title.length).toBeLessThanOrEqual(121);
  });
  it("excerpt is limited to ~200 chars with ellipsis", () => {
    const r = t("Sarlavha\n\n" + "Bu oddiy gap matni. ".repeat(30));
    expect(r.excerpt.length).toBeLessThanOrEqual(201);
    expect(r.excerpt.endsWith("…")).toBe(true);
  });
});
