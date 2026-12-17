import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de ponta a ponta do site.
 * - Local e no CI: compila o site em modo estático (sem API, dados de demonstração) e sobe o `vite preview`.
 * - Contra um ambiente publicado: E2E_URL=https://... pnpm e2e
 */
const urlExterna = process.env.E2E_URL;

export default defineConfig({
  testDir: "e2e",
  // As suítes com servidor próprio rodam com suas configurações dedicadas.
  testIgnore: [
    "**/app-campo/**",
    "**/catalogo/**",
    "**/portal/**",
    "**/fiscal/**",
    "**/conhecimento/**",
    "**/negocios/**",
    "**/estudio/**",
    "**/pwa/**",
  ],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: urlExterna ?? "http://localhost:4193",
    trace: "on-first-retry",
    locale: "pt-BR",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: urlExterna
    ? undefined
    : {
        command:
          "pnpm --filter @plataforma/site-imobiliaria build && pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
        url: "http://localhost:4193",
        env: {
          VITE_SITE: "guimaraes",
          PORT: "4193",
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
        reuseExistingServer: false,
        timeout: 180_000,
      },
});
