import { normalizarTexto, precoReferencia } from "./regras.ts";
import { type Imovel, STATUS_VISIVEIS, type TipoImovel } from "./tipos.ts";

/** Preço do m² do imóvel comparado com os parecidos do mesmo bairro. */
export interface IndicadorMercado {
  precoM2: number;
  medianaBairro: number;
  diferencaPct: number;
  amostra: number;
  base: "construida" | "terreno";
  grupo: string;
  calculadoEm: string;
  referenciaMaisAntiga: string;
  referenciaMaisRecente: string;
  semantica: "preco_pedido_venda";
  metodo: "mediana_ofertas_acervo_v2";
  minimoAmostra: number;
}

const GRUPO: Partial<Record<TipoImovel, string>> = {
  casa: "casas",
  casa_condominio: "casas",
  sobrado: "casas",
  apartamento: "apartamentos",
  terreno: "terrenos",
};

/**
 * Ordena cada recorte uma única vez. A mediana dos demais é obtida por índices,
 * sem filtrar e reordenar o grupo para cada anúncio. Nunca mistura empresas ou cidades.
 */
export function indicadoresMercado(imoveis: Imovel[], minimoAmostra = 4): Map<string, IndicadorMercado> {
  const porGrupo = new Map<string, { grupo: string; itens: { id: string; m2: number; atualizadoEm: string }[] }>();
  const calculadoEm = new Date().toISOString();
  const vistos = new Set<string>();
  const minimo = Number.isFinite(minimoAmostra) ? Math.max(4, Math.floor(minimoAmostra)) : 4;
  for (const i of imoveis) {
    const grupo = GRUPO[i.tipo];
    const preco = precoReferencia(i, "venda");
    const area = grupo === "terrenos" ? i.areaTerreno : i.areaConstruida;
    if (
      !grupo ||
      !normalizarTexto(i.bairro) ||
      !normalizarTexto(i.cidade) ||
      !normalizarTexto(i.uf) ||
      !i.finalidades.includes("venda") ||
      !preco ||
      !Number.isFinite(preco) ||
      !area ||
      !Number.isFinite(area) ||
      area < 20 ||
      !STATUS_VISIVEIS.includes(i.status)
    )
      continue;
    const m2 = preco / area;
    if (m2 < 20 || m2 > 30000) continue;
    const identidade = JSON.stringify([i.tenantId, i.empresaId, i.id]);
    if (vistos.has(identidade)) continue;
    vistos.add(identidade);
    const chave = JSON.stringify([
      i.tenantId,
      i.empresaId,
      normalizarTexto(i.uf),
      normalizarTexto(i.cidade),
      normalizarTexto(i.bairro),
      grupo,
    ]);
    let recorte = porGrupo.get(chave);
    if (!recorte) {
      recorte = { grupo, itens: [] };
      porGrupo.set(chave, recorte);
    }
    recorte.itens.push({ id: i.id, m2, atualizadoEm: i.atualizadoEm.toISOString() });
  }
  const resultado = new Map<string, IndicadorMercado>();
  for (const { grupo, itens } of porGrupo.values()) {
    if (itens.length - 1 < minimo) continue;
    itens.sort((a, b) => a.m2 - b.m2 || a.id.localeCompare(b.id));
    const quantidade = itens.length - 1,
      meio = Math.floor(quantidade / 2);
    const datas = itens.map((i) => i.atualizadoEm).sort();
    for (let removido = 0; removido < itens.length; removido++) {
      const item = itens[removido]!;
      const valor = (posicao: number) => itens[posicao >= removido ? posicao + 1 : posicao]!.m2;
      const med = quantidade % 2 ? valor(meio) : (valor(meio - 1) + valor(meio)) / 2;
      resultado.set(item.id, {
        precoM2: Math.round(item.m2),
        medianaBairro: Math.round(med),
        diferencaPct: Math.round(((item.m2 - med) / med) * 100),
        amostra: quantidade,
        base: grupo === "terrenos" ? "terreno" : "construida",
        grupo,
        calculadoEm,
        referenciaMaisAntiga: datas[0]!,
        referenciaMaisRecente: datas.at(-1)!,
        semantica: "preco_pedido_venda",
        metodo: "mediana_ofertas_acervo_v2",
        minimoAmostra: minimo,
      });
    }
  }
  return resultado;
}
