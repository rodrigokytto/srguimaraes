import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e/portal",
  testMatch: "segundo-fator.spec.ts",
  outputDir: "test-results-segundo-fator",
  workers: 1,
  timeout: 60_000,
  use: { baseURL: "http://localhost:4199", locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"] } },
    { name: "android", use: { ...devices["Pixel 7"] } },
    { name: "tablet-android", use: { ...devices["Galaxy Tab S9"] } },
    { name: "ipad-ios", use: { ...devices["iPad Pro 11"], browserName: "webkit" } },
    { name: "iphone-ios", use: { ...devices["iPhone 13"], browserName: "webkit" } },
  ],
  webServer: {
    command:
      "pnpm --filter @plataforma/site-imobiliaria build && pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
    url: "http://localhost:4199",
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      PORT: "4199",
      VITE_SITE: "guimaraes",
      SITE_DIR: resolve("apps/site-imobiliaria/dist"),
      NODE_ENV: "test",
      IMOB_REPOSITORIO: "memoria",
      GRUPO_REPOSITORIO: "memoria",
      IMOB_ACERVO: "demonstracao",
      IMOB_ESTADO_GCS: "",
      IMOB_SENHA_PAINEL: "Senha-equipe-ficticia-E2E",
      PAINEL_SEGREDO: "segredo-completamente-ficticio-teste-segundo-fator",
      AUTOMACAO_AGENDADA: "0",
      LEILOES_CARGA_INICIAL: "0",
    },
  },
});
