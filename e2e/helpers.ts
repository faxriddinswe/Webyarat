import { createServer, type Server } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { unzipSync } from "fflate";
import type { Page } from "@playwright/test";

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".txt": "text/plain",
  ".xml": "application/xml",
};

/** Static server for an unzipped site: folder/index.html + 404.html, like Vercel. */
export function serveDir(root: string, port: number): Promise<Server> {
  const srv = createServer((req, res) => {
    const url = decodeURIComponent((req.url ?? "/").split("?")[0]!);
    let file = normalize(join(root, url));
    if (!file.startsWith(root)) file = root;
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, "index.html");
    if (!existsSync(file)) {
      res.writeHead(404, { "content-type": TYPES[".html"]! });
      res.end(readFileSync(join(root, "404.html")));
      return;
    }
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
  });
  return new Promise((r) => srv.listen(port, () => r(srv)));
}

export function unzipTo(zipPath: string): Record<string, Uint8Array> {
  return unzipSync(new Uint8Array(readFileSync(zipPath)));
}

/** Without a server AI key the quota panel appears; continue without topics. */
export async function skipAi(page: Page) {
  await page.getByRole("button", { name: "Mavzularsiz davom etish" }).click();
}

export async function generateZip(page: Page, fixture: string, outPath: string, siteUrl = "") {
  await page.goto("/");
  await page.setInputFiles('input[type="file"]', fixture);
  await page.getByLabel("Sayt nomi").fill("Aziz Rahimov blogi");
  await page.getByLabel("Muallif ismi").fill("Aziz Rahimov");
  await page.getByLabel("Qisqa tavsif").fill("Oʻylar va kuzatuvlar.");
  if (siteUrl) {
    await page.getByText("Qoʻshimcha sozlamalar").click();
    await page.getByLabel(/Sayt manzili/).fill(siteUrl);
  }
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Saytni yaratish" }).click();
  await skipAi(page);
  await page.getByRole("button", { name: "Saytni yasash" }).click();
  const link = page.getByRole("link", { name: /Zip faylni yuklab olish/ });
  await link.waitFor({ timeout: 90_000 });
  const [dl] = await Promise.all([page.waitForEvent("download"), link.click()]);
  await dl.saveAs(outPath);
  return dl.suggestedFilename();
}
