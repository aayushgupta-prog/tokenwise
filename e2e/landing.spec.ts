import { expect, test } from "@playwright/test";

test("plays the entrance and ends with everything shown", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const entering = page.locator("[data-enter]");
  await expect(entering).toHaveCount(3);
  for (const part of await entering.all()) {
    await expect(part).toHaveCSS("opacity", "1", { timeout: 4_000 });
  }
});

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("shows the first screen at once, with no entrance", async ({ page }) => {
    await page.goto("/");
    for (const part of await page.locator("[data-enter]").all()) {
      await expect(part).toHaveCSS("animation-name", "none");
      await expect(part).toHaveCSS("opacity", "1");
    }
  });
});

for (const path of ["/", "/estimate"]) {
  test(`${path} carries a share card`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      /LLM bill/,
    );
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    const image = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    // The host comes from SITE_URL, which the test build does not set.
    const { pathname, search } = new URL(image!);
    const picture = await page.request.get(pathname + search);
    expect(picture.status()).toBe(200);
    expect(picture.headers()["content-type"]).toBe("image/png");
  });
}
