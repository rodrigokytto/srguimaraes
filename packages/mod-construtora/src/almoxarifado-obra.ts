import { randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { z } from "zod";
import type { PedidoCompra } from "./pedidos-compra.ts";
import { normalizarTenantUuid } from "./repositorio-helper.ts";
import type { Obra } from "./tipos.ts";

/**
 * Almoxarifado por obra, gravado por tenant e empresa (RepositorioRegistros, schema "construtora"):
 * - entrada por recebimento físico, ligada ao pedido de compra quando houver;
 * - saída por requisição da obra, com etapa e unidade/pavimento de destino;
 * - transferência entre obras da mesma empresa (sai pelo custo médio da origem);
 * - saldo e kardex por obra e material, com custo médio ponderado móvel.
 * Nada aqui é semeado: sem lançamento, o saldo é vazio.
 */

export const TIPOS_ALMOXARIFADO = {
  saldo: "almox_saldo",
  movimento: "almox_movimento",
  recebimento: "almox_recebimento",
  requisicao: "almox_requisicao",
  transferencia: "almox_transferencia",
  contador: "almox_contador",
} as const;

export class ErroAlmoxarifado extends Error {
  readonly status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.name = "ErroAlmoxarifado";
    this.status = status;
  }
}

const idObra = z.string().trim().min(1).max(80);
const codigoMaterial = z
  .string()
  .trim()
  .min(1)
  .max(60)
  .regex(/^[A-Za-z0-9 ._/-]+$/, "Código do material: letras, números, espaço, ponto, barra ou hífen.");
const quantidade = z.number().positive().max(1_000_000_000);
const centavos = z.number().int().nonnegative().max(10_000_000_000_000);
const texto = (min: number, max: number) => z.string().trim().min(min).max(max);
const dataIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (AAAA-MM-DD).");

export const recebimentoAlmoxEntrada = z
  .object({
    obraId: idObra,
    pedidoCompraId: z.string().trim().min(1).max(80).optional(),
    /** Número ou chave da nota que acompanhou a carga, como informado (não consulta a SEFAZ). */
    notaFiscal: texto(1, 60).optional(),
    responsavel: texto(2, 120),
    data: dataIso.optional(),
    itens: z
      .array(
        z
          .object({
            materialCodigo: codigoMaterial,
            descricao: texto(2, 200).optional(),
            unidade: texto(1, 12).optional(),
            quantidade,
            custoUnitarioCentavos: centavos.optional(),
            lote: texto(1, 60).optional(),
          })
          .strict(),
      )
      .min(1)
      .max(200),
  })
  .strict();

export const requisicaoAlmoxEntrada = z
  .object({
    obraId: idObra,
    etapa: texto(2, 120),
    unidadeObra: texto(1, 60).optional(),
    solicitante: texto(2, 120),
    itens: z
      .array(z.object({ materialCodigo: codigoMaterial, quantidade }).strict())
      .min(1)
      .max(200),
  })
  .strict();

export const transferenciaAlmoxEntrada = z
  .object({
    obraOrigemId: idObra,
    obraDestinoId: idObra,
    responsavel: texto(2, 120),
    motivo: texto(3, 300).optional(),
    itens: z
      .array(z.object({ materialCodigo: codigoMaterial, quantidade }).strict())
      .min(1)
      .max(200),
  })
  .strict();

export const estoqueMinimoAlmoxEntrada = z
  .object({ obraId: idObra, materialCodigo: codigoMaterial, estoqueMinimo: z.number().nonnegative().max(1e9) })
  .strict();

export interface SaldoMaterialObra {
  obraId: string;
  materialCodigo: string;
  descricao: string;
  unidade: string;
  saldo: number;
  /** Custo médio ponderado em centavos (até 4 casas decimais). */
  custoMedioCentavos: number;
  valorTotalCentavos: number;
  estoqueMinimo: number | null;
  sequencia: number;
  atualizadoEm: string;
}

export type TipoMovimentoAlmox =
  | "entrada_recebimento"
  | "saida_requisicao"
  | "transferencia_saida"
  | "transferencia_entrada";

export interface MovimentoAlmoxarifado {
  id: string;
  obraId: string;
  materialCodigo: string;
  descricao: string;
  unidade: string;
  tipo: TipoMovimentoAlmox;
  /** Positivo na entrada, negativo na saída. */
  quantidade: number;
  custoUnitarioCentavos: number;
  custoTotalCentavos: number;
  saldoApos: number;
  custoMedioAposCentavos: number;
  documento: { tipo: "recebimento" | "requisicao" | "transferencia"; id: string; numero: number };
  pedidoCompraId: string | null;
  notaFiscal: string | null;
  etapa: string | null;
  unidadeObra: string | null;
  obraContraparteId: string | null;
  responsavel: string;
  autor: string;
  em: string;
  sequencia: number;
}

export interface ItemRecebimentoAlmox {
  materialCodigo: string;
  descricao: string;
  unidade: string;
  quantidade: number;
  custoUnitarioCentavos: number;
  lote: string | null;
}

export interface RecebimentoAlmox {
  id: string;
  numero: number;
  obraId: string;
  pedidoCompraId: string | null;
  pedidoNumero: string | null;
  notaFiscal: string | null;
  responsavel: string;
  data: string;
  itens: ItemRecebimentoAlmox[];
  autor: string;
  em: string;
}

export interface RequisicaoAlmox {
  id: string;
  numero: number;
  obraId: string;
  etapa: string;
  unidadeObra: string | null;
  solicitante: string;
  itens: { materialCodigo: string; quantidade: number; custoUnitarioCentavos: number; custoTotalCentavos: number }[];
  autor: string;
  em: string;
}

export interface TransferenciaAlmox {
  id: string;
  numero: number;
  obraOrigemId: string;
  obraDestinoId: string;
  responsavel: string;
  motivo: string | null;
  itens: { materialCodigo: string; quantidade: number; custoUnitarioCentavos: number }[];
  autor: string;
  em: string;
}

type Tx = TransacaoRegistros;
const arred4 = (v: number) => Math.round(v * 10_000) / 10_000;
const idSaldo = (obraId: string, material: string) => `${obraId}:${material.toUpperCase()}`;

export class ServicoAlmoxarifadoObra {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }

  private tx<T>(tenant: string, fn: (tx: Tx) => Promise<T>) {
    return this.repo.transacao(normalizarTenantUuid(tenant), fn);
  }

  /** A obra precisa existir e ser da empresa da sessão. */
  async obraDaEmpresa(tx: Tx, empresa: string, obraId: string): Promise<Obra> {
    const o = await tx.obter<Obra>("obra", obraId);
    if (!o || o.empresaId !== empresa) throw new ErroAlmoxarifado("Obra não encontrada.", 404);
    return o;
  }

  private async proximoNumero(tx: Tx, empresa: string, chave: string) {
    const id = `${empresa}:${chave}`;
    const atual = (await tx.obter<{ valor: number }>(TIPOS_ALMOXARIFADO.contador, id, empresa))?.valor ?? 0;
    await tx.salvar(TIPOS_ALMOXARIFADO.contador, id, empresa, { valor: atual + 1 });
    return atual + 1;
  }

  private async saldoDe(tx: Tx, empresa: string, obraId: string, material: string) {
    return tx.obter<SaldoMaterialObra>(TIPOS_ALMOXARIFADO.saldo, idSaldo(obraId, material), empresa);
  }

  private async lancar(
    tx: Tx,
    empresa: string,
    autor: string,
    m: Omit<
      MovimentoAlmoxarifado,
      "id" | "saldoApos" | "custoMedioAposCentavos" | "custoTotalCentavos" | "sequencia" | "em" | "autor"
    > & { estoqueMinimo?: number | null },
  ): Promise<MovimentoAlmoxarifado> {
    const em = this.agora().toISOString();
    const atual = await this.saldoDe(tx, empresa, m.obraId, m.materialCodigo);
    const saldoAntes = atual?.saldo ?? 0;
    const medioAntes = atual?.custoMedioCentavos ?? 0;
    const novoSaldo = arred4(saldoAntes + m.quantidade);
    if (novoSaldo < 0)
      throw new ErroAlmoxarifado(
        `Saldo insuficiente de ${m.materialCodigo} na obra: disponível ${saldoAntes} ${atual?.unidade ?? m.unidade}, solicitado ${-m.quantidade}.`,
        409,
      );
    // Entrada recalcula a média ponderada; saída sai pelo custo médio vigente e não altera a média.
    const novoMedio =
      m.quantidade > 0 && novoSaldo > 0
        ? arred4((saldoAntes * medioAntes + m.quantidade * m.custoUnitarioCentavos) / novoSaldo)
        : medioAntes;
    const sequencia = (atual?.sequencia ?? 0) + 1;
    const saldo: SaldoMaterialObra = {
      obraId: m.obraId,
      materialCodigo: atual?.materialCodigo ?? m.materialCodigo.toUpperCase(),
      descricao: atual?.descricao ?? m.descricao,
      unidade: atual?.unidade ?? m.unidade,
      saldo: novoSaldo,
      custoMedioCentavos: novoMedio,
      valorTotalCentavos: Math.round(novoSaldo * novoMedio),
      estoqueMinimo: atual?.estoqueMinimo ?? null,
      sequencia,
      atualizadoEm: em,
    };
    await tx.salvar(TIPOS_ALMOXARIFADO.saldo, idSaldo(m.obraId, m.materialCodigo), empresa, saldo);
    const { estoqueMinimo: _ignorado, ...dados } = m;
    const movimento: MovimentoAlmoxarifado = {
      ...dados,
      materialCodigo: saldo.materialCodigo,
      descricao: saldo.descricao,
      unidade: saldo.unidade,
      id: randomUUID(),
      custoTotalCentavos: Math.round(m.quantidade * m.custoUnitarioCentavos),
      saldoApos: novoSaldo,
      custoMedioAposCentavos: novoMedio,
      sequencia,
      em,
      autor,
    };
    await tx.salvar(TIPOS_ALMOXARIFADO.movimento, movimento.id, empresa, movimento);
    return movimento;
  }

  /** Entrada física no canteiro. Com pedido, os itens precisam constar nele e herdam descrição e preço. */
  async registrarRecebimento(
    tenant: string,
    empresa: string,
    autor: string,
    dados: z.input<typeof recebimentoAlmoxEntrada>,
  ): Promise<{ recebimento: RecebimentoAlmox; movimentos: MovimentoAlmoxarifado[] }> {
    const d = recebimentoAlmoxEntrada.parse(dados);
    return this.tx(tenant, async (tx) => {
      const obra = await this.obraDaEmpresa(tx, empresa, d.obraId);
      let pedido: PedidoCompra | null = null;
      if (d.pedidoCompraId) {
        const r = await tx.obterRegistro<PedidoCompra>("compras_pedido", d.pedidoCompraId);
        if (!r || r.empresaId !== empresa) throw new ErroAlmoxarifado("Pedido de compra não encontrado.", 404);
        if (r.valor.status === "cancelado") throw new ErroAlmoxarifado("Pedido de compra cancelado.");
        pedido = r.valor;
      }
      const itens: ItemRecebimentoAlmox[] = d.itens.map((i) => {
        const doPedido = pedido?.itens.find((p) => p.sku.toUpperCase() === i.materialCodigo.toUpperCase());
        if (pedido && !doPedido)
          throw new ErroAlmoxarifado(`O material ${i.materialCodigo} não consta no pedido ${pedido.numero}.`);
        const descricao = i.descricao ?? doPedido?.descricao;
        const unidade = i.unidade ?? doPedido?.unidade;
        const custo = i.custoUnitarioCentavos ?? doPedido?.precoUnitarioCentavos;
        if (!descricao || !unidade || custo === undefined)
          throw new ErroAlmoxarifado(`Informe descrição, unidade e custo unitário de ${i.materialCodigo}.`);
        return {
          materialCodigo: i.materialCodigo.toUpperCase(),
          descricao,
          unidade,
          quantidade: i.quantidade,
          custoUnitarioCentavos: custo,
          lote: i.lote ?? null,
        };
      });
      const recebimento: RecebimentoAlmox = {
        id: randomUUID(),
        numero: await this.proximoNumero(tx, empresa, "recebimento"),
        obraId: obra.id,
        pedidoCompraId: pedido?.id ?? null,
        pedidoNumero: pedido?.numero ?? null,
        notaFiscal: d.notaFiscal ?? null,
        responsavel: d.responsavel,
        data: d.data ?? this.agora().toISOString().slice(0, 10),
        itens,
        autor,
        em: this.agora().toISOString(),
      };
      await tx.salvar(TIPOS_ALMOXARIFADO.recebimento, recebimento.id, empresa, recebimento);
      const movimentos: MovimentoAlmoxarifado[] = [];
      for (const i of itens)
        movimentos.push(
          await this.lancar(tx, empresa, autor, {
            obraId: obra.id,
            materialCodigo: i.materialCodigo,
            descricao: i.descricao,
            unidade: i.unidade,
            tipo: "entrada_recebimento",
            quantidade: i.quantidade,
            custoUnitarioCentavos: i.custoUnitarioCentavos,
            documento: { tipo: "recebimento", id: recebimento.id, numero: recebimento.numero },
            pedidoCompraId: recebimento.pedidoCompraId,
            notaFiscal: recebimento.notaFiscal,
            etapa: null,
            unidadeObra: null,
            obraContraparteId: null,
            responsavel: d.responsavel,
          }),
        );
      return { recebimento, movimentos };
    });
  }

  /** Saída para a frente de serviço. Tudo ou nada: falta de saldo em um item cancela a requisição inteira. */
  async requisitar(
    tenant: string,
    empresa: string,
    autor: string,
    dados: z.input<typeof requisicaoAlmoxEntrada>,
  ): Promise<{ requisicao: RequisicaoAlmox; movimentos: MovimentoAlmoxarifado[] }> {
    const d = requisicaoAlmoxEntrada.parse(dados);
    return this.tx(tenant, async (tx) => {
      const obra = await this.obraDaEmpresa(tx, empresa, d.obraId);
      const id = randomUUID();
      const numero = await this.proximoNumero(tx, empresa, "requisicao");
      const movimentos: MovimentoAlmoxarifado[] = [];
      for (const i of d.itens) {
        const saldo = await this.saldoDe(tx, empresa, obra.id, i.materialCodigo);
        if (!saldo) throw new ErroAlmoxarifado(`Material ${i.materialCodigo} sem saldo nesta obra.`, 409);
        movimentos.push(
          await this.lancar(tx, empresa, autor, {
            obraId: obra.id,
            materialCodigo: saldo.materialCodigo,
            descricao: saldo.descricao,
            unidade: saldo.unidade,
            tipo: "saida_requisicao",
            quantidade: -i.quantidade,
            custoUnitarioCentavos: saldo.custoMedioCentavos,
            documento: { tipo: "requisicao", id, numero },
            pedidoCompraId: null,
            notaFiscal: null,
            etapa: d.etapa,
            unidadeObra: d.unidadeObra ?? null,
            obraContraparteId: null,
            responsavel: d.solicitante,
          }),
        );
      }
      const requisicao: RequisicaoAlmox = {
        id,
        numero,
        obraId: obra.id,
        etapa: d.etapa,
        unidadeObra: d.unidadeObra ?? null,
        solicitante: d.solicitante,
        itens: movimentos.map((m) => ({
          materialCodigo: m.materialCodigo,
          quantidade: -m.quantidade,
          custoUnitarioCentavos: m.custoUnitarioCentavos,
          custoTotalCentavos: -m.custoTotalCentavos,
        })),
        autor,
        em: this.agora().toISOString(),
      };
      await tx.salvar(TIPOS_ALMOXARIFADO.requisicao, id, empresa, requisicao);
      return { requisicao, movimentos };
    });
  }

  /** Transferência entre obras da mesma empresa: sai pelo custo médio da origem e entra por esse custo no destino. */
  async transferir(
    tenant: string,
    empresa: string,
    autor: string,
    dados: z.input<typeof transferenciaAlmoxEntrada>,
  ): Promise<{ transferencia: TransferenciaAlmox; movimentos: MovimentoAlmoxarifado[] }> {
    const d = transferenciaAlmoxEntrada.parse(dados);
    if (d.obraOrigemId === d.obraDestinoId)
      throw new ErroAlmoxarifado("Origem e destino precisam ser obras diferentes.");
    return this.tx(tenant, async (tx) => {
      const origem = await this.obraDaEmpresa(tx, empresa, d.obraOrigemId);
      const destino = await this.obraDaEmpresa(tx, empresa, d.obraDestinoId);
      const id = randomUUID();
      const numero = await this.proximoNumero(tx, empresa, "transferencia");
      const documento = { tipo: "transferencia" as const, id, numero };
      const movimentos: MovimentoAlmoxarifado[] = [];
      const itens: TransferenciaAlmox["itens"] = [];
      for (const i of d.itens) {
        const saldo = await this.saldoDe(tx, empresa, origem.id, i.materialCodigo);
        if (!saldo) throw new ErroAlmoxarifado(`Material ${i.materialCodigo} sem saldo na obra de origem.`, 409);
        const base = {
          materialCodigo: saldo.materialCodigo,
          descricao: saldo.descricao,
          unidade: saldo.unidade,
          custoUnitarioCentavos: saldo.custoMedioCentavos,
          documento,
          pedidoCompraId: null,
          notaFiscal: null,
          etapa: null,
          unidadeObra: null,
          responsavel: d.responsavel,
        };
        movimentos.push(
          await this.lancar(tx, empresa, autor, {
            ...base,
            obraId: origem.id,
            tipo: "transferencia_saida",
            quantidade: -i.quantidade,
            obraContraparteId: destino.id,
          }),
          await this.lancar(tx, empresa, autor, {
            ...base,
            obraId: destino.id,
            tipo: "transferencia_entrada",
            quantidade: i.quantidade,
            obraContraparteId: origem.id,
          }),
        );
        itens.push({
          materialCodigo: saldo.materialCodigo,
          quantidade: i.quantidade,
          custoUnitarioCentavos: saldo.custoMedioCentavos,
        });
      }
      const transferencia: TransferenciaAlmox = {
        id,
        numero,
        obraOrigemId: origem.id,
        obraDestinoId: destino.id,
        responsavel: d.responsavel,
        motivo: d.motivo ?? null,
        itens,
        autor,
        em: this.agora().toISOString(),
      };
      await tx.salvar(TIPOS_ALMOXARIFADO.transferencia, id, empresa, transferencia);
      return { transferencia, movimentos };
    });
  }

  async definirEstoqueMinimo(tenant: string, empresa: string, dados: z.input<typeof estoqueMinimoAlmoxEntrada>) {
    const d = estoqueMinimoAlmoxEntrada.parse(dados);
    return this.tx(tenant, async (tx) => {
      await this.obraDaEmpresa(tx, empresa, d.obraId);
      const saldo = await this.saldoDe(tx, empresa, d.obraId, d.materialCodigo);
      if (!saldo) throw new ErroAlmoxarifado("Material sem movimento nesta obra.", 404);
      const novo = { ...saldo, estoqueMinimo: d.estoqueMinimo };
      await tx.salvar(TIPOS_ALMOXARIFADO.saldo, idSaldo(d.obraId, d.materialCodigo), empresa, novo);
      return novo;
    });
  }

  /** Saldos da obra com o alerta de mínimo (só quando o mínimo foi definido). */
  async saldos(tenant: string, empresa: string, obraId: string) {
    return this.tx(tenant, async (tx) => {
      const obra = await this.obraDaEmpresa(tx, empresa, obraId);
      const itens = (await tx.listar<SaldoMaterialObra>(TIPOS_ALMOXARIFADO.saldo, empresa))
        .filter((s) => s.obraId === obra.id)
        .sort((a, b) => a.materialCodigo.localeCompare(b.materialCodigo));
      return {
        obra: { id: obra.id, codigo: obra.codigo, nome: obra.nome },
        itens: itens.map((s) => ({ ...s, abaixoDoMinimo: s.estoqueMinimo !== null && s.saldo <= s.estoqueMinimo })),
        valorTotalCentavos: itens.reduce((t, s) => t + s.valorTotalCentavos, 0),
      };
    });
  }

  /** Visão por obra da empresa (todas as obras, inclusive as sem movimento). */
  async resumoObras(tenant: string, empresa: string) {
    return this.tx(tenant, async (tx) => {
      const obras = (await tx.listar<Obra>("obra", empresa)).filter((o) => o.empresaId === empresa);
      const saldos = await tx.listar<SaldoMaterialObra>(TIPOS_ALMOXARIFADO.saldo, empresa);
      return obras
        .sort((a, b) => a.codigo.localeCompare(b.codigo))
        .map((o) => {
          const doObra = saldos.filter((s) => s.obraId === o.id);
          return {
            obraId: o.id,
            codigo: o.codigo,
            nome: o.nome,
            materiais: doObra.length,
            valorTotalCentavos: doObra.reduce((t, s) => t + s.valorTotalCentavos, 0),
            abaixoDoMinimo: doObra.filter((s) => s.estoqueMinimo !== null && s.saldo <= s.estoqueMinimo).length,
          };
        });
    });
  }

  async kardex(tenant: string, empresa: string, obraId: string, materialCodigo: string) {
    return this.tx(tenant, async (tx) => {
      await this.obraDaEmpresa(tx, empresa, obraId);
      const material = materialCodigo.toUpperCase();
      return (await tx.listar<MovimentoAlmoxarifado>(TIPOS_ALMOXARIFADO.movimento, empresa))
        .filter((m) => m.obraId === obraId && m.materialCodigo === material)
        .sort((a, b) => a.sequencia - b.sequencia);
    });
  }

  async recebimentos(tenant: string, empresa: string, filtro: { obraId?: string; pedidoCompraId?: string } = {}) {
    return this.tx(tenant, async (tx) =>
      (await tx.listar<RecebimentoAlmox>(TIPOS_ALMOXARIFADO.recebimento, empresa))
        .filter(
          (r) =>
            (!filtro.obraId || r.obraId === filtro.obraId) &&
            (!filtro.pedidoCompraId || r.pedidoCompraId === filtro.pedidoCompraId),
        )
        .sort((a, b) => b.numero - a.numero),
    );
  }

  async obterRecebimento(tenant: string, empresa: string, id: string) {
    return this.tx(tenant, async (tx) => {
      const r = await tx.obter<RecebimentoAlmox>(TIPOS_ALMOXARIFADO.recebimento, id, empresa);
      if (!r) throw new ErroAlmoxarifado("Recebimento não encontrado.", 404);
      return r;
    });
  }
}
