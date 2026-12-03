import { describe, expect, it } from "vitest";
import { painelEntregas, situacaoEntrega } from "./entrega-materiais.js";

const f = (nome: string) => ({ nome, pessoaId: null });
const c = (numero: number, status: "pedido" | "recebido" | "cancelado", extra: Record<string, unknown> = {}) => ({
  id: `c${numero}`,
  numero,
  descricao: `Compra ${numero}`,
  fornecedor: f("Fornecedor A"),
  valorCentavos: 10_000,
  status,
  ...extra,
});

describe("entrega de materiais", () => {
  it("classifica pedido pela previsão e recebida pelo dia do recebimento", () => {
    const hoje = "2026-12-10";
    expect(situacaoEntrega(c(1, "pedido"), hoje)).toEqual({ situacao: "sem_previsao", diasAtraso: 0 });
    expect(situacaoEntrega(c(2, "pedido", { entregaPrevista: "2026-12-12" }), hoje).situacao).toBe("no_prazo");
    expect(situacaoEntrega(c(3, "pedido", { entregaPrevista: "2026-12-10" }), hoje).situacao).toBe("vence_hoje");
    expect(situacaoEntrega(c(4, "pedido", { entregaPrevista: "2026-12-07" }), hoje)).toEqual({
      situacao: "atrasada",
      diasAtraso: 3,
    });
    expect(
      situacaoEntrega(c(5, "recebido", { entregaPrevista: "2026-12-07", recebidaNaData: "2026-12-09" }), hoje),
    ).toEqual({
      situacao: "recebida_com_atraso",
      diasAtraso: 2,
    });
    expect(
      situacaoEntrega(c(6, "recebido", { entregaPrevista: "2026-12-07", recebidaNaData: "2026-12-06" }), hoje).situacao,
    ).toBe("recebida_no_prazo");
  });

  it("painel lista pendentes por previsão, ignora canceladas e mede pontualidade por fornecedor", () => {
    const p = painelEntregas(
      [
        c(1, "pedido", { entregaPrevista: "2026-12-15" }),
        c(2, "pedido", { entregaPrevista: "2026-12-05", valorCentavos: 25_000 }),
        c(3, "pedido"),
        c(4, "cancelado", { entregaPrevista: "2026-12-01" }),
        c(5, "recebido", { entregaPrevista: "2026-12-01", recebidaNaData: "2026-12-04" }),
        c(6, "recebido", { entregaPrevista: "2026-12-01", recebidaNaData: "2026-12-01" }),
        c(7, "recebido", {
          fornecedor: f("Fornecedor B"),
          entregaPrevista: "2026-12-02",
          recebidaNaData: "2026-12-02",
        }),
        c(8, "recebido"), // sem previsão: fora da pontualidade
      ],
      "2026-12-10",
    );
    expect(p.pendentes.map((x) => x.numero)).toEqual([2, 1, 3]);
    expect(p.resumo).toEqual({
      pendentes: 3,
      atrasadas: 1,
      venceHoje: 0,
      semPrevisao: 1,
      recebidasComAtraso: 1,
      valorAtrasadoCentavos: 25_000,
    });
    expect(p.pontualidade).toEqual([
      { fornecedor: "Fornecedor A", entregas: 2, noPrazo: 1, pontualidadePct: 50, atrasoMedioDias: 1.5 },
      { fornecedor: "Fornecedor B", entregas: 1, noPrazo: 1, pontualidadePct: 100, atrasoMedioDias: 0 },
    ]);
  });
});
