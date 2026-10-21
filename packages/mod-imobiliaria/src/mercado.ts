import { normalizarTexto, precoReferencia } from "./regras.ts";
import { STATUS_VISIVEIS, type Imovel, type TipoImovel } from "./tipos.ts";

/** Preço do m² do imóvel comparado com os parecidos do mesmo bairro. */
export interface IndicadorMercado {
  precoM2: number;
  medianaBairro: number;
  diferencaPct: number;
  amostra: number;
  base: "construida" | "terreno";
  grupo: string;
}

const GRUPO: Partial<Record<TipoImovel, string>> = {
  casa: "casas",
  casa_condominio: "casas",
  sobrado: "casas",
  apartamento: "apartamentos",
  terreno: "terrenos",
};

const mediana = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/**
 * Para cada imóvel à venda: R$/m² e quanto está acima ou abaixo da mediana dos
 * parecidos no mesmo bairro (pelo menos 4 comparáveis, senão não mostra nada).
 */
export function indicadoresMercado(imoveis: Imovel[], minimoAmostra = 4): Map<string, IndicadorMercado> {
  const porGrupo = new Map<string, { id: string; m2: number }[]>();
  const base = (i: Imovel) => (GRUPO[i.tipo] === "terrenos" ? i.areaTerreno : i.areaConstruida);
  for (const i of imoveis) {
    const grupo = GRUPO[i.tipo];
    const preco = precoReferencia(i, "venda");
    const area = base(i);
    if (!grupo || !preco || !area || area < 20 || !STATUS_VISIVEIS.includes(i.status) && i.status !== "vendido") continue;
    const m2 = preco / area;
    if (m2 < 20 || m2 > 30_000) continue; // dado errado (área ou preço digitado fora da escala)
    const chave = `${grupo}|${normalizarTexto(i.bairro)}`;
    porGrupo.set(chave, [...(porGrupo.get(chave) ?? []), { id: i.id, m2 }]);
  }
  const resultado = new Map<string, IndicadorMercado>();
  for (const [chave, lista] of porGrupo) {
    if (lista.length < minimoAmostra + 1) continue;
    const grupo = chave.split("|")[0]!;
    for (const item of lista) {
      const outros = lista.filter((x) => x.id !== item.id).map((x) => x.m2);
      const med = mediana(outros);
      resultado.set(item.id, {
        precoM2: Math.round(item.m2),
        medianaBairro: Math.round(med),
        diferencaPct: Math.round(((item.m2 - med) / med) * 100),
        amostra: outros.length,
        base: grupo === "terrenos" ? "terreno" : "construida",
        grupo,
      });
    }
  }
  return resultado;
}
