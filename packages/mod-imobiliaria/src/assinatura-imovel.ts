import { createHash } from "node:crypto";
import type { Imovel } from "./tipos.ts";

function ordenar(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(ordenar);
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, x]) => [k, ordenar(x)]),
    );
  return v;
}
/** Assinatura do conteúdo editorial; visitas não invalidam uma revisão. */
export function assinaturaImovel(i: Imovel) {
  const { visualizacoes: _visitas, ...conteudo } = i;
  return createHash("sha256")
    .update(JSON.stringify(ordenar(JSON.parse(JSON.stringify(conteudo)))))
    .digest("hex");
}
