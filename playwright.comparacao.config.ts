import { defineConfig } from "@playwright/test";
import dossie from "./playwright.dossie.config";
export default defineConfig({
  ...dossie,
  testMatch: "comparacao-selecao.spec.ts",
  outputDir: "test-results/comparacao",
});
