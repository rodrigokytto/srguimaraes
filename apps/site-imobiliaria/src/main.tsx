import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/public-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import { App } from "./App";
import { ProvedorMarca } from "./lib/marca";
import "./estilo.css";
import "./painel/gestao/gestao.css";

// O protótipo publicado no claude.ai não tem servidor para as rotas: usa o endereço com #.
const Roteador = import.meta.env.VITE_MODO === "estatico" ? HashRouter : BrowserRouter;

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <Roteador>
      <ProvedorMarca>
        <App />
      </ProvedorMarca>
    </Roteador>
  </StrictMode>,
);
