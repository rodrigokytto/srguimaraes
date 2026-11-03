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
