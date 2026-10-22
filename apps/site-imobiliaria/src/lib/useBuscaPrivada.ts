import { useEffect, useState } from "react";
import type { SetURLSearchParams } from "react-router-dom";
/** Filtros operacionais são compartilháveis; nomes e contatos ficam apenas nesta tela. */
export function useBuscaPrivada(params: URLSearchParams, atualizar: SetURLSearchParams) {
  const [termo, pesquisar] = useState(() => params.get("q") ?? "");
  useEffect(() => {
    if (!params.has("q")) return;
    const limpos = new URLSearchParams(params);
    limpos.delete("q");
    atualizar(limpos, { replace: true });
  }, [params, atualizar]);
  const filtros = new URLSearchParams(params);
  filtros.set("q", termo);
  return { termo, pesquisar, filtros };
}
