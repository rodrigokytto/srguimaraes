import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import { diasEntre, hojeCuiaba, somarDias, somarMeses } from "./datas.ts";
import { ETAPAS_OS, type EtapaOs, type Historico } from "./etapas.ts";
import { atributosArmacao } from "./inteligencia.ts";
import {
  type Laboratorio,
  laboratorioEntrada,
  type MotivoRemontagem,
  prazoSugerido,
  remontagemEntrada,
  type SituacaoEtapa,
  situacaoDaEtapa,
} from "./laboratorio.ts";

export { ETAPAS_OS, type EtapaOs, type Historico };

import type { TipoLente } from "./optica.ts";

/** Erro de regra da ótica: a mensagem é segura para mostrar na tela (sem dado pessoal). */
export class ErroOtica extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroOtica";
  }
}

const uuid = z.string().uuid();
const chave = z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/, "Chave de idempotência inválida.");
const referencia = z.string().trim().min(3).max(120);

// ---------- Lojas e catálogo ----------

export const lojaEntrada = z
  .object({
    id: uuid.optional(),
    codigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9-]{2,20}$/),
    nome: z.string().trim().min(2).max(120),
    cidade: z.string().trim().min(2).max(80),
    ativa: z.boolean().default(true),
  })
  .strict();
export type Loja = Omit<z.output<typeof lojaEntrada>, "id"> & {
  id: string;
  empresaId: string;
  autor: string;
  atualizadaEm: string;
};

export const produtoEntrada = z
  .object({
    id: uuid.optional(),
    codigo: z
      .string()
      .trim()
      .regex(/^[A-Za-z0-9._-]{2,40}$/),
    descricao: z.string().trim().min(2).max(200),
    marca: z.string().trim().min(1).max(80),
    tipo: z.enum(["armacao", "lente"]),
    /** Ex.: "acetato", "metal", "monofocal", "multifocal". */
    categoria: z.string().trim().max(60).optional(),
    precoVendaCentavos: z.number().int().positive().max(100_000_000),
    custoCentavos: z.number().int().nonnegative().max(100_000_000),
    ativo: z.boolean().default(true),
    /** Só para armação: formato, material, estilo, público, medidas e foto para o provador. */
    atributos: atributosArmacao.optional(),
  })
  .strict()
  .refine((p) => p.tipo === "armacao" || !p.atributos, "Atributos de armação só valem para armação.");
export type Produto = Omit<z.output<typeof produtoEntrada>, "id"> & {
  id: string;
  empresaId: string;
  autor: string;
  atualizadoEm: string;
};

// ---------- Estoque ----------

export type TipoMovimento = "entrada" | "venda" | "devolucao" | "transferencia" | "ajuste";
export interface Movimento {
  id: string;
  empresaId: string;
  lojaId: string;
  produtoId: string;
  tipo: TipoMovimento;
  /** Variação do saldo: positiva entra, negativa sai. */
  quantidade: number;
  saldoApos: number;
  autor: string;
  referencia: string;
  em: string;
}
export interface Saldo {
  lojaId: string;
  produtoId: string;
  quantidade: number;
}
export const movimentoEntrada = z
  .object({
    lojaId: uuid,
    produtoId: uuid,
    tipo: z.enum(["entrada", "ajuste"]),
    quantidade: z
      .number()
      .int()
      .min(-10_000)
      .max(10_000)
      .refine((q) => q !== 0, "Quantidade não pode ser zero."),
    referencia,
  })
  .strict()
  .refine((m) => m.tipo === "ajuste" || m.quantidade > 0, "Entrada precisa de quantidade positiva.");
export const transferenciaEntrada = z
  .object({
    origemId: uuid,
    destinoId: uuid,
    produtoId: uuid,
    quantidade: z.number().int().positive().max(10_000),
    referencia,
  })
  .strict()
  .refine((t) => t.origemId !== t.destinoId, "Origem e destino precisam ser lojas diferentes.");

// ---------- Vendas ----------

export const FORMAS_PAGAMENTO = [
  "dinheiro",
  "pix",
  "cartao_debito",
  "cartao_credito",
  "crediario",
  "convenio",
] as const;
export const vendaEntrada = z
  .object({
    chave,
    lojaId: uuid,
    /** Referência ao cadastro do módulo pessoas (Cliente 360). A ótica não lê aquela tabela. */
    pessoaId: uuid,
    itens: z
      .array(z.object({ produtoId: uuid, quantidade: z.number().int().positive().max(50) }).strict())
      .min(1)
      .max(20)
      .refine((itens) => new Set(itens.map((i) => i.produtoId)).size === itens.length, "Produto repetido na venda."),
    formaPagamento: z.enum(FORMAS_PAGAMENTO),
    parcelas: z.number().int().min(1).max(12).default(1),
    descontoCentavos: z.number().int().nonnegative().max(100_000_000).default(0),
  })
  .strict();
export type StatusVenda = "aberta" | "paga" | "cancelada" | "devolvida";
export interface ItemVenda {
  produtoId: string;
  codigo: string;
  descricao: string;
  tipo: Produto["tipo"];
  /** Categoria do produto no momento da venda (ex.: "multifocal"). */
  categoria?: string | null;
  quantidade: number;
  precoUnitarioCentavos: number;
}
export interface Venda {
  id: string;
  empresaId: string;
  numero: string;
  chave: string;
  hashEntrada: string;
  lojaId: string;
  pessoaId: string;
  itens: ItemVenda[];
  subtotalCentavos: number;
  descontoCentavos: number;
  totalCentavos: number;
  formaPagamento: (typeof FORMAS_PAGAMENTO)[number];
  parcelas: number;
  status: StatusVenda;
  criadaEm: string;
  pagaEm: string | null;
  historico: Historico[];
}

// ---------- Ordem de serviço de laboratório ----------

export const osEntrada = z
  .object({
    chave,
    vendaId: uuid,
    /** Laboratório do cadastro (prazo sugerido automaticamente) ou só o nome, como antes. */
    laboratorioId: uuid.optional(),
    laboratorio: z.string().trim().min(2).max(120).optional(),
    /** Sem prazo informado, usa o sugerido pelo laboratório do cadastro. */
    prazoPrometido: z.string().date().optional(),
    /** Só a referência: os valores da receita ficam na tabela isolada. */
    receitaId: uuid.optional(),
    medidas: z
      .object({
        aroHorizontalMm: z.number().min(30).max(80),
        aroVerticalMm: z.number().min(15).max(70),
        ponteMm: z.number().min(10).max(30),
        diagonalMaiorMm: z.number().min(30).max(90),
      })
      .strict(),
    observacao: z.string().trim().max(500).optional(),
  })
  .strict()
  .refine((o) => o.laboratorioId || o.laboratorio, "Informe o laboratório.")
  .refine(
    (o) => o.laboratorioId || o.prazoPrometido,
    "Informe o prazo prometido ou escolha um laboratório do cadastro.",
  );
export interface OrdemServico {
  id: string;
  empresaId: string;
  protocolo: string;
  chave: string;
  hashEntrada: string;
  vendaId: string;
  lojaId: string;
  pessoaId: string;
  laboratorio: string;
  laboratorioId?: string | null;
  /** Dias úteis combinados com o laboratório para este tipo de lente. */
  prazoLaboratorioDias?: number | null;
  tipoLente?: TipoLente;
  /** Preenchido quando esta OS refaz outra. */
  remontagem?: { osOrigemId: string; protocoloOrigem: string; motivo: MotivoRemontagem; detalhe: string } | null;
  /** Protocolos das remontagens abertas a partir desta OS. */
  remontagens?: string[];
  /** Último aviso ao cliente (só o resultado, sem conteúdo da mensagem). */
  aviso?: { em: string; enviado: boolean; motivo: string } | null;
  lentes: { produtoId: string; codigo: string; descricao: string; quantidade: number }[];
  medidas: z.output<typeof osEntrada>["medidas"];
  receitaId: string | null;
  observacao: string | null;
  prazoPrometido: string;
  status: EtapaOs;
  criadaEm: string;
  historico: Historico[];
}
export type OrdemServicoComAtraso = OrdemServico & {
  atrasada: boolean;
  diasAtraso: number;
  etapa: SituacaoEtapa | null;
};

export function proximaEtapa(status: EtapaOs): EtapaOs | null {
  return ETAPAS_OS[ETAPAS_OS.indexOf(status) + 1] ?? null;
}
export function comAtraso(os: OrdemServico, hoje: string): OrdemServicoComAtraso {
  const dias = os.status === "entregue" ? 0 : Math.max(0, diasEntre(os.prazoPrometido, hoje));
  return {
    ...os,
    atrasada: dias > 0,
    diasAtraso: dias,
    etapa: situacaoDaEtapa(os, hoje, os.prazoLaboratorioDias ?? 7),
  };
}

/** Categoria que indica lente com adição (progressiva, bifocal, ocupacional). */
export const ehMultifocal = (categoria: string | null | undefined) =>
  !!categoria && /multifocal|progressiv|bifocal|ocupacional/i.test(categoria);

/** O que a OS precisa saber da receita, sem ler os valores: existe, tem adição, tem altura nos dois olhos. */
export interface InfoReceitaOs {
  existe: boolean;
  /** Falso para receita lida pela foto que o optometrista ainda não conferiu: não vale para OS. */
  conferida: boolean;
  temAdicao: boolean;
  temAlturaNosDoisOlhos: boolean;
  temDnpNosDoisOlhos: boolean;
}

// ---------- Régua de recompra ----------

export type MotivoRecompra = "receita_vencida" | "receita_vencendo" | "sem_compra_recente";
/** Só o necessário para lembrar o cliente: nenhum valor da receita sai daqui. */
export interface LembreteRecompra {
  pessoaId: string;
  lojaId: string;
  dataVencimento: string;
  motivo: MotivoRecompra;
}
export interface VencimentoReceita {
  pessoaId: string;
  lojaId: string;
  validade: string;
}
export function reguaRecompra(p: {
  hoje: string;
  mesesSemCompra: number;
  diasAntecedencia: number;
  lojaId?: string;
  vendas: Pick<Venda, "pessoaId" | "lojaId" | "criadaEm" | "status">[];
  vencimentos: VencimentoReceita[];
}): LembreteRecompra[] {
  const lembretes: LembreteRecompra[] = [];
  // Vale a receita mais recente da pessoa: uma receita nova cancela o lembrete da antiga.
  const receitas = new Map<string, VencimentoReceita>();
  for (const v of p.vencimentos) {
    const atual = receitas.get(v.pessoaId);
    if (!atual || v.validade > atual.validade) receitas.set(v.pessoaId, v);
  }
  const limite = somarDias(p.hoje, p.diasAntecedencia);
  for (const r of receitas.values()) {
    if (r.validade > limite) continue;
    lembretes.push({
      pessoaId: r.pessoaId,
      lojaId: r.lojaId,
      dataVencimento: r.validade,
      motivo: r.validade < p.hoje ? "receita_vencida" : "receita_vencendo",
    });
  }
  const ultimas = new Map<string, { lojaId: string; data: string }>();
  for (const v of p.vendas) {
    if (v.status === "cancelada" || v.status === "devolvida") continue;
    const data = hojeCuiaba(new Date(v.criadaEm));
    const atual = ultimas.get(v.pessoaId);
    if (!atual || data > atual.data) ultimas.set(v.pessoaId, { lojaId: v.lojaId, data });
  }
  for (const [pessoaId, u] of ultimas) {
    const vence = somarMeses(u.data, p.mesesSemCompra);
    if (vence > p.hoje) continue;
    lembretes.push({ pessoaId, lojaId: u.lojaId, dataVencimento: vence, motivo: "sem_compra_recente" });
  }
  return lembretes
    .filter((l) => !p.lojaId || l.lojaId === p.lojaId)
    .sort((a, b) => a.dataVencimento.localeCompare(b.dataVencimento) || a.pessoaId.localeCompare(b.pessoaId));
}

// ---------- Serviço ----------

const hash = (d: unknown) => createHash("sha256").update(JSON.stringify(d)).digest("hex");

async function proximoNumero(tx: TransacaoRegistros, empresa: string, prefixo: string, ano: string) {
  const id = `${empresa}:${prefixo}:${ano}`;
  const atual = (await tx.obter<{ valor: number }>("sequencia", id))?.valor ?? 0;
  await tx.salvar("sequencia", id, empresa, { valor: atual + 1 });
  return `${prefixo}-${ano}-${String(atual + 1).padStart(6, "0")}`;
}

/**
 * Regras da ótica sobre o repositório do módulo (memória ou schema `otica`).
 * Cada operação roda numa transação serializada por tenant: saldo e idempotência não disputam corrida.
 */
export class ServicoOtica {
  readonly repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  hoje(): string {
    return hojeCuiaba(this.agora());
  }

  // Lojas
  listarLojas(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Loja>("loja", empresa)).sort((a, b) => a.codigo.localeCompare(b.codigo)),
    );
  }
  salvarLoja(tenant: string, empresa: string, autor: string, dados: z.input<typeof lojaEntrada>) {
    const d = lojaEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const lojas = await tx.listar<Loja>("loja", empresa);
      if (d.id && !lojas.some((l) => l.id === d.id)) throw new ErroOtica("Loja não encontrada.");
      if (lojas.some((l) => l.codigo.toUpperCase() === d.codigo.toUpperCase() && l.id !== d.id))
        throw new ErroOtica("Já existe uma loja com este código.");
      const loja: Loja = {
        ...d,
        id: d.id ?? randomUUID(),
        empresaId: empresa,
        autor,
        atualizadaEm: this.agora().toISOString(),
      };
      await tx.salvar("loja", loja.id, empresa, loja);
      return loja;
    });
  }

  // Catálogo
  listarProdutos(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Produto>("produto", empresa)).sort((a, b) => a.codigo.localeCompare(b.codigo)),
    );
  }
  salvarProduto(tenant: string, empresa: string, autor: string, dados: z.input<typeof produtoEntrada>) {
    const d = produtoEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const produtos = await tx.listar<Produto>("produto", empresa);
      if (d.id && !produtos.some((p) => p.id === d.id)) throw new ErroOtica("Produto não encontrado.");
      if (produtos.some((p) => p.codigo.toUpperCase() === d.codigo.toUpperCase() && p.id !== d.id))
        throw new ErroOtica("Já existe um produto com este código.");
      const produto: Produto = {
        ...d,
        id: d.id ?? randomUUID(),
        empresaId: empresa,
        autor,
        atualizadoEm: this.agora().toISOString(),
      };
      await tx.salvar("produto", produto.id, empresa, produto);
      return produto;
    });
  }

  /** Única porta de alteração de saldo: confere loja/produto, impede saldo negativo e registra o movimento. */
  private async aplicarMovimento(
    tx: TransacaoRegistros,
    empresa: string,
    autor: string,
    m: { lojaId: string; produtoId: string; tipo: TipoMovimento; quantidade: number; referencia: string },
  ): Promise<Movimento> {
    if (!Number.isInteger(m.quantidade) || m.quantidade === 0) throw new ErroOtica("Quantidade inválida.");
    const loja = await tx.obter<Loja>("loja", m.lojaId);
    if (!loja || loja.empresaId !== empresa) throw new ErroOtica("Loja não encontrada.");
    if (!loja.ativa && m.quantidade > 0 && m.tipo !== "devolucao") throw new ErroOtica("Loja inativa.");
    const produto = await tx.obter<Produto>("produto", m.produtoId);
    if (!produto || produto.empresaId !== empresa) throw new ErroOtica("Produto não encontrado.");
    const idSaldo = `${m.lojaId}:${m.produtoId}`;
    const atual = (await tx.obter<Saldo>("saldo", idSaldo))?.quantidade ?? 0;
    const novo = atual + m.quantidade;
    if (novo < 0)
      throw new ErroOtica(
        `Saldo insuficiente de ${produto.codigo} em ${loja.nome}: disponível ${atual}, necessário ${-m.quantidade}.`,
      );
    await tx.salvar("saldo", idSaldo, empresa, { lojaId: m.lojaId, produtoId: m.produtoId, quantidade: novo });
    const movimento: Movimento = {
      id: randomUUID(),
      empresaId: empresa,
      ...m,
      saldoApos: novo,
      autor,
      em: this.agora().toISOString(),
    };
    await tx.salvar("movimento", movimento.id, empresa, movimento);
    return movimento;
  }

  movimentar(tenant: string, empresa: string, autor: string, dados: z.input<typeof movimentoEntrada>) {
    const d = movimentoEntrada.parse(dados);
    return this.repo.transacao(tenant, (tx) => this.aplicarMovimento(tx, empresa, autor, d));
  }
  transferir(tenant: string, empresa: string, autor: string, dados: z.input<typeof transferenciaEntrada>) {
    const d = transferenciaEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const ref = `${d.referencia} (transferência)`;
      const saida = await this.aplicarMovimento(tx, empresa, autor, {
        lojaId: d.origemId,
        produtoId: d.produtoId,
        tipo: "transferencia",
        quantidade: -d.quantidade,
        referencia: ref,
      });
      const entrada = await this.aplicarMovimento(tx, empresa, autor, {
        lojaId: d.destinoId,
        produtoId: d.produtoId,
        tipo: "transferencia",
        quantidade: d.quantidade,
        referencia: ref,
      });
      return { saida, entrada };
    });
  }

  /** Saldo de todos os produtos por loja (produto sem movimento aparece com zero). */
  saldos(tenant: string, empresa: string, lojaId?: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const lojas = (await tx.listar<Loja>("loja", empresa)).filter((l) => !lojaId || l.id === lojaId);
      const produtos = await tx.listar<Produto>("produto", empresa);
      const saldos = new Map(
        (await tx.listar<Saldo>("saldo", empresa)).map((s) => [`${s.lojaId}:${s.produtoId}`, s.quantidade]),
      );
      return lojas
        .sort((a, b) => a.codigo.localeCompare(b.codigo))
        .map((l) => ({
          lojaId: l.id,
          itens: produtos
            .filter((p) => p.ativo || (saldos.get(`${l.id}:${p.id}`) ?? 0) > 0)
            .sort((a, b) => a.codigo.localeCompare(b.codigo))
            .map((p) => ({
              produtoId: p.id,
              codigo: p.codigo,
              descricao: p.descricao,
              marca: p.marca,
              tipo: p.tipo,
              quantidade: saldos.get(`${l.id}:${p.id}`) ?? 0,
            })),
        }));
    });
  }
  movimentos(tenant: string, empresa: string, filtro: { lojaId?: string; limite?: number } = {}) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Movimento>("movimento", empresa))
        .filter((m) => !filtro.lojaId || m.lojaId === filtro.lojaId)
        .sort((a, b) => b.em.localeCompare(a.em))
        .slice(0, filtro.limite ?? 100),
    );
  }

  // Vendas
  /**
   * Registra a venda e baixa o estoque na mesma transação. A chave torna a operação idempotente:
   * repetir a mesma venda devolve a original sem nova baixa; repetir a chave com outro conteúdo é recusado.
   */
  registrarVenda(
    tenant: string,
    empresa: string,
    autor: string,
    dados: z.input<typeof vendaEntrada>,
  ): Promise<{ venda: Venda; nova: boolean }> {
    const d = vendaEntrada.parse(dados);
    const hashEntrada = hash(d);
    return this.repo.transacao(tenant, async (tx) => {
      const idChave = `${empresa}:venda:${d.chave}`;
      const existente = await tx.obter<{ id: string }>("idempotencia", idChave);
      if (existente) {
        const venda = await tx.obter<Venda>("venda", existente.id);
        if (!venda || venda.hashEntrada !== hashEntrada) throw new ErroOtica("Chave já utilizada com outra venda.");
        return { venda, nova: false };
      }
      const loja = await tx.obter<Loja>("loja", d.lojaId);
      if (!loja || loja.empresaId !== empresa || !loja.ativa) throw new ErroOtica("Loja não encontrada ou inativa.");
      const id = randomUUID();
      const itens: ItemVenda[] = [];
      for (const item of d.itens) {
        const p = await tx.obter<Produto>("produto", item.produtoId);
        if (!p || p.empresaId !== empresa || !p.ativo) throw new ErroOtica("Produto não encontrado ou inativo.");
        itens.push({
          produtoId: p.id,
          codigo: p.codigo,
          descricao: p.descricao,
          tipo: p.tipo,
          categoria: p.categoria ?? null,
          quantidade: item.quantidade,
          precoUnitarioCentavos: p.precoVendaCentavos,
        });
        await this.aplicarMovimento(tx, empresa, autor, {
          lojaId: d.lojaId,
          produtoId: p.id,
          tipo: "venda",
          quantidade: -item.quantidade,
          referencia: `venda:${id}`,
        });
      }
      const subtotal = itens.reduce((s, i) => s + i.quantidade * i.precoUnitarioCentavos, 0);
      if (d.descontoCentavos > subtotal) throw new ErroOtica("Desconto maior que o valor da venda.");
      const agora = this.agora();
      const venda: Venda = {
        id,
        empresaId: empresa,
        numero: await proximoNumero(tx, empresa, "V", hojeCuiaba(agora).slice(0, 4)),
        chave: d.chave,
        hashEntrada,
        lojaId: d.lojaId,
        pessoaId: d.pessoaId,
        itens,
        subtotalCentavos: subtotal,
        descontoCentavos: d.descontoCentavos,
        totalCentavos: subtotal - d.descontoCentavos,
        formaPagamento: d.formaPagamento,
        parcelas: d.parcelas,
        status: "aberta",
        criadaEm: agora.toISOString(),
        pagaEm: null,
        historico: [{ acao: "venda_registrada", autor, em: agora.toISOString() }],
      };
      await tx.salvar("venda", id, empresa, venda);
      await tx.salvar("idempotencia", idChave, empresa, { id });
      return { venda, nova: true };
    });
  }

  private async obterVenda(tx: TransacaoRegistros, empresa: string, id: string) {
    const venda = await tx.obter<Venda>("venda", id);
    if (!venda || venda.empresaId !== empresa) throw new ErroOtica("Venda não encontrada.");
    return venda;
  }

  /** Confirma o pagamento. Repetir sobre venda já paga não muda nada. */
  pagar(tenant: string, empresa: string, autor: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const venda = await this.obterVenda(tx, empresa, id);
      if (venda.status === "paga") return { venda, mudou: false };
      if (venda.status !== "aberta") throw new ErroOtica("Só venda aberta pode ser paga.");
      const em = this.agora().toISOString();
      venda.status = "paga";
      venda.pagaEm = em;
      venda.historico.push({ acao: "pagamento_confirmado", autor, em });
      await tx.salvar("venda", id, empresa, venda);
      return { venda, mudou: true };
    });
  }

  /**
   * Cancelamento (venda aberta) e devolução (venda paga) devolvem os itens ao estoque da loja.
   * O estorno acontece uma vez: o status impede reverter de novo.
   */
  estornar(tenant: string, empresa: string, autor: string, id: string, acao: "cancelar" | "devolver", motivo: string) {
    const m = z.string().trim().min(5).max(500).parse(motivo);
    const alvo: StatusVenda = acao === "cancelar" ? "cancelada" : "devolvida";
    const exigido: StatusVenda = acao === "cancelar" ? "aberta" : "paga";
    return this.repo.transacao(tenant, async (tx) => {
      const venda = await this.obterVenda(tx, empresa, id);
      if (venda.status === alvo) return { venda, mudou: false };
      if (venda.status !== exigido)
        throw new ErroOtica(
          acao === "cancelar" ? "Só venda aberta pode ser cancelada." : "Só venda paga pode ser devolvida.",
        );
      for (const item of venda.itens)
        await this.aplicarMovimento(tx, empresa, autor, {
          lojaId: venda.lojaId,
          produtoId: item.produtoId,
          tipo: "devolucao",
          quantidade: item.quantidade,
          referencia: `${acao === "cancelar" ? "cancelamento" : "devolucao"}:${venda.id}`,
        });
      venda.status = alvo;
      venda.historico.push({
        acao: acao === "cancelar" ? "venda_cancelada" : "venda_devolvida",
        autor,
        em: this.agora().toISOString(),
        motivo: m,
      });
      await tx.salvar("venda", id, empresa, venda);
      return { venda, mudou: true };
    });
  }

  listarVendas(tenant: string, empresa: string, lojaId?: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Venda>("venda", empresa))
        .filter((v) => !lojaId || v.lojaId === lojaId)
        .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)),
    );
  }

  // Laboratórios
  listarLaboratorios(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Laboratorio>("laboratorio", empresa)).sort((a, b) => a.nome.localeCompare(b.nome)),
    );
  }
  salvarLaboratorio(tenant: string, empresa: string, autor: string, dados: z.input<typeof laboratorioEntrada>) {
    const d = laboratorioEntrada.parse(dados);
    return this.repo.transacao(tenant, async (tx) => {
      const labs = await tx.listar<Laboratorio>("laboratorio", empresa);
      if (d.id && !labs.some((l) => l.id === d.id)) throw new ErroOtica("Laboratório não encontrado.");
      if (labs.some((l) => l.nome.toLowerCase() === d.nome.toLowerCase() && l.id !== d.id))
        throw new ErroOtica("Já existe um laboratório com este nome.");
      const lab: Laboratorio = {
        ...d,
        id: d.id ?? randomUUID(),
        empresaId: empresa,
        autor,
        atualizadoEm: this.agora().toISOString(),
      };
      await tx.salvar("laboratorio", lab.id, empresa, lab);
      return lab;
    });
  }

  // Ordens de serviço
  /** Tipo de lente da venda (pela categoria das lentes) e prazo sugerido pelo laboratório. */
  async sugerirPrazo(tenant: string, empresa: string, vendaId: string, laboratorioId: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const venda = await this.obterVenda(tx, empresa, vendaId);
      const lab = await tx.obter<Laboratorio>("laboratorio", laboratorioId);
      if (!lab || lab.empresaId !== empresa || !lab.ativo)
        throw new ErroOtica("Laboratório não encontrado ou inativo.");
      const tipo = await this.tipoDaVenda(tx, venda);
      return {
        tipoLente: tipo,
        laboratorio: lab.nome,
        aceitaOma: lab.aceitaOma,
        ...prazoSugerido(this.hoje(), lab, tipo),
      };
    });
  }
  private async tipoDaVenda(tx: TransacaoRegistros, venda: Venda): Promise<TipoLente> {
    for (const i of venda.itens.filter((x) => x.tipo === "lente")) {
      const categoria = i.categoria ?? (await tx.obter<Produto>("produto", i.produtoId))?.categoria;
      if (ehMultifocal(categoria)) return "multifocal";
    }
    return "monofocal";
  }

  async abrirOs(
    tenant: string,
    empresa: string,
    autor: string,
    dados: z.input<typeof osEntrada>,
    receitaInfo?: (receitaId: string, pessoaId: string) => Promise<InfoReceitaOs>,
    remontagem?: OrdemServico["remontagem"],
  ): Promise<{ os: OrdemServico; nova: boolean }> {
    const d = osEntrada.parse(dados);
    const hashEntrada = hash(remontagem ? { ...d, remontagem } : d);
    // A receita é conferida fora da transação do registro: são tabelas e conexões diferentes.
    const { venda: vendaPrevia, tipo } = await this.repo.transacao(tenant, async (tx) => {
      const venda = await this.obterVenda(tx, empresa, d.vendaId);
      return { venda, tipo: await this.tipoDaVenda(tx, venda) };
    });
    let info: InfoReceitaOs | null = null;
    if (d.receitaId) {
      info = (await receitaInfo?.(d.receitaId, vendaPrevia.pessoaId)) ?? null;
      if (!info?.existe) throw new ErroOtica("Receita não encontrada para o cliente desta venda.");
      if (!info.conferida)
        throw new ErroOtica("Receita lida pela foto aguarda a conferência do optometrista antes de valer.");
    }
    const multifocal = tipo === "multifocal" || !!info?.temAdicao;
    if (multifocal) {
      const faltam: string[] = [];
      if (!d.receitaId) faltam.push("vincular a receita");
      else {
        if (!info?.temAdicao) faltam.push("adição na receita");
        if (!info?.temAlturaNosDoisOlhos) faltam.push("altura de montagem nos dois olhos");
        if (!info?.temDnpNosDoisOlhos) faltam.push("DNP de cada olho");
      }
      if (faltam.length) throw new ErroOtica(`Lente multifocal: antes de enviar, falta ${faltam.join(", ")}.`);
    }
    return this.repo.transacao(tenant, async (tx) => {
      const idChave = `${empresa}:os:${d.chave}`;
      const existente = await tx.obter<{ id: string }>("idempotencia", idChave);
      if (existente) {
        const os = await tx.obter<OrdemServico>("os", existente.id);
        if (!os || os.hashEntrada !== hashEntrada) throw new ErroOtica("Chave já utilizada com outra OS.");
        return { os, nova: false };
      }
      let lab: Laboratorio | null = null;
      if (d.laboratorioId) {
        lab = await tx.obter<Laboratorio>("laboratorio", d.laboratorioId);
        if (!lab || lab.empresaId !== empresa || !lab.ativo)
          throw new ErroOtica("Laboratório não encontrado ou inativo.");
      }
      const tipoLente: TipoLente = multifocal ? "multifocal" : "monofocal";
      const prazo = d.prazoPrometido ?? (lab ? prazoSugerido(this.hoje(), lab, tipoLente).data : null);
      if (!prazo) throw new ErroOtica("Informe o prazo prometido.");
      if (prazo < this.hoje()) throw new ErroOtica("O prazo prometido não pode estar no passado.");
      const venda = await this.obterVenda(tx, empresa, d.vendaId);
      if (venda.status === "cancelada" || venda.status === "devolvida")
        throw new ErroOtica("Venda cancelada ou devolvida não gera OS.");
      const lentes = venda.itens
        .filter((i) => i.tipo === "lente")
        .map((i) => ({ produtoId: i.produtoId, codigo: i.codigo, descricao: i.descricao, quantidade: i.quantidade }));
      if (!lentes.length) throw new ErroOtica("A venda não tem lentes para enviar ao laboratório.");
      const agora = this.agora();
      const os: OrdemServico = {
        id: randomUUID(),
        empresaId: empresa,
        protocolo: await proximoNumero(tx, empresa, "OS", hojeCuiaba(agora).slice(0, 4)),
        chave: d.chave,
        hashEntrada,
        vendaId: venda.id,
        lojaId: venda.lojaId,
        pessoaId: venda.pessoaId,
        laboratorio: lab?.nome ?? d.laboratorio ?? "",
        laboratorioId: lab?.id ?? null,
        prazoLaboratorioDias: lab
          ? tipoLente === "multifocal"
            ? lab.prazoMultifocalDias
            : lab.prazoMonofocalDias
          : null,
        tipoLente,
        remontagem: remontagem ?? null,
        remontagens: [],
        aviso: null,
        lentes,
        medidas: d.medidas,
        receitaId: d.receitaId ?? null,
        observacao: d.observacao ?? null,
        prazoPrometido: prazo,
        status: "aberta",
        criadaEm: agora.toISOString(),
        historico: [
          {
            acao: "aberta",
            autor,
            em: agora.toISOString(),
            ...(remontagem ? { motivo: `remontagem de ${remontagem.protocoloOrigem}` } : {}),
          },
        ],
      };
      await tx.salvar("os", os.id, empresa, os);
      await tx.salvar("os_protocolo", os.protocolo, empresa, { id: os.id });
      await tx.salvar("idempotencia", idChave, empresa, { id: os.id });
      return { os, nova: true };
    });
  }

  /**
   * Remontagem: abre uma OS nova ligada à original, com motivo estruturado (medida, laboratório, adaptação...).
   * Só depois que as lentes voltaram do laboratório. A original guarda o protocolo da nova.
   */
  async remontar(
    tenant: string,
    empresa: string,
    autor: string,
    dados: z.input<typeof remontagemEntrada>,
    receitaInfo?: (receitaId: string, pessoaId: string) => Promise<InfoReceitaOs>,
  ) {
    const d = remontagemEntrada.parse(dados);
    const original = await this.repo.transacao(tenant, async (tx) => {
      const os = await tx.obter<OrdemServico>("os", d.id);
      if (!os || os.empresaId !== empresa) throw new ErroOtica("OS não encontrada.");
      if (os.status === "aberta" || os.status === "enviada_laboratorio")
        throw new ErroOtica("A remontagem só vale depois que as lentes voltaram do laboratório.");
      return os;
    });
    const r = await this.abrirOs(
      tenant,
      empresa,
      autor,
      {
        chave: d.chave,
        vendaId: original.vendaId,
        laboratorioId: original.laboratorioId ?? undefined,
        laboratorio: original.laboratorioId ? undefined : original.laboratorio,
        prazoPrometido: d.prazoPrometido ?? (original.laboratorioId ? undefined : somarDias(this.hoje(), 10)),
        receitaId: original.receitaId ?? undefined,
        medidas: original.medidas,
        observacao: `Remontagem de ${original.protocolo}: ${d.detalhe}`.slice(0, 500),
      },
      receitaInfo,
      { osOrigemId: original.id, protocoloOrigem: original.protocolo, motivo: d.motivo, detalhe: d.detalhe },
    );
    if (r.nova)
      await this.repo.transacao(tenant, async (tx) => {
        const os = await tx.obter<OrdemServico>("os", original.id);
        if (!os) return;
        os.remontagens = [...(os.remontagens ?? []), r.os.protocolo];
        os.historico.push({
          acao: "remontagem",
          autor,
          em: this.agora().toISOString(),
          motivo: `${d.motivo}: ${r.os.protocolo}`,
        });
        await tx.salvar("os", os.id, empresa, os);
      });
    return r;
  }

  /** Guarda só o resultado do aviso ao cliente (enviado ou o motivo de não ter ido). */
  registrarAviso(tenant: string, empresa: string, id: string, aviso: { enviado: boolean; motivo: string }) {
    return this.repo.transacao(tenant, async (tx) => {
      const os = await tx.obter<OrdemServico>("os", id);
      if (!os || os.empresaId !== empresa) return;
      const em = this.agora().toISOString();
      os.aviso = { em, ...aviso };
      os.historico.push({
        acao: aviso.enviado ? "aviso_enviado" : "aviso_pendente",
        autor: "sistema",
        em,
        motivo: aviso.motivo,
      });
      await tx.salvar("os", id, empresa, os);
    });
  }
  obterOs(tenant: string, empresa: string, id: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const os = await tx.obter<OrdemServico>("os", id);
      if (!os || os.empresaId !== empresa) throw new ErroOtica("OS não encontrada.");
      return os;
    });
  }
  /** Todos os movimentos (para previsão e métricas). */
  todosMovimentos(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<Movimento>("movimento", empresa));
  }
  /** Saldos crus por loja e produto. */
  saldosCrus(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<Saldo>("saldo", empresa));
  }

  /** A OS só avança uma etapa por vez, na ordem; repetir a etapa atual não muda nada. */
  avancarOs(tenant: string, empresa: string, autor: string, id: string, para: EtapaOs) {
    return this.repo.transacao(tenant, async (tx) => {
      const os = await tx.obter<OrdemServico>("os", id);
      if (!os || os.empresaId !== empresa) throw new ErroOtica("OS não encontrada.");
      if (os.status === para) return { os: comAtraso(os, this.hoje()), mudou: false };
      const proxima = proximaEtapa(os.status);
      if (proxima !== para)
        throw new ErroOtica(
          proxima
            ? `A OS está em "${os.status}" e só pode avançar para "${proxima}".`
            : "A OS já foi entregue e não avança mais.",
        );
      os.status = para;
      os.historico.push({ acao: para, autor, em: this.agora().toISOString() });
      await tx.salvar("os", id, empresa, os);
      return { os: comAtraso(os, this.hoje()), mudou: true };
    });
  }

  listarOs(tenant: string, empresa: string, lojaId?: string) {
    const hoje = this.hoje();
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<OrdemServico>("os", empresa))
        .filter((o) => !lojaId || o.lojaId === lojaId)
        .map((o) => comAtraso(o, hoje))
        .sort(
          (a, b) =>
            Number(b.atrasada) - Number(a.atrasada) ||
            a.prazoPrometido.localeCompare(b.prazoPrometido) ||
            a.protocolo.localeCompare(b.protocolo),
        ),
    );
  }

  /** Andamento público de uma OS pelo protocolo — sem cliente, medidas, observação ou receita. */
  statusPorProtocolo(tenant: string, empresa: string, protocolo: string) {
    const hoje = this.hoje();
    return this.repo.transacao(tenant, async (tx) => {
      const ref = await tx.obter<{ id: string }>("os_protocolo", protocolo);
      const os = ref ? await tx.obter<OrdemServico>("os", ref.id) : null;
      if (!os || os.empresaId !== empresa) return null;
      const loja = await tx.obter<Loja>("loja", os.lojaId);
      const c = comAtraso(os, hoje);
      return {
        protocolo: c.protocolo,
        loja: loja?.nome ?? null,
        laboratorio: c.laboratorio,
        status: c.status,
        prazoPrometido: c.prazoPrometido,
        atrasada: c.atrasada,
        diasAtraso: c.diasAtraso,
      };
    });
  }

  /** Vendas no formato mínimo usado pela régua de recompra. */
  vendasParaRecompra(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Venda>("venda", empresa)).map((v) => ({
        pessoaId: v.pessoaId,
        lojaId: v.lojaId,
        criadaEm: v.criadaEm,
        status: v.status,
      })),
    );
  }
}
