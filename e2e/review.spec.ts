import { expect, test } from "@playwright/test";
import { skipAi } from "./helpers";

test("upload fixture → review lists with reasons → move post", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles('input[type="file"]', "fixtures/small.json");
  await page.getByLabel("Sayt nomi").fill("Sinov sayti");
  await page.getByLabel("Muallif ismi").fill("Aziz Rahimov");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Saytni yaratish" }).click();
  await skipAi(page);
  await expect(page.getByRole("heading", { name: "Natijani koʻrib chiqing" })).toBeVisible();
  const pubTab = page.getByRole("tab", { name: /Saytga chiqadi/ });
  const excTab = page.getByRole("tab", { name: /Chiqarib tashlandi/ });
  await excTab.click();
  await expect(page.getByText("50 belgidan qisqa").first()).toBeVisible();
  await expect(page.getByText("Forward").first()).toBeVisible();
  const before = await pubTab.textContent();
  await page.getByRole("button", { name: "Qaytarish" }).first().click();
  expect(await pubTab.textContent()).not.toBe(before);
});

test("rejects a non-Telegram file", async ({ page }) => {
  await page.goto("/");
  await page.setInputFiles('input[type="file"]', {
    name: "x.json",
    mimeType: "application/json",
    buffer: Buffer.from('{"hello":1}'),
  });
  await page.getByLabel("Sayt nomi").fill("A");
  await page.getByLabel("Muallif ismi").fill("B");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Saytni yaratish" }).click();
  await expect(page.getByText("Bu fayl Telegram export fayliga oʻxshamaydi")).toBeVisible();
});

test("shows a clear confirmation once the file is accepted", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Fayl qabul qilindi")).toHaveCount(0);
  await page.setInputFiles("input[type=file]", "fixtures/small.json");
  await expect(page.getByText("Fayl qabul qilindi")).toBeVisible();
  await expect(page.getByText("small.json")).toBeVisible();
});
