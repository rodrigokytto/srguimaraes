import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  testMatch: "diagnostico-experiencia.spec.ts",
  outputDir: "test-results-diagnostico",
  workers: 2,
  timeout: 45000,
  use: { baseURL: "http://localhost:4263", locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "tablet-android", use: { ...devices["Galaxy Tab S4"] } },
    { name: "ipad", use: { ...devices["iPad Pro 11"], browserName: "webkit" } },
  ],
  webServer: {
    command:
      "pnpm --filter @plataforma/site-imobiliaria build && pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
    url: "http://localhost:4263",
    timeout: 180000,
    reuseExistingServer: false,
    env: {
      VITE_SITE: "guimaraes",
      PORT: "4263",
      SITE_DIR: resolve("apps/site-imobiliaria/dist"),
      NODE_ENV: "test",
      IMOB_REPOSITORIO: "memoria",
      IMOB_ACERVO: "demonstracao",
      GRUPO_REPOSITORIO: "memoria",
      IMOB_ESTADO_GCS: "",
      IMOB_SENHA_PAINEL: "Senha-equipe-ficticia-E2E",
      AUTOMACAO_AGENDADA: "0",
      LEILOES_CARGA_INICIAL: "0",
    },
  },
});
