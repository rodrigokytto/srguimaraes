import { defineConfig } from "@playwright/test";
import dossie from "./playwright.dossie.config";
export default defineConfig({ ...dossie, testMatch: "hoje-pendencias.spec.ts", outputDir: "test-results/hoje" });
