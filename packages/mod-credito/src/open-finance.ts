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

/** Resumo agregado (função pura). `meses` é a janela usada para médias. */
export function resumirOpenFinance(d: DadosOpenFinance, meses = 3) {
  const entradas = d.transacoes.filter((t) => t.valorCentavos > 0);
  const renda = entradas.filter((t) => {
    const c = normal(t.categoria);
    return RENDA.some((r) => c.includes(r)) && !NAO_RENDA.some((n) => c.includes(n));
  });
  const outrasEntradas = entradas.filter(
    (t) => !renda.includes(t) && !NAO_RENDA.some((n) => normal(t.categoria).includes(n)),
  );
  const saidas = d.transacoes.filter((t) => t.valorCentavos < 0);
  const totalSaidas = saidas.reduce((s, t) => s - t.valorCentavos, 0);
  const porCategoria = new Map<string, number>();
  for (const t of saidas) {
    const c = t.categoria?.trim() || "Sem categoria";
    porCategoria.set(c, (porCategoria.get(c) ?? 0) - t.valorCentavos);
  }
  const principais = [...porCategoria.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([c, v]) => `${c} ${totalSaidas ? Math.round((v / totalSaidas) * 100) : 0}%`);
  const meses_ = Math.max(1, meses);
  const parcelas = d.emprestimos.reduce((s, e) => s + (e.parcelaMensalCentavos ?? 0), 0);
  return {
    instituicoes: d.instituicoes.join(", "),
    rendaMediaCentavos: Math.round(renda.reduce((s, t) => s + t.valorCentavos, 0) / meses_),
    outrasEntradasMediaCentavos: Math.round(outrasEntradas.reduce((s, t) => s + t.valorCentavos, 0) / meses_),
    gastoMedioCentavos: Math.round(totalSaidas / meses_),
    principaisGastos: principais.join("; "),
    saldoContasCentavos: d.saldoContasCentavos,
    dividaEmprestimosCentavos: d.emprestimos.reduce((s, e) => s + e.saldoDevedorCentavos, 0),
    parcelasEmprestimosCentavos: parcelas,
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
