import { describe, expect, it } from "vitest";
import {
  calcularDRE,
  calcularResumo,
  calcularTaxaMdr,
  dividirEmParcelas,
  type LancamentoRegistro,
  parseOFX,
  sugerirConciliacao,
  validarMalote,
  validarRateio,
} from "./index.ts";

describe("Módulo Financeiro ERP Guimarães - Testes Unitários", () => {
  describe("1. Parcelamento e Rateios", () => {
    it("deve dividir valores em parcelas sem perder centavos (ajuste na primeira parcela)", () => {
      const parcelas = dividirEmParcelas(100.0, 3, "2026-11-14", true);
      expect(parcelas).toHaveLength(3);
      expect(parcelas[0]?.valor).toBe(33.34);
      expect(parcelas[1]?.valor).toBe(33.33);
      expect(parcelas[2]?.valor).toBe(33.33);

      const soma = parcelas.reduce((acc, p) => acc + p.valor, 0);
      expect(Math.round(soma * 100) / 100).toBe(100.0);
    });

    it("deve calcular vencimentos sequenciais mensalmente", () => {
      const parcelas = dividirEmParcelas(1500.0, 3, "2026-01-15", true);
      expect(parcelas[0]?.vencimento).toBe("2026-01-15");
      expect(parcelas[1]?.vencimento).toBe("2026-02-15");
      expect(parcelas[2]?.vencimento).toBe("2026-03-15");
    });

    it("deve validar soma de rateios exatamente em 100%", () => {
      expect(
        validarRateio([
          { centroCustoId: "c1", percentual: 60 },
          { centroCustoId: "c2", percentual: 40 },
        ]),
      ).toBe(true);

      expect(
        validarRateio([
          { centroCustoId: "c1", percentual: 50 },
          { centroCustoId: "c2", percentual: 49.9 },
        ]),
      ).toBe(false);
    });
  });

  describe("2. Motor Analítico de DRE & EBITDA", () => {
    it("deve calcular DRE completa com margem bruta, EBITDA e lucro líquido", () => {
      const lancamentos: LancamentoRegistro[] = [
        {
          id: "l1",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "receita",
          categoria: "Serviços e Obras (Construtora)",
          descricao: "Medição de Reforma Obra Alpha",
          valor: 100000,
          dataCompetencia: "2026-11-01",
          vencimento: "2026-11-10",
          status: "pago",
          natureza: "avulso",
          origem: "manual",
          chave: "k1",
          automatico: false,
          criadoEm: "2026-11-01",
          atualizadoEm: "2026-11-01",
        },
        {
          id: "l2",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "despesa",
          categoria: "Taxas de Cartão, TEF e Pix",
          descricao: "Taxa MDR Adquirente",
          valor: 2000,
          dataCompetencia: "2026-11-01",
          vencimento: "2026-11-01",
          status: "pago",
          natureza: "avulso",
          origem: "manual",
          chave: "k2",
          automatico: false,
          criadoEm: "2026-11-01",
          atualizadoEm: "2026-11-01",
        },
        {
          id: "l3",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "despesa",
          categoria: "Materiais de Construção e Insumos",
          descricao: "Cimento e Ferragem",
          valor: 38000,
          dataCompetencia: "2026-11-05",
          vencimento: "2026-11-20",
          status: "pago",
          natureza: "avulso",
          origem: "manual",
          chave: "k3",
          automatico: false,
          criadoEm: "2026-11-05",
          atualizadoEm: "2026-11-05",
        },
        {
          id: "l4",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "despesa",
          categoria: "Salários e Encargos",
          descricao: "Folha de Pagamento",
          valor: 25000,
          dataCompetencia: "2026-11-05",
          vencimento: "2026-11-05",
          status: "pago",
          natureza: "avulso",
          origem: "manual",
          chave: "k4",
          automatico: false,
          criadoEm: "2026-11-05",
          atualizadoEm: "2026-11-05",
        },
        {
          id: "l5",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "despesa",
          categoria: "Impostos (Simples Nacional, ISS, IRPJ, CSLL)",
          descricao: "DAS Simples Nacional",
          valor: 8000,
          dataCompetencia: "2026-11-20",
          vencimento: "2026-11-20",
          status: "pago",
          natureza: "avulso",
          origem: "manual",
          chave: "k5",
          automatico: false,
          criadoEm: "2026-11-20",
          atualizadoEm: "2026-11-20",
        },
      ];

      const dre = calcularDRE(lancamentos, "2026-11-01", "2026-11-30", "competencia");

      expect(dre.receitaBruta).toBe(100000);
      expect(dre.deducoes).toBe(2000);
      expect(dre.receitaLiquida).toBe(98000);
      expect(dre.cmv).toBe(38000);
      expect(dre.lucroBruto).toBe(60000);
      expect(dre.despesasPessoal).toBe(25000);
      expect(dre.ebitda).toBe(35000);
      expect(dre.margemEbitdaPercentual).toBe(35.71);
      expect(dre.resultadoLiquido).toBe(27000);
      expect(dre.margemLiquidaPercentual).toBe(27.55);
    });
  });

  describe("3. Fluxo de Caixa e Resumo", () => {
    it("deve apurar contas a pagar e receber por vencimento e situação", () => {
      const lancamentos: LancamentoRegistro[] = [
        {
          id: "l1",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "despesa",
          categoria: "Aluguel e Condomínio",
          descricao: "Aluguel Sede",
          valor: 5000,
          dataCompetencia: "2026-11-01",
          vencimento: "2026-11-14",
          status: "pendente",
          natureza: "pagar",
          origem: "manual",
          chave: "k1",
          automatico: false,
          criadoEm: "2026-11-01",
          atualizadoEm: "2026-11-01",
        },
        {
          id: "l2",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "receita",
          categoria: "Comissão de Corretagem",
          descricao: "Comissão Venda Apto 402",
          valor: 18000,
          dataCompetencia: "2026-11-01",
          vencimento: "2026-11-14",
          status: "pendente",
          natureza: "receber",
          origem: "manual",
          chave: "k2",
          automatico: false,
          criadoEm: "2026-11-01",
          atualizadoEm: "2026-11-01",
        },
      ];

      const resumo = calcularResumo(lancamentos, "2026-11-14", 45000);
      expect(resumo.saldoEmContas).toBe(45000);
      expect(resumo.aPagarHoje).toBe(5000);
      expect(resumo.aReceberHoje).toBe(18000);
      expect(resumo.totalLancamentosPendentes).toBe(2);
    });
  });

  describe("4. Conciliação Bancária OFX", () => {
    it("deve fazer parse de arquivo OFX real de banco brasileiro com FITID", () => {
      const conteudoOfx = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<SIGNONMSGSRSV1>
<SONRS>
<STATUS>
<CODE>0
<SEVERITY>INFO
</STATUS>
<DTSERVER>20261114120000
<LANGUAGE>POR
</SONRS>
</SIGNONMSGSRSV1>
<BANKMSGSRSV1>
<STMTTRNRS>
<TRNUID>1001
<STATUS>
<CODE>0
<SEVERITY>INFO
</STATUS>
<STMTRS>
<CURDEF>BRL
<BANKACCTFROM>
<BANKID>748
<BRANCHID>0001
<ACCTID>98765-4
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20261101
<DTEND>20261114
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261114120000
<TRNAMT>18000.00
<FITID>SICREDI20261114001
<CHECKNUM>009871
<MEMO>PIX RECEBIDO - COMPRADOR APTO 402
</STMTTRN>
<STMTTRN>
<TRNTYPE>DEBIT
<DTPOSTED>20261114120000
<TRNAMT>-5000.00
<FITID>SICREDI20261114002
<MEMO>PAGTO BOLETO ALUGUEL SEDE
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL>
<BALAMT>58000.00
<DTASOF>20261114
</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

      const resultado = parseOFX(conteudoOfx);
      expect(resultado.bancoCodigo).toBe("748");
      expect(resultado.conta).toBe("98765-4");
      expect(resultado.saldoFinal).toBe(58000);
      expect(resultado.transacoes).toHaveLength(2);

      const t0 = resultado.transacoes[0];
      const t1 = resultado.transacoes[1];

      expect(t0?.fitid).toBe("SICREDI20261114001");
      expect(t0?.tipo).toBe("CREDIT");
      expect(t0?.valor).toBe(18000);
      expect(t0?.data).toBe("2026-11-14");

      expect(t1?.fitid).toBe("SICREDI20261114002");
      expect(t1?.tipo).toBe("DEBIT");
      expect(t1?.valor).toBe(5000);
    });

    it("deve sugerir conciliação automática com score de alta confiança", () => {
      const transacoesOfx = [
        {
          fitid: "TRX-101",
          data: "2026-11-14",
          valor: 18000,
          tipo: "CREDIT" as const,
          descricao: "PIX RECEBIDO - COMPRADOR APTO 402",
        },
      ];

      const pendentes: LancamentoRegistro[] = [
        {
          id: "lanc-402",
          tenantId: "t1",
          empresaId: "e1",
          tipo: "receita",
          categoria: "Comissão de Corretagem",
          descricao: "Comissão Venda Apto 402",
          valor: 18000,
          dataCompetencia: "2026-11-01",
          vencimento: "2026-11-14",
          status: "pendente",
          natureza: "receber",
          origem: "manual",
          chave: "k1",
          automatico: false,
          criadoEm: "2026-11-01",
          atualizadoEm: "2026-11-01",
        },
      ];

      const sugestoes = sugerirConciliacao(transacoesOfx, pendentes);
      expect(sugestoes).toHaveLength(1);
      expect(sugestoes[0]?.lancamentoId).toBe("lanc-402");
      expect(sugestoes[0]?.scoreConfianca).toBeGreaterThanOrEqual(0.9);
    });
  });

  describe("5. Motor TEF & MDR InfinitePay", () => {
    it("deve calcular taxa MDR e valor líquido no crédito à vista e parcelado", () => {
      const debito = calcularTaxaMdr("infinitepay", "debito", 1000.0);
      expect(debito.taxaPercentual).toBe(1.19);
      expect(debito.valorTaxaMdr).toBe(11.9);
      expect(debito.valorLiquidoReceber).toBe(988.1);

      const credito12x = calcularTaxaMdr("infinitepay", "credito_parcelado", 1200.0, 12);
      expect(credito12x.taxaPercentual).toBe(7.49);
      expect(credito12x.valorTaxaMdr).toBe(89.88);
      expect(credito12x.valorLiquidoReceber).toBe(1110.12);
    });
  });

  describe("6. Tesouraria & Malotes", () => {
    it("deve validar abertura e soma de valores de malote para transporte", () => {
      const val = validarMalote({
        numeroLacre: "LACRE-98712",
        transportadora: "BRINKS",
        valorCedulas: 4500.0,
        valorMoedas: 350.5,
        responsavel: "Marcos Caixa",
      });

      expect(val.valido).toBe(true);
      expect(val.total).toBe(4850.5);
    });

    it("deve rejeitar malote sem número de lacre ou com valor zerado", () => {
      const valSemLacre = validarMalote({
        numeroLacre: "",
        valorCedulas: 100,
        valorMoedas: 0,
        responsavel: "Operador",
      });
      expect(valSemLacre.valido).toBe(false);

      const valZero = validarMalote({
        numeroLacre: "LACRE-001",
        valorCedulas: 0,
        valorMoedas: 0,
        responsavel: "Operador",
      });
      expect(valZero.valido).toBe(false);
    });
  });
});
