import { lerTokenPainel } from "./api";

/**
 * `fetch` para rotas da equipe em `/api/...`: envia o token do painel. Sem ele, as rotas protegidas respondem 401.
 */
export function fetchPainel(entrada: string, init: RequestInit = {}): Promise<Response> {
  const cabecalhos = new Headers(init.headers);
  const token = lerTokenPainel();
  if (token && !cabecalhos.has("authorization")) cabecalhos.set("authorization", `Bearer ${token}`);
  return fetch(entrada, { ...init, headers: cabecalhos });
}
