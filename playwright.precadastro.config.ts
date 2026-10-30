import { defineConfig } from "@playwright/test";
import base from "./playwright.cadastro.config";
export default defineConfig({ ...base, testMatch: ["precadastro360.spec.ts"] });
