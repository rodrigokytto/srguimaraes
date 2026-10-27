import { defineConfig, devices } from "@playwright/test";

const url = process.env.E2E_PRD_URL;
if (process.env.E2E_PRD_LOCAL_CONFIRMADO !== "1" || !url || new URL(url).hostname !== "localhost")
  throw new Error("Use o runner local de produção. Este teste não deve apontar para um ambiente remoto.");
export default defineConfig({
  testDir: "e2e",
  testMatch: ["**/portal/**/*.spec.ts", "**/negocios/**/*.spec.ts", "**/fiscal/**/*.spec.ts"],
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  outputDir: `test-results-prd/${new URL(url).port}`,
  use: { baseURL: url, locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    { name: "prd-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "prd-celular", use: { ...devices["Pixel 7"] } },
  ],
});
