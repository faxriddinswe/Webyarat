import { formatUzDate, yearOf } from "@/core/dates";
import { esc, safeJson } from "./escape";
import { icon } from "./icons";
import { renderMarkdown } from "./render-md";
import { PAGE_SIZE, type SiteInput, type SitePost, type SiteTopic } from "./model";

export interface Ctx {
  site: SiteInput;
  byId: Map<number, SitePost>;
  topicBySlug: Map<string, SiteTopic>;
  /** Newest first. */
  sorted: SitePost[];
  hasTopics: boolean;
  hasGraph: boolean;
}

export function makeCtx(site: SiteInput): Ctx {
  const sorted = [...site.posts].sort((a, b) => b.ts - a.ts);
  return {
    site,
    byId: new Map(site.posts.map((p) => [p.id, p])),
    topicBySlug: new Map(site.topics.map((t) => [t.slug, t])),
    sorted,
    hasTopics: site.topics.length > 0,
    hasGraph: Boolean(site.graph),
  };
}

const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");if(!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t;var f=localStorage.getItem("fs");if(f)document.documentElement.style.setProperty("--fs",f+"px")}catch(e){}})()`;

const pluralYear = (n: number) => `${n}`;

export interface PageOpts {
  title: string;
  description: string;
  path: string;
  nav?: string;
  body: string;
  og?: { type: "website" | "article"; published?: string };
  jsonLd?: unknown;
  noindex?: boolean;
  extraScripts?: string[];
}

function absUrl(ctx: Ctx, path: string): string | null {
  return ctx.site.siteUrl ? ctx.site.siteUrl.replace(/\/$/, "") + path : null;
}

function navItem(href: string, label: string, ic: string, key: string, active?: string): string {
  const cur = active === key ? ' aria-current="page"' : "";
  return `<a href="${href}" class="nav-item"${cur}>${icon(ic)}<span>${label}</span></a>`;
}

export function layout(ctx: Ctx, o: PageOpts): string {
  const { site } = ctx;
  const canonical = absUrl(ctx, o.path);
  const fullTitle = o.path === "/" ? o.title : `${o.title} · ${site.name}`;
  const nav = [
    navItem("/", "Bosh sahifa", "home", "home", o.nav),
    navItem("/maqolalar/", "Maqolalar", "articles", "articles", o.nav),
    ctx.hasTopics ? navItem("/mavzular/", "Mavzular", "tag", "topics", o.nav) : "",
    navItem("/yillar/", "Yillar", "calendar", "years", o.nav),
    ctx.hasGraph ? navItem("/xarita/", "Xarita", "map", "map", o.nav) : "",
  ].join("");
  const og = o.og
    ? `<meta property="og:type" content="${o.og.type}"><meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.description)}"><meta property="og:site_name" content="${esc(site.name)}">${canonical ? `<meta property="og:url" content="${esc(canonical)}">` : ""}`
    : "";
  return `<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(o.description)}">
${o.noindex ? '<meta name="robots" content="noindex">' : ""}${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ""}
<meta name="theme-color" content="#F6F1E7" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1C1A17" media="(prefers-color-scheme: dark)">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
${og}
<link rel="preload" href="/assets/fonts/literata-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/style.css">
<script>${THEME_SCRIPT}</script>
${o.jsonLd ? `<script type="application/ld+json">${safeJson(o.jsonLd)}</script>` : ""}
</head>
<body>
<a class="skip" href="#content">Asosiy mazmunga oʻtish</a>
<div class="app">
<aside class="sidebar" id="sidebar" aria-label="Asosiy menyu">
<a class="brand" href="/"><span class="brand-name">${esc(site.author)}</span><span class="brand-sub">Maqolalar arxivi</span></a>
<nav class="nav">${nav}</nav>
</aside>
<div class="scrim" id="scrim" hidden></div>
<div class="main">
<header class="topbar">
<button class="icon-btn menu-btn" id="menu" type="button" aria-label="Menyuni ochish" aria-controls="sidebar" aria-expanded="false">${icon("menu")}</button>
<a class="topbar-title" href="/">${esc(site.author)}</a>
<form class="search" action="/qidiruv/" method="get" role="search">${icon("search", 18)}<input type="search" name="q" placeholder="Qidirish" aria-label="Qidirish" autocomplete="off"></form>
<button class="pill-btn" id="install" type="button" hidden>${icon("download", 16)}Ilovani oʻrnatish</button>
<p class="ios-hint" id="ios-hint" hidden>Ulashish → Bosh ekranga qoʻshish</p>
<button class="icon-btn" id="theme" type="button" aria-label="Mavzuni almashtirish"><span class="sun">${icon("sun")}</span><span class="moon">${icon("moon")}</span></button>
</header>
<main id="content" class="content">
${o.body}
</main>
<footer class="footer">© ${esc(site.author)} · Blogen bilan yaratilgan</footer>
</div>
</div>
<script src="/assets/app.js" defer></script>
${(o.extraScripts ?? []).map((s) => `<script src="${s}" defer></script>`).join("\n")}
</body>
</html>`;
}

function topicPills(ctx: Ctx, p: SitePost): string {
  const pills = p.topics
    .map((s) => ctx.topicBySlug.get(s))
    .filter((t): t is SiteTopic => Boolean(t))
    .map((t) => `<a class="pill" href="/mavzu/${esc(t.slug)}/">${esc(t.name)}</a>`);
  return pills.length ? `<span class="pills">${pills.join("")}</span>` : "";
}

function row(ctx: Ctx, p: SitePost): string {
  return `<li><a class="row" href="/maqola/${esc(p.slug)}/"><span class="row-title">${esc(p.title)}</span><span class="row-meta">${esc(formatUzDate(p.ts))} · ${p.minutes} daqiqa</span></a></li>`;
}

function groupedList(ctx: Ctx, posts: SitePost[]): string {
  const groups = new Map<number, SitePost[]>();
  for (const p of posts) {
    const y = yearOf(p.ts);
    groups.set(y, [...(groups.get(y) ?? []), p]);
  }
  return [...groups.entries()]
    .map(
      ([y, ps]) =>
        `<section class="year-group"><h2 class="label">${y}</h2><ul class="list">${ps.map((p) => row(ctx, p)).join("")}</ul></section>`,
    )
    .join("");
}

export function years(ctx: Ctx): { year: number; posts: SitePost[] }[] {
  const m = new Map<number, SitePost[]>();
  for (const p of ctx.sorted) m.set(yearOf(p.ts), [...(m.get(yearOf(p.ts)) ?? []), p]);
  return [...m.entries()].map(([year, posts]) => ({ year, posts })).sort((a, b) => b.year - a.year);
}

function topicCounts(ctx: Ctx): { topic: SiteTopic; count: number }[] {
  return ctx.site.topics
    .map((topic) => ({
      topic,
      count: ctx.site.posts.filter((p) => p.topics.includes(topic.slug)).length,
    }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function homePage(ctx: Ctx): string {
  const { site } = ctx;
  const ys = years(ctx);
  const latest = ctx.sorted[0];
  const stats = [
    [site.posts.length, "maqola"],
    [ys.length, "yil"],
    ...(ctx.hasTopics ? [[topicCounts(ctx).length, "mavzu"]] : []),
  ];
  const chips = [
    `<a class="chip" href="/maqolalar/" aria-current="true">Hammasi</a>`,
    ...ys.map((y) => `<a class="chip" href="/yil/${y.year}/">${pluralYear(y.year)}</a>`),
  ].join("");
  const topics = ctx.hasTopics
    ? `<section><h2 class="label">Mavzular boʻyicha</h2><div class="grid">${topicCounts(ctx)
        .map(
          ({ topic, count }) =>
            `<a class="card topic-card" href="/mavzu/${esc(topic.slug)}/"><strong>${esc(topic.name)}</strong><span>${count} maqola</span></a>`,
        )
        .join("")}</div></section>`
    : "";
  const body = `<h1 class="hero">Yillar davomida yozilgan fikrlar, bir joyda</h1>
${site.description ? `<p class="lead">${esc(site.description)}</p>` : ""}
<div class="stats">${stats.map(([n, l]) => `<div class="card stat"><strong>${n}</strong><span>${l}</span></div>`).join("")}</div>
${
  latest
    ? `<section><h2 class="label">Soʻnggi maqola</h2><a class="card latest" href="/maqola/${esc(latest.slug)}/"><h3>${esc(latest.title)}</h3>${latest.excerpt ? `<p>${esc(latest.excerpt)}</p>` : ""}<span class="meta">${esc(formatUzDate(latest.ts))} · ${latest.minutes} daqiqalik oʻqish</span></a>${topicPills(ctx, latest)}</section>`
    : ""
}
<nav class="chips" aria-label="Yillar">${chips}</nav>
${topics}
<section><h2 class="label">Soʻnggi maqolalar</h2>${groupedList(ctx, ctx.sorted.slice(0, 20))}<p><a class="more" href="/maqolalar/">Barcha maqolalar ${icon("right", 16)}</a></p></section>`;
  return layout(ctx, {
    title: site.name,
    description: site.description || `${site.author} maqolalari arxivi`,
    path: "/",
    nav: "home",
    body,
    og: { type: "website" },
  });
}

export function articlesPage(ctx: Ctx, page: number, pages: number): string {
  const slice = ctx.sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const href = (n: number) => (n === 1 ? "/maqolalar/" : `/maqolalar/${n}/`);
  const pager =
    pages > 1
      ? `<nav class="pager" aria-label="Sahifalar">${page > 1 ? `<a href="${href(page - 1)}" rel="prev">${icon("left", 16)} Oldingi</a>` : "<span></span>"}<span>${page} / ${pages}</span>${page < pages ? `<a href="${href(page + 1)}" rel="next">Keyingi ${icon("right", 16)}</a>` : "<span></span>"}</nav>`
      : "";
  return layout(ctx, {
    title: page === 1 ? "Maqolalar" : `Maqolalar — ${page}-sahifa`,
    description: `${ctx.site.author} maqolalari: ${ctx.site.posts.length} ta maqola.`,
    path: href(page),
    nav: "articles",
    body: `<h1>Maqolalar</h1><p class="lead">${ctx.site.posts.length} ta maqola</p>${groupedList(ctx, slice)}${pager}`,
  });
}

export function articlePage(ctx: Ctx, p: SitePost, idx: number): string {
  const { site } = ctx;
  const newer = ctx.sorted[idx - 1];
  const older = ctx.sorted[idx + 1];
  const related = p.related.map((id) => ctx.byId.get(id)).filter((x): x is SitePost => Boolean(x));
  const desc = p.excerpt || p.title;
  const url = absUrl(ctx, `/maqola/${p.slug}/`);
  const iso = new Date(p.ts).toISOString();
  const body = `<div class="progress" id="progress" aria-hidden="true"></div>
<article class="article">
<nav class="crumbs" aria-label="Yoʻl"><a href="/">Bosh sahifa</a> <span>›</span> <a href="/maqolalar/">Maqolalar</a></nav>
<div class="fs" role="group" aria-label="Shrift oʻlchami"><button type="button" id="fs-dec" aria-label="Shriftni kichraytirish">A−</button><button type="button" id="fs-inc" aria-label="Shriftni kattalashtirish">A+</button></div>
<div class="article-meta">${topicPills(ctx, p)}<time datetime="${iso}">${esc(formatUzDate(p.ts))}</time><span>${p.minutes} daqiqalik oʻqish</span></div>
<h1>${esc(p.title)}</h1>
<div class="prose">${renderMarkdown(p.bodyMd)}</div>
</article>
${related.length ? `<section class="related"><h2 class="label">Oʻxshash maqolalar</h2><div class="grid two">${related.map((r) => `<a class="card" href="/maqola/${esc(r.slug)}/"><strong>${esc(r.title)}</strong><span class="meta">${esc(formatUzDate(r.ts))}</span></a>`).join("")}</div></section>` : ""}
<nav class="prevnext" aria-label="Qoʻshni maqolalar">${older ? `<a href="/maqola/${esc(older.slug)}/" rel="prev"><span class="label">Oldingi</span>${esc(older.title)}</a>` : "<span></span>"}${newer ? `<a href="/maqola/${esc(newer.slug)}/" rel="next"><span class="label">Keyingi</span>${esc(newer.title)}</a>` : "<span></span>"}</nav>`;
  return layout(ctx, {
    title: p.title,
    description: desc,
    path: `/maqola/${p.slug}/`,
    nav: "articles",
    body,
    og: { type: "article" },
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: p.title,
      description: desc,
      datePublished: iso,
      author: { "@type": "Person", name: site.author },
      ...(url ? { mainEntityOfPage: url } : {}),
    },
  });
}

export function topicsIndex(ctx: Ctx): string {
  const cards = topicCounts(ctx)
    .map(
      ({ topic, count }) =>
        `<a class="card topic-card" href="/mavzu/${esc(topic.slug)}/"><strong>${esc(topic.name)}</strong>${topic.description ? `<span>${esc(topic.description)}</span>` : ""}<span class="meta">${count} maqola</span></a>`,
    )
    .join("");
  return layout(ctx, {
    title: "Mavzular",
    description: `${ctx.site.author} maqolalari mavzular boʻyicha.`,
    path: "/mavzular/",
    nav: "topics",
    body: `<h1>Mavzular</h1><div class="grid">${cards}</div>`,
  });
}

export function topicPage(ctx: Ctx, t: SiteTopic): string {
  const posts = ctx.sorted.filter((p) => p.topics.includes(t.slug));
  return layout(ctx, {
    title: t.name,
    description: t.description || `${t.name} mavzusidagi maqolalar`,
    path: `/mavzu/${t.slug}/`,
    nav: "topics",
    body: `<nav class="crumbs"><a href="/mavzular/">Mavzular</a></nav><h1>${esc(t.name)}</h1>${t.description ? `<p class="lead">${esc(t.description)}</p>` : ""}<p class="meta">${posts.length} maqola</p>${groupedList(ctx, posts)}`,
  });
}

export function yearsIndex(ctx: Ctx): string {
  const cards = years(ctx)
    .map(
      (y) =>
        `<a class="card topic-card" href="/yil/${y.year}/"><strong>${y.year}</strong><span class="meta">${y.posts.length} maqola</span></a>`,
    )
    .join("");
  return layout(ctx, {
    title: "Yillar",
    description: `${ctx.site.author} maqolalari yillar boʻyicha.`,
    path: "/yillar/",
    nav: "years",
    body: `<h1>Yillar</h1><div class="grid">${cards}</div>`,
  });
}

export function yearPage(ctx: Ctx, year: number, posts: SitePost[]): string {
  return layout(ctx, {
    title: `${year}-yil maqolalari`,
    description: `${year}-yilda yozilgan ${posts.length} ta maqola.`,
    path: `/yil/${year}/`,
    nav: "years",
    body: `<nav class="crumbs"><a href="/yillar/">Yillar</a></nav><h1>${year}</h1><p class="meta">${posts.length} maqola</p><ul class="list">${posts.map((p) => row(ctx, p)).join("")}</ul>`,
  });
}

export function searchPage(ctx: Ctx): string {
  return layout(ctx, {
    title: "Qidiruv",
    description: "Maqolalar boʻyicha qidiruv",
    path: "/qidiruv/",
    body: `<h1>Qidiruv</h1><form class="search search-big" action="/qidiruv/" method="get" role="search">${icon("search", 18)}<input type="search" id="q" name="q" placeholder="Maqola qidirish" aria-label="Qidirish" autocomplete="off" autofocus></form><p class="meta" id="count" aria-live="polite"></p><ul class="list" id="results"></ul><noscript><p>Qidiruv uchun JavaScript kerak.</p></noscript>`,
    extraScripts: ["/assets/vendor/minisearch.js", "/assets/search.js"],
    noindex: true,
  });
}

export function notFoundPage(ctx: Ctx): string {
  return layout(ctx, {
    title: "Sahifa topilmadi",
    description: "Sahifa topilmadi",
    path: "/404.html",
    noindex: true,
    body: `<h1>Sahifa topilmadi</h1><p class="lead">Bunday sahifa yoʻq yoki koʻchirilgan.</p><p><a class="more" href="/">Bosh sahifaga qaytish</a></p>`,
  });
}

export function mapPage(ctx: Ctx): string {
  const total = ctx.site.posts.length;
  const chips = ctx.hasTopics
    ? `<div class="chips map-chips" id="map-chips" role="group" aria-label="Mavzu filtri"><button type="button" class="chip" data-topic="" aria-pressed="true">Hammasi</button>${ctx.site.topics
        .map(
          (t) =>
            `<button type="button" class="chip" data-topic="${esc(t.slug)}" aria-pressed="false"><span class="dot" data-topic-dot="${esc(t.slug)}"></span>${esc(t.name)}</button>`,
        )
        .join("")}</div>`
    : "";
  return layout(ctx, {
    title: "Bilimlar xaritasi",
    description: `${total} ta maqola, mazmuni yaqinlari bir-biriga bogʻlangan.`,
    path: "/xarita/",
    nav: "map",
    body: `<h1>Bilimlar xaritasi</h1><p class="lead" id="map-sub">${total} ta maqola, mazmuni yaqinlari bir-biriga bogʻlangan.</p>${chips}<div class="map-wrap" id="map-wrap"><canvas id="map" role="img" aria-label="Maqolalar xaritasi: mazmuni yaqin maqolalar bir-biriga bogʻlangan"></canvas><div class="map-tip" id="map-tip" hidden></div></div><p class="meta">Tugunni bossangiz maqola ochiladi. Surish va kattalashtirish mumkin.</p><noscript><p>Xarita uchun JavaScript kerak. <a href="/maqolalar/">Maqolalar roʻyxati</a></p></noscript>`,
    extraScripts: ["/assets/graph.js"],
  });
}

export function offlinePage(ctx: Ctx): string {
  return layout(ctx, {
    title: "Oflayn",
    description: "Internet aloqasi yoʻq",
    path: "/offline.html",
    noindex: true,
    body: `<h1>Siz oflayn rejimdasiz</h1><p class="lead">Bu sahifa hali yuklab olinmagan. Avval ochilgan maqolalarni internetsiz ham oʻqishingiz mumkin.</p><p><a class="more" href="/">Bosh sahifa</a></p>`,
  });
}
