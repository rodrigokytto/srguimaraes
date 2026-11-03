import { defineConfig } from "@playwright/test";
import base from "./playwright.cadastro.config";
export default defineConfig({ ...base, testMatch: ["radar-demanda.spec.ts"] });
