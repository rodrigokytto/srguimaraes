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
    ...(process.env.E2E_PRD_FORMATOS === "completos"
      ? [
          { name: "prd-android-tablet", use: { ...devices["Galaxy Tab S9"], browserName: "chromium" as const } },
          { name: "prd-ipad-retrato", use: { ...devices["iPad Pro 11"], browserName: "webkit" as const } },
          { name: "prd-ipad-paisagem", use: { ...devices["iPad Pro 11 landscape"], browserName: "webkit" as const } },
          { name: "prd-iphone", use: { ...devices["iPhone 13"], browserName: "webkit" as const } },
        ]
      : []),
  ],
});
