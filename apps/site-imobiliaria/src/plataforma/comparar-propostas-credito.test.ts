import type { DossieCredito } from "@plataforma/api/catalogo";
import { describe, expect, it } from "vitest";
import { compararPropostas } from "./comparar-propostas-credito";

type Proposta = DossieCredito["instituicoes"][number];
const hoje = "2026-11-09";
const proposta: Proposta = {
  instituicao: "Instituição fictícia",
  situacao: "aprovada",
  validade: hoje,
  valorAprovadoCentavos: 24000000,
  parcelaCentavos: 210000,
  prazoMeses: 360,
  indexador: "prefixado",
  amortizacao: "sac",
  cetAnual: 12.5,
  protocolo: "FICT-123",
  evidencia: "Condições fictícias verificadas",
  registradoPor: "equipe-ficticia",
  registradoEm: "2026-11-01T12:00:00Z",
};

describe("Comparação de propostas registradas", () => {
  it("destaca menor CET entre bases idênticas, inclusive no último dia da aprovação", () => {
    const r = compararPropostas(
      [
        proposta,
        { ...proposta, cetAnual: 12.1 },
        { ...proposta, validade: "2026-11-08", cetAnual: 8 },
        { ...proposta, indexador: "ipca", cetAnual: 9 },
        { ...proposta, indexador: undefined, cetAnual: 9 },
        { ...proposta, valorAprovadoCentavos: 20000000, cetAnual: 10 },
        { ...proposta, prazoMeses: 240, cetAnual: 10 },
        { ...proposta, amortizacao: "price", cetAnual: 10 },
      ],
      hoje,
    );
    expect(r.map((i) => i.menorCet)).toEqual([false, true, false, false, false, false, false, false]);
    expect(r.map((i) => i.vencida)).toEqual([false, false, true, false, false, false, false, false]);
  });

  it("mantém as condições para consulta sem destacar alternativas após contratar", () => {
    const r = compararPropostas(
      [proposta, { ...proposta, cetAnual: 11 }, { ...proposta, situacao: "contratada" }],
      hoje,
    );
    expect(r.map((i) => i.menorCet)).toEqual([false, false, false]);
    expect(r[2]?.instituicao.cetAnual).toBe(12.5);
  });
});
