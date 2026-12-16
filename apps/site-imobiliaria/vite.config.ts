import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { pwaCaptacao } from "./scripts/pwa";

// Em desenvolvimento a API roda em :3000 (pnpm dev:api); o Vite repassa as chamadas.
const api = process.env.API_URL ?? "http://localhost:3000";

export default defineConfig(({ mode }) => ({
  plugins: [react(), pwaCaptacao()],
  optimizeDeps: {
    include: [
      "mp4box",
      "three/addons/environments/RoomEnvironment.js",
      "openskp",
      "three",
      "three/addons/loaders/GLTFLoader.js",
      "three/addons/controls/OrbitControls.js",
    ],
  },
  publicDir: process.env.VITE_E2E_DEMO === "1" ? join(tmpdir(), "imob-facil-e2e-public") : "public",
  // Protótipo estático (mode "estatico"): sem servidor, caminhos relativos.
  base: mode === "estatico" ? "./" : "/",
  define: mode === "estatico" ? { "import.meta.env.VITE_MODO": JSON.stringify("estatico") } : {},
  resolve: {
    alias: {
      "@plataforma/mod-construtora/padroes-mercado": fileURLToPath(
        new URL("../../packages/mod-construtora/src/padroes-mercado.ts", import.meta.url),
      ),
      "@plataforma/mod-construtora/linha-balanco": fileURLToPath(
        new URL("../../packages/mod-construtora/src/linha-balanco.ts", import.meta.url),
      ),
      "@plataforma/mod-construtora/estoque": fileURLToPath(
        new URL("../../packages/mod-construtora/src/estoque-almoxarifado-obra.ts", import.meta.url),
      ),
      "@plataforma/mod-construtora/bim": fileURLToPath(
        new URL("../../packages/mod-construtora/src/bim-ifc-integrador.ts", import.meta.url),
      ),
      "@plataforma/mod-construtora/fiscal": fileURLToPath(
        new URL("../../packages/mod-construtora/src/inteligencia-fiscal-logistica-mt.ts", import.meta.url),
      ),
      "@plataforma/mod-credito/cinco-cs": fileURLToPath(
        new URL("../../packages/mod-credito/src/cinco-cs-credito.ts", import.meta.url),
      ),
      "@plataforma/mod-credito/corban": fileURLToPath(
        new URL("../../packages/mod-credito/src/corban-esteira.ts", import.meta.url),
      ),
      "@plataforma/mod-credito/boletos": fileURLToPath(
        new URL("../../packages/mod-credito/src/boletos-febraban.ts", import.meta.url),
      ),
      "@plataforma/mod-fiscal/matriz-tributaria-mt": fileURLToPath(
        new URL("../../packages/mod-fiscal/src/matriz-tributaria-mt.ts", import.meta.url),
      ),
      "@transporte": fileURLToPath(
        new URL(
          mode === "estatico" ? "./src/lib/transporte-estatico.ts" : "./src/lib/transporte-trpc.ts",
          import.meta.url,
        ),
      ),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/trpc": api,
      "/api/imoveis": api,
      "/api/fornecedor": api,
      "/assinar/api": api,
      "/verificar-assinatura/api": api,
      "/api/imoveis-midia": api,
      "/api/estudio": api,
      "/saude": api,
      "/api/cliente": api,
      "/api/financiamento": api,
      "/api/gestao-portal": api,
      "/api/erp": api,
      "/api/loja-resolve": api,
      "/painel/entrar": api,
      "/painel/mercadolivre": api,
      "/painel/meta": api,
      "/integracoes/mercadolivre": api,
      "/painel/sessao": api,
      "/painel/ambiente": api,
      "/painel/equipe": api,
      "/painel/usuarios": api,
      "/painel/minha-senha": api,
      "/painel/segundo-fator": api,
      "/painel/passkeys": api,
      "/sitemap.xml": api,
      "/robots.txt": api,
      "/imobiliaria": api,
    },
  },
  preview: {
    port: 4173,
    allowedHosts: true,
    proxy: {
      "/trpc": { target: api, changeOrigin: true, secure: false },
      "/api": { target: api, changeOrigin: true, secure: false },
      "/painel/entrar": { target: api, changeOrigin: true, secure: false },
      "/painel/segundo-fator": { target: api, changeOrigin: true, secure: false },
      "/painel/sessao": { target: api, changeOrigin: true, secure: false },
      "/painel/ambiente": { target: api, changeOrigin: true, secure: false },
      "/saude": { target: api, changeOrigin: true, secure: false },
    },
  },
  build: {
    sourcemap: mode !== "estatico",
    outDir: mode === "estatico" ? "dist-estatico" : "dist",
    rollupOptions: {
      input:
        mode === "estatico"
          ? "index.html"
          : {
              principal: "index.html",
              resolveMinimalista: "loja-resolve1/index.html",
              resolveModerna: "loja-resolve2/index.html",
              offline: "campo-offline.html",
            },
    },
  },
}));
