import { describe, expect, it } from "vitest";
import { esc } from "./escape";
import { renderMarkdown } from "./render-md";
import { buildSiteFiles } from "./build";
import type { SiteInput, SitePost } from "./model";

describe("escaping", () => {
  it("escapes html specials", () => {
    expect(esc(`<script>alert("x")&'</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&amp;&#39;&lt;/script&gt;",
    );
  });
  it("never passes raw html through markdown", () => {
    const html = renderMarkdown(
      "<img src=x onerror=alert(1)> **b** [x](javascript:alert(1)) [ok](https://a.uz)",
    );
    expect(html).not.toContain("<img");
    expect(html).not.toContain("javascript:");
    expect(html).toContain("<strong>b</strong>");
    expect(html).toContain(
      '<a href="https://a.uz" target="_blank" rel="noopener noreferrer">ok</a>',
    );
  });
  it("renders quotes, code, escapes and line breaks", () => {
    expect(renderMarkdown("> q1\n> q2")).toBe("<blockquote><p>q1<br>q2</p></blockquote>");
    expect(renderMarkdown("    a<b")).toBe("<pre><code>a&lt;b</code></pre>");
    expect(renderMarkdown("2 \\* 3\nikkinchi qator")).toBe("<p>2 * 3<br>ikkinchi qator</p>");
    expect(renderMarkdown("_it_ va `c<`")).toBe("<p><em>it</em> va <code>c&lt;</code></p>");
  });
});

function mkPosts(n: number): SitePost[] {
  return Array.from({ length: n }, (_, i) => ({
    id: i + 1,
    slug: `post-${i + 1}`,
    title: i === 0 ? `Xavfli <b>sarlavha</b> "${i}"` : `Sarlavha ${i + 1}`,
    bodyMd: "Matn **qalin**.\n\n> iqtibos",
    excerpt: "Qisqa tavsif.",
    plainText: "Matn qalin. iqtibos",
    ts: Date.UTC(2020 + (i % 5), i % 12, 10),
    minutes: 1,
    topics: [],
    related: [],
  }));
}
const site = (posts: SitePost[], extra: Partial<SiteInput> = {}): SiteInput => ({
  name: "Sinov",
  author: "Aziz <Rahimov>",
  description: "Tavsif & izoh",
  posts,
  topics: [],
  buildId: "t",
  ...extra,
});

describe("buildSiteFiles", () => {
  const files = buildSiteFiles(site(mkPosts(45)));
  it("creates the expected pages", () => {
    for (const f of [
      "index.html",
      "maqolalar/index.html",
      "maqolalar/2/index.html",
      "maqolalar/3/index.html",
      "yillar/index.html",
      "qidiruv/index.html",
      "404.html",
      "data/search-index.json",
      "robots.txt",
      "maqola/post-1/index.html",
    ])
      expect(files[f], f).toBeTruthy();
    expect(files["maqolalar/4/index.html"]).toBeUndefined();
    expect(files["sitemap.xml"]).toBeUndefined();
  });
  it("escapes user content everywhere", () => {
    const all = Object.entries(files)
      .filter(([k]) => k.endsWith(".html"))
      .map(([, v]) => v)
      .join("\n");
    expect(all).not.toContain("<b>sarlavha");
    expect(all).not.toContain("<Rahimov>");
    expect(all).toContain("Aziz &lt;Rahimov&gt;");
  });
  it("generates sitemap and canonical urls only with a site url", () => {
    const f = buildSiteFiles(site(mkPosts(3), { siteUrl: "https://aziz.vercel.app/" }));
    expect(f["sitemap.xml"]).toContain("https://aziz.vercel.app/maqola/post-1/");
    expect(f["index.html"]).toContain('rel="canonical" href="https://aziz.vercel.app/"');
    expect(files["index.html"]).not.toContain("canonical");
  });
  it("every root-relative link resolves to a generated file or asset", () => {
    const known = new Set(Object.keys(files));
    const staticOk = (p: string) =>
      /^\/(assets|icons)\//.test(p) || p === "/manifest.webmanifest" || p === "/favicon.svg";
    for (const [name, html] of Object.entries(files)) {
      if (!name.endsWith(".html")) continue;
      for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
        const p = m[1]!;
        if (staticOk(p)) continue;
        const target = p.endsWith("/") ? p.slice(1) + "index.html" : p.slice(1);
        expect(known.has(target), `${name} → ${p}`).toBe(true);
      }
    }
  });
});
