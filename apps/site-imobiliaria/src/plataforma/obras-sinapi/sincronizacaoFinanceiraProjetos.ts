/**
 * Sincronização por evento interno dos Contas a Pagar / Receber dos projetos (painel Obras & Cronograma) com o
 * razão único do ERP (`/plataforma/erp?area=gestao&tab=contas_pagar_receber`).
 *
 * Cada alteração de título (criação, edição, baixa, estorno) marca a assinatura do título; a aba envia ao
 * backend só os títulos cuja assinatura mudou desde o último envio. A resposta traz o estado atual do razão,
 * que é mesclado de volta: baixas feitas no ERP refletem no projeto e títulos lançados direto no ERP com o
 * centro de custo do projeto são importados para o painel (somente leitura, com selo "ERP").
 */
import { lerTokenPainel } from "../../lib/api";
import type { ObraConstrucao, TituloContasPagarObra, TituloContasReceberObra } from "./tiposObrasSinapi";

export interface LancamentoRazaoProjeto {
  id: string;
  chave: string | null;
  tituloId: string | null;
  tipo: "pagar" | "receber";
  categoria: string;
  descricao: string;
  valor: number;
  vencimento: string;
  status: "pendente" | "pago" | "cancelado";
  dataPagamento: string | null;
  meioPagamento: string | null;
  contraparteNome: string | null;
  documentoRef: string | null;
  autenticacaoBancaria: string | null;
  origem: string;
  atualizadoEm: string;
}

export interface RespostaSyncRazao {
  ok: boolean;
  centroCustoId: string;
  lancamentos: LancamentoRazaoProjeto[];
  sincronizados?: { tituloId: string; lancamentoId: string; status: string }[];
  erros?: { tituloId: string; mensagem: string }[];
}

export interface ResultadoSyncProjeto {
  obra: ObraConstrucao;
  enviados: number;
  recebidosDoErp: number;
  atualizadosPeloErp: number;
  erros: { tituloId: string; mensagem: string }[];
  em: string;
}

type Titulo = TituloContasPagarObra | TituloContasReceberObra;

const ehPagar = (t: Titulo): t is TituloContasPagarObra => "favorecido" in t;
const categoriaDe = (t: Titulo) => (t as { categoria?: string }).categoria ?? "";

export const isoDeBr = (v?: string | null): string | undefined => {
  if (!v) return undefined;
  const br = v.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  const iso = v.match(/^\d{4}-\d{2}-\d{2}/);
  return iso ? iso[0] : undefined;
};

export const brDeIso = (v?: string | null): string | undefined => {
  if (!v) return undefined;
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return iso ? `${iso[3]}/${iso[2]}/${iso[1]}` : undefined;
};

/** Data válida para o razão (hoje quando a data do título é ilegível ou vazia). */
const vencimentoIso = (v?: string) => isoDeBr(v) ?? new Date().toISOString().slice(0, 10);
const valorTitulo = (t: Titulo) => {
  const liq = Number(t.valorLiquido);
  const bruto = Number(t.valorBruto);
  return Math.round((liq > 0 ? liq : bruto) * 100) / 100;
};

/** Assinatura dos campos que o razão espelha: muda quando o título precisa ser reenviado. */
export function assinaturaTitulo(t: Titulo): string {
  const pago = ehPagar(t) ? t.status === "pago" : t.status === "recebido";
  return JSON.stringify([
    ehPagar(t) ? "pagar" : "receber",
    t.descricao,
    categoriaDe(t),
    valorTitulo(t),
    vencimentoIso(t.vencimento),
    pago,
    pago ? ((ehPagar(t) ? t.dataPagamento : t.dataRecebimento) ?? "") : "",
  ]);
}

function payloadTitulo(t: Titulo) {
  const pago = ehPagar(t) ? t.status === "pago" : t.status === "recebido";
  const data = pago ? isoDeBr(ehPagar(t) ? t.dataPagamento : t.dataRecebimento) : undefined;
  return {
    id: t.id,
    tipo: ehPagar(t) ? ("pagar" as const) : ("receber" as const),
    descricao: t.descricao.slice(0, 300),
    categoria: (categoriaDe(t) || (ehPagar(t) ? "Materiais e insumos" : "Receita de obra")).slice(0, 120),
    valor: valorTitulo(t),
    vencimento: vencimentoIso(t.vencimento),
    pago,
    dataPagamento: data,
    meioPagamento: pago ? (ehPagar(t) ? t.formaPagamento : t.formaRecebimento) : undefined,
    contraparteNome: (ehPagar(t) ? t.favorecido : t.clienteSacado)?.slice(0, 160),
    documentoRef: t.numeroDocumento?.slice(0, 80),
  };
}

async function pedir<T>(caminho: string, corpo?: unknown): Promise<T> {
  const token = lerTokenPainel();
  const res = await fetch(caminho, {
    method: corpo ? "POST" : "GET",
    headers: {
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(corpo ? { "content-type": "application/json" } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const msg = (json.erro || json.error || json.mensagem || `Falha na sincronização (HTTP ${res.status}).`) as string;
    throw new Error(msg);
  }
  return json as T;
}

/** Aplica um lançamento do razão ao título correspondente do projeto. */
function mesclarTituloPagar(t: TituloContasPagarObra, l: LancamentoRazaoProjeto): TituloContasPagarObra {
  const base: TituloContasPagarObra = {
    ...t,
    sincronizadoEm: l.atualizadoEm,
    sincronizacaoErro: undefined,
    canceladoNoRazon: l.status === "cancelado",
  };
  if (l.status === "pago" && t.status !== "pago") {
    base.status = "pago";
    base.baixadoEmContasAPagar = true;
    base.dataPagamento = brDeIso(l.dataPagamento) ?? t.dataPagamento;
    base.autenticacaoBancaria = l.autenticacaoBancaria ?? t.autenticacaoBancaria;
    base.origemBaixaRazao = true;
  } else if (l.status === "pendente" && t.status === "pago") {
    // Baixa estornada no razão do ERP: o título volta a pendente no projeto.
    base.status = "pendente";
    base.baixadoEmContasAPagar = false;
    base.dataPagamento = undefined;
  }
  return { ...base, sincronizadoAssinatura: assinaturaTitulo(base) };
}

function mesclarTituloReceber(t: TituloContasReceberObra, l: LancamentoRazaoProjeto): TituloContasReceberObra {
  const base: TituloContasReceberObra = {
    ...t,
    sincronizadoEm: l.atualizadoEm,
    sincronizacaoErro: undefined,
    canceladoNoRazon: l.status === "cancelado",
  };
  if (l.status === "pago" && t.status !== "recebido") {
    base.status = "recebido";
    base.baixadoEmContasAReceber = true;
    base.dataRecebimento = brDeIso(l.dataPagamento) ?? t.dataRecebimento;
    base.autenticacaoBancaria = l.autenticacaoBancaria ?? t.autenticacaoBancaria;
    base.origemBaixaRazao = true;
  } else if (l.status === "pendente" && t.status === "recebido") {
    base.status = "pendente";
    base.baixadoEmContasAReceber = false;
    base.dataRecebimento = undefined;
  }
  return { ...base, sincronizadoAssinatura: assinaturaTitulo(base) };
}

function tituloDoErpPagar(obra: ObraConstrucao, l: LancamentoRazaoProjeto): TituloContasPagarObra {
  return {
    id: `erp-${l.id}`,
    obraId: obra.id,
    numeroDocumento: l.documentoRef || `ERP-${l.id.slice(-8).toUpperCase()}`,
    favorecido: l.contraparteNome || "Lançado no ERP",
    documentoFavorecido: "",
    descricao: l.descricao,
    categoria: l.categoria,
    valorBruto: l.valor,
    retencoes: 0,
    valorLiquido: l.valor,
    vencimento: brDeIso(l.vencimento) ?? "",
    dataPagamento: l.status === "pago" ? brDeIso(l.dataPagamento) : undefined,
    status: l.status === "pago" ? "pago" : "pendente",
    baixadoEmContasAPagar: l.status === "pago",
    autenticacaoBancaria: l.autenticacaoBancaria ?? undefined,
    origemErp: true,
    origemBaixaRazao: l.status === "pago",
    sincronizadoEm: l.atualizadoEm,
    canceladoNoRazon: l.status === "cancelado",
  };
}

function tituloDoErpReceber(obra: ObraConstrucao, l: LancamentoRazaoProjeto): TituloContasReceberObra {
  return {
    id: `erp-${l.id}`,
    obraId: obra.id,
    numeroDocumento: l.documentoRef || `ERP-${l.id.slice(-8).toUpperCase()}`,
    clienteSacado: l.contraparteNome || "Lançado no ERP",
    documentoCliente: "",
    descricao: l.descricao,
    origemRecurso: "medicao_cliente",
    valorBruto: l.valor,
    deducoesTaxas: 0,
    valorLiquido: l.valor,
    vencimento: brDeIso(l.vencimento) ?? "",
    dataRecebimento: l.status === "pago" ? brDeIso(l.dataPagamento) : undefined,
    status: l.status === "pago" ? "recebido" : "pendente",
    baixadoEmContasAReceber: l.status === "pago",
    autenticacaoBancaria: l.autenticacaoBancaria ?? undefined,
    origemErp: true,
    origemBaixaRazao: l.status === "pago",
    sincronizadoEm: l.atualizadoEm,
    canceladoNoRazon: l.status === "cancelado",
  };
}

const ativos = <T extends Titulo>(lista: T[]) => lista.filter((t) => !t.canceladoNoRazon);

/**
 * Push dos títulos alterados + pull do razão. `cancelados` são ids excluídos no painel (o lançamento pendente
 * correspondente é cancelado no ERP).
 */
export async function sincronizarFinanceiroProjeto(
  obra: ObraConstrucao,
  cancelados: string[] = [],
): Promise<ResultadoSyncProjeto> {
  const pagar = obra.titulosContasPagar ?? [];
  const receber = obra.titulosContasReceber ?? [];
  const alterados = [...pagar, ...receber].filter(
    (t) => !t.origemErp && !t.canceladoNoRazon && assinaturaTitulo(t) !== t.sincronizadoAssinatura,
  );
  const r = await pedir<RespostaSyncRazao>(
    `/api/construtora/projetos/${encodeURIComponent(obra.id)}/titulos-razon/sincronizar`,
    {
      obraNome: obra.nome,
      obraCodigo: obra.id.slice(0, 20),
      titulos: alterados.map(payloadTitulo),
      cancelados,
    },
  );
  const porTitulo = new Map(r.lancamentos.filter((l) => l.tituloId).map((l) => [l.tituloId as string, l]));
  let atualizadosPeloErp = 0;
  const mesclar = <T extends Titulo>(lista: T[], f: (t: T, l: LancamentoRazaoProjeto) => T): T[] =>
    lista.map((t) => {
      const l = porTitulo.get(t.id);
      if (!l) return t;
      const antes = ehPagar(t) ? t.status === "pago" : t.status === "recebido";
      const depois = l.status === "pago";
      if (antes !== depois) atualizadosPeloErp++;
      return f(t, l);
    });

  let novosPagar = mesclar(pagar, (t, l) => mesclarTituloPagar(t, l));
  let novosReceber = mesclar(receber, (t, l) => mesclarTituloReceber(t, l));
  const doErp = r.lancamentos.filter((l) => !l.tituloId && l.status !== "cancelado" && l.origem !== "projeto-obra");
  let recebidosDoErp = 0;
  for (const l of doErp) {
    const id = `erp-${l.id}`;
    if (l.tipo === "pagar" && !novosPagar.some((t) => t.id === id)) {
      novosPagar = [tituloDoErpPagar(obra, l), ...novosPagar];
      recebidosDoErp++;
    } else if (l.tipo === "receber" && !novosReceber.some((t) => t.id === id)) {
      novosReceber = [tituloDoErpReceber(obra, l), ...novosReceber];
      recebidosDoErp++;
    }
  }
  // Erros do razão ficam visíveis no título (selo vermelho).
  const erroPorId = new Map((r.erros ?? []).map((e) => [e.tituloId, e.mensagem]));
  if (erroPorId.size) {
    const marcar = <T extends Titulo>(lista: T[]) =>
      lista.map((t) => (erroPorId.has(t.id) ? { ...t, sincronizacaoErro: erroPorId.get(t.id) } : t));
    novosPagar = marcar(novosPagar);
    novosReceber = marcar(novosReceber);
  }
  const custoPago = ativos(novosPagar)
    .filter((t) => t.status === "pago")
    .reduce((s, t) => s + Number(t.valorBruto || 0), 0);
  return {
    obra: {
      ...obra,
      titulosContasPagar: novosPagar,
      titulosContasReceber: novosReceber,
      custoRealizado: Math.round(custoPago),
    },
    enviados: alterados.length,
    recebidosDoErp,
    atualizadosPeloErp,
    erros: r.erros ?? [],
    em: new Date().toISOString(),
  };
}
