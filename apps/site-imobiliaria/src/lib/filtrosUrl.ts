import type { Filtros } from "./api";

/** Filtros da busca <-> parâmetros da URL (para compartilhar a busca e voltar a ela). */
export function filtrosDaUrl(p: URLSearchParams): Filtros {
  const n = (k: string) => {
    const v = Number(p.get(k));
    return p.get(k) && Number.isFinite(v) && v > 0 ? v : undefined;
  };
  const lista = (k: string) => (p.get(k) ? p.get(k)!.split(",").filter(Boolean) : undefined);
  const fin = p.get("finalidade");
  const ordem = p.get("ordem");
  return {
    finalidade: fin === "venda" || fin === "aluguel" ? fin : undefined,
    tipos: lista("tipos") as Filtros["tipos"],
    bairros: lista("bairros"),
    cidade: p.get("cidade")?.slice(0, 80) || undefined,
    precoMin: n("precoMin"),
    precoMax: n("precoMax"),
    quartosMin: n("quartosMin"),
    vagasMin: n("vagasMin"),
    areaMin: n("areaMin"),
    aceitaFinanciamento: p.get("financiamento") === "1" || undefined,
    mcmv: p.get("mcmv") === "1" || undefined,
    caracteristicas: lista("itens"),
    texto: p.get("texto") || undefined,
    ordem: (["menor_preco", "maior_preco", "recentes", "maior_area"].includes(ordem ?? "")
      ? ordem
      : undefined) as Filtros["ordem"],
    pagina: n("pagina"),
  };
}

export function urlDosFiltros(f: Filtros): URLSearchParams {
  const p = new URLSearchParams();
  if (f.finalidade) p.set("finalidade", f.finalidade);
  if (f.tipos?.length) p.set("tipos", f.tipos.join(","));
  if (f.cidade) p.set("cidade", f.cidade);
  if (f.bairros?.length) p.set("bairros", f.bairros.join(","));
  if (f.precoMin) p.set("precoMin", String(f.precoMin));
  if (f.precoMax) p.set("precoMax", String(f.precoMax));
  if (f.quartosMin) p.set("quartosMin", String(f.quartosMin));
  if (f.vagasMin) p.set("vagasMin", String(f.vagasMin));
  if (f.areaMin) p.set("areaMin", String(f.areaMin));
  if (f.aceitaFinanciamento) p.set("financiamento", "1");
  if (f.mcmv) p.set("mcmv", "1");
  if (f.caracteristicas?.length) p.set("itens", f.caracteristicas.join(","));
  if (f.texto) p.set("texto", f.texto);
  if (f.ordem && f.ordem !== "relevancia") p.set("ordem", f.ordem);
  if (f.pagina && f.pagina > 1) p.set("pagina", String(f.pagina));
  return p;
}
