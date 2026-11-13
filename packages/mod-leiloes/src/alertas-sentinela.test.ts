import { describe, expect, it } from "vitest";
import { alertasSentinela } from "./alertas-sentinela.ts";
import type { RegistroAnuncio } from "./mercado.ts";

const agora = new Date("2026-11-13T15:00:00Z");
const contexto = { operacao: "venda" as const, tipo: "casa" as const, area: 100, baseArea: "construida" as const };
const anuncio: RegistroAnuncio = {
  id: "teste",
  fonte: "teste",
  referencia: "1",
  titulo: "Oferta fictícia de teste",
  url: "https://example.invalid/1",
  cidade: "Tangará da Serra",
  uf: "MT",
  bairro: "Centro",
  ...contexto,
  preco: 180000,
  observadoEm: "2026-11-13T12:00:00Z",
  primeiraVezEm: "2026-11-12T12:00:00Z",
  ultimaColetaEm: "2026-11-13T12:00:00Z",
  historico: [
    { em: "2026-11-12T12:00:00Z", preco: 200000, ...contexto },
    { em: "2026-11-13T12:00:00Z", preco: 180000, ...contexto },
  ],
};
const base = new Map([["teste", "2026-11-10T12:00:00Z"]]);
describe("alertas reais do Sentinela", () => {
  it("mostra primeira observação e queda com valores, fonte e datas; não duplica", () => {
    const r = alertasSentinela([anuncio, anuncio], base, agora, 7);
    expect(r.map((a) => a.tipo).sort()).toEqual(["novo", "queda"]);
    expect(r.find((a) => a.tipo === "queda")).toMatchObject({
      anterior: 200000,
      atual: 180000,
      fonte: "teste",
      em: "2026-11-13T12:00:00Z",
      anteriorEm: "2026-11-12T12:00:00Z",
    });
    expect(alertasSentinela([anuncio], base, agora, 7)).toEqual(r);
  });
  it("não chama carga inicial ou fonte sem base conhecida de novidade", () => {
    expect(
      alertasSentinela([anuncio], new Map([["teste", anuncio.primeiraVezEm]]), agora, 7).some((a) => a.tipo === "novo"),
    ).toBe(false);
    expect(alertasSentinela([anuncio], new Map(), agora, 7).some((a) => a.tipo === "novo")).toBe(false);
  });
  it("não compara operações ou áreas diferentes, nem valores sem contexto", () => {
    for (const alteracao of [{ area: 200 }, { operacao: "locacao" as const }, { baseArea: undefined }]) {
      const a = { ...anuncio, historico: [anuncio.historico[0]!, { ...anuncio.historico[1]!, ...alteracao }] };
      expect(alertasSentinela([a], base, agora, 7).filter((x) => x.tipo !== "novo")).toEqual([]);
    }
  });
  it("exclui futuro, acervo e eventos fora da janela", () => {
    expect(alertasSentinela([{ ...anuncio, fonte: "acervo" }], base, agora, 7)).toEqual([]);
    expect(alertasSentinela([anuncio], base, new Date("2026-12-20"), 7)).toEqual([]);
    expect(alertasSentinela([anuncio], base, new Date("2026-11-01"), 7)).toEqual([]);
  });
});
it("mantém aumento de um centavo mesmo quando o percentual arredonda para zero", () => {
  const a = { ...anuncio, historico: [anuncio.historico[0]!, { ...anuncio.historico[1]!, preco: 200000.01 }] };
  expect(alertasSentinela([a], base, agora, 7).find((x) => x.tipo === "alta")).toMatchObject({
    anterior: 200000,
    atual: 200000.01,
  });
});

it("aceita o instante de criação gravado milissegundos após a primeira observação de preço", () => {
  const a = { ...anuncio, primeiraVezEm: "2026-11-12T12:00:00.003Z" };
  expect(alertasSentinela([a], base, agora, 7).find((x) => x.tipo === "novo")).toMatchObject({
    atual: 200000,
    em: a.primeiraVezEm,
  });
});
