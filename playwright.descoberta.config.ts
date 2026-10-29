import { defineConfig } from "@playwright/test";
import base from "./playwright.config";
export default defineConfig({
  ...base,
  testMatch: "**/portal/descoberta.spec.ts",
  testIgnore: [],
  fullyParallel: false,
  workers: 1,
  outputDir: "test-results-descoberta",
});
