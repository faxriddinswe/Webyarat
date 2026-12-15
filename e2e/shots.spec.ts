import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "@playwright/test";
import { generateZip, skipAi, serveDir, unzipTo } from "./helpers";

const OUT = process.env.SHOTS_DIR!;
test.skip(!process.env.SHOTS_DIR, "manual screenshots only");

test("screenshots", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await page.screenshot({ path: `${OUT}/gen-upload.png` });
  const dir = mkdtempSync(join(tmpdir(), "blogen-"));
  await page.setInputFiles('input[type="file"]', "fixtures/small.json");
  await page.getByLabel("Sayt nomi").fill("A");
  await page.getByLabel("Muallif ismi").fill("B");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Saytni yaratish" }).click();
  await skipAi(page);
  await page.getByRole("heading", { name: "Natijani koʻrib chiqing" }).waitFor();
  await page.screenshot({ path: `${OUT}/gen-review.png` });
  const m = await browser.newContext({ viewport: { width: 360, height: 740 } });
  const mp = await m.newPage();
  await mp.goto("http://localhost:3100/");
  await mp.screenshot({ path: `${OUT}/gen-upload-mobile.png` });

  const zip = join(dir, "s.zip");
  await generateZip(
    await (await browser.newContext()).newPage(),
    "fixtures/medium.json",
    zip,
  ).catch(() => 0);
  const files = unzipTo(zip);
  const root = join(dir, "site");
  for (const [f, d] of Object.entries(files)) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), d);
  }
  const srv = await serveDir(root, 3202);
  const first = Object.keys(files).find((n) => /^maqola\/.+\/index\.html$/.test(n))!;
  const url = "http://localhost:3202/" + first.replace("index.html", "");
  for (const [tag, w, h] of [
    ["d", 1280, 800],
    ["m", 360, 740],
  ] as const) {
    const c = await browser.newContext({ viewport: { width: w, height: h } });
    const p = await c.newPage();
    await p.goto("http://localhost:3202/");
    await p.screenshot({ path: `${OUT}/site-home-${tag}.png` });
    await p.goto(url);
    await p.screenshot({ path: `${OUT}/site-article-${tag}.png` });
    await p.locator("#theme").click();
    await p.screenshot({ path: `${OUT}/site-article-dark-${tag}.png` });
  }
  srv.close();
});
