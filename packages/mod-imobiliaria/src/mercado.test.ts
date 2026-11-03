import { describe, expect, it } from "vitest";
import { imoveisDemonstracao } from "./demo.ts";
import { indicadoresMercado } from "./mercado.ts";
import type { Imovel } from "./tipos.ts";

const base = imoveisDemonstracao()[0]!;
const lote = (valores: number[], outros: Partial<Imovel> = {}) =>
  valores.map((m2, n) => ({
    ...base,
    id: `imovel-${n}`,
    status: "publicado" as const,
    tipo: "casa" as const,
    bairro: "Centro",
    areaConstruida: 100,
    precoVenda: m2 * 100,
    ...outros,
  }));
describe("comparáveis de mercado", () => {
  it("não apresenta anúncio vendido como oferta ativa nem como transação comprovada", () => {
    const lista = lote([1000, 2000, 3000, 4000]);
    expect(indicadoresMercado([...lista, { ...lista[0]!, id: "vendido", status: "vendido" }]).size).toBe(0);
  });
  it("exclui o próprio anúncio da mediana, preservando pares, ímpares e empates", () => {
    for (const valores of [
      [1000, 2000, 3000, 4000, 5000],
      [1000, 2000, 2000, 3000, 4000, 5000],
      [2000, 2000, 2000, 2000, 2000],
    ]) {
      const indicadores = indicadoresMercado(lote(valores));
      for (let n = 0; n < valores.length; n++) {
        const outros = valores.filter((_, j) => j !== n).sort((a, b) => a - b);
        const m = Math.floor(outros.length / 2),
          mediana = outros.length % 2 ? outros[m]! : (outros[m - 1]! + outros[m]!) / 2;
        expect(indicadores.get(`imovel-${n}`)).toMatchObject({
          precoM2: valores[n],
          medianaBairro: Math.round(mediana),
          amostra: outros.length,
        });
      }
    }
  });
  it("não mistura cidades, UFs, empresas ou tenants com bairro de mesmo nome", () => {
    const valores = [1000, 2000, 3000, 4000];
    for (const outros of [{ cidade: "Outra cidade" }, { uf: "SP" }, { empresaId: "outra" }, { tenantId: "outro" }]) {
      const semAmostra = [...lote(valores), { ...lote([25000], outros)[0]!, id: "externo" }];
      expect(indicadoresMercado(semAmostra).size).toBe(0);
    }
  });
  it("não infla a amostra com ID repetido e não inclui rascunhos ou valores inválidos", () => {
    const lista = lote([1000, 2000, 3000, 4000]);
    expect(indicadoresMercado([...lista, lista[0]!]).size).toBe(0);
    expect(indicadoresMercado([...lista, { ...lista[0]!, id: "rascunho", status: "rascunho" }]).size).toBe(0);
    expect(
      indicadoresMercado([...lista, { ...lista[0]!, id: "invalido", precoVenda: Number.POSITIVE_INFINITY }]).size,
    ).toBe(0);
  });
  it("não usa vendidos, alugados ou inativos para completar a amostra de ofertas", () => {
    const lista = lote([1000, 2000, 3000, 4000]);
    for (const status of ["vendido", "alugado", "inativo", "rascunho"] as const) {
      expect(indicadoresMercado([...lista, { ...lista[0]!, id: status, status }]).size).toBe(0);
    }
  });
  it("não calcula mediana de bairro quando a localização está ausente", () => {
    for (const campo of ["bairro", "cidade", "uf"] as const) {
      expect(indicadoresMercado(lote([1000, 2000, 3000, 4000, 5000], { [campo]: "  " })).size).toBe(0);
    }
  });
  it("mantém piso de quatro comparáveis mesmo com configuração inválida", () => {
    for (const minimo of [0, 1, -10, NaN, Infinity]) {
      expect(indicadoresMercado(lote([1000, 2000, 3000, 4000]), minimo).size).toBe(0);
      expect(indicadoresMercado(lote([1000, 2000, 3000, 4000, 5000]), minimo).get("imovel-0")).toMatchObject({
        semantica: "preco_pedido_venda",
        metodo: "mediana_ofertas_acervo_v2",
        minimoAmostra: 4,
      });
    }
  });
  it("separa preço por área de terreno e por área construída", () => {
    const terrenos = lote([100, 200, 300, 400, 500], { tipo: "terreno", areaTerreno: 100, areaConstruida: undefined });
    expect(indicadoresMercado(terrenos).get("imovel-0")).toMatchObject({ base: "terreno", precoM2: 100 });
    expect(
      indicadoresMercado(lote([100, 200, 300, 400, 500], { areaConstruida: undefined, areaTerreno: 100 })).size,
    ).toBe(0);
  });
});
