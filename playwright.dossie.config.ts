import { defineConfig, devices } from "@playwright/test";
import negocios from "./playwright.negocios.config";
export default defineConfig({
  ...negocios,
  testMatch: "ficha-cliente.spec.ts",
  outputDir: "test-results/dossie",
  projects: [
    { name: "dossie-computador", use: { ...devices["Desktop Chrome"] } },
    { name: "dossie-android", use: { ...devices["Pixel 7"] } },
    { name: "dossie-tablet-android", use: { ...devices["Galaxy Tab S4"] } },
    { name: "dossie-ipad-ios", use: { ...devices["iPad Pro 11"] } },
  ],
  webServer: (negocios.webServer as { env: Record<string, string>; [key: string]: unknown }[]).map((s, i) =>
    i === 0
      ? {
          ...s,
          env: {
            ...s.env,
            ASSINATURA_PIMENTA: "Chave-ficticia-local-para-homologacao-32-caracteres",
            MODULOS_HABILITADOS: `${s.env.MODULOS_HABILITADOS},documentos`,
          },
        }
      : s,
  ),
});
