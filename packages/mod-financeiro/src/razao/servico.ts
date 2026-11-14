export const FUSO_PADRAO = "America/Cuiaba";

export type GrupoDre =
  | "receita_bruta"
  | "deducao"
  | "cmv"
  | "operacional"
  | "pessoal"
  | "financeiro"
  | "impostos"
  | "investimento"
  | "outros";

export interface ItemRateio {
  centroCustoId: string;
  percentual: number;
  valor?: number;
}

export interface LancamentoInput {
  id?: string;
  lojaId?: string | null;
  tipo: "receita" | "despesa";
  categoria: string;
  centroCustoId?: string | null;
  descricao: string;
  valor: number;
  dataCompetencia: string; // YYYY-MM-DD
  vencimento: string; // YYYY-MM-DD
  status?: "pendente" | "pago" | "cancelado";
  pagoEm?: string | null; // ISO
  meioPagamento?: string | null;
  natureza?: "avulso" | "pagar" | "receber";
  contraparteTipo?: "cliente" | "fornecedor" | "funcionario" | "outro" | null;
  contraparteId?: string | null;
  contraparteNome?: string | null;
  origem?: string;
  origemId?: string | null;
  chave?: string;
  automatico?: boolean;
  parcelas?: number;
  parcelarTotal?: boolean;
  documento?: string | null;
  observacao?: string | null;
  contaBancariaId?: string | null;
  rateio?: ItemRateio[];
  criadoPor?: string | null;
}

export interface LancamentoRegistro extends LancamentoInput {
  id: string;
  tenantId: string;
  empresaId: string;
  status: "pendente" | "pago" | "cancelado";
  natureza: "avulso" | "pagar" | "receber";
  origem: string;
  chave: string;
  automatico: boolean;
  parcela?: number | null;
  serieId?: string | null;
  estornoDe?: string | null;
  canceladoEm?: string | null;
  canceladoPor?: string | null;
  motivoCancelamento?: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export const CATEGORIAS_PADRAO: Record<"receita" | "despesa", [string, GrupoDre][]> = {
  receita: [
    ["Venda de Imóveis", "receita_bruta"],
    ["Comissão de Corretagem", "receita_bruta"],
    ["Taxa de Administração de Aluguel", "receita_bruta"],
    ["Serviços e Obras (Construtora)", "receita_bruta"],
    ["Venda de Materiais de Construção", "receita_bruta"],
    ["Vendas da Ótica (Armações e Lentes)", "receita_bruta"],
    ["Consultoria e Projetos de Engenharia", "receita_bruta"],
    ["Rendimentos Financeiros", "financeiro"],
    ["Outras Receitas", "outros"],
  ],
  despesa: [
    ["Materiais de Construção e Insumos", "cmv"],
    ["Mercadorias para Revenda (Ótica / Balcão)", "cmv"],
    ["Mão de Obra e Subempreiteiros", "cmv"],
    ["Comissões de Corretores", "pessoal"],
    ["Salários e Encargos", "pessoal"],
    ["Pró-labore", "pessoal"],
    ["Aluguel e Condomínio", "operacional"],
    ["Energia, Água e Internet", "operacional"],
    ["Combustível e Deslocamento", "operacional"],
    ["Marketing, Anúncios e Portais (ZAP/VivaReal)", "operacional"],
    ["Sistemas, SaaS e Licenças", "operacional"],
    ["Manutenção Predial e de Equipamentos", "operacional"],
    ["Taxas de Cartão, TEF e Pix", "deducao"],
    ["Devoluções de Vendas e Estornos", "deducao"],
    ["Impostos (Simples Nacional, ISS, IRPJ, CSLL)", "impostos"],
    ["Juros e Tarifas Bancárias", "financeiro"],
    ["Investimentos em Máquinas e Equipamentos", "investimento"],
    ["Outras Despesas", "outros"],
  ],
};

export function somarMeses(dataIso: string, meses: number): string {
  const partes = dataIso.split("-").map(Number);
  const ano = partes[0] ?? 2026;
  const mes = partes[1] ?? 1;
  const dia = partes[2] ?? 1;
  const data = new Date(Date.UTC(ano, mes - 1 + meses, dia));
  return data.toISOString().slice(0, 10);
}

export function dividirEmParcelas(
  valorTotal: number,
  parcelas: number,
  vencimentoInicial: string,
  parcelarTotal = true,
): { parcela: number; valor: number; vencimento: string }[] {
  const n = Math.max(1, Math.min(120, Math.floor(parcelas)));
  const itens: { parcela: number; valor: number; vencimento: string }[] = [];

  if (parcelarTotal) {
    const valorBase = Math.floor((valorTotal / n) * 100) / 100;
    const diferencaCentavos = Math.round((valorTotal - valorBase * n) * 100);

    for (let i = 1; i <= n; i++) {
      const centavoExtra = i <= diferencaCentavos ? 0.01 : 0;
      const valor = Math.round((valorBase + centavoExtra) * 100) / 100;
      itens.push({
        parcela: i,
        valor,
        vencimento: somarMeses(vencimentoInicial, i - 1),
      });
    }
  } else {
    // Valor se repete em cada mês (recorrente)
    for (let i = 1; i <= n; i++) {
      itens.push({
        parcela: i,
        valor: valorTotal,
        vencimento: somarMeses(vencimentoInicial, i - 1),
      });
    }
  }

  return itens;
}

export function somaRateio(rateio: ItemRateio[] = []): number {
  return Math.round(rateio.reduce((s, r) => s + (Number(r.percentual) || 0), 0) * 100) / 100;
}

export function validarRateio(rateio: ItemRateio[] = []): boolean {
  if (!rateio.length) return true;
  const total = somaRateio(rateio);
  return Math.abs(total - 100) < 0.01;
}

export interface DreCalculada {
  periodo: { inicio: string; fim: string };
  receitaBruta: number;
  deducoes: number;
  receitaLiquida: number;
  cmv: number;
  lucroBruto: number;
  margemBrutaPercentual: number;
  despesasOperacionais: number;
  despesasPessoal: number;
  ebitda: number;
  margemEbitdaPercentual: number;
  despesasFinanceiras: number;
  impostos: number;
  resultadoLiquido: number;
  margemLiquidaPercentual: number;
  detalhePorCategoria: Record<string, { grupo: GrupoDre; tipo: string; total: number }>;
}

export function calcularDRE(
  lancamentos: LancamentoRegistro[],
  inicio: string,
  fim: string,
  regime: "competencia" | "caixa" = "competencia",
): DreCalculada {
  const grupos: Record<GrupoDre, number> = {
    receita_bruta: 0,
    deducao: 0,
    cmv: 0,
    operacional: 0,
    pessoal: 0,
    financeiro: 0,
    impostos: 0,
    investimento: 0,
    outros: 0,
  };

  const detalhePorCategoria: Record<string, { grupo: GrupoDre; tipo: string; total: number }> = {};

  const mapaCategorias = new Map<string, GrupoDre>();
  for (const [cat, grupo] of [...CATEGORIAS_PADRAO.receita, ...CATEGORIAS_PADRAO.despesa]) {
    mapaCategorias.set(cat, grupo);
  }

  for (const l of lancamentos) {
    if (l.status === "cancelado") continue;

    const dataRef = regime === "competencia" ? l.dataCompetencia : (l.pagoEm?.slice(0, 10) ?? l.vencimento);
    if (regime === "caixa" && l.status !== "pago") continue;
    if (dataRef < inicio || dataRef > fim) continue;

    const grupo = mapaCategorias.get(l.categoria) || (l.tipo === "receita" ? "receita_bruta" : "operacional");
    const val = Number(l.valor) || 0;

    grupos[grupo] += val;

    if (!detalhePorCategoria[l.categoria]) {
      detalhePorCategoria[l.categoria] = { grupo, tipo: l.tipo, total: 0 };
    }
    const catItem = detalhePorCategoria[l.categoria];
    if (catItem) {
      catItem.total += val;
    }
  }

  const receitaBruta = grupos.receita_bruta;
  const deducoes = grupos.deducao;
  const receitaLiquida = receitaBruta - deducoes;
  const cmv = grupos.cmv;
  const lucroBruto = receitaLiquida - cmv;
  const margemBrutaPercentual = receitaLiquida > 0 ? (lucroBruto / receitaLiquida) * 100 : 0;

  const despesasOperacionais = grupos.operacional;
  const despesasPessoal = grupos.pessoal;
  const despesasGerais = despesasOperacionais + despesasPessoal + grupos.outros;

  const ebitda = lucroBruto - despesasGerais;
  const margemEbitdaPercentual = receitaLiquida > 0 ? (ebitda / receitaLiquida) * 100 : 0;

  const despesasFinanceiras = grupos.financeiro;
  const impostos = grupos.impostos;
  const resultadoLiquido = ebitda - despesasFinanceiras - impostos;
  const margemLiquidaPercentual = receitaLiquida > 0 ? (resultadoLiquido / receitaLiquida) * 100 : 0;

  return {
    periodo: { inicio, fim },
    receitaBruta,
    deducoes,
    receitaLiquida,
    cmv,
    lucroBruto,
    margemBrutaPercentual: Math.round(margemBrutaPercentual * 100) / 100,
    despesasOperacionais,
    despesasPessoal,
    ebitda,
    margemEbitdaPercentual: Math.round(margemEbitdaPercentual * 100) / 100,
    despesasFinanceiras,
    impostos,
    resultadoLiquido,
    margemLiquidaPercentual: Math.round(margemLiquidaPercentual * 100) / 100,
    detalhePorCategoria,
  };
}

export interface FluxoMesItem {
  mes: string; // YYYY-MM
  receitasPrevistas: number;
  receitasRealizadas: number;
  despesasPrevistas: number;
  despesasPagas: number;
  saldoRealizado: number;
}

export function calcularFluxoCaixa(lancamentos: LancamentoRegistro[], mesesQtde = 6): FluxoMesItem[] {
  const agora = new Date();
  const mesesChaves: string[] = [];

  for (let i = -1; i < mesesQtde - 1; i++) {
    const d = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() + i, 1));
    mesesChaves.push(d.toISOString().slice(0, 7));
  }

  const acumulador: Record<string, FluxoMesItem> = {};
  for (const m of mesesChaves) {
    acumulador[m] = {
      mes: m,
      receitasPrevistas: 0,
      receitasRealizadas: 0,
      despesasPrevistas: 0,
      despesasPagas: 0,
      saldoRealizado: 0,
    };
  }

  for (const l of lancamentos) {
    if (l.status === "cancelado") continue;
    const mesVenc = l.vencimento.slice(0, 7);
    const item = acumulador[mesVenc];
    if (!item) continue;

    const val = Number(l.valor) || 0;
    if (l.tipo === "receita") {
      item.receitasPrevistas += val;
      if (l.status === "pago") {
        item.receitasRealizadas += val;
      }
    } else {
      item.despesasPrevistas += val;
      if (l.status === "pago") {
        item.despesasPagas += val;
      }
    }
    item.saldoRealizado = item.receitasRealizadas - item.despesasPagas;
  }

  return mesesChaves.map((m) => acumulador[m]).filter((item): item is FluxoMesItem => item !== undefined);
}

export interface ResumoFinanceiro {
  saldoEmContas: number;
  aPagarHoje: number;
  aPagarVencido: number;
  aPagarMes: number;
  aReceberHoje: number;
  aReceberVencido: number;
  aReceberMes: number;
  ebitdaMesAtual: number;
  totalLancamentosPendentes: number;
}

export function calcularResumo(
  lancamentos: LancamentoRegistro[],
  hojeIso: string,
  saldoContasTotal = 0,
): ResumoFinanceiro {
  const mesAtual = hojeIso.slice(0, 7);

  let aPagarHoje = 0;
  let aPagarVencido = 0;
  let aPagarMes = 0;

  let aReceberHoje = 0;
  let aReceberVencido = 0;
  let aReceberMes = 0;

  let totalPendentes = 0;

  for (const l of lancamentos) {
    if (l.status !== "pendente") continue;
    totalPendentes++;

    const val = Number(l.valor) || 0;
    const venc = l.vencimento;

    if (l.tipo === "despesa") {
      if (venc === hojeIso) aPagarHoje += val;
      if (venc < hojeIso) aPagarVencido += val;
      if (venc.startsWith(mesAtual)) aPagarMes += val;
    } else {
      if (venc === hojeIso) aReceberHoje += val;
      if (venc < hojeIso) aReceberVencido += val;
      if (venc.startsWith(mesAtual)) aReceberMes += val;
    }
  }

  const inicioMes = `${mesAtual}-01`;
  const fimMes = `${mesAtual}-31`;
  const dreMes = calcularDRE(lancamentos, inicioMes, fimMes, "competencia");

  return {
    saldoEmContas: saldoContasTotal,
    aPagarHoje: Math.round(aPagarHoje * 100) / 100,
    aPagarVencido: Math.round(aPagarVencido * 100) / 100,
    aPagarMes: Math.round(aPagarMes * 100) / 100,
    aReceberHoje: Math.round(aReceberHoje * 100) / 100,
    aReceberVencido: Math.round(aReceberVencido * 100) / 100,
    aReceberMes: Math.round(aReceberMes * 100) / 100,
    ebitdaMesAtual: Math.round(dreMes.ebitda * 100) / 100,
    totalLancamentosPendentes: totalPendentes,
  };
}
