import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de ponta a ponta do site.
 * - Local e no CI: compila o site e sobe a API em memória com o acervo real da Casa Nova,
 *   do mesmo jeito que roda no Cloud Run (a API serve o site e o tRPC na mesma porta).
 * - Contra um ambiente publicado: E2E_URL=https://... pnpm e2e
 */
const urlExterna = process.env.E2E_URL;

export default defineConfig({
  testDir: "e2e",
  testIgnore: "**/portal/**",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: urlExterna ?? "http://localhost:4173",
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
          "node --experimental-strip-types e2e/preparar-demo.ts && pnpm --filter @plataforma/site-imobiliaria exec vite build --mode estatico && pnpm --filter @plataforma/site-imobiliaria exec vite preview --mode estatico --port 4173 --strictPort",
        url: "http://localhost:4173",
        env: { VITE_SITE: "casanova", VITE_E2E_DEMO: "1" },
        reuseExistingServer: !process.env.CI,
        timeout: 180_000,
      },
});
