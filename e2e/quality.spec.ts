import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { buildSite, serveDir } from "./helpers";

async function upload(page: Page, fixture: string) {
  await page.goto("/");
  await page.setInputFiles('input[type="file"]', fixture);
  await page.getByLabel("Sayt nomi").fill("Sinov sayti");
  await page.getByLabel("Muallif ismi").fill("Aziz Rahimov");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Saytni yaratish" }).click();
}

async function audit(page: Page, label: string) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const bad = r.violations.map(
    (v) =>
      `${v.id}: ${v.nodes
        .map((n) => n.target.join(" "))
        .slice(0, 3)
        .join(" | ")}`,
  );
  expect(bad, label).toEqual([]);
}

test("review state survives a refresh (IndexedDB)", async ({ page }) => {
  await upload(page, "fixtures/small.json");
  await page.getByRole("button", { name: "Mavzularsiz davom etish" }).click();
  await expect(page.getByRole("heading", { name: "Natijani koʻrib chiqing" })).toBeVisible();
  await page.getByRole("button", { name: "Chiqarish" }).first().click();
  const pub = await page.getByRole("tab", { name: /Saytga chiqadi/ }).textContent();
  await page.waitForTimeout(1500); // debounce
  await page.reload();
  await expect(page.getByText("Oldingi ish topildi")).toBeVisible();
  await page.getByRole("button", { name: "Davom etish" }).click();
  await expect(page.getByRole("tab", { name: /Saytga chiqadi/ })).toHaveText(pub!);
});

test("long lists are virtualized", async ({ page }) => {
  await upload(page, "fixtures/large.json");
  await page.getByRole("button", { name: "Mavzularsiz davom etish" }).click();
  await expect(page.getByRole("heading", { name: "Natijani koʻrib chiqing" })).toBeVisible({
    timeout: 60_000,
  });
  const n = Number(
    /(\d+)/.exec((await page.getByRole("tab", { name: /Saytga chiqadi/ }).textContent())!)![1],
  );
  expect(n).toBeGreaterThan(2000);
  expect(await page.locator('[role="listitem"]').count()).toBeLessThan(40);
  await page.locator('[role="list"]').evaluate((el) => (el.scrollTop = 50_000));
  await expect(page.locator('[role="listitem"]').first()).toBeVisible();
  expect(await page.locator('[role="listitem"]').count()).toBeLessThan(40);
});

for (const theme of ["dark", "light"]) {
  test(`accessibility (WCAG AA) of the generator, ${theme}`, async ({ page }) => {
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await page.goto("/");
    await audit(page, "upload");
    await page.goto("/qanday-ishlaydi");
    await audit(page, "qanday-ishlaydi");
    await page.goto("/maxfiylik");
    await audit(page, "maxfiylik");
    await upload(page, "fixtures/small.json");
    await expect(page.getByText(/Bugungi bepul AI limiti tugadi/)).toBeVisible();
    await audit(page, "analysis");
    await page.getByRole("button", { name: "Mavzularsiz davom etish" }).click();
    await expect(page.getByRole("heading", { name: "Natijani koʻrib chiqing" })).toBeVisible();
    await audit(page, "review");
    await page.getByRole("button", { name: /^\+ Mavzu qoʻshish/ }).click();
    await page.getByLabel("Yangi mavzu nomi").fill("Sinov mavzusi");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Chiqarish" }).first().click();
    await page.getByRole("button", { name: "Saytni yasash" }).click();
    await page.getByRole("link", { name: /Zip faylni yuklab olish/ }).waitFor({ timeout: 60_000 });
    await audit(page, "done");
  });

  test(`accessibility (WCAG AA) of the generated site, ${theme}`, async ({ browser }) => {
    const dir = mkdtempSync(join(tmpdir(), "blogen-a11y-"));
    const site = buildSite(dir, "fixtures/medium.json");
    const srv = await serveDir(dir, theme === "dark" ? 3205 : 3206);
    try {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const page = await ctx.newPage();
      const base = `http://localhost:${theme === "dark" ? 3205 : 3206}`;
      for (const path of [
        "/",
        "/maqolalar/",
        `/maqola/${site.posts[0]!.slug}/`,
        "/mavzular/",
        `/mavzu/${site.topics[0]!.slug}/`,
        "/yillar/",
        "/xarita/",
        "/qidiruv/?q=parol",
        "/offline.html",
      ]) {
        await page.goto(base + path);
        await page.waitForTimeout(path === "/xarita/" ? 600 : 100);
        await audit(page, path);
      }
      const mobile = await browser.newContext({ viewport: { width: 360, height: 740 } });
      await mobile.addInitScript((t) => localStorage.setItem("theme", t), theme);
      const mp = await mobile.newPage();
      await mp.goto(base + "/");
      await audit(mp, "mobile home");
    } finally {
      srv.close();
    }
  });
}
