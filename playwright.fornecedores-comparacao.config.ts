import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  testMatch: ["comparacao-fornecedores.spec.ts", "fornecedor.spec.ts"],
  workers: 1,
  timeout: 60_000,
  outputDir: "test-results-comparacao-fornecedores",
  use: { baseURL: "http://localhost:4297", locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["iPhone 13"], browserName: "webkit" } },
  ],
  webServer: {
    command:
      "pnpm --filter @plataforma/site-imobiliaria build && pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
    url: "http://localhost:4297",
    timeout: 180_000,
    reuseExistingServer: false,
    env: {
      PORT: "4297",
      VITE_SITE: "guimaraes",
      SITE_DIR: resolve("apps/site-imobiliaria/dist"),
      NODE_ENV: "test",
      IMOB_REPOSITORIO: "memoria",
      GRUPO_REPOSITORIO: "memoria",
      IMOB_ACERVO: "demonstracao",
      IMOB_ESTADO_GCS: "",
      IMOB_SENHA_PAINEL: "Senha-equipe-ficticia-E2E",
      PAINEL_SEGREDO: "segredo-ficticio-comparacao-fornecedores",
      AUTOMACAO_AGENDADA: "0",
      LEILOES_CARGA_INICIAL: "0",
    },
  },
});
