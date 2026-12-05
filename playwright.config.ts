import { defineConfig, devices } from "@playwright/test";

// E2E DOCTORAL HUB — nécessite l'app lancée + Supabase joignable (.env.local).
// Lancement : pnpm exec playwright install chromium && pnpm test:e2e
// Les specs vérifient les données réellement persistées, pas la navigation.

export default defineConfig({
  testDir: "./e2e",
  timeout: 120_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1, // les comptes de test sont partagés
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.APP_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "fr-FR",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.E2E_CHANNEL } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel: process.env.E2E_CHANNEL } },
  ],
  webServer: process.env.APP_URL
    ? undefined
    : {
        command: "pnpm dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
