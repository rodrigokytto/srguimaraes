import { describe, expect, it } from "vitest";
import { acervoGuimaraes } from "./demo.ts";
import { interpretarBusca } from "./linguagem.ts";
import { indicadoresMercado } from "./mercado.ts";
import { buscarImoveis } from "./regras.ts";

const bairros = [
  "Jardim Itália",
  "Parque do Bosque",
  "Vila Alta III",
  "Vila Alta",
  "Jardim Rio Preto",
  "Centro",
  "Jardim Tarumã",
  "Tarumã",
];

describe("busca do jeito da pessoa", () => {
  it("casa, quartos, item, bairro e teto", () => {
    const r = interpretarBusca("Quero uma casa 3 quartos com piscina no jardim italia até 800 mil", bairros);
    expect(r.filtros).toMatchObject({
      finalidade: "venda",
      tipos: ["casa", "casa_condominio", "sobrado"],
      quartosMin: 3,
      caracteristicas: ["Piscina"],
      bairros: ["Jardim Itália"],
      precoMax: 800000,
    });
    expect(r.entendido.map((e) => e.rotulo)).toEqual(
      expect.arrayContaining(["Comprar", "Casa", "3+ quartos", "Piscina", "Jardim Itália", "Até R$ 800 mil"]),
    );
  });

  it("aluguel em reais, apartamento, garagem", () => {
    const r = interpretarBusca("apartamento pra alugar até 2.500 com garagem", bairros);
    expect(r.filtros).toMatchObject({ finalidade: "aluguel", tipos: ["apartamento"], precoMax: 2500, vagasMin: 1 });
  });

  it("faixa de preço, milhão e área rural em hectares", () => {
    expect(interpretarBusca("entre 300 e 500 mil", bairros).filtros).toMatchObject({
      finalidade: "venda",
      precoMin: 300000,
      precoMax: 500000,
    });
    expect(interpretarBusca("casa até 1,2 milhão", bairros).filtros.precoMax).toBe(1200000);
    expect(interpretarBusca("chácara com rio 5 hectares", bairros).filtros).toMatchObject({
      tipos: ["chacara"],
      areaMin: 50000,
      caracteristicas: ["Água na propriedade"],
    });
  });

  it("nome de bairro não vira filtro de item nem de quartos", () => {
    const r = interpretarBusca("casa no jardim rio preto", bairros);
    expect(r.filtros.caracteristicas).toBeUndefined();
    expect(r.filtros.bairros).toEqual(["Jardim Rio Preto"]);
    expect(interpretarBusca("terreno vila alta iii", bairros).filtros.bairros).toEqual(["Vila Alta III"]);
    expect(interpretarBusca("casa no taruma", bairros).filtros.bairros).toEqual(["Tarumã"]);
  });

  it("código vai direto", () => {
    expect(interpretarBusca("ca 2615", bairros).filtros).toEqual({ texto: "CA2615" });
  });
});

describe("preço do m² no bairro", () => {
  const acervo = acervoGuimaraes();
  const m = indicadoresMercado(acervo);

  it("só compara com amostra suficiente e o sinal bate com a mediana", () => {
    expect(m.size).toBeGreaterThan(40);
    for (const ind of m.values()) {
      expect(ind.amostra).toBeGreaterThanOrEqual(4);
      expect(
        Math.sign(ind.precoM2 - ind.medianaBairro) === Math.sign(ind.diferencaPct) || Math.abs(ind.diferencaPct) <= 1,
      ).toBe(true);
    }
  });

  it("a busca de linguagem roda sobre o acervo real", () => {
    const bairrosReais = [...new Set(acervo.map((i) => i.bairro))];
    const { filtros } = interpretarBusca("casa com piscina no parque do bosque", bairrosReais);
    const r = buscarImoveis(acervo, filtros);
    expect(r.itens.every((i) => i.caracteristicas.includes("Piscina") && i.bairro === "Parque do Bosque")).toBe(true);
  });
});
