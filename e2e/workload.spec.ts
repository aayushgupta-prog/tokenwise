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

function stubIntake(page: Page, body: unknown, status = 200) {
  return page.route("**/api/intake", (route) =>
    route.fulfill({ status, json: body }),
  );
}

async function describeWorkload(page: Page) {
  await page
    .getByLabel("Describe your workload")
    .fill("A support bot on GPT-4o, about 40k chats a month.");
  await page.getByRole("button", { name: "Fill in the form" }).click();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/estimate");
});

test("keeps the workload after a page reload", async ({ page }) => {
  await page.getByRole("button", { name: "Add a line" }).click();
  await page.getByLabel("Name").fill("Nightly summaries");
  await page.getByLabel("Current model").selectOption("claude-sonnet-5-5");
  await page.getByLabel("Task").selectOption("summarisation");
  await page.getByLabel("Requests a month").fill("30k");
  await page.getByLabel("Input tokens per request").fill("8,000");
  await page.getByLabel("Output tokens per request").fill("500");
  await page.getByLabel("Can wait a day").fill("100");

  await page.reload();

  await expect(page.getByLabel("Name")).toHaveValue("Nightly summaries");
  await expect(page.getByLabel("Current model")).toHaveValue(
    "claude-sonnet-5-5",
  );
  await expect(page.getByLabel("Task")).toHaveValue("summarisation");
  await expect(page.getByLabel("Requests a month")).toHaveValue("30k");
  await expect(page.getByLabel("Input tokens per request")).toHaveValue(
    "8,000",
  );
  await expect(page.getByLabel("Can wait a day")).toHaveValue("100");
});

test("falls back to the manual form when the AI is off", async ({ page }) => {
  await describeWorkload(page);
  await expect(page.getByRole("status")).toContainText(
    "The AI helper is turned off right now",
  );
  await expect(page.getByLabel("Current model")).toBeVisible();
});

test("falls back when the AI's answer fails the schema", async ({ page }) => {
  await stubIntake(page, {
    ok: true,
    lines: [{ ...supportBot, requestsPerMonth: -5 }],
  });
  await describeWorkload(page);
  await expect(page.getByRole("status")).toContainText("failed our checks");
  await expect(page.getByLabel("Requests a month")).toHaveValue("");
});

test("falls back when the AI call fails", async ({ page }) => {
  await page.route("**/api/intake", (route) => route.abort("failed"));
  await describeWorkload(page);
  await expect(page.getByRole("status")).toContainText("could not be reached");
  await expect(page.getByLabel("Current model")).toBeVisible();
});

test("marks guessed values for review, then prices the edited workload", async ({
  page,
}) => {
  await stubIntake(page, { ok: true, lines: [supportBot] });
  await describeWorkload(page);

  await expect(
    page.getByRole("heading", { name: "Support bot" }),
  ).toBeVisible();
  await expect(page.getByText("Our guess").first()).toBeVisible();
  await expect(page.getByLabel("Requests a month")).toHaveAttribute(
    "data-guess",
    "true",
  );
  await expect(page.getByText("Your estimate")).toHaveCount(0);

  await page.getByLabel("Requests a month").fill("40k");
  await expect(page.getByLabel("Requests a month")).toHaveAttribute(
    "data-guess",
    "false",
  );

  await page.getByRole("button", { name: "Calculate savings" }).click();
  await expect(
    page.getByRole("heading", { name: "Your estimate" }),
  ).toBeFocused();
});

test("names the fields to fix instead of pricing a broken line", async ({
  page,
}) => {
  await page.getByRole("button", { name: "Add a line" }).click();
  await page.getByRole("button", { name: "Calculate savings" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "4 fields need fixing",
  );
  await expect(page.getByLabel("Current model")).toBeFocused();
});

test("shows the full report: summary, savings by change and each line's options", async ({
  page,
}) => {
  await stubIntake(page, { ok: true, lines: [supportBot] });
  await describeWorkload(page);
  await page.getByRole("button", { name: "Calculate savings" }).click();

  const report = page.getByRole("region", { name: "Your estimate" });
  await expect(report).toBeVisible();
  await expect(
    report
      .getByRole("list", { name: /How each change lowers/ })
      .getByRole("listitem"),
  ).toHaveCount(6);
  await expect(
    report.getByRole("table").getByRole("cell", { name: "Our pick" }),
  ).toHaveCount(1);

  // With one line, the headline bill and the line's own bill are the same
  // figure. The headline counts up, so wait for it to land on that figure.
  const lineToday = await report
    .getByRole("article")
    .getByRole("definition")
    .first()
    .innerText();
  const headline = report.getByRole("definition").first();
  await expect(headline.locator("[aria-hidden]")).toHaveText(lineToday);
  await expect(headline.locator(".sr-only")).toHaveText(lineToday);
});

test("the AI helper is held back where Google requires its paid tier", async ({
  request,
}) => {
  const answer = await request.post("/api/intake", {
    headers: { "x-vercel-ip-country": "DE" },
    data: { description: "a bot" },
  });
  expect(answer.status()).toBe(403);
  expect(await answer.json()).toEqual({ ok: false, reason: "region" });
});
