import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "e2e/portal",
  testIgnore: "prospeccao-empresas.spec.ts",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  // As regressões de dados legados interceptam respostas; o worker não pode contornar essas rotas.
  // As jornadas próprias de PWA continuam exercitando o service worker em sua configuração separada.
  use: { baseURL: "http://localhost:5188", locale: "pt-BR", trace: "retain-on-failure", serviceWorkers: "block" },
  projects: [
    { name: "portal-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "portal-celular", use: { ...devices["Pixel 7"] } },
    ...(process.env.E2E_PORTAL_WEBKIT === "1"
      ? [
          {
            name: "portal-iphone",
            testMatch: ["cliente.spec.ts", "vistoria-videos.spec.ts"],
            use: { ...devices["iPhone 13"] },
          },
          {
            name: "portal-ipad",
            testMatch: ["cliente.spec.ts", "vistoria-videos.spec.ts"],
            use: { ...devices["iPad Pro 11"] },
          },
        ]
      : []),
  ],
  webServer: [
    {
      command:
        "pnpm --filter @plataforma/api build && node --import ./e2e/fixtures/bcb-credito.mjs apps/api/dist/servidor.mjs",
      url: "http://localhost:3108/saude",
      timeout: 180000,
      reuseExistingServer: false,
      env: {
        PORT: "3108",
        CASANOVA_PASSKEY_ORIGEM: "http://localhost:5188",
        PORTAL_ORIGENS_PERMITIDAS: "http://localhost:5188",
        NODE_ENV: "test",
        IMOB_ACERVO: "demonstracao",
        IMOB_SITE_PADRAO: "casanova",
        IMOB_REPOSITORIO: "memoria",
        GRUPO_REPOSITORIO: "memoria",
        IMOB_ESTADO_GCS: "",
        IMOB_SENHA_PAINEL: "Senha-equipe-ficticia-E2E",
        PAINEL_SEGREDO: "segredo-ficticio-e2e-para-autenticacao-em-duas-etapas",
        AVISOS_SEGREDO: "segredo-ficticio-e2e-para-o-cofre-de-avisos",
        IMOB_USUARIO_PAINEL: "admin",
        AUTOMACAO_AGENDADA: "0",
        LEILOES_CARGA_INICIAL: "0",
        MODULOS_HABILITADOS:
          "core,pessoas,crm,ia,imobiliaria,dados,fiscal,integracoes,automacao,portal,otica,construtora,canais,documentos,credito,leiloes",
      },
    },
    {
      command: "pnpm --filter @plataforma/site-imobiliaria exec vite --host 127.0.0.1 --port 5188 --strictPort",
      url: "http://localhost:5188",
      timeout: 60000,
      reuseExistingServer: false,
      env: { API_URL: "http://localhost:3108", VITE_SITE: "casanova" },
    },
  ],
});
