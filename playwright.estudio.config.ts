import { defineConfig, devices } from "@playwright/test";
import portal from "./playwright.portal.config";
export default defineConfig({
  ...portal,
  testDir: "e2e/estudio",
  timeout: 240000,
  use: { ...portal.use, actionTimeout: 15000 },
  outputDir: "output/estudio",
  projects: [
    { name: "estudio-computador", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "estudio-celular", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: (portal.webServer as { env: Record<string, string>; [key: string]: unknown }[]).map((s, i) =>
    i === 0 ? { ...s, env: { ...s.env, ESTUDIO_DIR: `/tmp/nossaguimaraes-estudio-e2e-${process.pid}` } } : s,
  ),
});
