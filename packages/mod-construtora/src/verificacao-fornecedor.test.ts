import { afterEach, describe, expect, it } from "vitest";
import {
  cnpjValido,
  definirConsultaReceita,
  FORNECEDOR_A_COTAR,
  type ProjetoSaneavel,
  razaoCorresponde,
  sanearFornecedoresProjeto,
} from "./verificacao-fornecedor.ts";

afterEach(() => definirConsultaReceita(null));

function opcao(id: string, fornecedor: string, cnpj: string, frete: number, preco: number) {
  return {
    id,
    marca: "Marca X",
    modelo: "Modelo",
    padrao: "padrao" as const,
    precoUnitarioCentavos: preco,
    fornecedorId: `f-${id}`,
    fornecedorNome: fornecedor,
    localidadeFornecedor: "Cuiabá - MT",
    cnpjFornecedor: cnpj,
    prazoEntregaDias: 3,
    freteUnitarioCentavos: frete,
    tipoFrete: "CIF" as const,
    transportadoraOuModal: "Rodoviário",
    especificacaoTecnica: "NBR",
    garantiaMeses: 12,
    conformidadeAbnt: "NBR",
    vantagem: "",
    parecerKyttoIa: "",
  };
}

function projeto(): ProjetoSaneavel & { itens: (ReturnType<typeof opcao> extends never ? never : any)[] } {
  const escolhidaA = opcao("a1", "Cimento Real Verificado LTDA", "00.000.000/0001-91", 100, 1000);
  const escolhidaB = opcao("b1", "Concrevale Matogrossense Ltda", "21.456.789/0001-60", 3900, 42900);
  return {
    areaConstruidaM2: 100,
    parecerGeralKyttoIa: "",
    itens: [
      {
        id: "QT-0001",
        tipoItem: "MATERIAL",
        etapa: "FUNDACAO",
        opcaoSelecionadaId: "a1",
        opcoesDisponiveis: [escolhidaA],
        fornecedorCotado: escolhidaA.fornecedorNome,
        localidadeFornecedor: escolhidaA.localidadeFornecedor,
        prazoEntregaDias: 3,
        tipoFrete: "CIF",
        transportadoraOuModal: "Rodoviário",
        freteUnitarioCentavos: 100,
        subtotalMateriaisCentavos: 10000,
        subtotalFreteCentavos: 1000,
        totalGeralItemCentavos: 11000,
        quantidadeFinal: 10,
        analiseKyttoIa: "Casado por descrição.",
      },
      {
        id: "QT-0002",
        tipoItem: "MATERIAL",
        etapa: "ESTRUTURA",
        opcaoSelecionadaId: "b1",
        opcoesDisponiveis: [escolhidaB],
        fornecedorCotado: escolhidaB.fornecedorNome,
        localidadeFornecedor: escolhidaB.localidadeFornecedor,
        prazoEntregaDias: 3,
        tipoFrete: "CIF",
        transportadoraOuModal: "Rodoviário",
        freteUnitarioCentavos: 3900,
        subtotalMateriaisCentavos: 42900,
        subtotalFreteCentavos: 3900,
        totalGeralItemCentavos: 46800,
        quantidadeFinal: 1,
        analiseKyttoIa: "Casado por descrição.",
      },
    ],
    resumoFinanceiro: {
      totalMateriaisCentavos: 52900,
      totalServicosCentavos: 0,
      totalFretesCentavos: 4900,
      totalGeralCentavos: 57800,
      custoPorM2Centavos: 578,
      prazoConsolidadoDias: 3,
      economiaEstimadaVsSinapiOficialCentavos: 0,
      percentualEconomia: 0,
      quantidadeFornecedoresEnvolvidos: 2,
    },
    resumoPorEtapa: {
      FUNDACAO: { totalFreteCentavos: 1000, totalGeralCentavos: 11000 },
      ESTRUTURA: { totalFreteCentavos: 3900, totalGeralCentavos: 46800 },
    },
  };
}

describe("verificação de fornecedor na Receita", () => {
  it("valida dígito verificador do CNPJ", () => {
    expect(cnpjValido("00.000.000/0001-91")).toBe(true);
    expect(cnpjValido("21.456.789/0001-61")).toBe(false);
    expect(cnpjValido("")).toBe(false);
  });

  it("exige que a razão social confira", () => {
    expect(razaoCorresponde("Cimento Real Verificado LTDA", "CIMENTO REAL VERIFICADO COMERCIO LTDA")).toBe(true);
    expect(razaoCorresponde("Concrevale Matogrossense Ltda", "BRASIL CONCRETOS USINA LTDA")).toBe(false);
  });

  it("mantém fornecedor verificado e converte inexistente para 'A cotar' com totais recalculados", async () => {
    definirConsultaReceita(async (c) =>
      c === "00000000000191" ? { cnpj: c, razaoSocial: "BANCO DO BRASIL SA" } : null,
    );
    const p = projeto();
    // Banco do Brasil não corresponde a "Cimento Real Verificado": os dois viram "A cotar".
    const { relatorio } = await sanearFornecedoresProjeto(p);
    expect(relatorio.verificados).toBe(0);
    expect(relatorio.convertidosParaACotar).toBe(2);
    expect(p.itens[1]?.fornecedorCotado).toBe(FORNECEDOR_A_COTAR);
    expect(p.itens[1]?.subtotalFreteCentavos).toBe(0);
    expect(p.itens[1]?.totalGeralItemCentavos).toBe(42900);
    expect(p.itens[1]?.analiseKyttoIa).toContain("Concrevale Matogrossense Ltda");
    expect(p.resumoFinanceiro.totalFretesCentavos).toBe(0);
    expect(p.resumoFinanceiro.totalGeralCentavos).toBe(52900);
    expect(p.resumoFinanceiro.quantidadeFornecedoresEnvolvidos).toBe(0);
    expect(p.resumoPorEtapa?.ESTRUTURA?.totalGeralCentavos).toBe(42900);
  });

  it("mantém fornecedor cuja razão social confere na Receita", async () => {
    definirConsultaReceita(async (c) =>
      c === "00000000000191" ? { cnpj: c, razaoSocial: "CIMENTO REAL VERIFICADO LTDA" } : null,
    );
    const p = projeto();
    await sanearFornecedoresProjeto(p);
    expect(p.itens[0]?.fornecedorCotado).toBe("Cimento Real Verificado LTDA");
    expect(p.itens[0]?.subtotalFreteCentavos).toBe(1000);
    expect(p.itens[1]?.fornecedorCotado).toBe(FORNECEDOR_A_COTAR);
    expect(p.resumoFinanceiro.quantidadeFornecedoresEnvolvidos).toBe(1);
  });

  it("consulta indisponível não confirma fornecedor", async () => {
    definirConsultaReceita(async () => {
      throw new Error("rede fora");
    });
    const p = projeto();
    await sanearFornecedoresProjeto(p);
    expect(p.itens.every((i) => i.fornecedorCotado === FORNECEDOR_A_COTAR)).toBe(true);
  });
});
