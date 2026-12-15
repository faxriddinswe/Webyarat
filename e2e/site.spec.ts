import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, test } from "@playwright/test";
import { generateZip, serveDir, unzipTo } from "./helpers";

test("generate zip → unzip → serve → site works", async ({ page, browser }) => {
  const dir = mkdtempSync(join(tmpdir(), "blogen-"));
  const zipPath = join(dir, "site.zip");
  const name = await generateZip(page, "fixtures/medium.json", zipPath);
  expect(name).toBe("aziz-rahimov-blogi-sayt.zip");

  const files = unzipTo(zipPath);
  const root = join(dir, "site");
  for (const [f, data] of Object.entries(files)) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), data);
  }
  const names = Object.keys(files);
  for (const f of [
    "index.html",
    "maqolalar/index.html",
    "yillar/index.html",
    "qidiruv/index.html",
    "404.html",
    "assets/style.css",
    "assets/app.js",
    "assets/fonts/literata-latin-wght-normal.woff2",
    "data/search-index.json",
    "robots.txt",
  ])
    expect(names, f).toContain(f);
  for (const [icon, size] of [
    ["icons/icon-192.png", 192],
    ["icons/icon-512.png", 512],
    ["icons/maskable-512.png", 512],
    ["icons/apple-touch-icon.png", 180],
  ] as const) {
    const png = files[icon]!;
    expect(png, icon).toBeTruthy();
    expect(Array.from(png.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
    const view = new DataView(png.buffer, png.byteOffset);
    expect([view.getUint32(16), view.getUint32(20)], icon).toEqual([size, size]);
  }
  for (const f of [
    "sw.js",
    "manifest.webmanifest",
    "offline.html",
    "xarita/index.html",
    "data/graph.json",
  ])
    expect(names, f).toContain(f);
  const articles = names.filter((n) => /^maqola\/[^/]+\/index\.html$/.test(n));
  expect(articles.length).toBeGreaterThan(300);
  expect(names.filter((n) => /^maqolalar(\/\d+)?\/index\.html$/.test(n)).length).toBe(
    Math.ceil(articles.length / 20),
  );

  // every internal link resolves
  const known = new Set(names);
  const dec = new TextDecoder();
  for (const n of names.filter((x) => x.endsWith(".html"))) {
    for (const m of dec.decode(files[n]).matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) {
      const p = m[1]!;
      const t = p.endsWith("/") ? p.slice(1) + "index.html" : p.slice(1);
      if (/^(icons\/|manifest\.webmanifest|assets\/)/.test(t) && !known.has(t)) {
        if (t.startsWith("assets/")) throw new Error(`${n} → ${p} missing`);
        continue;
      }
      expect(known.has(t), `${n} → ${p}`).toBe(true);
    }
  }

  const srv = await serveDir(root, 3201);
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await ctx.newPage();
    const errors: string[] = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.goto("http://localhost:3201/");
    await expect(p.getByRole("heading", { level: 1 })).toHaveText(
      "Yillar davomida yozilgan fikrlar, bir joyda",
    );
    // theme toggle
    const before = await p.evaluate(() => document.documentElement.dataset.theme);
    await p.locator("#theme").click();
    expect(await p.evaluate(() => document.documentElement.dataset.theme)).not.toBe(before);
    // search
    await p.goto("http://localhost:3201/qidiruv/?q=parol");
    await expect(p.locator("#results li").first()).toBeVisible({ timeout: 10_000 });
    // article page
    await p.goto("http://localhost:3201/maqolalar/");
    await p.locator(".row").first().click();
    await expect(p.locator(".prose")).toBeVisible();
    await expect(p.locator("#progress")).toBeAttached();
    // 404 page
    const r = await p.goto("http://localhost:3201/yoq-sahifa/");
    expect(r?.status()).toBe(404);
    // mobile drawer, no horizontal scroll
    const m = await browser.newContext({ viewport: { width: 360, height: 740 } });
    const mp = await m.newPage();
    await mp.goto("http://localhost:3201/");
    expect(await mp.evaluate(() => document.documentElement.scrollWidth <= 360)).toBe(true);
    await mp.locator("#menu").click();
    await expect(mp.locator("#sidebar")).toBeInViewport();
    // installable + service worker registered
    await p.goto("http://localhost:3201/");
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const cdp = await ctx.newCDPSession(p);
    await cdp.send("Page.enable");
    const { installabilityErrors } = (await cdp.send("Page.getInstallabilityErrors")) as {
      installabilityErrors: { errorId: string }[];
    };
    // Playwright contexts are incognito, which is the only acceptable blocker.
    expect(
      installabilityErrors.map((e) => e.errorId).filter((id) => id !== "in-incognito"),
    ).toEqual([]);
    expect(errors).toEqual([]);
  } finally {
    srv.close();
  }
});
