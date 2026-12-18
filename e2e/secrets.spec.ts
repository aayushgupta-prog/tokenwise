import { expect, test } from "@playwright/test";

/**
 * The production build is made with the real .env.local present, so this
 * checks what a browser actually downloads. It looks for the names and the
 * shapes of secret keys, never for the values themselves.
 */
const LEAKS = [
  /SUPABASE_SECRET_KEY/,
  /ANTHROPIC_API_KEY/,
  /RESEND_API_KEY/,
  /sb_secret_[A-Za-z0-9_-]{8,}/,
  /sk-ant-[A-Za-z0-9_-]{8,}/,
  /service_role/,
];

for (const path of ["/", "/estimate"]) {
  test(`the browser receives no secret on ${path}`, async ({ page }) => {
    const scripts = new Set<string>();
    page.on("response", (response) => {
      if (response.request().resourceType() === "script")
        scripts.add(response.url());
    });
    const response = await page.goto(path);
    await page.waitForLoadState("networkidle");
    const bodies = [(await response?.text()) ?? ""];
    for (const url of scripts)
      bodies.push(await (await page.request.get(url)).text());

    expect(scripts.size).toBeGreaterThan(0);
    for (const body of bodies) {
      for (const leak of LEAKS) expect(body).not.toMatch(leak);
    }
  });
}

test("API answers carry no secret", async ({ request }, testInfo) => {
  // An address of its own, so these requests do not use up the per-address
  // limits the other tests rely on (TEST-NET-2 addresses, never routed).
  const headers = {
    "x-forwarded-for": `198.51.100.${testInfo.project.name === "phone" ? 2 : 1}`,
  };
  const answers = [
    await request.post("/api/reports", { headers, data: { lines: [] } }),
    await request.post("/api/leads", {
      headers,
      data: { reportId: "AAAAAAAAAAAA" },
    }),
    await request.post("/api/intake", {
      headers,
      data: { description: "a bot" },
    }),
  ];
  for (const answer of answers) {
    const text = await answer.text();
    for (const leak of LEAKS) expect(text).not.toMatch(leak);
  }
});
