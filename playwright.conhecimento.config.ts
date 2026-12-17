import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "e2e/conhecimento",
  outputDir: "test-results/conhecimento",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  use: { baseURL: "http://localhost:5198", locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    { name: "conhecimento-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "conhecimento-celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
      url: "http://localhost:3118/saude",
      timeout: 180000,
      reuseExistingServer: false,
      env: {
        PORT: "3118",
        NODE_ENV: "test",
        IMOB_ACERVO: "demonstracao",
        IMOB_SITE_PADRAO: "guimaraes",
        IMOB_REPOSITORIO: "memoria",
        IMOB_ESTADO_GCS: "",
        GRUPO_REPOSITORIO: process.env.TESTES_IA_POSTGRES_URL ? "postgres" : "memoria",
        DATABASE_URL:
          process.env.TESTES_IA_POSTGRES_URL ?? "postgres://plataforma:plataforma@localhost:5432/plataforma",
        IMOB_SENHA_PAINEL: "Senha-equipe-ficticia-E2E",
        IMOB_USUARIO_PAINEL: "admin",
        AUTOMACAO_AGENDADA: "0",
        FISCAL_AUTOMACAO_AGENDADA: "0",
        FISCAL_SMTP_HOST: "",
        FOCUS_NFSE_TOKEN: "",
        FISCAL_PRODUCAO_LIBERADA: "0",
        FISCAL_AMBIENTE: "homologacao",
        GRUPO_MIGRATIONS_DIR: "",
        MODULOS_HABILITADOS:
          "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,leiloes",
      },
    },
    {
      command: "pnpm --filter @plataforma/site-imobiliaria exec vite --host 127.0.0.1 --port 5198 --strictPort",
      url: "http://localhost:5198",
      timeout: 60000,
      reuseExistingServer: false,
      env: { API_URL: "http://localhost:3118", VITE_SITE: "guimaraes" },
    },
  ],
});
