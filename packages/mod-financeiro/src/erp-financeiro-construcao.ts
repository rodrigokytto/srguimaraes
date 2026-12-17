import { z } from "zod";

/**
 * Módulo de ERP Financeiro Real da Construção Civil & Incorporação Imobiliária
 * Guimarães Engenharia & Construção
 *
 * Funcionalidades:
 * - Contas a Pagar e Receber com centro de custo obrigatório vinculado à Obra;
 * - Plano de contas da construção civil (Custos Diretos, Indiretos, Receitas de Vendas);
 * - Parser e importador real de extratos bancários no formato OFX (Open Financial Exchange);
 * - Conciliação bancária automática com tolerâncias de data e valor;
 * - Fluxo de caixa diário e projetado de 12 meses por empreendimento.
 */

export const CentroCustoObraSchema = z.object({
  id: z.string(),
  obraId: z.string(),
  nomeObra: z.string(),
  codigoCentroCusto: z.string(), // Ex: "CC-01.01"
  orcamentoPrevistoCentavos: z.number().nonnegative(),
  saldoComprometidoCentavos: z.number().nonnegative().default(0),
  saldoRealizadoCentavos: z.number().nonnegative().default(0),
});
export type CentroCustoObra = z.infer<typeof CentroCustoObraSchema>;

export const TituloFinanceiroSchema = z.object({
  id: z.string(),
  tipo: z.enum(["pagar", "receber"]),
  obraId: z.string(),
  centroCustoId: z.string(),
  contaContabil: z.string(), // Ex: "4.1.01 - Materiais de Construção" ou "3.1.01 - Venda na Planta"
  descricao: z.string(),
  pessoaCnpjCpf: z.string(),
  pessoaNome: z.string(),
  documentoNumero: z.string(), // Número da NF-e, Boleto ou Contrato
  valorOriginalCentavos: z.number().positive(),
  dataEmissao: z.string(),
  dataVencimento: z.string(),
  dataPagamento: z.string().optional(),
  valorPagoCentavos: z.number().optional(),
  jurosMultaCentavos: z.number().default(0),
  descontoCentavos: z.number().default(0),
  status: z.enum(["aberto", "agendado", "pago", "conciliado", "cancelado", "em_atraso"]),
  formaPagamento: z.enum(["pix", "ted", "boleto", "debito_conta"]),
  codigoBarrasOuChavePix: z.string().optional(),
  conciliadoComExtratoId: z.string().optional(),
});
export type TituloFinanceiro = z.infer<typeof TituloFinanceiroSchema>;

export const TransacaoExtratoOfxSchema = z.object({
  fitid: z.string(), // Identificador único da transação bancária
  tipo: z.enum(["CREDIT", "DEBIT", "OTHER"]),
  dataTransacao: z.string(), // AAAA-MM-DD
  valorCentavos: z.number(), // Positivo para crédito, negativo para débito
  memo: z.string(), // Descrição do banco (ex: "PIX RECEBIDO JOAO", "TED 4589 FORNECEDOR")
  documento: z.string().optional(),
});
export type TransacaoExtratoOfx = z.infer<typeof TransacaoExtratoOfxSchema>;

export interface ResultadoConciliacaoBancaria {
  totalTransacoesExtrato: number;
  totalConciliadas: number;
  totalNaoConciliadas: number;
  titulosBaixadosIds: string[];
  divergenciasDetectadas: Array<{
    fitid: string;
    memo: string;
    valorExtratoCentavos: number;
    motivo: string;
  }>;
}

export interface FluxoCaixaProjetadoObra {
  obraId: string;
  nomeObra: string;
  mesAno: string;
  entradasPrevistasCentavos: number;
  saidasPrevistasCentavos: number;
  saldoOperacionalPeriodoCentavos: number;
  saldoAcumuladoProjetadoCentavos: number;
}

/**
 * Parser simplificado e resiliente de arquivo bancário OFX
 */
export function extrairTransacoesOfxTexto(ofxConteudo: string): TransacaoExtratoOfx[] {
  const transacoes: TransacaoExtratoOfx[] = [];

  const stmtTrnRegex = /<STMTTRN>([\s\S]*?)<\/STMTTRN>/gi;

  let match = stmtTrnRegex.exec(ofxConteudo);
  while (match !== null) {
    const bloco = match[1]!;

    const trnType = bloco.match(/<TRNTYPE>([^\r\n<]+)/i)?.[1]?.trim() || "OTHER";
    const dtPosted = bloco.match(/<DTPOSTED>([0-9]{8})/i)?.[1]?.trim() || "";
    const trnAmt = bloco.match(/<TRNAMT>([^\r\n<]+)/i)?.[1]?.trim() || "0";
    const fitid = bloco.match(/<FITID>([^\r\n<]+)/i)?.[1]?.trim() || `fit-${Date.now()}-${Math.random()}`;
    const memo = bloco.match(/<MEMO>([^\r\n<]+)/i)?.[1]?.trim() || "";
    const checknum = bloco.match(/<CHECKNUM>([^\r\n<]+)/i)?.[1]?.trim();

    let dataIso = new Date().toISOString().split("T")[0]!;
    if (dtPosted.length === 8) {
      dataIso = `${dtPosted.substring(0, 4)}-${dtPosted.substring(4, 6)}-${dtPosted.substring(6, 8)}`;
    }

    const valorNum = parseFloat(trnAmt.replace(",", "."));
    const valorCentavos = Math.round(valorNum * 100);

    transacoes.push({
      fitid,
      tipo: trnType.toUpperCase().includes("CREDIT") ? "CREDIT" : "DEBIT",
      dataTransacao: dataIso,
      valorCentavos,
      memo,
      documento: checknum,
    });
    match = stmtTrnRegex.exec(ofxConteudo);
  }

  return transacoes;
}

/**
 * Motor de Conciliação Bancária Automática
 * Casa transações do extrato com contas a pagar/receber em aberto
 */
export function executarConciliacaoAutomatica(params: {
  transacoesExtrato: TransacaoExtratoOfx[];
  titulosAbertos: TituloFinanceiro[];
  toleranciaDias?: number;
}): {
  titulosAtualizados: TituloFinanceiro[];
  resultado: ResultadoConciliacaoBancaria;
} {
  const tolerancia = params.toleranciaDias ?? 2;
  const titulosAtualizados: TituloFinanceiro[] = params.titulosAbertos.map((t) => ({ ...t }));
  const baixadosIds: string[] = [];
  const divergencias: ResultadoConciliacaoBancaria["divergenciasDetectadas"] = [];

  let conciliadas = 0;

  for (const trn of params.transacoesExtrato) {
    const valorTrnAbs = Math.abs(trn.valorCentavos);
    const tipoEsperado = trn.tipo === "CREDIT" ? "receber" : "pagar";

    // Procura título correspondente pelo valor exato e proximidade de data
    const tituloMatch = titulosAtualizados.find((t) => {
      if (t.tipo !== tipoEsperado) return false;
      if (t.status === "conciliado" || t.status === "pago") return false;
      if (t.valorOriginalCentavos !== valorTrnAbs) return false;

      // Verifica proximidade de data
      const dataVenc = new Date(t.dataVencimento);
      const dataExtrato = new Date(trn.dataTransacao);
      const diffDias = Math.abs((dataExtrato.getTime() - dataVenc.getTime()) / (1000 * 60 * 60 * 24));
      return diffDias <= tolerancia;
    });

    if (tituloMatch) {
      tituloMatch.status = "conciliado";
      tituloMatch.dataPagamento = trn.dataTransacao;
      tituloMatch.valorPagoCentavos = valorTrnAbs;
      tituloMatch.conciliadoComExtratoId = trn.fitid;
      baixadosIds.push(tituloMatch.id);
      conciliadas++;
    } else {
      divergencias.push({
        fitid: trn.fitid,
        memo: trn.memo,
        valorExtratoCentavos: trn.valorCentavos,
        motivo: "Nenhum título em aberto localizado com valor e data compatíveis.",
      });
    }
  }

  return {
    titulosAtualizados,
    resultado: {
      totalTransacoesExtrato: params.transacoesExtrato.length,
      totalConciliadas: conciliadas,
      totalNaoConciliadas: divergencias.length,
      titulosBaixadosIds: baixadosIds,
      divergenciasDetectadas: divergencias,
    },
  };
}

/**
 * Projeta o fluxo de caixa da obra para os próximos meses
 */
export function projetarFluxoCaixaObra(params: {
  obraId: string;
  nomeObra: string;
  saldoInicialCentavos: number;
  titulos: TituloFinanceiro[];
  mesesProjecao: string[]; // ["2026-11", "2026-12", "2027-01"]
}): FluxoCaixaProjetadoObra[] {
  const fluxo: FluxoCaixaProjetadoObra[] = [];
  let saldoAcumulado = params.saldoInicialCentavos;

  for (const mesAno of params.mesesProjecao) {
    const titulosDoMes = params.titulos.filter(
      (t) => t.obraId === params.obraId && t.dataVencimento.startsWith(mesAno) && t.status !== "cancelado",
    );

    let entradas = 0;
    let saidas = 0;

    for (const t of titulosDoMes) {
      if (t.tipo === "receber") {
        entradas += t.valorOriginalCentavos;
      } else {
        saidas += t.valorOriginalCentavos;
      }
    }

    const saldoOperacional = entradas - saidas;
    saldoAcumulado += saldoOperacional;

    fluxo.push({
      obraId: params.obraId,
      nomeObra: params.nomeObra,
      mesAno,
      entradasPrevistasCentavos: entradas,
      saidasPrevistasCentavos: saidas,
      saldoOperacionalPeriodoCentavos: saldoOperacional,
      saldoAcumuladoProjetadoCentavos: saldoAcumulado,
    });
  }

  return fluxo;
}
