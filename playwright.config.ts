import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

/**
 * Browser tests run against a production build on its own port, so they never
 * touch a dev server. Reports are kept in memory. The AI is turned off: tests
 * that need its answers stub the route, and no test can spend money on the
 * key. They use the installed Chrome, which GitHub's runners also have, so no
 * browser download is needed.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: {
    command: `npm run build && npx next start --port ${PORT}`,
    url: `http://localhost:${PORT}/estimate`,
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
    env: { INTAKE_ENABLED: "false", REPORT_STORE: "memory" },
  },
});
