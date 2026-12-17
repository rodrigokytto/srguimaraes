import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "e2e/pwa",
  outputDir: "test-results-pwa",
  workers: 1,
  timeout: 60000,
  use: { baseURL: "http://localhost:4194", locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    { name: "android-smartphone", use: { ...devices["Pixel 7"], browserName: "chromium" } },
    { name: "android-tablet", use: { ...devices["Galaxy Tab S9"], browserName: "chromium" } },
    { name: "ipad-retrato", use: { ...devices["iPad Pro 11"], browserName: "webkit" } },
    { name: "ipad-paisagem", use: { ...devices["iPad Pro 11 landscape"], browserName: "webkit" } },
    { name: "iphone", use: { ...devices["iPhone 13"], browserName: "webkit" } },
  ],
  webServer: {
    command:
      "NODE_ENV=production pnpm --filter @plataforma/site-imobiliaria build && pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
    url: "http://localhost:4194",
    timeout: 180000,
    reuseExistingServer: false,
    env: {
      VITE_SITE: "guimaraes",
      PORT: "4194",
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
