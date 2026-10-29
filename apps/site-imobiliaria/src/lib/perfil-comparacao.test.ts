import { describe, expect, it } from "vitest";
import { avaliarPerfil, codigosCompartilhados, ordenarPorPerfil } from "./perfil-comparacao";

const base = {
  codigo: "CA1",
  tipo: "casa",
  finalidades: ["venda", "aluguel"],
  precoVenda: 350000,
  precoAluguel: 1500,
  quartos: 3,
  vagas: 2,
  valorCondominio: 200,
  iptuAnual: 1200,
  fichaDetalhada: { elevador: false, acessibilidade: "parcial" },
  videos: [],
};
describe("comparação pelo perfil declarado", () => {
  it("distingue informação ausente de critério não atendido e de item atendido", () => {
    const r = avaliarPerfil(base, {
      finalidade: "venda",
      orcamento: 400000,
      quartosMin: 3,
      vagasMin: 3,
      acessibilidade: true,
      elevador: true,
      video: true,
    });
    expect(r.criterios.map((c) => c.estado)).toEqual([
      "atende",
      "atende",
      "atende",
      "nao_atende",
      "nao_atende",
      "nao_atende",
      "nao_atende",
    ]);
    expect(
      avaliarPerfil({ ...base, fichaDetalhada: undefined }, { finalidade: "venda", elevador: true }).criterios.at(-1)
        ?.estado,
    ).toBe("nao_informado");
  });
  it("usa aluguel com encargos conhecidos e não assume zero quando falta custo", () => {
    expect(avaliarPerfil(base, { finalidade: "aluguel", orcamento: 1700 }).criterios.at(-1)?.estado).toBe("nao_atende");
    expect(
      avaliarPerfil({ ...base, iptuAnual: undefined }, { finalidade: "aluguel", orcamento: 2000 }).criterios.at(-1)
        ?.estado,
    ).toBe("nao_informado");
    expect(
      avaliarPerfil(
        { ...base, iptuAnual: undefined, precoAluguel: 2500 },
        { finalidade: "aluguel", orcamento: 2000 },
      ).criterios.at(-1)?.estado,
    ).toBe("nao_atende");
  });
  it("ordena por menos incompatibilidades e menos pendências, sem converter isso em probabilidade", () => {
    const nao = { ...base, codigo: "CA3", vagas: 1 },
      desconhecido = { ...base, codigo: "CA2", fichaDetalhada: undefined },
      sim = { ...base, codigo: "CA1", fichaDetalhada: { elevador: true } };
    expect(
      ordenarPorPerfil([nao, desconhecido, sim], { finalidade: "venda", vagasMin: 2, elevador: true }).map(
        (i) => i.codigo,
      ),
    ).toEqual(["CA1", "CA2", "CA3"]);
    expect(avaliarPerfil(base, { finalidade: "venda" })).not.toHaveProperty("probabilidade");
  });
  it("mantém a finalidade como requisito básico antes dos demais critérios", () => {
    const apenasVenda = { ...base, codigo: "CA-VENDA", finalidades: ["venda"], fichaDetalhada: { elevador: true } };
    const locacao = { ...base, codigo: "CA-LOCACAO", fichaDetalhada: undefined };
    expect(
      ordenarPorPerfil([apenasVenda, locacao], { finalidade: "aluguel", orcamento: 1000, elevador: true })[0]?.codigo,
    ).toBe("CA-LOCACAO");
  });
  it("compartilha somente códigos limitados, sem aceitar dados pessoais ou lista excessiva", () => {
    expect(codigosCompartilhados("ca1,CA2,ca1")).toEqual(["CA1", "CA2"]);
    expect(codigosCompartilhados("pessoa@exemplo.com")).toEqual([]);
    expect(codigosCompartilhados(Array.from({ length: 31 }, (_, n) => `CA${n}`).join(","))).toEqual([]);
  });
});
