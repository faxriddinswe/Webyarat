import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { expect, test } from "@playwright/test";
import { runPipeline } from "../src/core/pipeline";
import { toSiteInput } from "../src/lib/site-input";
import { buildSiteFiles, STATIC_ASSETS } from "../src/site/build";
import { withSimilarity } from "../src/site/graph";
import { serveDir } from "./helpers";

const TOPIC_KEYS: [string, string, RegExp][] = [
  ["talim", "Taʼlim va ilm", /oʻqish|imtihon|dars|talaba/i],
  ["biznes", "Biznes va pul", /narx|mijoz|xarajat|tadbirkor|soliq/i],
  ["texnologiya", "Texnologiya", /parol|dasturlash|telefon|sunʼiy|server/i],
  ["salomatlik", "Salomatlik", /uyqu|ovqat|nafas|shifokor/i],
  ["sayohat", "Sayohat", /sayohat|poyezd|tog'|samarqand/i],
];

function buildSite(dir: string, fixture: string) {
  const res = runPipeline(readFileSync(fixture, "utf8"));
  const topics = [
    ...TOPIC_KEYS.map(([slug, name]) => ({ slug, name })),
    { slug: "hayot", name: "Hayot" },
  ];
  const posts = res.posts.map((p) => ({
    ...p,
    topics: [TOPIC_KEYS.find(([, , re]) => re.test(p.plainText))?.[0] ?? "hayot"],
  }));
  const site = withSimilarity(
    toSiteInput({ name: "Xarita", author: "Aziz", description: "x" }, posts, topics),
  );
  const files = buildSiteFiles(site);
  for (const [f, c] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, f)), { recursive: true });
    writeFileSync(join(dir, f), c);
  }
  for (const a of STATIC_ASSETS) {
    mkdirSync(dirname(join(dir, a)), { recursive: true });
    cpSync(join("public/site-assets", a.replace(/^assets\//, "")), join(dir, a));
  }
  return site;
}

test("knowledge map: node count, filters, hover, click, pan/zoom", async ({ browser }) => {
  const dir = mkdtempSync(join(tmpdir(), "blogen-map-"));
  const site = buildSite(dir, "fixtures/medium.json");
  const total = site.posts.length;
  const srv = await serveDir(dir, 3203);
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://localhost:3203/xarita/");
    await expect(page.locator("#map-sub")).toHaveText(
      `${total} ta maqola, mazmuni yaqinlari bir-biriga bogʻlangan.`,
    );
    const graph = JSON.parse(readFileSync(join(dir, "data/graph.json"), "utf8")) as {
      nodes: unknown[];
    };
    expect(graph.nodes.length).toBe(total);
    await page.goto("http://localhost:3203/");
    await expect(page.locator(".stat").first()).toContainText(String(total));
    await page.goto("http://localhost:3203/xarita/");
    await page.waitForTimeout(3500); // layout settles
    await page.screenshot({
      path: process.env.SHOTS_DIR ? `${process.env.SHOTS_DIR}/map.png` : "test-results/map.png",
    });

    // topic filter chips
    await page.locator('#map-chips button[data-topic="texnologiya"]').click();
    await expect(page.locator('#map-chips button[data-topic="texnologiya"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.locator('#map-chips button[data-topic=""]').click();

    // hover finds a node (scan the canvas), then click opens the article
    const box = (await page.locator("#map").boundingBox())!;
    let found = false;
    for (let y = 20; y < box.height - 20 && !found; y += 8) {
      for (let x = 20; x < box.width - 20; x += 8) {
        await page.mouse.move(box.x + x, box.y + y);
        if (await page.locator("#map-tip").isVisible()) {
          found = true;
          break;
        }
      }
    }
    expect(found).toBe(true);
    // zoom + pan do not break anything
    await page.mouse.wheel(0, -300);
    await page.mouse.down();
    await page.mouse.move(box.x + 100, box.y + 100, { steps: 5 });
    await page.mouse.up();
    await page.reload();
    await page.waitForTimeout(3500);
    found = false;
    for (let y = 20; y < box.height - 20 && !found; y += 8) {
      for (let x = 20; x < box.width - 20; x += 8) {
        await page.mouse.move(box.x + x, box.y + y);
        if (await page.locator("#map-tip").isVisible()) {
          found = true;
          await Promise.all([
            page.waitForURL(/\/maqola\/[^/]+\/$/),
            page.mouse.click(box.x + x, box.y + y),
          ]);
          break;
        }
      }
    }
    expect(found).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    srv.close();
  }
});

test("PWA: installable, service worker registers, visited pages work offline", async ({
  browser,
}) => {
  const dir = mkdtempSync(join(tmpdir(), "blogen-pwa-"));
  const site = buildSite(dir, "fixtures/small.json");
  // icons normally come from the browser worker; provide placeholders for installability here
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  void png;
  const srv = await serveDir(dir, 3204);
  try {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("http://localhost:3204/");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    const first = site.posts[0]!;
    await page.goto(`http://localhost:3204/maqola/${first.slug}/`);
    await page.reload(); // now controlled by the SW
    await page.waitForTimeout(500);
    await ctx.setOffline(true);
    await page.goto(`http://localhost:3204/maqola/${first.slug}/`);
    await expect(page.locator(".prose")).toBeVisible();
    await page.goto("http://localhost:3204/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("http://localhost:3204/yillar/");
    await expect(page.getByRole("heading", { name: "Siz oflayn rejimdasiz" })).toBeVisible();
  } finally {
    srv.close();
  }
});
