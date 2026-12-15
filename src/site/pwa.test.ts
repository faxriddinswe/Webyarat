import { describe, expect, it } from "vitest";
import { buildSiteFiles } from "./build";
import { initialsOf } from "./initials";
import type { SiteInput } from "./model";

const site: SiteInput = {
  name: "Aziz blogi",
  author: "Aziz Rahimov",
  description: "x",
  posts: [
    {
      id: 1,
      slug: "a",
      title: "A",
      bodyMd: "x",
      excerpt: "",
      plainText: "x",
      ts: 0,
      minutes: 1,
      topics: [],
      related: [],
    },
  ],
  topics: [],
  buildId: "abc123",
};

describe("PWA files", () => {
  const files = buildSiteFiles(site);
  it("manifest uses site name, author short name and standalone display", () => {
    const m = JSON.parse(files["manifest.webmanifest"]!);
    expect(m).toMatchObject({
      name: "Aziz blogi",
      short_name: "Aziz Rahimov",
      display: "standalone",
      start_url: "/",
    });
    expect(m.icons.map((i: { purpose: string }) => i.purpose)).toEqual(["any", "any", "maskable"]);
  });
  it("service worker is versioned per build and precaches the shell", () => {
    const sw = files["sw.js"]!;
    expect(sw).toContain('"blogen-abc123"');
    for (const p of [
      "/offline.html",
      "/assets/style.css",
      "/assets/app.js",
      "/assets/fonts/literata-latin-wght-normal.woff2",
    ])
      expect(sw).toContain(`"${p}"`);
    expect(files["offline.html"]).toContain("oflayn");
  });
  it("initials", () => {
    expect(initialsOf("Aziz Rahimov")).toBe("AR");
    expect(initialsOf("oʻtkir")).toBe("O");
    expect(initialsOf("")).toBe("B");
    expect(initialsOf("Aziz  Karim Oglu")).toBe("AK");
  });
});
