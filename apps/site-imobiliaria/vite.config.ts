import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// Em desenvolvimento a API roda em :3000 (pnpm dev:api); o Vite repassa as chamadas.
const api = process.env.API_URL ?? "http://localhost:3000";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  // Protótipo estático (mode "estatico"): sem servidor, caminhos relativos.
  base: mode === "estatico" ? "./" : "/",
  define: mode === "estatico" ? { "import.meta.env.VITE_MODO": JSON.stringify("estatico") } : {},
  resolve: {
    alias: {
      "@transporte": fileURLToPath(new URL(mode === "estatico" ? "./src/lib/transporte-estatico.ts" : "./src/lib/transporte-trpc.ts", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/trpc": api,
      "/painel/entrar": api,
      "/sitemap.xml": api,
      "/robots.txt": api,
      "/imobiliaria": api,
    },
  },
  build: { sourcemap: mode !== "estatico", outDir: mode === "estatico" ? "dist-estatico" : "dist" },
}));
