import { defineConfig, devices } from "@playwright/test";
import negocios from "./playwright.negocios.config";
/** Perfil de consumo (Open Finance): liga crédito e documentos, que o e2e de negócios não habilita. */
export default defineConfig({
  ...negocios,
  testMatch: "perfil-consumo.spec.ts",
  outputDir: "test-results/consumo",
  projects: [
    { name: "consumo-computador", use: { ...devices["Desktop Chrome"] } },
    { name: "consumo-celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: (negocios.webServer as { env: Record<string, string>; [key: string]: unknown }[]).map((s, i) =>
    i === 0
      ? {
          ...s,
          env: {
            ...s.env,
            ASSINATURA_PIMENTA: "Chave-ficticia-local-para-homologacao-32-caracteres",
            MODULOS_HABILITADOS: `${s.env.MODULOS_HABILITADOS},documentos,credito`,
          },
        }
      : s,
  ),
});
