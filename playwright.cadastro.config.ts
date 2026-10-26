import { defineConfig } from "@playwright/test";
import base from "./playwright.portal.config";
export default defineConfig({
  ...base,
  testMatch: ["cadastro-inicial.spec.ts", "construtora-inteligencia.spec.ts"],
  use: { ...base.use, baseURL: "http://localhost:5196" },
  webServer: (Array.isArray(base.webServer) ? base.webServer : []).map((servidor, i) =>
    i === 0
      ? {
          ...servidor,
          url: "http://localhost:3116/saude",
          env: { ...servidor.env, PORT: "3116", PORTAL_ORIGENS_PERMITIDAS: "http://localhost:5196" },
        }
      : {
          ...servidor,
          command: servidor.command.replace("5188", "5196"),
          url: "http://localhost:5196",
          env: { ...servidor.env, API_URL: "http://localhost:3116" },
        },
  ),
});
