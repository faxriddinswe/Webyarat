import { formatUzDate, yearOf } from "@/core/dates";
import { esc } from "./escape";
import { PAGE_SIZE, type SiteInput } from "./model";
import { serviceWorkerSource } from "./sw";
import {
  articlePage,
  articlesPage,
  homePage,
  makeCtx,
  mapPage,
  offlinePage,
  notFoundPage,
  searchPage,
  topicPage,
  topicsIndex,
  yearPage,
  years,
  yearsIndex,
} from "./templates";

export type SiteFiles = Record<string, string>;

/** Static assets copied verbatim from /site-assets into the zip. */
export const STATIC_ASSETS = [
  "assets/style.css",
  "assets/app.js",
  "assets/search.js",
  "assets/graph.js",
  "assets/vendor/minisearch.js",
  "assets/fonts/literata-latin-wght-normal.woff2",
  "assets/fonts/literata-latin-ext-wght-normal.woff2",
  "assets/fonts/literata-latin-wght-italic.woff2",
  "assets/fonts/literata-latin-ext-wght-italic.woff2",
  "assets/fonts/inter-latin-wght-normal.woff2",
  "assets/fonts/inter-latin-ext-wght-normal.woff2",
  "assets/fonts/LICENSE-literata.txt",
  "assets/fonts/LICENSE-inter.txt",
];

function faviconSvg(author: string): string {
  const initial = esc((Array.from(author.trim())[0] ?? "B").toUpperCase());
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#2F6F6A"/><text x="32" y="44" font-family="Georgia,serif" font-size="34" font-weight="700" text-anchor="middle" fill="#F6F1E7">${initial}</text></svg>`;
}

export function buildSiteFiles(site: SiteInput): SiteFiles {
  const ctx = makeCtx(site);
  const files: SiteFiles = {};

  files["index.html"] = homePage(ctx);

  const pages = Math.max(1, Math.ceil(ctx.sorted.length / PAGE_SIZE));
  for (let n = 1; n <= pages; n++) {
    files[n === 1 ? "maqolalar/index.html" : `maqolalar/${n}/index.html`] = articlesPage(
      ctx,
      n,
      pages,
    );
  }
  ctx.sorted.forEach((p, i) => {
    files[`maqola/${p.slug}/index.html`] = articlePage(ctx, p, i);
  });

  if (ctx.hasTopics) {
    files["mavzular/index.html"] = topicsIndex(ctx);
    for (const t of site.topics) {
      if (ctx.sorted.some((p) => p.topics.includes(t.slug)))
        files[`mavzu/${t.slug}/index.html`] = topicPage(ctx, t);
    }
  }

  files["yillar/index.html"] = yearsIndex(ctx);
  for (const y of years(ctx)) files[`yil/${y.year}/index.html`] = yearPage(ctx, y.year, y.posts);

  if (site.graph) {
    files["xarita/index.html"] = mapPage(ctx);
    files["data/graph.json"] = JSON.stringify({
      ...site.graph,
      topics: site.topics.map((t) => ({ slug: t.slug, name: t.name })),
    });
  }

  files["qidiruv/index.html"] = searchPage(ctx);
  files["404.html"] = notFoundPage(ctx);

  files["data/search-index.json"] = JSON.stringify(
    ctx.sorted.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      text: p.plainText.slice(0, 1200),
      date: formatUzDate(p.ts),
      year: yearOf(p.ts),
      topics: p.topics.map((s) => ctx.topicBySlug.get(s)?.name ?? s),
    })),
  );

  files["favicon.svg"] = faviconSvg(site.author);
  files["offline.html"] = offlinePage(ctx);
  files["manifest.webmanifest"] = JSON.stringify(
    {
      name: site.name,
      short_name: site.author.length > 14 ? site.author.slice(0, 14).trim() : site.author,
      description: site.description || `${site.author} maqolalari arxivi`,
      lang: "uz",
      start_url: "/",
      scope: "/",
      display: "standalone",
      background_color: "#F6F1E7",
      theme_color: "#F6F1E7",
      icons: [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
        {
          src: "/icons/maskable-512.png",
          sizes: "512x512",
          type: "image/png",
          purpose: "maskable",
        },
      ],
    },
    null,
    2,
  );
  files["sw.js"] = serviceWorkerSource(site.buildId, [
    "/",
    "/offline.html",
    "/favicon.svg",
    "/manifest.webmanifest",
    ...STATIC_ASSETS.filter((a) => !a.endsWith(".txt")).map((a) => "/" + a),
  ]);

  const base = site.siteUrl?.replace(/\/$/, "");
  files["robots.txt"] = `User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ""}`;
  if (base) {
    const urls = Object.keys(files)
      .filter((f) => f.endsWith("/index.html") && !f.startsWith("qidiruv/"))
      .map((f) => "/" + f.replace(/index\.html$/, ""))
      .concat("/");
    files["sitemap.xml"] =
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      [...new Set(urls)].map((u) => `<url><loc>${esc(base + u)}</loc></url>`).join("\n") +
      `\n</urlset>\n`;
  }
  return files;
}
