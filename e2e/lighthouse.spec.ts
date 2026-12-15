import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { chromium, expect, test } from "@playwright/test";
import { generateZip, serveDir, unzipTo } from "./helpers";

// Lighthouse (mobile emulation, simulated throttling) against the site generated from the medium fixture.
test("generated site meets Lighthouse targets", async ({ page }) => {
  test.setTimeout(600_000);
  const dir = mkdtempSync(join(tmpdir(), "blogen-lh-"));
  const zip = join(dir, "s.zip");
  await generateZip(page, "fixtures/medium.json", zip);
  const root = join(dir, "site");
  for (const [f, d] of Object.entries(unzipTo(zip))) {
    mkdirSync(dirname(join(root, f)), { recursive: true });
    writeFileSync(join(root, f), d);
  }
  const srv = await serveDir(root, 3207);
  const chrome = await chromium.launch({
    channel: "chrome",
    args: ["--remote-debugging-port=9333"],
  });
  try {
    const { default: lighthouse } = await import("lighthouse");
    const slug = (await page.evaluate(() => "")) || "";
    void slug;
    const urls = ["/", "/maqolalar/", "/xarita/", "/qidiruv/"];
    const first = Object.keys(unzipTo(zip)).find((n) => /^maqola\/[^/]+\/index\.html$/.test(n))!;
    urls.push("/" + first.replace("index.html", ""));
    for (const path of urls) {
      const res = await lighthouse(`http://localhost:3207${path}`, {
        port: 9333,
        output: "json",
        logLevel: "error",
        onlyCategories: ["performance", "accessibility", "best-practices"],
      });
      const c = res!.lhr.categories;
      const scores = Object.fromEntries(
        Object.entries(c).map(([k, v]) => [k, Math.round((v.score ?? 0) * 100)]),
      );
      const a = res!.lhr.audits;
      const m = Object.fromEntries(
        [
          "first-contentful-paint",
          "largest-contentful-paint",
          "total-blocking-time",
          "cumulative-layout-shift",
          "speed-index",
          "interactive",
        ].map((k) => [k, a[k]?.displayValue]),
      );
      console.log(path, JSON.stringify(scores), JSON.stringify(m));
      if (path === "/xarita/") {
        console.log(
          "LONG",
          JSON.stringify((a["long-tasks"]?.details as { items?: unknown[] })?.items?.slice(0, 12)),
        );
        console.log(
          "BOOT",
          JSON.stringify((a["mainthread-work-breakdown"]?.details as { items?: unknown[] })?.items),
        );
      }
      expect(scores.performance, `${path} performance`).toBeGreaterThanOrEqual(95);
      expect(scores.accessibility, `${path} a11y`).toBeGreaterThanOrEqual(95);
      expect(scores["best-practices"], `${path} best-practices`).toBeGreaterThanOrEqual(95);
    }
  } finally {
    await chrome.close();
    srv.close();
  }
});
