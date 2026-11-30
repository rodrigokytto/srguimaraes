/**
 * Estoque geral do ERP gravado por empresa: produtos, locais (depósito ou loja), movimentos, saldo por local,
 * custo médio ponderado e curva ABC por valor consumido ou por giro.
 *
 * - Saída que deixaria saldo negativo é bloqueada (salvo se o produto permitir).
 * - Entrada recalcula o custo médio do produto: (saldo × custo atual + quantidade × custo da entrada) ÷ saldo novo.
 * - Todo movimento entra na trilha de auditoria e gera o evento `erp.estoque.movimentado` no outbox.
 * - Compras (recebimento) e PDV (venda) movimentam pela mesma função, dentro da transação deles.
 * Substitui as listas fixas de itens com "curva ABC" escrita à mão e o especialista de estoque em JSON fixo da ótica.
 */
import { randomUUID } from "node:crypto";
import { listarPorVinculo, type TransacaoRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { EVENTOS_ERP, type ServicoEventosErp } from "./erp-eventos.ts";
import { centavos, criarRotaErp, type DepsBaseErp, ErroOperacaoErp, PERMISSOES_OPERACAO } from "./erp-operacao-base.ts";
import type { ServicoTrilhaErp } from "./erp-trilha.ts";

const T = {
  produto: "erp_estoque_produto",
  local: "erp_estoque_local",
  saldo: "erp_estoque_saldo",
  movimento: "erp_estoque_movimento",
};

export interface ProdutoEstoque {
  id: string;
  empresaId: string;
  codigo: string;
  descricao: string;
  unidade: string;
  catalogoId: string | null;
  estoqueMinimo: number;
  permitirNegativo: boolean;
  custoMedioCentavos: number;
  /** Último número de movimento do produto: desempata o kardex quando dois movimentos têm o mesmo instante. */
  sequenciaMovimento?: number;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface LocalEstoque {
  id: string;
  nome: string;
  tipo: "deposito" | "loja";
  ativo: boolean;
}

export interface SaldoEstoque {
  produtoId: string;
  localId: string;
  quantidade: number;
}

export type TipoMovimento = "entrada" | "saida" | "ajuste_entrada" | "ajuste_saida";

export interface MovimentoEstoque {
  id: string;
  empresaId: string;
  produtoId: string;
  /** Número sequencial do movimento dentro do produto. */
  sequencia?: number;
  localId: string;
  tipo: TipoMovimento;
  quantidade: number;
  custoUnitarioCentavos: number;
  custoMedioAposCentavos: number;
  saldoLocalApos: number;
  origem: "manual" | "compra" | "pdv" | "transferencia" | "inventario";
  origemId: string | null;
  observacao: string | null;
  em: string;
  autor: string;
}

export interface EntradaMovimento {
  produtoId: string;
  localId: string;
  tipo: TipoMovimento;
  quantidade: number;
  /** Obrigatório em entrada; nas saídas vale o custo médio vigente. */
  custoUnitarioCentavos?: number;
  origem: MovimentoEstoque["origem"];
  origemId?: string | null;
  observacao?: string | null;
}

const qtd = (n: number) => Math.round(n * 1000) / 1000;
const texto = (max: number) => z.string().trim().max(max);

const produtoEntrada = z.object({
  codigo: texto(40).min(1),
  descricao: texto(200).min(2),
  unidade: texto(10).min(1).default("UN"),
  catalogoId: texto(80).optional(),
  estoqueMinimo: z.number().min(0).max(1_000_000).default(0),
  permitirNegativo: z.boolean().default(false),
  ativo: z.boolean().default(true),
});

const movimentoEntrada = z.object({
  produtoId: z.string().min(1).max(80),
  localId: z.string().min(1).max(80),
  tipo: z.enum(["entrada", "saida", "ajuste_entrada", "ajuste_saida"]),
  quantidade: z.number().positive().max(10_000_000),
  custoUnitarioCentavos: centavos.optional(),
  observacao: texto(300).optional(),
});

export interface ItemCurvaAbc {
  produtoId: string;
  codigo: string;
  descricao: string;
  quantidadeSaida: number;
  valorSaidaCentavos: number;
  percentual: number;
  percentualAcumulado: number;
  classe: "A" | "B" | "C";
}

/** Curva ABC: ordena pelo critério, A até 80% acumulado, B até 95%, C o resto (e os itens sem saída no período). */
export function calcularCurvaAbc(
  itens: Array<Omit<ItemCurvaAbc, "percentual" | "percentualAcumulado" | "classe">>,
  criterio: "valor" | "giro",
): ItemCurvaAbc[] {
  const medida = (i: (typeof itens)[number]) => (criterio === "valor" ? i.valorSaidaCentavos : i.quantidadeSaida);
  const total = itens.reduce((s, i) => s + medida(i), 0);
  const ordenados = [...itens].sort((a, b) => medida(b) - medida(a) || a.codigo.localeCompare(b.codigo));
  let acumulado = 0;
  return ordenados.map((i) => {
    const m = medida(i);
    const anterior = acumulado;
    acumulado += m;
    const pct = total > 0 ? (m / total) * 100 : 0;
    const pctAntes = total > 0 ? (anterior / total) * 100 : 100;
    const classe: ItemCurvaAbc["classe"] = m <= 0 ? "C" : pctAntes < 80 ? "A" : pctAntes < 95 ? "B" : "C";
    return {
      ...i,
      percentual: Math.round(pct * 100) / 100,
      percentualAcumulado: total > 0 ? Math.round((acumulado / total) * 10000) / 100 : 0,
      classe,
    };
  });
}

export class ServicoEstoqueErp {
  private d: DepsBaseErp;
  private agora: () => Date;
  private trilha: ServicoTrilhaErp;
  private eventos: ServicoEventosErp | null;
  constructor(d: DepsBaseErp, trilha: ServicoTrilhaErp, eventos: ServicoEventosErp | null) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
    this.trilha = trilha;
    this.eventos = eventos;
  }

  async salvarProduto(tenant: string, empresa: string, autor: string, corpo: unknown, id?: string) {
    const d = produtoEntrada.parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const todos = await tx.listar<ProdutoEstoque>(T.produto, empresa);
      if (todos.some((p) => p.codigo === d.codigo && p.id !== id))
        throw new ErroOperacaoErp("Já existe produto com este código.", 409);
      const atual = id ? await tx.obter<ProdutoEstoque>(T.produto, `${empresa}:${id}`, empresa) : null;
      if (id && !atual) throw new ErroOperacaoErp("Produto não encontrado.", 404);
      const agora = this.agora().toISOString();
      const p: ProdutoEstoque = {
        id: atual?.id ?? `prd-${randomUUID()}`,
        empresaId: empresa,
        codigo: d.codigo,
        descricao: d.descricao,
        unidade: d.unidade,
        catalogoId: d.catalogoId ?? null,
        estoqueMinimo: d.estoqueMinimo,
        permitirNegativo: d.permitirNegativo,
        ativo: d.ativo,
        custoMedioCentavos: atual?.custoMedioCentavos ?? 0,
        ...(atual?.sequenciaMovimento ? { sequenciaMovimento: atual.sequenciaMovimento } : {}),
        criadoEm: atual?.criadoEm ?? agora,
        atualizadoEm: agora,
      };
      await tx.salvar(T.produto, `${empresa}:${p.id}`, empresa, p);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "ESTOQUE",
        acao: atual ? "PRODUTO_ALTERADO" : "PRODUTO_CRIADO",
        entidade: "produto",
        entidadeId: p.id,
        resumo: { codigo: p.codigo, estoqueMinimo: p.estoqueMinimo },
      });
      return p;
    });
  }

  async salvarLocal(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = z
      .object({ nome: texto(120).min(2), tipo: z.enum(["deposito", "loja"]).default("deposito") })
      .parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const l: LocalEstoque = { id: `loc-${randomUUID()}`, nome: d.nome, tipo: d.tipo, ativo: true };
      await tx.salvar(T.local, `${empresa}:${l.id}`, empresa, l);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "ESTOQUE",
        acao: "LOCAL_CRIADO",
        entidade: "local",
        entidadeId: l.id,
        resumo: { tipo: l.tipo },
      });
      return l;
    });
  }

  async locais(tenant: string, empresa: string) {
    return this.d.repositorio.transacao(tenant, (tx) => tx.listar<LocalEstoque>(T.local, empresa));
  }

  async produtos(tenant: string, empresa: string) {
    const { produtos, saldos } = await this.d.repositorio.transacao(tenant, async (tx) => ({
      produtos: await tx.listar<ProdutoEstoque>(T.produto, empresa),
      saldos: await tx.listar<SaldoEstoque>(T.saldo, empresa),
    }));
    return produtos
      .map((p) => {
        const meus = saldos.filter((s) => s.produtoId === p.id);
        const total = qtd(meus.reduce((s, x) => s + x.quantidade, 0));
        return {
          ...p,
          saldoTotal: total,
          saldosPorLocal: meus.map((s) => ({ localId: s.localId, quantidade: s.quantidade })),
          valorEstoqueCentavos: Math.round(total * p.custoMedioCentavos),
          abaixoDoMinimo: p.estoqueMinimo > 0 && total <= p.estoqueMinimo,
        };
      })
      .sort((a, b) => a.codigo.localeCompare(b.codigo));
  }

  /**
   * Movimenta dentro da transação de quem chama (compra, PDV ou rota manual). Devolve o movimento e o id do
   * evento gravado, para encaminhar ao barramento depois do commit.
   */
  async movimentarNaTransacao(tx: TransacaoRegistros, empresa: string, autor: string, e: EntradaMovimento) {
    const produto = await tx.obter<ProdutoEstoque>(T.produto, `${empresa}:${e.produtoId}`, empresa);
    if (!produto) throw new ErroOperacaoErp("Produto não encontrado no estoque.", 404);
    if (!produto.ativo) throw new ErroOperacaoErp("Produto inativo não movimenta.", 409);
    const local = await tx.obter<LocalEstoque>(T.local, `${empresa}:${e.localId}`, empresa);
    if (!local) throw new ErroOperacaoErp("Local de estoque não encontrado.", 404);
    const entra = e.tipo === "entrada" || e.tipo === "ajuste_entrada";
    if (e.tipo === "entrada" && e.custoUnitarioCentavos === undefined)
      throw new ErroOperacaoErp("Informe o custo unitário da entrada.");
    const idSaldo = `${empresa}:${e.produtoId}:${e.localId}`;
    const saldoLocal = (await tx.obter<SaldoEstoque>(T.saldo, idSaldo, empresa)) ?? {
      produtoId: e.produtoId,
      localId: e.localId,
      quantidade: 0,
    };
    // Saldos só deste produto, filtrados no repositório (não carrega o saldo de todos os produtos da empresa).
    const todosSaldos = await listarPorVinculo<SaldoEstoque>(tx, T.saldo, empresa, {
      vinculo: { campo: "produtoId", valor: e.produtoId },
      campoOrdem: "localId",
    });
    const saldoProduto = qtd(todosSaldos.reduce((s, x) => s + x.quantidade, 0));
    const novoLocal = qtd(saldoLocal.quantidade + (entra ? e.quantidade : -e.quantidade));
    if (!entra && novoLocal < 0 && !produto.permitirNegativo)
      throw new ErroOperacaoErp(
        `Saldo insuficiente em ${local.nome}: há ${saldoLocal.quantidade} ${produto.unidade}, saída de ${e.quantidade}.`,
        409,
      );
    let custoUnit = produto.custoMedioCentavos;
    if (entra) {
      // Ajuste de entrada sem custo entra pelo custo médio vigente (não distorce o custo).
      custoUnit = e.custoUnitarioCentavos ?? produto.custoMedioCentavos;
      const base = Math.max(saldoProduto, 0);
      const novoTotal = base + e.quantidade;
      produto.custoMedioCentavos =
        novoTotal > 0
          ? Math.round((base * produto.custoMedioCentavos + e.quantidade * custoUnit) / novoTotal)
          : custoUnit;
    }
    saldoLocal.quantidade = novoLocal;
    produto.sequenciaMovimento = (produto.sequenciaMovimento ?? 0) + 1;
    const m: MovimentoEstoque = {
      id: `mov-${randomUUID()}`,
      empresaId: empresa,
      produtoId: e.produtoId,
      sequencia: produto.sequenciaMovimento,
      localId: e.localId,
      tipo: e.tipo,
      quantidade: qtd(e.quantidade),
      custoUnitarioCentavos: custoUnit,
      custoMedioAposCentavos: produto.custoMedioCentavos,
      saldoLocalApos: novoLocal,
      origem: e.origem,
      origemId: e.origemId ?? null,
      observacao: e.observacao ?? null,
      em: this.agora().toISOString(),
      autor,
    };
    produto.atualizadoEm = m.em;
    await tx.salvar(T.saldo, idSaldo, empresa, saldoLocal);
    await tx.salvar(T.produto, `${empresa}:${produto.id}`, empresa, produto);
    await tx.salvar(T.movimento, `${empresa}:${m.em}:${m.id}`, empresa, m);
    await this.trilha.registrarNaTransacao(tx, empresa, autor, {
      modulo: "ESTOQUE",
      acao: `MOVIMENTO_${e.tipo.toUpperCase()}`,
      entidade: "produto",
      entidadeId: produto.id,
      resumo: { quantidade: m.quantidade, localId: m.localId, origem: m.origem, origemId: m.origemId },
    });
    const eventoId = this.eventos
      ? await this.eventos.gravarNaTransacao(tx, empresa, EVENTOS_ERP.estoqueMovimentado, {
          produtoId: produto.id,
          localId: m.localId,
          tipo: m.tipo,
          quantidade: m.quantidade,
          origem: m.origem,
        })
      : null;
    return { movimento: m, eventoId };
  }

  async movimentar(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = movimentoEntrada.parse(corpo);
    const r = await this.d.repositorio.transacao(tenant, (tx) =>
      this.movimentarNaTransacao(tx, empresa, autor, { ...d, origem: "manual" }),
    );
    if (r.eventoId) await this.eventos?.encaminhar(tenant, empresa, [r.eventoId]);
    return r.movimento;
  }

  async transferir(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = z
      .object({
        produtoId: z.string().min(1).max(80),
        deLocalId: z.string().min(1).max(80),
        paraLocalId: z.string().min(1).max(80),
        quantidade: z.number().positive().max(10_000_000),
      })
      .parse(corpo);
    if (d.deLocalId === d.paraLocalId) throw new ErroOperacaoErp("Origem e destino são o mesmo local.");
    const origemId = `trf-${randomUUID()}`;
    const r = await this.d.repositorio.transacao(tenant, async (tx) => {
      const saida = await this.movimentarNaTransacao(tx, empresa, autor, {
        produtoId: d.produtoId,
        localId: d.deLocalId,
        tipo: "ajuste_saida",
        quantidade: d.quantidade,
        origem: "transferencia",
        origemId,
      });
      const entrada = await this.movimentarNaTransacao(tx, empresa, autor, {
        produtoId: d.produtoId,
        localId: d.paraLocalId,
        tipo: "ajuste_entrada",
        quantidade: d.quantidade,
        origem: "transferencia",
        origemId,
      });
      return { saida, entrada };
    });
    const ids = [r.saida.eventoId, r.entrada.eventoId].filter((x): x is string => Boolean(x));
    await this.eventos?.encaminhar(tenant, empresa, ids);
    return { transferenciaId: origemId, saida: r.saida.movimento, entrada: r.entrada.movimento };
  }

  /** Kardex de um produto: só os movimentos dele, filtrados no repositório pelo vínculo `produtoId`. */
  async kardex(tenant: string, empresa: string, produtoId: string) {
    const movs = await this.d.repositorio.transacao(tenant, (tx) =>
      listarPorVinculo<MovimentoEstoque>(tx, T.movimento, empresa, {
        vinculo: { campo: "produtoId", valor: produtoId },
        campoOrdem: "em",
      }),
    );
    return movs.sort((a, b) => a.em.localeCompare(b.em) || (a.sequencia ?? 0) - (b.sequencia ?? 0));
  }

  /**
   * Curva ABC sobre as saídas gravadas no período (valor = quantidade × custo da saída; giro = quantidade). Tipo
   * e período filtram no repositório; a soma por produto é em memória, sobre as saídas da janela.
   */
  async curvaAbc(tenant: string, empresa: string, criterio: "valor" | "giro", dias: number) {
    const desde = new Date(this.agora().getTime() - dias * 86_400_000).toISOString();
    const { produtos, saidas } = await this.d.repositorio.transacao(tenant, async (tx) => ({
      produtos: await tx.listar<ProdutoEstoque>(T.produto, empresa),
      saidas: await listarPorVinculo<MovimentoEstoque>(tx, T.movimento, empresa, {
        vinculo: { campo: "tipo", valor: "saida" },
        campoOrdem: "em",
        de: desde,
      }),
    }));
    const itens = produtos.map((p) => {
      const meus = saidas.filter((m) => m.produtoId === p.id);
      return {
        produtoId: p.id,
        codigo: p.codigo,
        descricao: p.descricao,
        quantidadeSaida: qtd(meus.reduce((s, m) => s + m.quantidade, 0)),
        valorSaidaCentavos: meus.reduce((s, m) => s + Math.round(m.quantidade * m.custoUnitarioCentavos), 0),
      };
    });
    const curva = calcularCurvaAbc(itens, criterio);
    const resumo = (c: "A" | "B" | "C") => {
      const x = curva.filter((i) => i.classe === c);
      return {
        itens: x.length,
        percentual: Math.round(x.reduce((s, i) => s + i.percentual, 0) * 100) / 100,
      };
    };
    return {
      criterio,
      periodoDias: dias,
      desde,
      totalSaidas: saidas.length,
      classes: { A: resumo("A"), B: resumo("B"), C: resumo("C") },
      itens: curva,
    };
  }
}

export async function registrarEstoqueErp(
  app: FastifyInstance,
  deps: DepsBaseErp,
  trilha: ServicoTrilhaErp,
  eventos: ServicoEventosErp | null,
) {
  const servico = new ServicoEstoqueErp(deps, trilha, eventos);
  const rota = criarRotaErp(deps, PERMISSOES_OPERACAO);
  const P = "/api/admin/erp/estoque";
  app.get(
    `${P}/produtos`,
    rota(false, async (c) => ({ ok: true, produtos: await servico.produtos(c.tenant, c.empresa) })),
  );
  app.post(
    `${P}/produtos`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, produto: await servico.salvarProduto(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.put(
    `${P}/produtos/:id`,
    rota(true, async (c, req) => ({
      ok: true,
      produto: await servico.salvarProduto(
        c.tenant,
        c.empresa,
        c.autor,
        req.body,
        String((req.params as { id: string }).id),
      ),
    })),
  );
  app.get(
    `${P}/produtos/:id/kardex`,
    rota(false, async (c, req) => ({
      ok: true,
      movimentos: await servico.kardex(c.tenant, c.empresa, String((req.params as { id: string }).id)),
    })),
  );
  app.get(
    `${P}/locais`,
    rota(false, async (c) => ({ ok: true, locais: await servico.locais(c.tenant, c.empresa) })),
  );
  app.post(
    `${P}/locais`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, local: await servico.salvarLocal(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.post(
    `${P}/movimentos`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, movimento: await servico.movimentar(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.post(
    `${P}/transferencias`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, ...(await servico.transferir(c.tenant, c.empresa, c.autor, req.body)) }),
    ),
  );
  const curva = rota(false, async (c, req) => {
    const q = (req.query ?? {}) as { criterio?: string; dias?: string };
    const criterio = q.criterio === "giro" ? "giro" : "valor";
    const dias = Math.min(Math.max(Number(q.dias) || 90, 1), 730);
    return { ok: true, ...(await servico.curvaAbc(c.tenant, c.empresa, criterio, dias)) };
  });
  app.get(`${P}/curva-abc`, curva);
  /**
   * Caminho antigo do "especialista de estoque" da ótica: agora é cálculo por regra sobre o estoque gravado da
   * empresa da sessão (curva ABC por valor e itens no mínimo), sem texto pronto e sem previsão inventada.
   */
  app.post(
    "/api/otica/ia/especialista-estoque",
    rota(false, async (c) => {
      const [abc, produtos] = await Promise.all([
        servico.curvaAbc(c.tenant, c.empresa, "valor", 90),
        servico.produtos(c.tenant, c.empresa),
      ]);
      return {
        ok: true,
        origem: "regra" as const,
        curvaAbc: abc,
        alertasRessuprimento: produtos
          .filter((p) => p.ativo && p.abaixoDoMinimo)
          .map((p) => ({
            produtoId: p.id,
            codigo: p.codigo,
            descricao: p.descricao,
            saldoAtual: p.saldoTotal,
            estoqueMinimo: p.estoqueMinimo,
            saldosPorLocal: p.saldosPorLocal,
          })),
        observacao: produtos.length
          ? "Calculado do estoque gravado (saídas dos últimos 90 dias e mínimos cadastrados)."
          : "Sem produtos no estoque da empresa.",
      };
    }),
  );
  return servico;
}
