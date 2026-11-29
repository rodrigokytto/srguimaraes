import { lerTokenPainel } from "../lib/api";

/** Chamada às rotas REST da construtora com a sessão do painel; erro da API vira mensagem legível. */
export async function rotaObra<T>(caminho: string, init?: { method?: string; corpo?: unknown }): Promise<T> {
  const r = await fetch(caminho, {
    method: init?.method ?? "GET",
    headers: {
      authorization: `Bearer ${lerTokenPainel() ?? ""}`,
      ...(init?.corpo === undefined ? {} : { "content-type": "application/json" }),
    },
    body: init?.corpo === undefined ? undefined : JSON.stringify(init.corpo),
  });
  const j = (await r.json().catch(() => ({}))) as { erro?: string };
  if (!r.ok) throw new Error(j.erro ?? `Falha ${r.status}`);
  return j as T;
}

export const reaisObra = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dataObra = (d: string | null | undefined) =>
  d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR") : "—";
