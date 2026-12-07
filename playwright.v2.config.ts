import { defineConfig, devices } from "@playwright/test";

/**
 * Prove dei permessi individuali ACCESI (solo in locale, sull'archivio demo in memoria): lo stesso server di sviluppo, ma con la modalità
 * forzata a «on» tramite VL_PERMISSIONS_V2_MODE. Non tocca MAI il database vero e non scrive l'impostazione `permissions_v2_mode`.
 * Si lancia con: npx playwright test -c playwright.v2.config.ts  (con la porta 3000 libera: parte un server tutto suo).
 */
process.env.TZ = "Europe/Rome";

export default defineConfig({
  testDir: "./e2e-v2",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  timeout: 90_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
    timezoneId: "Europe/Rome",
    actionTimeout: 20_000,
    navigationTimeout: 30_000,
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { VL_PERMISSIONS_V2_MODE: "on" },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
