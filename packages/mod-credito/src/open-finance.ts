/**
 * Open Finance como fonte da mesa de crédito (`open_finance`), por uma receptora autorizada pelo Banco Central
 * (cliente injetado, ex.: Pluggy).
 *
 * É o único caminho lícito para renda real, dívidas em banco, investimentos e perfil de gastos de uma pessoa:
 * ela mesma autoriza no app do banco, escolhe o que compartilha e pode revogar a qualquer momento.
 * - A conexão (item) é vinculada à pessoa depois que ela autoriza; sem item, a fonte responde "não conectado".
 * - Além do consentimento no banco, a consulta exige consentimento `open_finance` no Cliente 360 e roda só dentro
 *   de um dossiê, com trilha.
 * - O resumo guarda agregados: renda média, parcelas e saldos de dívida, investimentos e as principais categorias
 *   de gasto em percentual. Nunca a lista de transações, descrições, estabelecimentos ou números de conta.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import type { FonteConsulta } from "./bancos.ts";

export interface TransacaoOf {
  /** AAAA-MM-DD. */
  data: string;
  /** Positivo = entrada; negativo = saída. */
  valorCentavos: number;
  categoria: string | null;
  tipo: "credito" | "debito";
  /** Descrição do lançamento: usada só na memória para achar recorrências; nunca vai para o resumo. */
  descricao?: string | null;
}
export interface DadosOpenFinance {
  instituicoes: string[];
  saldoContasCentavos: number;
  transacoes: TransacaoOf[];
  emprestimos: { saldoDevedorCentavos: number; parcelaMensalCentavos: number | null; atrasado: boolean }[];
  cartoes: { faturaAbertaCentavos: number; limiteCentavos: number | null }[];
  investimentosCentavos: number;
  /** Consentimento no banco ainda vigente. */
  consentimentoAtivo: boolean;
}
export interface ClienteOpenFinance {
  readonly receptora: string;
  dados(itemIds: string[], desde: string): Promise<DadosOpenFinance>;
}

export class ErroOpenFinance extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroOpenFinance";
  }
}

/** Categorias que contam como renda (nomes usados pelas receptoras; comparação sem acento e sem caixa). */
const RENDA = ["income", "salary", "salario", "renda", "aposentadoria", "retirement", "pension", "proventos"];
/** Entradas que não são renda: transferência entre contas próprias, resgate, empréstimo recebido, estorno. */
const NAO_RENDA = [
  "transfer",
  "transferencia",
  "same person",
  "investment",
  "investimento",
  "loan",
  "emprestimo",
  "refund",
  "estorno",
];
const normal = (s: string | null) =>
  (s ?? "")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const RENDA_DESCRICAO =
  /\b(salario|sal\b|proventos|folha|pagto sal|cred sal|inss|aposent|pensao|pro.?labore|beneficio)/;
const NAO_RENDA_DESCRICAO = /(mesma titularidade|entre contas|resgate|aplicacao|estorno|emprestimo|devol)/;
const PARCELA_DESCRICAO = /(emprest|financ|consig|parcela|cdc\b|credito pessoal)/;
const ALUGUEL_DESCRICAO = /(aluguel|locacao|imobiliaria)/;
const DEVOLUCAO_DESCRICAO = /(devol|chq dev|cheque devolvido|sem fundo)/;
const JUROS_LIMITE_DESCRICAO = /((juros|encargos|iof).*(limite|ch\.? ?esp|cheque especial|adiant))|(cheque especial)/;

const mesDe = (data: string) => data.slice(0, 7);
/** Descrição sem números, datas e espaços repetidos: agrupa o mesmo pagador ou credor mês a mês. */
const chave = (d: string | null | undefined) =>
  normal(d ?? null)
    .replace(/[0-9./:-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40);

/** Lançamentos que se repetem em 2 ou mais meses com valor parecido (±25%): média mensal do grupo. */
function recorrentes(ts: TransacaoOf[]) {
  const grupos = new Map<string, TransacaoOf[]>();
  for (const t of ts) {
    const k = chave(t.descricao);
    if (!k) continue;
    grupos.set(k, [...(grupos.get(k) ?? []), t]);
  }
  let total = 0;
  const meses = new Set<string>();
  for (const g of grupos.values()) {
    const porMes = new Map<string, number>();
    for (const t of g) porMes.set(mesDe(t.data), (porMes.get(mesDe(t.data)) ?? 0) + Math.abs(t.valorCentavos));
    if (porMes.size < 2) continue;
    const valores = [...porMes.values()];
    const media = valores.reduce((a, b) => a + b, 0) / valores.length;
    if (valores.some((v) => Math.abs(v - media) > media * 0.25)) continue;
    total += media;
    for (const m of porMes.keys()) meses.add(m);
  }
  return { mediaMensalCentavos: Math.round(total), meses: meses.size };
}

function estabilidade(porMes: number[]) {
  if (porMes.length < 2) return "sem histórico";
  const media = porMes.reduce((a, b) => a + b, 0) / porMes.length;
  if (!media) return "sem renda";
  const desvio = Math.sqrt(porMes.reduce((a, b) => a + (b - media) ** 2, 0) / porMes.length);
  const cv = desvio / media;
  return cv < 0.15 ? "estável" : cv < 0.4 ? "variável" : "instável";
}

/**
 * Motor próprio de leitura financeira (função pura), o mesmo para Open Finance e extrato OFX.
 * `meses` é a janela usada para médias. O resumo leva só agregados: nenhuma descrição, contraparte ou conta.
 */
export function resumirOpenFinance(d: DadosOpenFinance, meses = 3) {
  const desc = (t: TransacaoOf) => normal(t.descricao ?? null);
  const entradas = d.transacoes.filter((t) => t.valorCentavos > 0);
  const naoRenda = (t: TransacaoOf) =>
    NAO_RENDA.some((n) => normal(t.categoria).includes(n)) || NAO_RENDA_DESCRICAO.test(desc(t));
  const renda = entradas.filter((t) => {
    if (naoRenda(t)) return false;
    const c = normal(t.categoria);
    return RENDA.some((r) => c.includes(r)) || RENDA_DESCRICAO.test(desc(t));
  });
  const outrasEntradas = entradas.filter((t) => !renda.includes(t) && !naoRenda(t));
  const saidas = d.transacoes.filter((t) => t.valorCentavos < 0);
  const totalSaidas = saidas.reduce((s, t) => s - t.valorCentavos, 0);
  const porCategoria = new Map<string, number>();
  for (const t of saidas) {
    const c = t.categoria?.trim() || "Sem categoria";
    porCategoria.set(c, (porCategoria.get(c) ?? 0) - t.valorCentavos);
  }
  const principais = [...porCategoria.entries()]
    .filter(([c]) => c !== "Sem categoria")
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([c, v]) => `${c} ${totalSaidas ? Math.round((v / totalSaidas) * 100) : 0}%`);
  const meses_ = Math.max(1, meses);
  const parcelasDeclaradas = d.emprestimos.reduce((s, e) => s + (e.parcelaMensalCentavos ?? 0), 0);
  const parcelasNoExtrato = recorrentes(saidas.filter((t) => PARCELA_DESCRICAO.test(desc(t))));
  const parcelas = Math.max(parcelasDeclaradas, parcelasNoExtrato.mediaMensalCentavos);
  const rendaRecorrente = recorrentes(entradas.filter((t) => !naoRenda(t)));
  const aluguel = recorrentes(saidas.filter((t) => ALUGUEL_DESCRICAO.test(desc(t))));
  const rendaPorMes = new Map<string, number>();
  for (const t of renda) rendaPorMes.set(mesDe(t.data), (rendaPorMes.get(mesDe(t.data)) ?? 0) + t.valorCentavos);
  const rendaMedia = Math.round(renda.reduce((s, t) => s + t.valorCentavos, 0) / meses_);
  const mesesJuros = new Set(saidas.filter((t) => JUROS_LIMITE_DESCRICAO.test(desc(t))).map((t) => mesDe(t.data)));
  const base = Math.max(rendaMedia, rendaRecorrente.mediaMensalCentavos);
  return {
    instituicoes: d.instituicoes.join(", "),
    rendaMediaCentavos: rendaMedia,
    rendaRecorrenteMediaCentavos: rendaRecorrente.mediaMensalCentavos,
    estabilidadeRenda: estabilidade([...rendaPorMes.values()]),
    mesesComRenda: rendaPorMes.size,
    outrasEntradasMediaCentavos: Math.round(outrasEntradas.reduce((s, t) => s + t.valorCentavos, 0) / meses_),
    gastoMedioCentavos: Math.round(totalSaidas / meses_),
    principaisGastos: principais.join("; "),
    saldoContasCentavos: d.saldoContasCentavos,
    dividaEmprestimosCentavos: d.emprestimos.reduce((s, e) => s + e.saldoDevedorCentavos, 0),
    parcelasEmprestimosCentavos: parcelas,
    comprometimentoParcelasPct: base ? Math.round((parcelas / base) * 100) : 0,
    aluguelAtualMediaCentavos: aluguel.mediaMensalCentavos,
    devolucoesCheque: saidas.filter((t) => DEVOLUCAO_DESCRICAO.test(desc(t))).length,
    mesesComJurosChequeEspecial: mesesJuros.size,
    emprestimoEmAtraso: d.emprestimos.some((e) => e.atrasado),
    faturaCartoesCentavos: d.cartoes.reduce((s, c) => s + c.faturaAbertaCentavos, 0),
    investimentosCentavos: d.investimentosCentavos,
    mesesAnalisados: meses_,
  };
}

const TIPO_ITEM = "open_finance_item";
export const entradaItemOpenFinance = z
  .object({
    pessoaId: z.string().uuid(),
    /** Id da conexão na receptora (não é dado bancário). */
    itemId: z.string().trim().min(8).max(80),
  })
  .strict();
interface ItensDaPessoa {
  itens: { itemId: string; vinculadoPor: string; em: string; revogadoEm: string | null }[];
}

export class ServicoConexoesOpenFinance {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  async vincular(tenant: string, autor: string, entrada: unknown) {
    const e = entradaItemOpenFinance.parse(entrada);
    return this.repo.transacao(tenant, async (tx) => {
      const atual = (await tx.obter<ItensDaPessoa>(TIPO_ITEM, e.pessoaId)) ?? { itens: [] };
      if (!atual.itens.some((i) => i.itemId === e.itemId && !i.revogadoEm))
        atual.itens.push({ itemId: e.itemId, vinculadoPor: autor, em: this.agora().toISOString(), revogadoEm: null });
      await tx.salvar(TIPO_ITEM, e.pessoaId, null, atual);
      return { conexoes: atual.itens.filter((i) => !i.revogadoEm).length };
    });
  }
  /** Revogação pedida pela pessoa ou percebida na receptora: a conexão deixa de ser lida. */
  async revogar(tenant: string, pessoaId: string, itemId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const atual = await tx.obter<ItensDaPessoa>(TIPO_ITEM, pessoaId);
      const item = atual?.itens.find((i) => i.itemId === itemId && !i.revogadoEm);
      if (!atual || !item) throw new ErroOpenFinance("Conexão não encontrada.");
      item.revogadoEm = this.agora().toISOString();
      await tx.salvar(TIPO_ITEM, pessoaId, null, atual);
      return { conexoes: atual.itens.filter((i) => !i.revogadoEm).length };
    });
  }
  async ativos(tenant: string, pessoaId: string) {
    const r = await this.repo.transacao(tenant, (tx) => tx.obter<ItensDaPessoa>(TIPO_ITEM, pessoaId));
    return (r?.itens ?? []).filter((i) => !i.revogadoEm).map((i) => i.itemId);
  }
}

export class FonteOpenFinance implements FonteConsulta {
  readonly tipo = "open_finance" as const;
  readonly nome: string;
  private readonly c: {
    conexoes: ServicoConexoesOpenFinance;
    cliente: ClienteOpenFinance;
    meses?: number;
    agora?: () => Date;
  };
  constructor(c: {
    conexoes: ServicoConexoesOpenFinance;
    cliente: ClienteOpenFinance;
    meses?: number;
    agora?: () => Date;
  }) {
    this.c = c;
    this.nome = `Open Finance · ${c.cliente.receptora}`;
  }
  async consultar(tenantId: string, pessoaId: string) {
    const itens = await this.c.conexoes.ativos(tenantId, pessoaId);
    if (!itens.length)
      throw new ErroOpenFinance("A pessoa ainda não conectou o banco pelo Open Finance: envie o link de autorização.");
    const meses = this.c.meses ?? 3;
    const agora = (this.c.agora ?? (() => new Date()))();
    const desde = new Date(agora.getTime() - meses * 30 * 864e5).toISOString().slice(0, 10);
    const d = await this.c.cliente.dados(itens, desde);
    if (!d.consentimentoAtivo)
      throw new ErroOpenFinance("O consentimento no banco expirou ou foi revogado: peça nova autorização.");
    return { resumo: { ...resumirOpenFinance(d, meses), consultadoEm: agora.toISOString(), fonte: this.nome } };
  }
}
