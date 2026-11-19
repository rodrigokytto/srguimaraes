import { lerTokenPainel } from "./api";

/** fetch com o login da equipe (Authorization: Bearer). Rotas da plataforma respondem 401 sem ele. */
export function fetchPainel(entrada: string, init: RequestInit = {}): Promise<Response> {
  const cabecalhos = new Headers(init.headers);
  const token = lerTokenPainel();
  if (token && !cabecalhos.has("authorization")) cabecalhos.set("authorization", `Bearer ${token}`);
  return fetch(entrada, { ...init, headers: cabecalhos });
}
