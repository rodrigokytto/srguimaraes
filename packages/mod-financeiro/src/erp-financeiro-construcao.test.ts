import { describe, expect, it } from "vitest";
import {
  executarConciliacaoAutomatica,
  extrairTransacoesOfxTexto,
  projetarFluxoCaixaObra,
  type TituloFinanceiro,
} from "./erp-financeiro-construcao.ts";

describe("Módulo de ERP Financeiro Real da Construção Civil", () => {
  const ofxExemplo = `
OFXHEADER:100
DATA:OFXSGML
VERSION:102
<OFX>
  <BANKMSGSRSV1>
    <STMTTRNRS>
      <STMTRS>
        <BANKTRANLIST>
          <STMTTRN>
            <TRNTYPE>CREDIT</TRNTYPE>
            <DTPOSTED>20261110120000</DTPOSTED>
            <TRNAMT>50000.00</TRNAMT>
            <FITID>20261110001</FITID>
            <MEMO>PIX RECEBIDO - PARCELA CASA 04</MEMO>
          </STMTTRN>
          <STMTTRN>
            <TRNTYPE>DEBIT</TRNTYPE>
            <DTPOSTED>20261112120000</DTPOSTED>
            <TRNAMT>-15400.00</TRNAMT>
            <FITID>20261112002</FITID>
            <MEMO>TED 512 VOTORANTIM CIMENTOS</MEMO>
          </STMTTRN>
        </BANKTRANLIST>
      </STMTRS>
    </STMTTRNRS>
  </BANKMSGSRSV1>
</OFX>
`;

  it("deve fazer parse de extrato bancário OFX com sucesso", () => {
    const transacoes = extrairTransacoesOfxTexto(ofxExemplo);
    expect(transacoes.length).toBe(2);

    expect(transacoes[0]!.tipo).toBe("CREDIT");
    expect(transacoes[0]!.valorCentavos).toBe(5000000); // R$ 50.000,00
    expect(transacoes[0]!.dataTransacao).toBe("2026-11-10");
    expect(transacoes[0]!.memo).toContain("PIX RECEBIDO");

    expect(transacoes[1]!.tipo).toBe("DEBIT");
    expect(transacoes[1]!.valorCentavos).toBe(-1540000); // R$ 15.400,00
    expect(transacoes[1]!.dataTransacao).toBe("2026-11-12");
  });

  it("deve conciliar transações do extrato com títulos em aberto", () => {
    const transacoes = extrairTransacoesOfxTexto(ofxExemplo);

    const titulosAbertos: TituloFinanceiro[] = [
      {
        id: "tit-rec-01",
        tipo: "receber",
        obraId: "obra-morada-sol",
        centroCustoId: "cc-01",
        contaContabil: "3.1.01",
        descricao: "Parcela Entrada Casa 04",
        pessoaCnpjCpf: "111.222.333-44",
        pessoaNome: "Carlos Eduardo",
        documentoNumero: "CONTRATO-04",
        valorOriginalCentavos: 5000000, // R$ 50.000,00
        dataEmissao: "2026-10-01",
        dataVencimento: "2026-11-10",
        status: "aberto",
        formaPagamento: "pix",
        jurosMultaCentavos: 0,
        descontoCentavos: 0,
      },
      {
        id: "tit-pag-02",
        tipo: "pagar",
        obraId: "obra-morada-sol",
        centroCustoId: "cc-01",
        contaContabil: "4.1.01",
        descricao: "Compra Cimento CP II",
        pessoaCnpjCpf: "01.234.567/0001-89",
        pessoaNome: "Votorantim Cimentos",
        documentoNumero: "NF-45892",
        valorOriginalCentavos: 1540000, // R$ 15.400,00
        dataEmissao: "2026-11-01",
        dataVencimento: "2026-11-12",
        status: "aberto",
        formaPagamento: "ted",
        jurosMultaCentavos: 0,
        descontoCentavos: 0,
      },
    ];

    const { titulosAtualizados, resultado } = executarConciliacaoAutomatica({
      transacoesExtrato: transacoes,
      titulosAbertos,
    });

    expect(resultado.totalTransacoesExtrato).toBe(2);
    expect(resultado.totalConciliadas).toBe(2);
    expect(resultado.totalNaoConciliadas).toBe(0);
    expect(resultado.titulosBaixadosIds).toContain("tit-rec-01");
    expect(resultado.titulosBaixadosIds).toContain("tit-pag-02");

    const tit1 = titulosAtualizados.find((t) => t.id === "tit-rec-01");
    expect(tit1?.status).toBe("conciliado");
    expect(tit1?.valorPagoCentavos).toBe(5000000);
  });

  it("deve projetar fluxo de caixa da obra por competência mensal", () => {
    const titulos: TituloFinanceiro[] = [
      {
        id: "t1",
        tipo: "receber",
        obraId: "obra-morada-sol",
        centroCustoId: "cc-01",
        contaContabil: "3.1.01",
        descricao: "Recebível Nov",
        pessoaCnpjCpf: "123",
        pessoaNome: "Cliente A",
        documentoNumero: "1",
        valorOriginalCentavos: 10000000, // R$ 100k
        dataEmissao: "2026-10-01",
        dataVencimento: "2026-11-15",
        status: "aberto",
        formaPagamento: "boleto",
        jurosMultaCentavos: 0,
        descontoCentavos: 0,
      },
      {
        id: "t2",
        tipo: "pagar",
        obraId: "obra-morada-sol",
        centroCustoId: "cc-01",
        contaContabil: "4.1.01",
        descricao: "Folha Mão de Obra Nov",
        pessoaCnpjCpf: "456",
        pessoaNome: "Empreiteira B",
        documentoNumero: "2",
        valorOriginalCentavos: 4000000, // R$ 40k
        dataEmissao: "2026-10-01",
        dataVencimento: "2026-11-20",
        status: "aberto",
        formaPagamento: "ted",
        jurosMultaCentavos: 0,
        descontoCentavos: 0,
      },
    ];

    const projecao = projetarFluxoCaixaObra({
      obraId: "obra-morada-sol",
      nomeObra: "Residencial Morada do Sol",
      saldoInicialCentavos: 2000000, // R$ 20k
      titulos,
      mesesProjecao: ["2026-11", "2026-12"],
    });

    expect(projecao.length).toBe(2);
    // Mês 1: Entradas 100k - Saídas 40k = Saldo Operacional +60k. Saldo Acumulado: 20k + 60k = 80k
    expect(projecao[0]!.entradasPrevistasCentavos).toBe(10000000);
    expect(projecao[0]!.saidasPrevistasCentavos).toBe(4000000);
    expect(projecao[0]!.saldoOperacionalPeriodoCentavos).toBe(6000000);
    expect(projecao[0]!.saldoAcumuladoProjetadoCentavos).toBe(8000000);

    // Mês 2: sem lançamentos -> Saldo Operacional 0, Saldo Acumulado mantém 80k
    expect(projecao[1]!.saldoOperacionalPeriodoCentavos).toBe(0);
    expect(projecao[1]!.saldoAcumuladoProjetadoCentavos).toBe(8000000);
  });
});
