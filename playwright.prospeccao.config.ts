import { defineConfig, devices } from "@playwright/test";
import portal from "./playwright.portal.config";
export default defineConfig({
  ...portal,
  testMatch: "prospeccao-empresas.spec.ts",
  testIgnore: [],
  outputDir: "output/prospeccao",
  projects: [
    { name: "prospeccao-computador", use: { ...devices["Desktop Chrome"] } },
    { name: "prospeccao-android", use: { ...devices["Pixel 7"] } },
    { name: "prospeccao-tablet", use: { ...devices["Galaxy Tab S4"] } },
    { name: "prospeccao-ipad", use: { ...devices["iPad Pro 11"] } },
  ],
  webServer: (portal.webServer as { command: string; [key: string]: unknown }[]).map((s, i) =>
    i === 0
      ? {
          ...s,
          command: s.command.replace(
            "--import ./e2e/fixtures/bcb-credito.mjs",
            "--import ./e2e/fixtures/bcb-credito.mjs --import ./e2e/fixtures/empresas-tga.mjs",
          ),
        }
      : s,
  ),
});
