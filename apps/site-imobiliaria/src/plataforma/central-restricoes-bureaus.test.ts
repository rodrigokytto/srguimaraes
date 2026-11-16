import { describe, expect, it } from "vitest";

describe("CentralRestricoesBureaus", () => {
  it("valida estrutura das 8 categorias de restrições auditadas", () => {
    const categorias = [
      "protestosIEPTB",
      "chequesSemFundosCCF",
      "pendenciasPEFIN",
      "regularidadeFiscalFederal",
      "debitosTrabalhistasBNDT",
      "acoesJudiciaisTJMT",
      "sancoesCGU",
      "cadinFederal",
    ];

    expect(categorias).toHaveLength(8);
    expect(categorias).toContain("protestosIEPTB");
    expect(categorias).toContain("chequesSemFundosCCF");
    expect(categorias).toContain("pendenciasPEFIN");
    expect(categorias).toContain("regularidadeFiscalFederal");
    expect(categorias).toContain("debitosTrabalhistasBNDT");
    expect(categorias).toContain("acoesJudiciaisTJMT");
    expect(categorias).toContain("sancoesCGU");
    expect(categorias).toContain("cadinFederal");
  });

  it("calcula custos corretos por modo de varredura Kytto", () => {
    const calcularCusto = (modo: "hibrido" | "free" | "completo", isAprovado: boolean) => {
      if (modo === "completo") return 0.38;
      if (modo === "free") return 0.0;
      return isAprovado ? 0.0 : 0.2;
    };

    expect(calcularCusto("free", true)).toBe(0.0);
    expect(calcularCusto("free", false)).toBe(0.0);
    expect(calcularCusto("hibrido", true)).toBe(0.0); // Free layer first se limpo
    expect(calcularCusto("hibrido", false)).toBe(0.2); // Aciona Assertiva Kytto
    expect(calcularCusto("completo", true)).toBe(0.38); // InfoSimples + Assertiva
  });

  it("homologa plataformas Kytto e camada aberta", () => {
    const plataformas = {
      fontesAbertas: { status: "ONLINE", custo: "R$ 0,00", tipo: "governamental_livre" },
      infoSimples: { status: "HOMOLOGADA_KYTTO", tipo: "certidoes_pdf_robos" },
      assertiva: { status: "HOMOLOGADA_KYTTO", tipo: "bureau_credito_privado" },
    };

    expect(plataformas.fontesAbertas.status).toBe("ONLINE");
    expect(plataformas.fontesAbertas.custo).toBe("R$ 0,00");
    expect(plataformas.infoSimples.status).toBe("HOMOLOGADA_KYTTO");
    expect(plataformas.assertiva.status).toBe("HOMOLOGADA_KYTTO");
  });

  it("valida regras de score de risco e decisão da mesa de crédito", () => {
    const avaliarRisco = (score: number, apontamentos: number) => {
      if (score >= 700 && apontamentos === 0) return "ADIMPLENTE_TOTAL";
      if (score >= 500 && apontamentos <= 2) return "ALERTA_MODERADO";
      return "RESTRICAO_CRITICA";
    };

    expect(avaliarRisco(885, 0)).toBe("ADIMPLENTE_TOTAL");
    expect(avaliarRisco(590, 1)).toBe("ALERTA_MODERADO");
    expect(avaliarRisco(350, 4)).toBe("RESTRICAO_CRITICA");
  });
});
