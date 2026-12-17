import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "e2e/dispositivos",
  outputDir: "test-results-dispositivos",
  workers: 1,
  fullyParallel: false,
  timeout: 60000,
  use: { baseURL: "http://localhost:5368", locale: "pt-BR", trace: "retain-on-failure" },
  projects: [
    { name: "android-tablet-retrato", use: { ...devices["Galaxy Tab S9"], browserName: "chromium" } },
    { name: "android-tablet-paisagem", use: { ...devices["Galaxy Tab S9 landscape"], browserName: "chromium" } },
    { name: "ipad-ios-retrato", use: { ...devices["iPad Pro 11"], browserName: "webkit" } },
    { name: "ipad-ios-paisagem", use: { ...devices["iPad Pro 11 landscape"], browserName: "webkit" } },
    { name: "iphone-ios", use: { ...devices["iPhone 13"], browserName: "webkit" } },
    { name: "android-celular", use: { ...devices["Pixel 7"], browserName: "chromium" } },
  ],
  webServer: [
    {
      command: "pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
      url: "http://localhost:3168/saude",
      timeout: 180000,
      reuseExistingServer: false,
      env: {
        PORT: "3168",
        NODE_ENV: "test",
        IMOB_ACERVO: "demonstracao",
        IMOB_SITE_PADRAO: "guimaraes",
        IMOB_REPOSITORIO: "memoria",
        GRUPO_REPOSITORIO: "memoria",
        IMOB_ESTADO_GCS: "",
        IMOB_USUARIO_PAINEL: "admin",
        IMOB_SENHA_PAINEL: "Senha-equipe-ficticia-E2E",
        AUTOMACAO_AGENDADA: "0",
        LEILOES_CARGA_INICIAL: "0",
        MODULOS_HABILITADOS:
          "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,documentos,credito,leiloes",
      },
    },
    {
      command: "pnpm --filter @plataforma/site-imobiliaria exec vite --host 127.0.0.1 --port 5368 --strictPort",
      url: "http://localhost:5368",
      timeout: 60000,
      reuseExistingServer: false,
      env: { API_URL: "http://localhost:3168", VITE_SITE: "guimaraes" },
    },
  ],
});
