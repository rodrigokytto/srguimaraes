import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/public-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, HashRouter, RouterProvider } from "react-router-dom";
import { App } from "./App";
import { ProvedorMarca } from "./lib/marca";
import { TelaIndisponivel } from "./pwa/FalhaInterface";
import "./estilo.css";
import "./painel/gestao/gestao.css";

// Auto-recuperação transparente após novo deploy quando chunks antigos não existem mais
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    const chave = `chunk_reload_${window.location.pathname}`;
    if (!sessionStorage.getItem(chave)) {
      sessionStorage.setItem(chave, "1");
      window.location.reload();
    }
  });
  window.addEventListener("error", (event) => {
    const msg = String(event?.message || "");
    if (
      msg.includes("dynamically imported module") ||
      msg.includes("Failed to fetch") ||
      msg.includes("Loading chunk")
    ) {
      const chave = `chunk_err_reload_${window.location.pathname}`;
      if (!sessionStorage.getItem(chave)) {
        sessionStorage.setItem(chave, "1");
        window.location.reload();
      }
    }
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    });
  }
}

// O protótipo estático mantém o endereço com #; a aplicação real protege as navegações por data router.
const conteudo = (
  <ProvedorMarca>
    <App />
  </ProvedorMarca>
);
const roteador =
  import.meta.env.VITE_MODO === "estatico"
    ? null
    : createBrowserRouter([{ path: "*", element: conteudo, errorElement: <TelaIndisponivel /> }]);
createRoot(document.getElementById("raiz")!).render(
  <StrictMode>{roteador ? <RouterProvider router={roteador} /> : <HashRouter>{conteudo}</HashRouter>}</StrictMode>,
);
