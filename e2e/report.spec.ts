import { expect, test, type Page } from "@playwright/test";

const supportBot = {
  label: "Support bot",
  modelId: "gpt-4o",
  task: "chat",
  quality: "good-enough",
  requestsPerMonth: 160_000,
  inputTokens: 3_500,
  outputTokens: 300,
  repeatedInputPercent: 80,
  deferrablePercent: 0,
  cachesToday: false,
  batchesToday: false,
  stated: ["task"],
};

async function calculate(page: Page, line = supportBot) {
  await page.route("**/api/intake", (route) =>
    route.fulfill({ status: 200, json: { ok: true, lines: [line] } }),
  );
  await page.goto("/estimate");
  await page
    .getByLabel("Describe your workload")
    .fill("A support bot on GPT-4o, about 160k chats a month.");
  await page.getByRole("button", { name: "Fill in the form" }).click();
  await page.getByRole("button", { name: "Calculate savings" }).click();
  await expect(
    page.getByRole("region", { name: "Your estimate" }),
  ).toBeVisible();
}

const keep = (page: Page) =>
  page.getByRole("region", { name: "Keep this report" });

const submit = (page: Page) =>
  keep(page).getByRole("button", {
    name: /Ask for a call|Email me the link|Send my request|Notify me/,
  });

test("asks for an email only once the results are shown", async ({ page }) => {
  await page.goto("/estimate");
  await expect(page.getByLabel("Work email")).toHaveCount(0);
  await calculate(page);
  await expect(keep(page).getByLabel("Work email")).toBeVisible();
});

test("names a bad email address instead of sending it", async ({ page }) => {
  await calculate(page);
  await keep(page).getByLabel("Work email").fill("dana");
  await submit(page).click();
  await expect(keep(page).getByLabel("Work email")).toBeFocused();
  await expect(keep(page).getByLabel("Work email")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(keep(page)).toContainText("Enter an email address");
});

test("saves the report and shares it without the visitor's details", async ({
  page,
}) => {
  await calculate(page);
  await keep(page).getByLabel("Work email").fill("dana@acme.example");
  await keep(page).getByLabel("Company (optional)").fill("Acme Test Ltd");
  await keep(page).getByLabel("Role (optional)").fill("Head of platform");
  await submit(page).click();

  // The test server has no email service, and the page must say so.
  await expect(keep(page)).toContainText("no email is sent from this copy");
  const link = await keep(page).getByLabel("Link to this report").inputValue();
  expect(link).toMatch(/\/r\/[A-Za-z0-9_-]{12}$/);

  const response = await page.goto(link);
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    /a year to save|already close/,
  );
  await expect(
    page.getByRole("heading", { name: "The estimate" }),
  ).toBeVisible();

  const html = await page.content();
  expect(html).not.toContain("dana@acme.example");
  expect(html).not.toContain("Acme Test Ltd");
  expect(html).not.toContain("Head of platform");

  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
    "content",
    "summary_large_image",
  );
  const image = await page
    .locator('meta[property="og:image"]')
    .getAttribute("content");
  const picture = await page.request.get(image!);
  expect(picture.status()).toBe(200);
  expect(picture.headers()["content-type"]).toBe("image/png");

  // A reader can start their own estimate from the shared page.
  await page
    .getByRole("region", { name: "What would your bill be?" })
    .getByRole("link", { name: "Estimate your bill" })
    .click();
  await expect(page).toHaveURL(/\/estimate$/);
});

test("a share link made without an email works too", async ({ page }) => {
  await calculate(page);
  await keep(page).getByRole("button", { name: "Create a share link" }).click();
  const link = await keep(page).getByLabel("Link to this report").inputValue();
  expect((await page.goto(link))?.status()).toBe(200);
});

test("an unknown report is a plain 404", async ({ page }) => {
  const response = await page.goto("/r/AAAAAAAAAAAA");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "This page does not exist",
  );
});

test("a small wasteful bill is not called efficient", async ({ page }) => {
  await calculate(page, {
    ...supportBot,
    requestsPerMonth: 5_000,
    inputTokens: 1_000,
  });
  const results = page.getByRole("region", { name: "Your estimate" });
  await expect(results).toContainText("There is little to save at this size");
  await expect(results).not.toContainText("already efficient");
  await expect(keep(page)).toContainText("Tell me when prices drop");
});
