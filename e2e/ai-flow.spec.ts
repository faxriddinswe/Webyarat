import { expect, test, type Page } from "@playwright/test";

async function upload(page: Page) {
  await page.goto("/");
  await page.setInputFiles('input[type="file"]', "fixtures/small.json");
  await page.getByLabel("Sayt nomi").fill("Sinov");
  await page.getByLabel("Muallif ismi").fill("Aziz");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Saytni yaratish" }).click();
}

test("quota exhausted → own key panel → direct Gemini call, key never sent to our server", async ({
  page,
}) => {
  const ourApiCalls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/ai/") && r.method() === "POST") ourApiCalls.push(r.url());
  });
  let sawKeyHeader = "";
  await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
    const req = route.request();
    sawKeyHeader = req.headers()["x-goog-api-key"] ?? "";
    const prompt: string = JSON.parse(req.postData()!).contents[0].parts[0].text;
    let out: unknown;
    if (prompt.includes("Propose 8 to 12 topics")) {
      out = {
        topics: ["Taʼlim va ilm", "Biznes va pul", "Texnologiya"].map((name) => ({
          name,
          description: "tavsif",
        })),
      };
    } else {
      const items = JSON.parse(/<posts>\n([\s\S]*?)\n<\/posts>/.exec(prompt)![1]!) as {
        id: number;
      }[];
      out = {
        results: items.map((i) => ({ id: i.id, kind: "article", topics: ["talim-va-ilm"] })),
      };
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }],
      }),
    });
  });

  await upload(page);
  await expect(page.getByText(/Bugungi bepul AI limiti tugadi/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Bepul kalitni qanday olish mumkin" })).toBeVisible();
  await page.getByLabel("Gemini API kaliti").fill("TEST-KEY-1234567890");
  await page.getByRole("button", { name: "Kalit bilan davom etish" }).click();
  await expect(page.getByRole("heading", { name: "Natijani koʻrib chiqing" })).toBeVisible();
  expect(sawKeyHeader).toBe("TEST-KEY-1234567890");
  expect(ourApiCalls).toEqual([]);
  await expect(page.getByRole("heading", { name: /Mavzular · 1/ })).toBeVisible();
  await page
    .getByRole("button", { name: /mavzusini tahrirlash/ })
    .first()
    .click();
  await page.getByLabel("Mavzu nomi").fill("Ilm olish");
  await page.getByRole("button", { name: "Nomni saqlash" }).click();
  await expect(page.getByText("Ilm olish").first()).toBeVisible();
});

test("continue without topics skips AI entirely", async ({ page }) => {
  await upload(page);
  await page.getByRole("button", { name: "Mavzularsiz davom etish" }).click();
  await expect(page.getByRole("heading", { name: /Mavzular · 0/ })).toBeVisible();
});
