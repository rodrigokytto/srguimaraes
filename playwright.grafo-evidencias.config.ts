import { defineConfig } from "@playwright/test";
import dossie from "./playwright.dossie.config";
export default defineConfig({
  ...dossie,
  testMatch: "grafo-evidencias.spec.ts",
  outputDir: "test-results/grafo-evidencias",
});
