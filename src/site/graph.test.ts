import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { runPipeline } from "@/core/pipeline";
import { tokenize, topNeighbors } from "@/core/similarity";
import { toSiteInput } from "@/lib/site-input";
import { buildSiteFiles } from "./build";
import { withSimilarity } from "./graph";

describe("tokenize", () => {
  it("normalizes apostrophes, drops stop words and short tokens, strips suffixes", () => {
    const t = tokenize("Oʻqish va oʻqituvchilarning bilan 2026 uchun kitoblar");
    expect(t).toContain("o'qish");
    expect(t).not.toContain("va");
    expect(t).not.toContain("2026");
    expect(t).toContain("kitob");
  });
});

describe("topNeighbors", () => {
  const docs = [
    {
      id: 1,
      title: "Parollar xavfsizligi",
      text: "parol xavfsizlik himoya hisob parollarni saqlash",
      topics: ["t"],
    },
    {
      id: 2,
      title: "Parollarni saqlash",
      text: "parol saqlash xavfsizlik menejer hisob himoya",
      topics: ["t"],
    },
    {
      id: 3,
      title: "Sayohat rejasi",
      text: "samarqand sayohat poyezd mehmonxona yo'l",
      topics: ["s"],
    },
    {
      id: 4,
      title: "Yolg'iz post",
      text: "mutlaqo boshqa narsa haqida gap ketadi bu yerda",
      topics: [],
    },
  ];
  it("links similar documents and leaves unrelated ones without neighbours", () => {
    const r = topNeighbors(docs, { maxDfShare: 1 });
    expect(r.get(1)![0]!.id).toBe(2);
    expect(r.get(3)).toEqual([]);
    expect(r.get(4)).toEqual([]);
  });
  it("shared topics boost the score", () => {
    const base = topNeighbors(
      docs.map((d) => ({ ...d, topics: [] })),
      { maxDfShare: 1 },
    );
    const boosted = topNeighbors(docs, { maxDfShare: 1 });
    expect(boosted.get(1)![0]!.score).toBeGreaterThan(base.get(1)![0]!.score);
  });
});

describe("graph on fixtures", () => {
  it("every published article is a node; counts match everywhere; 3000 posts under 20 s", () => {
    const res = runPipeline(readFileSync("fixtures/large.json", "utf8"));
    const site = toSiteInput({ name: "S", author: "A", description: "" }, res.posts);
    const t0 = performance.now();
    const enriched = withSimilarity(site);
    const ms = performance.now() - t0;
    expect(ms).toBeLessThan(20_000);
    const n = site.posts.length;
    expect(n).toBeGreaterThan(2000);
    expect(enriched.graph!.nodes.length).toBe(n);
    const ids = new Set(enriched.graph!.nodes.map((x) => x.id));
    expect(enriched.graph!.edges.every((e) => ids.has(e.source) && ids.has(e.target))).toBe(true);
    expect(enriched.posts.every((p) => p.related.length <= 3)).toBe(true);
    const files = buildSiteFiles(enriched);
    expect(files["xarita/index.html"]).toContain(
      `${n} ta maqola, mazmuni yaqinlari bir-biriga bogʻlangan.`,
    );
    expect(files["index.html"]).toContain(`<strong>${n}</strong><span>maqola`);
    console.log(
      `similarity for ${n} posts: ${Math.round(ms)} ms, edges: ${enriched.graph!.edges.length}`,
    );
  }, 60_000);
});
