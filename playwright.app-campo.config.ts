import { defineConfig, devices } from "@playwright/test";

// App de campo do tablet (apps/android/campo-tablet/www) contra a API real em memória.
// O teste serve o app na mesma origem https da plataforma, como a casca Android faz.
export default defineConfig({
  testDir: "e2e/app-campo",
  outputDir: "test-results-app-campo",
  workers: 1,
  timeout: 90000,
  use: {
    locale: "pt-BR",
    trace: "retain-on-failure",
    ...devices["Galaxy Tab S9"],
    browserName: "chromium",
    // Permite usar um Chromium já instalado (ex.: ambiente sem download de navegadores).
    launchOptions: process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {},
  },
  webServer: {
    command: "pnpm --filter @plataforma/api build && node apps/api/dist/servidor.mjs",
    url: "http://localhost:4196/saude",
    timeout: 240000,
    reuseExistingServer: false,
    env: {
      PORT: "4196",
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
