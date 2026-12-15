import { expect, test } from "@playwright/test";

// Manual: AI_E2E=1 pnpm exec next start -p 3101 (with a real key in .env.local), then
// AI_E2E=1 pnpm exec playwright test e2e/ai-real.spec.ts
test.skip(!process.env.AI_E2E, "uses the real Gemini quota");
test.use({ baseURL: "http://localhost:3101" });

test("medium fixture: topics are reasonable and balanced", async ({ page }) => {
  test.setTimeout(600_000);
  await page.goto("/");
  await page.setInputFiles('input[type="file"]', "fixtures/medium.json");
  await page.getByLabel("Sayt nomi").fill("AI sinov");
  await page.getByLabel("Muallif ismi").fill("Sinov");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Saytni yaratish" }).click();
  await expect(page.getByRole("heading", { name: "Natijani koʻrib chiqing" })).toBeVisible({
    timeout: 540_000,
  });
  const topicHeading = await page.getByRole("heading", { name: /Mavzular · \d+/ }).textContent();
  const n = Number(/(\d+)/.exec(topicHeading!)![1]);
  console.log("topics:", n);
  expect(n).toBeGreaterThanOrEqual(5);
  const pubText = await page.getByRole("tab", { name: /Saytga chiqadi/ }).textContent();
  const total = Number(/(\d+)/.exec(pubText!)![1]);
  const rows = await page.locator("ul >> li").filter({ hasText: /\d+$/ }).allTextContents();
  console.log("published:", total, rows.slice(0, 20));
  const counts = (
    await page
      .locator("aside, div")
      .locator("li:has(button[aria-label$='tahrirlash'])")
      .allTextContents()
  ).map((t) => Number(/(\d+)\s*$/.exec(t)?.[1] ?? 0));
  console.log("topic counts:", counts);
  for (const c of counts) expect(c / total).toBeLessThanOrEqual(0.3);
});
