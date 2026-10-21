import { useLocation } from "react-router-dom";

/** As telas operacionais compartilham dados e preservam a moldura em que foram abertas. */
export function raizGestao(caminho: string): "/plataforma" | "/painel" {
  return caminho === "/plataforma" || caminho.startsWith("/plataforma/") ? "/plataforma" : "/painel";
}
export function useRaizGestao() {
  return raizGestao(useLocation().pathname);
}
