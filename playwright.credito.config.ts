import base from "./playwright.portal.config.ts";

const servidores = Array.isArray(base.webServer) ? base.webServer : [];
if (servidores.length !== 2) throw new Error("Perfil de testes de crédito requer API e site locais.");
export default {
  ...base,
  testMatch: [
    "**/documentos-credito-cliente.spec.ts",
    "**/comparacao-instituicoes.spec.ts",
    "**/credito-relacionamento.spec.ts",
  ],
  outputDir: "test-results/credito-integrado",
  webServer: [
    { ...servidores[0], command: "node --import ./e2e/fixtures/bcb-credito.mjs apps/api/dist/servidor.mjs" },
    servidores[1],
  ],
};
