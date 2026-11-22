import { describe, expect, it } from "vitest";
import {
  apurarDreEbitdaCorporativa,
  calcularAgingTitulos,
  calcularCurvaAbcEstoque,
  calcularFolhaPagamento,
  calcularIndicadoresBi,
  classificarFiscalmentePorIa,
  conciliarExtratoOfx,
  emitirBoletoHibrido,
  gerarPacoteFechamentoContabil,
  type ItemExtratoOfx,
  type TituloFinanceiro,
} from "./erp-avancado.ts";

describe("Módulo Avançado ERP Casa Nova / Kytto - Homologação Pericial e Competitiva", () => {
  it("1. deve calcular aging de duplicatas a pagar/receber e índice de inadimplência", () => {
    const dataBase = new Date("2026-11-21T12:00:00Z");
    const titulos: TituloFinanceiro[] = [
      {
        id: "T-01",
        tipo: "receber",
        empresaId: "emp-otica",
        contraparteNome: "Cliente A",
        contraparteCpfCnpj: "111.222.333-44",
        numeroDocumento: "DUP-101",
        dataEmissao: "2026-11-01",
        dataVencimento: "2026-11-30", // a vencer em 9 dias
        valorOriginalCentavos: 50000, // R$ 500,00
        jurosMultaCentavos: 0,
        descontoCentavos: 0,
        status: "aberto",
      },
      {
        id: "T-02",
        tipo: "receber",
        empresaId: "emp-otica",
        contraparteNome: "Cliente B",
        contraparteCpfCnpj: "222.333.444-55",
        numeroDocumento: "DUP-102",
        dataEmissao: "2026-10-01",
        dataVencimento: "2026-10-31", // vencido há 21 dias (1 a 30 dias)
        valorOriginalCentavos: 30000, // R$ 300,00
        jurosMultaCentavos: 0,
        descontoCentavos: 0,
        status: "vencido",
      },
    ];

    const aging = calcularAgingTitulos(titulos, dataBase);
    expect(aging.aVencerAte30DiasCentavos).toBe(50000);
    expect(aging.vencidos1a30DiasCentavos).toBe(30000);
    expect(aging.totalGeralCentavos).toBe(80000);
    // 30.000 / 80.000 = 37.5%
    expect(aging.indiceInadimplenciaPct).toBe(37.5);
  });

  it("2. deve apurar DRE contábil e gerencial com cálculo exato de EBITDA (CPC 26)", () => {
    const dre = apurarDreEbitdaCorporativa({
      periodo: "2026-11",
      faturamentoBrutoCentavos: 10000000, // R$ 100.000,00
      impostosSobreFaturamentoCentavos: 1200000, // R$ 12.000,00 (12%)
      cmvCspCentavos: 4000000, // R$ 40.000,00 (40%)
      despesasVendasCentavos: 1500000, // R$ 15.000,00
      despesasAdministrativasCentavos: 1000000, // R$ 10.000,00
      depreciacaoCentavos: 200000, // R$ 2.000,00
    });

    // Rec Líquida = 100.000 - 12.000 = 88.000 (8800000 centavos)
    expect(dre.receitaOperacionalLiquidaCentavos).toBe(8800000);
    // Lucro Bruto = 88.000 - 40.000 = 48.000 (4800000 centavos)
    expect(dre.lucroBrutoCentavos).toBe(4800000);
    // EBITDA = 48.000 - (15.000 + 10.000) = 23.000 (2300000 centavos)
    expect(dre.ebitdaLajidaCentavos).toBe(2300000);
    expect(dre.margemEbitdaPct).toBe(26.1);
    // EBIT = 23.000 - 2.000 = 21.000
    expect(dre.ebitLajirCentavos).toBe(2100000);
    expect(dre.lucroLiquidoExercicioCentavos).toBeGreaterThan(0);
  });

  it("3. deve conciliar extrato bancário OFX com títulos em aberto gerando partidas dobradas", () => {
    const extrato: ItemExtratoOfx[] = [
      {
        idTransacao: "OFX-TR-001",
        data: "2026-11-20",
        descricaoOriginal: "TRANSF PIX RECEBIDA CLIENTE",
        valorCentavos: 150000, // R$ 1.500,00
        tipo: "credito",
        conciliado: false,
      },
    ];

    const titulos: TituloFinanceiro[] = [
      {
        id: "TIT-REC-99",
        tipo: "receber",
        empresaId: "emp-1",
        contraparteNome: "Construtora Horizonte",
        contraparteCpfCnpj: "00.111.222/0001-33",
        numeroDocumento: "FAT-99",
        dataEmissao: "2026-11-10",
        dataVencimento: "2026-11-20",
        valorOriginalCentavos: 150000,
        jurosMultaCentavos: 0,
        descontoCentavos: 0,
        status: "aberto",
      },
    ];

    const conc = conciliarExtratoOfx(extrato, titulos);
    expect(conc.taxaConciliacaoPct).toBe(100);
    expect(conc.conciliados).toHaveLength(1);
    expect(conc.conciliados[0]?.partidasDobradas).toContain("D - Banco Conta Movimento");
    expect(conc.conciliados[0]?.partidasDobradas).toContain("C - Clientes a Receber");
  });

  it("4. deve emitir boleto híbrido com código de barras Febraban e Pix copia e cola", () => {
    const boleto = emitirBoletoHibrido({
      sacadoNome: "Eduardo Prado",
      sacadoCpfCnpj: "333.444.555-66",
      valorCentavos: 25000, // R$ 250,00
      dataVencimento: "2026-12-10",
      numeroDocumento: "DOC-2026-44",
      banco: "sicredi",
    });

    expect(boleto.id).toMatch(/^BOL-/);
    expect(boleto.bancoCodigo).toBe("748");
    expect(boleto.linhaDigitavel).toBeDefined();
    expect(boleto.codigoBarras).toBeDefined();
    expect(boleto.pixCopiaEColaPayload).toContain("br.gov.bcb.pix");
  });

  it("5. deve classificar fiscalmente por IA produtos de ótica e construção em MT", () => {
    const cArmacao = classificarFiscalmentePorIa("Armação de Grau Acetato Preto Retangular");
    expect(cArmacao.ncmSugerido).toBe("9003.11.00");
    expect(cArmacao.aliquotaIcmsMtPct).toBe(17.0);
    expect(cArmacao.fecoepMtPct).toBe(2.0);

    const cCimento = classificarFiscalmentePorIa("Cimento Portland CP-II 50kg");
    expect(cCimento.ncmSugerido).toBe("2523.29.10");
    expect(cCimento.cstIcms).toBe("60"); // ST
    expect(cCimento.cfopSaidaMt).toBe("5.405");
  });

  it("6. deve calcular curva ABC de estoque classificando itens em A (80%), B (15%) e C (5%)", () => {
    const itens = [
      { codigo: "IT-01", descricao: "Armação Grife Ouro", saldo: 20, custoUnitarioCentavos: 50000 }, // R$ 10.000 (Classe A)
      { codigo: "IT-02", descricao: "Lente Multifocal Digital", saldo: 10, custoUnitarioCentavos: 30000 }, // R$ 3.000 (Classe B)
      { codigo: "IT-03", descricao: "Estojo de Óculos", saldo: 50, custoUnitarioCentavos: 1000 }, // R$ 500 (Classe C)
    ];

    const abc = calcularCurvaAbcEstoque(itens);
    expect(abc.valorTotalEstoqueCentavos).toBe(1350000); // 13.500
    expect(abc.totalItensClasseA).toBeGreaterThanOrEqual(1);
    expect(abc.itensClassificados[0]?.classeAbc).toBe("A");
    expect(abc.itensClassificados[2]?.classeAbc).toBe("C");
  });

  it("7. deve calcular folha de pagamento com tabela progressiva INSS 2026, IRPF e provisões", () => {
    const holerite = calcularFolhaPagamento({
      funcionarioNome: "Rafael Souza",
      cargo: "Consultor Óptico",
      salarioBaseCentavos: 350000, // R$ 3.500,00
      horasExtrasCentavos: 0,
      dependentesQtd: 1,
    });

    expect(holerite.descontoInssCentavos).toBeGreaterThan(0);
    expect(holerite.salarioLiquidoCentavos).toBeLessThan(350000);
    expect(holerite.fgtsCentavos).toBe(28000); // 8% de 3.500 = 280 (28000 centavos)
    expect(holerite.provisaoMensal13SalarioCentavos).toBe(Math.round(350000 / 12));
  });

  it("8. deve calcular indicadores de BI com liquidez corrente, margem EBITDA e ROE", () => {
    const bi = calcularIndicadoresBi({
      ativoCirculanteCentavos: 50000000, // R$ 500.000,00
      estoquesCentavos: 10000000, // R$ 100.000,00
      passivoCirculanteCentavos: 25000000, // R$ 250.000,00
      patrimonioLiquidoCentavos: 80000000, // R$ 800.000,00
      lucroLiquidoMesCentavos: 2000000, // R$ 20.000,00
      receitaLiquidaMesCentavos: 10000000, // R$ 100.000,00
      ebitdaMesCentavos: 2500000, // R$ 25.000,00
      custosDespesasFixasCentavos: 3000000, // R$ 30.000,00
      margemContribuicaoPct: 40,
    });

    // LC = 500.000 / 250.000 = 2.0
    expect(bi.indiceLiquidezCorrente).toBe(2.0);
    // LS = (500.000 - 100.000) / 250.000 = 1.6
    expect(bi.indiceLiquidezSeca).toBe(1.6);
    expect(bi.margemOperacionalEbitdaPct).toBe(25.0);
    expect(bi.statusSaudeFinanceira).toBe("otima");
  });

  it("9. deve gerar pacote contábil de fechamento com balancete 4 colunas e SPED EFD", () => {
    const pacote = gerarPacoteFechamentoContabil({
      empresaCnpj: "12.345.678/0001-90",
      empresaRazaoSocial: "GRUPO CASA NOVA PARTICIPACOES LTDA",
      mesAnoCompetencia: "2026-11",
      linhasContas: [
        {
          contaCodigo: "1.1.1.01",
          contaDescricao: "Caixa Geral da Matriz",
          saldoAnteriorCentavos: 100000,
          debitosPeriodoCentavos: 500000,
          creditosPeriodoCentavos: 400000,
          saldoAtualCentavos: 200000,
          natureza: "D",
        },
      ],
    });

    expect(pacote.arquivoBalanceteTexto).toContain("BALANCETE DE VERIFICAÇÃO DE 4 COLUNAS");
    expect(pacote.arquivoSpedFiscalEfd).toContain("|0000|018|0|20261101|20261130|");
    expect(pacote.hashFechamentoSha256).toHaveLength(64);
  });
});
