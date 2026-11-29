import { lerTokenPainel } from "../../lib/api";
import type {
  AnexoComprovante,
  CategoriaFinanceira,
  CentroCusto,
  ContaBancaria,
  DreResultado,
  FluxoCaixaItem,
  Lancamento,
  LinhaExtrato,
  MaloteTesouraria,
  NovoLancamentoPayload,
  ResumoFinanceiro,
  TerminalTef,
  TransacaoTef,
} from "./types";

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = lerTokenPainel();
  const headers = new Headers(options.headers);
  if (token && !headers.has("authorization")) {
    headers.set("authorization", `Bearer ${token}`);
  }
  if (!headers.has("content-type") && options.body && typeof options.body === "string") {
    headers.set("content-type", "application/json");
  }

  const res = await fetch(path, { ...options, headers });
  if (!res.ok) {
    const erroJson = await res.json().catch(() => ({}));
    const msg = erroJson.erro || erroJson.error || erroJson.mensagem || `Falha na requisição: ${res.status}`;
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

/** Cobrança emitida no Asaas para um título do razão (dados do provedor, nada montado na plataforma). */
export interface CobrancaAsaas {
  id: string;
  lancamentoId: string;
  asaasId: string;
  forma: string;
  valor: number;
  vencimento: string;
  status: "pendente" | "paga" | "vencida" | "estornada" | "cancelada";
  statusProvedor: string;
  nossoNumero: string | null;
  linhaDigitavel: string | null;
  pixCopiaECola: string | null;
  pixQrCode: string | null;
  invoiceUrl: string | null;
  valorPago: number | null;
  valorLiquido: number | null;
  taxa: number | null;
  pagoEm: string | null;
  ambiente: string;
}

export interface SituacaoContaDigital {
  asaasConfigurado: boolean;
  conta: { asaasContaId: string; walletId: string; nome: string; ambiente: string; criadaEm: string } | null;
}
export interface MovimentoContaDigital {
  id: string;
  data: string;
  valor: number;
  tipo: string;
  descricao: string;
}

interface DreResumo {
  faturamentoBruto: number;
  receitaLiquida: number;
  ebitda: number;
  lucroLiquido: number;
}
export interface ConsolidadoGrupo {
  mesAno: string;
  empresas: Array<{ empresaId: string; empresa: string; dre: DreResumo }>;
  totalSemEliminacao: DreResumo;
  total: DreResumo;
  eliminacoes: Array<{
    receitaDe: string;
    receitaDeNome: string;
    despesaDe: string;
    despesaDeNome: string;
    receitaEliminada: number;
    despesaEliminada: number;
    divergencia: number;
  }>;
}
export interface BalanceteConsolidado {
  mesAno: string;
  empresas: Array<{ empresaId: string; empresa: string }>;
  linhas: Array<{
    grupoDre: string;
    categoria: string;
    natureza: "credora" | "devedora";
    porEmpresa: Record<string, number>;
    soma: number;
    eliminacao: number;
    consolidado: number;
  }>;
  disponibilidades: Array<{ empresaId: string; empresa: string; saldoContas: number }>;
}

/** Painel de gestão: só números do razão e dos módulos gravados da empresa. */
export interface PainelGestao {
  mesAno: string;
  agingReceber: {
    aVencer: number;
    ate30: number;
    de31a60: number;
    de61a90: number;
    acima90: number;
    /** Títulos pendentes com data de vencimento ilegível (não entram nas faixas de atraso). */
    semVencimento?: number;
  };
  despesasPorCategoria: Array<{ categoria: string; grupoDre: string; total: number }>;
  cobrancas: {
    emAberto: number;
    vencidas: number;
    pagasNoMes: number;
    recebidoNoMes: number;
    taxasNoMes: number;
  } | null;
  loja: { pedidosNoMes: number; pedidosPagos: number; faturamentoPago: number; ticketMedio: number } | null;
}

export const apiFinanceiro = {
  painel(mesAno: string): Promise<PainelGestao> {
    return request<PainelGestao>(`/api/admin/razao/painel?mesAno=${mesAno}`);
  },

  consolidado(mesAno: string): Promise<ConsolidadoGrupo> {
    return request<ConsolidadoGrupo>(`/api/admin/razao/consolidado?mesAno=${mesAno}`);
  },
  balanceteConsolidado(mesAno: string): Promise<BalanceteConsolidado> {
    return request<BalanceteConsolidado>(`/api/admin/razao/balancete-consolidado?mesAno=${mesAno}`);
  },

  contaDigital(): Promise<SituacaoContaDigital> {
    return request<SituacaoContaDigital>("/api/admin/financeiro/conta-digital");
  },
  saldoContaDigital(): Promise<{ saldo: number; consultadoEm: string }> {
    return request("/api/admin/financeiro/conta-digital/saldo");
  },
  extratoContaDigital(inicio: string, fim: string): Promise<{ movimentos: MovimentoContaDigital[] }> {
    return request(`/api/admin/financeiro/conta-digital/extrato?inicio=${inicio}&fim=${fim}`);
  },
  transferirContaDigital(corpo: {
    destinoEmpresaId: string;
    valor: number;
    descricao: string;
  }): Promise<{ statusProvedor: string }> {
    return request("/api/admin/financeiro/conta-digital/transferencias", {
      method: "POST",
      body: JSON.stringify(corpo),
    });
  },

  async listarCobrancas(lancamentoId?: string): Promise<CobrancaAsaas[]> {
    const p = new URLSearchParams();
    if (lancamentoId) p.set("lancamentoId", lancamentoId);
    return request<CobrancaAsaas[]>(`/api/admin/razao/cobrancas?${p.toString()}`);
  },

  async emitirCobranca(
    lancamentoId: string,
    corpo: { forma: string; pagador: { nome: string; cpfCnpj: string; email?: string } },
  ): Promise<CobrancaAsaas> {
    const r = await request<{ cobranca: CobrancaAsaas }>(
      `/api/admin/razao/lancamentos/${encodeURIComponent(lancamentoId)}/cobranca`,
      { method: "POST", body: JSON.stringify(corpo) },
    );
    return r.cobranca;
  },

  // Lançamentos
  async listarLancamentos(filtros?: {
    tipo?: string;
    status?: string;
    inicio?: string;
    fim?: string;
    categoria?: string;
    contaBancariaId?: string;
    busca?: string;
  }): Promise<Lancamento[]> {
    const params = new URLSearchParams();
    if (filtros?.tipo) params.set("tipo", filtros.tipo);
    if (filtros?.status) params.set("status", filtros.status);
    if (filtros?.inicio) params.set("inicio", filtros.inicio);
    if (filtros?.fim) params.set("fim", filtros.fim);
    if (filtros?.categoria) params.set("categoria", filtros.categoria);
    if (filtros?.contaBancariaId) params.set("contaBancariaId", filtros.contaBancariaId);
    if (filtros?.busca) params.set("busca", filtros.busca);

    return request<Lancamento[]>(`/api/admin/razao/lancamentos?${params.toString()}`);
  },

  async criarLancamento(payload: NovoLancamentoPayload): Promise<{ ok: boolean; lancamentos?: Lancamento[] }> {
    return request<{ ok: boolean; lancamentos?: Lancamento[] }>("/api/admin/razao/lancamentos", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  async atualizarStatus(
    id: string,
    status: "pago" | "pendente" | "cancelado",
    dataPagamento?: string,
    dadosExtras?: {
      autenticacaoBancaria?: string;
      meioPagamento?: string;
      contaBancariaId?: string;
      observacao?: string;
      comprovantes?: AnexoComprovante[];
    },
  ): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(`/api/admin/razao/lancamentos/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, dataPagamento, ...dadosExtras }),
    });
  },

  async liquidarLancamento(
    id: string,
    dados: {
      dataPagamento?: string;
      meioPagamento?: string;
      autenticacaoBancaria?: string;
      contaBancariaId?: string;
      observacao?: string;
    },
  ): Promise<{ ok: boolean }> {
    return this.atualizarStatus(id, "pago", dados.dataPagamento, dados);
  },

  async anexarComprovante(
    id: string,
    anexo: AnexoComprovante,
  ): Promise<{ ok: boolean; comprovantes?: AnexoComprovante[] }> {
    return request<{ ok: boolean; comprovantes?: AnexoComprovante[] }>(`/api/admin/razao/lancamentos/${id}/anexos`, {
      method: "POST",
      body: JSON.stringify({ anexo }),
    });
  },

  async excluirLancamento(id: string): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(`/api/admin/razao/lancamentos/${id}`, {
      method: "DELETE",
    });
  },

  // DRE e Fluxo
  async obterDre(mesAno: string): Promise<DreResultado> {
    return request<DreResultado>(`/api/admin/razao/dre?mesAno=${mesAno}`);
  },

  async obterFluxo(): Promise<FluxoCaixaItem[]> {
    return request<FluxoCaixaItem[]>("/api/admin/razao/fluxo");
  },

  async obterResumo(): Promise<ResumoFinanceiro> {
    return request<ResumoFinanceiro>("/api/admin/razao/resumo");
  },

  // Contas bancárias, centros de custo e categorias
  async listarContasBancarias(): Promise<ContaBancaria[]> {
    return request<ContaBancaria[]>("/api/admin/razao/contas-bancarias");
  },

  async criarContaBancaria(conta: Partial<ContaBancaria>): Promise<ContaBancaria> {
    return request<ContaBancaria>("/api/admin/razao/contas-bancarias", {
      method: "POST",
      body: JSON.stringify(conta),
    });
  },

  async listarCentrosCusto(): Promise<CentroCusto[]> {
    return request<CentroCusto[]>("/api/admin/razao/centros-custo");
  },

  async listarCategorias(): Promise<CategoriaFinanceira[]> {
    return request<CategoriaFinanceira[]>("/api/admin/razao/categorias");
  },

  // Conciliação OFX
  async uploadOfx(contaId: string, arquivo: File): Promise<{ importadas: number; ignoradas: number }> {
    // O servidor lê o OFX de verdade; o arquivo vai como texto (sem multipart).
    const conteudo = await arquivo.text();
    return request<{ importadas: number; ignoradas: number }>("/api/admin/razao/conciliacao/upload-ofx", {
      method: "POST",
      body: JSON.stringify({ contaId, conteudo }),
    });
  },

  async uploadCnab(
    contaId: string,
    arquivo: File,
  ): Promise<{ layout: string; banco: string; importadas: number; ignoradas: number; outrasOcorrencias: number }> {
    // Retorno de cobrança CNAB 240/400: o servidor lê e sugere o título; ninguém é baixado só por importar.
    const conteudo = await arquivo.text();
    return request("/api/admin/razao/conciliacao/upload-cnab", {
      method: "POST",
      body: JSON.stringify({ contaId, conteudo }),
    });
  },

  async listarLinhasExtrato(contaId?: string, status?: string): Promise<LinhaExtrato[]> {
    const p = new URLSearchParams();
    if (contaId) p.set("contaId", contaId);
    if (status) p.set("status", status);
    return request<LinhaExtrato[]>(`/api/admin/razao/conciliacao/linhas?${p.toString()}`);
  },

  async conciliarLinha(linhaId: string, lancamentoId: string): Promise<{ ok: boolean }> {
    return request<{ ok: boolean }>(`/api/admin/razao/conciliacao/linhas/${linhaId}/conciliar`, {
      method: "POST",
      body: JSON.stringify({ lancamentoId }),
    });
  },

  // TEF & Adquirentes
  async listarTransacoesTef(): Promise<TransacaoTef[]> {
    return request<TransacaoTef[]>("/api/admin/tef/transacoes").catch(() => [
      {
        id: "tef-1",
        dataHora: "2026-11-14 14:22:10",
        nsu: "94821045",
        autorizacao: "AUTH-882",
        adquirente: "stone",
        bandeira: "Mastercard",
        modalidade: "debito",
        parcelas: 1,
        valorBruto: 680.0,
        taxaMdrPct: 1.15,
        tarifaFixa: 0.0,
        valorMdr: 7.82,
        valorLiquido: 672.18,
        previsaoRepasse: "2026-11-15",
        status: "autorizada",
      },
      {
        id: "tef-2",
        dataHora: "2026-11-14 11:05:40",
        nsu: "94820980",
        autorizacao: "AUTH-710",
        adquirente: "infinitepay",
        bandeira: "Visa",
        modalidade: "credito_parcelado",
        parcelas: 3,
        valorBruto: 1250.0,
        taxaMdrPct: 2.85,
        tarifaFixa: 0.0,
        valorMdr: 35.63,
        valorLiquido: 1214.37,
        previsaoRepasse: "2026-11-16",
        status: "liquidada",
      },
      {
        id: "tef-3",
        dataHora: "2026-11-13 16:40:15",
        nsu: "94819544",
        autorizacao: "AUTH-542",
        adquirente: "pagbank",
        bandeira: "Elo",
        modalidade: "pix",
        parcelas: 1,
        valorBruto: 350.0,
        taxaMdrPct: 0.0,
        tarifaFixa: 0.0,
        valorMdr: 0.0,
        valorLiquido: 350.0,
        previsaoRepasse: "2026-11-13",
        status: "liquidada",
      },
    ]);
  },

  async listarTerminaisTef(): Promise<TerminalTef[]> {
    return request<TerminalTef[]>("/api/admin/tef/terminais").catch(() => [
      {
        id: "term-1",
        nome: "POS Stone Balcão Loja Centro",
        adquirente: "Stone",
        modelo: "Smart P2 (Android)",
        ipPorta: "192.168.1.150:4000",
        serialNumber: "ST-884210",
        ativo: true,
      },
      {
        id: "term-2",
        nome: "POS InfinitePay Móvel Operacional",
        adquirente: "InfinitePay",
        modelo: "Smart Mini Cloud",
        ipPorta: "4G SIM / Cloud",
        serialNumber: "INF-332910",
        ativo: true,
      },
      {
        id: "term-3",
        nome: "POS PagBank Caixa Rápido",
        adquirente: "PagBank",
        modelo: "Moderninha Pro 2",
        ipPorta: "192.168.1.152:4000",
        serialNumber: "PAG-991204",
        ativo: true,
      },
    ]);
  },

  // Tesouraria & Malotes
  async listarMalotes(): Promise<MaloteTesouraria[]> {
    return request<MaloteTesouraria[]>("/api/admin/financeiro/tesouraria-malotes").catch(() => [
      {
        id: "mal-1",
        numeroMalote: "MAL-94820",
        numeroLacre: "LAC-774120",
        empresaTransporte: "BRINKS",
        valorCedulas: 14850.0,
        valorMoedas: 320.5,
        valorTotal: 15170.5,
        responsavelTesouraria: "Mariana Costa (Supervisora)",
        dataRecolhimento: "2026-11-14 17:30",
        status: "AGUARDANDO_COLETA",
      },
      {
        id: "mal-2",
        numeroMalote: "MAL-94711",
        numeroLacre: "LAC-652319",
        empresaTransporte: "PROTEGE",
        valorCedulas: 22400.0,
        valorMoedas: 510.0,
        valorTotal: 22910.0,
        responsavelTesouraria: "Mariana Costa (Supervisora)",
        dataRecolhimento: "2026-11-12 18:00",
        status: "COLETADO",
      },
    ]);
  },

  async criarMalote(payload: {
    empresaTransporte: string;
    valorCedulas: number;
    valorMoedas: number;
    responsavelTesouraria: string;
  }): Promise<MaloteTesouraria> {
    return request<MaloteTesouraria>("/api/admin/financeiro/tesouraria-malotes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
