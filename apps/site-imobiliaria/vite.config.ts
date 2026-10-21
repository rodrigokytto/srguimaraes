import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Em desenvolvimento a API roda em :3000 (pnpm dev:api); o Vite repassa as chamadas.
const api = process.env.API_URL ?? "http://localhost:3000";

export default defineConfig({
  plugins: [react()],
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
  build: { sourcemap: true },
});
