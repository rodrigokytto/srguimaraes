import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/public-sans";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { App } from "./App";
import { ProvedorMarca } from "./lib/marca";
import "./estilo.css";

createRoot(document.getElementById("raiz")!).render(
  <StrictMode>
    <BrowserRouter>
      <ProvedorMarca>
        <App />
      </ProvedorMarca>
    </BrowserRouter>
  </StrictMode>,
);
