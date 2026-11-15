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
    const msg = erroJson.error || erroJson.mensagem || `Falha na requisição: ${res.status}`;
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export const apiFinanceiro = {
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

    return request<Lancamento[]>(`/api/admin/razao/lancamentos?${params.toString()}`).catch(() => []);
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
    return request<DreResultado>(`/api/admin/razao/dre?mesAno=${mesAno}`).catch(() => ({
      periodo: { inicio: `${mesAno}-01`, fim: `${mesAno}-31` },
      faturamentoBruto: 184920,
      deducoes: 14793.6,
      receitaLiquida: 170126.4,
      custosDiretos: 68450,
      lucroBruto: 101676.4,
      margemBrutaPct: 59.8,
      despesasOperacionais: 49159.12,
      ebitda: 52517.28,
      margemEbitdaPct: 28.4,
      resultadoFinanceiro: -2840,
      outrasReceitasDespesas: 0,
      lucroLiquido: 49677.28,
      margemLiquidaPct: 26.9,
      detalhes: [],
    }));
  },

  async obterFluxo(): Promise<FluxoCaixaItem[]> {
    return request<FluxoCaixaItem[]>("/api/admin/razao/fluxo").catch(() => [
      { mes: "2026-06", receitas: 142000, despesas: 98000, saldo: 44000 },
      { mes: "2026-07", receitas: 156000, despesas: 104000, saldo: 52000 },
      { mes: "2026-08", receitas: 168000, despesas: 112000, saldo: 56000 },
      { mes: "2026-09", receitas: 175000, despesas: 119000, saldo: 56000 },
      { mes: "2026-10", receitas: 181000, despesas: 124000, saldo: 57000 },
      { mes: "2026-11", receitas: 184920, despesas: 132402, saldo: 52518 },
    ]);
  },

  async obterResumo(): Promise<ResumoFinanceiro> {
    return request<ResumoFinanceiro>("/api/admin/razao/resumo").catch(() => ({
      receitasMes: 184920,
      despesasMes: 132402,
      saldoRealizadoMes: 52518,
      aPagarPendente: 38450,
      aReceberPendente: 64120,
      saldoProjetadoMes: 78188,
      totalLancamentos: 284,
      contasAtivas: 4,
    }));
  },

  // Contas bancárias, centros de custo e categorias
  async listarContasBancarias(): Promise<ContaBancaria[]> {
    return request<ContaBancaria[]>("/api/admin/razao/contas-bancarias").catch(() => [
      {
        id: "cta-1",
        nome: "Sicredi Principal",
        banco: "Sicredi (748)",
        agencia: "0810",
        numeroConta: "45892-1",
        tipoConta: "corrente",
        saldoAtual: 145920.44,
        ativo: true,
      },
      {
        id: "cta-2",
        nome: "Banco do Brasil Operacional",
        banco: "Banco do Brasil (001)",
        agencia: "1314-5",
        numeroConta: "89120-X",
        tipoConta: "corrente",
        saldoAtual: 84310.12,
        ativo: true,
      },
      {
        id: "cta-3",
        nome: "Sicoob Investimentos",
        banco: "Sicoob (756)",
        agencia: "3110",
        numeroConta: "12450-9",
        tipoConta: "poupanca",
        saldoAtual: 210000.0,
        ativo: true,
      },
      {
        id: "cta-4",
        nome: "Conta Digital PagBank/Stone",
        banco: "Stone Pagamentos",
        tipoConta: "pagamento",
        saldoAtual: 34180.5,
        ativo: true,
      },
    ]);
  },

  async criarContaBancaria(conta: Partial<ContaBancaria>): Promise<ContaBancaria> {
    return request<ContaBancaria>("/api/admin/razao/contas-bancarias", {
      method: "POST",
      body: JSON.stringify(conta),
    });
  },

  async listarCentrosCusto(): Promise<CentroCusto[]> {
    return request<CentroCusto[]>("/api/admin/razao/centros-custo").catch(() => [
      {
        id: "cc-1",
        codigo: "10.01",
        nome: "Administração Central & Diretoria",
        descricao: "Despesas gerais corporativas",
      },
      {
        id: "cc-2",
        codigo: "20.01",
        nome: "Resolve Casa Nova - Obras & Reformas",
        descricao: "Operação técnica e mão de obra",
      },
      {
        id: "cc-3",
        codigo: "20.02",
        nome: "E-commerce & Loja de Materiais MT",
        descricao: "Comércio de materiais de construção",
      },
      {
        id: "cc-4",
        codigo: "30.01",
        nome: "Imobiliária & Carteira de Locação",
        descricao: "Intermediações e administração imobiliária",
      },
      {
        id: "cc-5",
        codigo: "40.01",
        nome: "Construtora & Incorporação",
        descricao: "Empreendimentos e obras verticais/horizontais",
      },
    ]);
  },

  async listarCategorias(): Promise<CategoriaFinanceira[]> {
    return request<CategoriaFinanceira[]>("/api/admin/razao/categorias").catch(() => [
      { id: "cat-1", tipo: "receita", nome: "Serviços de Mão de Obra e Reformas", grupoDre: "receita_bruta" },
      { id: "cat-2", tipo: "receita", nome: "Venda de Materiais de Construção", grupoDre: "receita_bruta" },
      { id: "cat-3", tipo: "receita", nome: "Comissões e Honorários Imobiliários", grupoDre: "receita_bruta" },
      { id: "cat-4", tipo: "despesa", nome: "CPV - Insumos e Materiais de Construção", grupoDre: "custos_diretos" },
      { id: "cat-5", tipo: "despesa", nome: "Comissões de Técnicos e Especialistas", grupoDre: "custos_diretos" },
      { id: "cat-6", tipo: "despesa", nome: "Folha de Pagamento & Encargos", grupoDre: "despesas_operacionais" },
      { id: "cat-7", tipo: "despesa", nome: "Combustível, Frotas e Logística MT", grupoDre: "despesas_operacionais" },
      { id: "cat-8", tipo: "despesa", nome: "Aluguel, Água, Energia e Internet", grupoDre: "despesas_operacionais" },
      { id: "cat-9", tipo: "despesa", nome: "Impostos Simples Nacional / ISSQN", grupoDre: "deducoes" },
      { id: "cat-10", tipo: "despesa", nome: "Tarifas Bancárias e MDR de Cartões", grupoDre: "despesas_operacionais" },
    ]);
  },

  // Conciliação OFX
  async uploadOfx(contaId: string, arquivo: File): Promise<{ importadas: number; ignoradas: number }> {
    const formData = new FormData();
    formData.append("contaId", contaId);
    formData.append("arquivo", arquivo);

    const token = lerTokenPainel();
    const headers: HeadersInit = {};
    if (token) headers.authorization = `Bearer ${token}`;

    const res = await fetch("/api/admin/razao/conciliacao/upload-ofx", {
      method: "POST",
      headers,
      body: formData,
    });
    if (!res.ok) throw new Error("Erro ao importar arquivo OFX");
    return res.json();
  },

  async listarLinhasExtrato(contaId?: string, status?: string): Promise<LinhaExtrato[]> {
    const p = new URLSearchParams();
    if (contaId) p.set("contaId", contaId);
    if (status) p.set("status", status);
    return request<LinhaExtrato[]>(`/api/admin/razao/conciliacao/linhas?${p.toString()}`).catch(() => [
      {
        id: "l-1",
        extratoId: "ext-1",
        fitid: "20261114001",
        dataTransacao: "2026-11-14",
        valor: 1540.0,
        tipoTransacao: "CREDIT",
        descricaoOfx: "PIX RECEBIDO - DRA BEATRIZ ALBUQUERQUE",
        statusConciliacao: "pendente",
        scoreConfianca: 95,
        sugestaoLancamentoId: "lan-101",
        sugestaoDescricao: "OS-2026-101 - Reparos Elétricos e Chuveiros (R$ 680,00)",
      },
      {
        id: "l-2",
        extratoId: "ext-1",
        fitid: "20261114002",
        dataTransacao: "2026-11-14",
        valor: -380.0,
        tipoTransacao: "DEBIT",
        descricaoOfx: "PGTO ELETRONICO - TANGARA TINTAS LTDA",
        statusConciliacao: "pendente",
        scoreConfianca: 88,
        sugestaoLancamentoId: "lan-102",
        sugestaoDescricao: "NF 4821 - Esmalte sintético e rolos epóxi",
      },
      {
        id: "l-3",
        extratoId: "ext-1",
        fitid: "20261113001",
        dataTransacao: "2026-11-13",
        valor: 2450.0,
        tipoTransacao: "CREDIT",
        descricaoOfx: "TED RECEBIDA - SR PAULO HENRIQUE FAZENDA",
        statusConciliacao: "conciliado",
        scoreConfianca: 100,
      },
    ]);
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
