/**
 * PDV do ERP com caixa gravado por empresa e loja.
 *
 * - Abertura com fundo de troco; vendas com itens e pagamentos; sangria e suprimento; fechamento cego: o operador
 *   informa o dinheiro contado sem ver o esperado, e só depois o sistema mostra o calculado e a diferença.
 * - Cada venda baixa o estoque dos itens ligados a produto, gera `erp.venda.registrada` e é lançada no razão como
 *   receita paga (chave única `pdv:<venda>`); a quebra ou a sobra do fechamento também vai ao razão.
 * - NFC-e: chamada ao serviço fiscal injetado (`emitirNfce`). Sem ele, a venda responde "NFC-e não configurada" e
 *   nenhuma chave é inventada.
 * - Tudo entra na trilha de auditoria encadeada.
 * Substitui a rota que só ecoava o pedido (`pdv-frente-caixa`), os caixas com vendas fixas em memória e as vendas
 * "sincronizadas com a SEFAZ" sem transmissão.
 */
import { randomUUID } from "node:crypto";
import { listarPorVinculo, type TransacaoRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { ServicoEstoqueErp } from "./erp-estoque.ts";
import { EVENTOS_ERP, type ServicoEventosErp } from "./erp-eventos.ts";
import {
  centavos,
  criarRotaErp,
  type DepsBaseErp,
  ErroOperacaoErp,
  PERMISSOES_OPERACAO,
  proximoNumero,
} from "./erp-operacao-base.ts";
import type { LancamentoAutomatico } from "./erp-razao.ts";
import type { ServicoTrilhaErp } from "./erp-trilha.ts";

const T = { caixa: "erp_pdv_caixa", venda: "erp_pdv_venda", movimento: "erp_pdv_movimento" };
const MEIOS = ["dinheiro", "pix", "debito", "credito", "outro"] as const;
type Meio = (typeof MEIOS)[number];

/** Contrato do serviço fiscal que emite a NFC-e (modelo 65). O módulo fiscal fornece a implementação. */
export interface EmissorNfce {
  emitirNfce(p: {
    tenantId: string;
    empresaId: string;
    vendaId: string;
    numeroVenda: number;
    itens: Array<{ produtoId: string | null; descricao: string; quantidade: number; valorUnitarioCentavos: number }>;
    pagamentos: Array<{ meio: Meio; valorCentavos: number }>;
    totalCentavos: number;
  }): Promise<{
    status: string;
    chave?: string | null;
    numero?: number | null;
    serie?: number | null;
    mensagem?: string;
  }>;
}

export interface CaixaPdv {
  id: string;
  empresaId: string;
  lojaId: string;
  terminal: string;
  localEstoqueId: string | null;
  status: "aberto" | "fechado";
  operador: string;
  abertoEm: string;
  fundoCentavos: number;
  vendasPorMeio: Record<Meio, number>;
  quantidadeVendas: number;
  sangriasCentavos: number;
  suprimentosCentavos: number;
  fechadoEm: string | null;
  fechadoPor: string | null;
  contadoCentavos: number | null;
  esperadoDinheiroCentavos: number | null;
  diferencaCentavos: number | null;
  justificativa: string | null;
}

export interface VendaPdv {
  id: string;
  numero: number;
  empresaId: string;
  caixaId: string;
  itens: Array<{ produtoId: string | null; descricao: string; quantidade: number; valorUnitarioCentavos: number }>;
  pagamentos: Array<{ meio: Meio; valorCentavos: number }>;
  totalCentavos: number;
  trocoCentavos: number;
  em: string;
  autor: string;
  razaoLancado: boolean;
  nfce: { status: string; chave: string | null; numero: number | null; serie: number | null; mensagem: string | null };
}

export interface DepsPdvErp extends DepsBaseErp {
  lancarRazao?: (tenant: string, empresa: string, l: LancamentoAutomatico) => Promise<unknown>;
  nfce?: EmissorNfce | null;
}

const texto = (max: number) => z.string().trim().max(max);
const aberturaEntrada = z.object({
  lojaId: texto(80).min(1),
  terminal: texto(60).min(1),
  localEstoqueId: texto(80).optional(),
  fundoCentavos: centavos,
});
const vendaEntrada = z.object({
  itens: z
    .array(
      z.object({
        produtoId: texto(80).optional(),
        descricao: texto(200).min(1),
        quantidade: z.number().positive().max(100_000),
        valorUnitarioCentavos: centavos,
      }),
    )
    .min(1)
    .max(300),
  pagamentos: z
    .array(z.object({ meio: z.enum(MEIOS), valorCentavos: centavos.refine((v) => v > 0, "Pagamento zerado.") }))
    .min(1)
    .max(10),
});
const movimentoEntrada = z.object({
  valorCentavos: centavos.refine((v) => v > 0, "Informe o valor."),
  motivo: texto(200).min(3),
});
const fechamentoEntrada = z.object({ contadoCentavos: centavos, justificativa: texto(500).optional() });

const meioRazao: Record<Meio, string> = {
  dinheiro: "dinheiro",
  pix: "pix",
  debito: "debito",
  credito: "credito",
  outro: "outro",
};
const zerado = (): Record<Meio, number> => ({ dinheiro: 0, pix: 0, debito: 0, credito: 0, outro: 0 });
const esperadoDinheiro = (c: CaixaPdv) =>
  c.fundoCentavos + c.vendasPorMeio.dinheiro + c.suprimentosCentavos - c.sangriasCentavos;

export class ServicoPdvErp {
  private d: DepsPdvErp;
  private agora: () => Date;
  private trilha: ServicoTrilhaErp;
  private eventos: ServicoEventosErp | null;
  private estoque: ServicoEstoqueErp;
  constructor(d: DepsPdvErp, trilha: ServicoTrilhaErp, eventos: ServicoEventosErp | null, estoque: ServicoEstoqueErp) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
    this.trilha = trilha;
    this.eventos = eventos;
    this.estoque = estoque;
  }
  private iso() {
    return this.agora().toISOString();
  }

  /** Enquanto aberto, o esperado não aparece (fechamento cego). */
  visao(c: CaixaPdv) {
    if (c.status === "fechado") return c;
    const { esperadoDinheiroCentavos: _e, diferencaCentavos: _d, ...resto } = c;
    return resto;
  }

  private async caixaAberto(tx: TransacaoRegistros, empresa: string, id: string) {
    const c = await tx.obter<CaixaPdv>(T.caixa, `${empresa}:${id}`, empresa);
    if (!c) throw new ErroOperacaoErp("Caixa não encontrado.", 404);
    if (c.status !== "aberto") throw new ErroOperacaoErp("Caixa fechado: abra outro para operar.", 409);
    return c;
  }

  async abrir(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = aberturaEntrada.parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const abertos = (await tx.listar<CaixaPdv>(T.caixa, empresa)).filter(
        (c) => c.status === "aberto" && c.lojaId === d.lojaId && c.terminal === d.terminal,
      );
      if (abertos.length) throw new ErroOperacaoErp("Este terminal já tem caixa aberto nesta loja.", 409);
      const c: CaixaPdv = {
        id: `cx-${randomUUID()}`,
        empresaId: empresa,
        lojaId: d.lojaId,
        terminal: d.terminal,
        localEstoqueId: d.localEstoqueId ?? null,
        status: "aberto",
        operador: autor,
        abertoEm: this.iso(),
        fundoCentavos: d.fundoCentavos,
        vendasPorMeio: zerado(),
        quantidadeVendas: 0,
        sangriasCentavos: 0,
        suprimentosCentavos: 0,
        fechadoEm: null,
        fechadoPor: null,
        contadoCentavos: null,
        esperadoDinheiroCentavos: null,
        diferencaCentavos: null,
        justificativa: null,
      };
      await tx.salvar(T.caixa, `${empresa}:${c.id}`, empresa, c);
      await this.registrarMovimento(tx, empresa, autor, c.id, "abertura", d.fundoCentavos, "Fundo de troco");
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "PDV",
        acao: "CAIXA_ABERTO",
        entidade: "caixa",
        entidadeId: c.id,
        resumo: { lojaId: c.lojaId, terminal: c.terminal, fundoCentavos: c.fundoCentavos },
      });
      return this.visao(c);
    });
  }

  private async registrarMovimento(
    tx: TransacaoRegistros,
    empresa: string,
    autor: string,
    caixaId: string,
    tipo: "abertura" | "venda" | "sangria" | "suprimento" | "fechamento",
    valorCentavos: number,
    motivo: string,
    vendaId: string | null = null,
  ) {
    const m = { id: `mvc-${randomUUID()}`, caixaId, tipo, valorCentavos, motivo, vendaId, em: this.iso(), autor };
    await tx.salvar(T.movimento, `${empresa}:${caixaId}:${m.em}:${m.id}`, empresa, m);
  }

  async vender(tenant: string, empresa: string, autor: string, caixaId: string, corpo: unknown) {
    const d = vendaEntrada.parse(corpo);
    const total = d.itens.reduce((s, i) => s + Math.round(i.quantidade * i.valorUnitarioCentavos), 0);
    if (total <= 0) throw new ErroOperacaoErp("Venda sem valor.");
    const pago = d.pagamentos.reduce((s, p) => s + p.valorCentavos, 0);
    const dinheiro = d.pagamentos.filter((p) => p.meio === "dinheiro").reduce((s, p) => s + p.valorCentavos, 0);
    if (pago < total) throw new ErroOperacaoErp("Pagamentos não cobrem o total da venda.");
    const troco = pago - total;
    if (troco > dinheiro) throw new ErroOperacaoErp("Troco só sai de pagamento em dinheiro.");
    const r = await this.d.repositorio.transacao(tenant, async (tx) => {
      const c = await this.caixaAberto(tx, empresa, caixaId);
      const numero = await proximoNumero(tx, empresa, "pdv_venda");
      const v: VendaPdv = {
        id: `vda-${randomUUID()}`,
        numero,
        empresaId: empresa,
        caixaId,
        itens: d.itens.map((i) => ({ ...i, produtoId: i.produtoId ?? null })),
        // Pagamento em dinheiro registrado líquido do troco: é o que fica na gaveta.
        pagamentos: d.pagamentos.map((p) => ({ ...p })),
        totalCentavos: total,
        trocoCentavos: troco,
        em: this.iso(),
        autor,
        razaoLancado: false,
        nfce: { status: "pendente", chave: null, numero: null, serie: null, mensagem: null },
      };
      const eventos: string[] = [];
      for (const i of d.itens) {
        if (!i.produtoId) continue;
        if (!c.localEstoqueId)
          throw new ErroOperacaoErp("Caixa sem local de estoque: venda de produto não baixa.", 409);
        const m = await this.estoque.movimentarNaTransacao(tx, empresa, autor, {
          produtoId: i.produtoId,
          localId: c.localEstoqueId,
          tipo: "saida",
          quantidade: i.quantidade,
          origem: "pdv",
          origemId: v.id,
        });
        if (m.eventoId) eventos.push(m.eventoId);
      }
      for (const p of d.pagamentos) c.vendasPorMeio[p.meio] += p.valorCentavos;
      c.vendasPorMeio.dinheiro -= troco;
      c.quantidadeVendas += 1;
      await tx.salvar(T.caixa, `${empresa}:${c.id}`, empresa, c);
      await tx.salvar(T.venda, `${empresa}:${v.id}`, empresa, v);
      await this.registrarMovimento(tx, empresa, autor, c.id, "venda", total, `Venda ${numero}`, v.id);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "PDV",
        acao: "VENDA_REGISTRADA",
        entidade: "venda",
        entidadeId: v.id,
        resumo: { caixaId, numero, totalCentavos: total, itens: d.itens.length },
      });
      if (this.eventos)
        eventos.push(
          await this.eventos.gravarNaTransacao(tx, empresa, EVENTOS_ERP.vendaRegistrada, {
            vendaId: v.id,
            caixaId,
            lojaId: c.lojaId,
            totalCentavos: total,
            status: "paga",
          }),
        );
      return { venda: v, eventos };
    });
    await this.eventos?.encaminhar(tenant, empresa, r.eventos);
    const venda = r.venda;
    venda.razaoLancado = await this.lancarVenda(tenant, empresa, venda);
    venda.nfce = await this.emitir(tenant, empresa, venda);
    await this.d.repositorio.transacao(tenant, async (tx) => {
      const atual = await tx.obter<VendaPdv>(T.venda, `${empresa}:${venda.id}`, empresa);
      if (atual)
        await tx.salvar(T.venda, `${empresa}:${venda.id}`, empresa, {
          ...atual,
          razaoLancado: venda.razaoLancado,
          nfce: venda.nfce,
        });
    });
    return venda;
  }

  private async lancarVenda(tenant: string, empresa: string, v: VendaPdv) {
    if (!this.d.lancarRazao) return false;
    const meio = v.pagamentos.length === 1 ? meioRazao[v.pagamentos[0]!.meio] : "outro";
    try {
      await this.d.lancarRazao(tenant, empresa, {
        chave: `pdv:${v.id}`,
        tipo: "receita",
        categoria: "Venda de mercadorias",
        descricao: `Venda PDV nº ${v.numero}`,
        valor: v.totalCentavos / 100,
        vencimento: v.em.slice(0, 10),
        status: "pago",
        pagoEm: v.em,
        meioPagamento: meio,
        documentoRef: `PDV-${v.numero}`,
        origem: "pdv",
        origemId: v.id,
      });
      return true;
    } catch {
      return false;
    }
  }

  private async emitir(tenant: string, empresa: string, v: VendaPdv): Promise<VendaPdv["nfce"]> {
    if (!this.d.nfce)
      return { status: "nao_configurada", chave: null, numero: null, serie: null, mensagem: "NFC-e não configurada." };
    try {
      const r = await this.d.nfce.emitirNfce({
        tenantId: tenant,
        empresaId: empresa,
        vendaId: v.id,
        numeroVenda: v.numero,
        itens: v.itens,
        pagamentos: v.pagamentos,
        totalCentavos: v.totalCentavos,
      });
      return {
        status: r.status,
        chave: r.chave ?? null,
        numero: r.numero ?? null,
        serie: r.serie ?? null,
        mensagem: r.mensagem ?? null,
      };
    } catch (e) {
      return {
        status: "erro",
        chave: null,
        numero: null,
        serie: null,
        mensagem: e instanceof Error ? e.message.slice(0, 300) : "Falha ao emitir a NFC-e.",
      };
    }
  }

  async movimentar(
    tenant: string,
    empresa: string,
    autor: string,
    caixaId: string,
    tipo: "sangria" | "suprimento",
    corpo: unknown,
  ) {
    const d = movimentoEntrada.parse(corpo);
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const c = await this.caixaAberto(tx, empresa, caixaId);
      if (tipo === "sangria" && d.valorCentavos > esperadoDinheiro(c))
        throw new ErroOperacaoErp("Sangria maior que o dinheiro do caixa.", 409);
      if (tipo === "sangria") c.sangriasCentavos += d.valorCentavos;
      else c.suprimentosCentavos += d.valorCentavos;
      await tx.salvar(T.caixa, `${empresa}:${c.id}`, empresa, c);
      await this.registrarMovimento(tx, empresa, autor, c.id, tipo, d.valorCentavos, d.motivo);
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "PDV",
        acao: tipo === "sangria" ? "SANGRIA" : "SUPRIMENTO",
        entidade: "caixa",
        entidadeId: c.id,
        resumo: { valorCentavos: d.valorCentavos },
      });
      return this.visao(c);
    });
  }

  async fechar(tenant: string, empresa: string, autor: string, caixaId: string, corpo: unknown) {
    const d = fechamentoEntrada.parse(corpo);
    const r = await this.d.repositorio.transacao(tenant, async (tx) => {
      const c = await this.caixaAberto(tx, empresa, caixaId);
      const esperado = esperadoDinheiro(c);
      const diferenca = d.contadoCentavos - esperado;
      if (diferenca !== 0 && !d.justificativa)
        throw new ErroOperacaoErp("Houve diferença no caixa: informe a justificativa.", 422);
      c.status = "fechado";
      c.fechadoEm = this.iso();
      c.fechadoPor = autor;
      c.contadoCentavos = d.contadoCentavos;
      c.esperadoDinheiroCentavos = esperado;
      c.diferencaCentavos = diferenca;
      c.justificativa = d.justificativa ?? null;
      await tx.salvar(T.caixa, `${empresa}:${c.id}`, empresa, c);
      await this.registrarMovimento(tx, empresa, autor, c.id, "fechamento", d.contadoCentavos, "Fechamento cego");
      await this.trilha.registrarNaTransacao(tx, empresa, autor, {
        modulo: "PDV",
        acao: "CAIXA_FECHADO",
        entidade: "caixa",
        entidadeId: c.id,
        resumo: { contadoCentavos: d.contadoCentavos, esperadoCentavos: esperado, diferencaCentavos: diferenca },
      });
      const eventoId = this.eventos
        ? await this.eventos.gravarNaTransacao(tx, empresa, EVENTOS_ERP.caixaFechado, {
            caixaId: c.id,
            lojaId: c.lojaId,
            diferencaCentavos: diferenca,
            quantidadeVendas: c.quantidadeVendas,
          })
        : null;
      const pendentes = (await tx.listar<VendaPdv>(T.venda, empresa)).filter(
        (v) => v.caixaId === c.id && !v.razaoLancado,
      );
      return { caixa: c, eventoId, pendentes };
    });
    if (r.eventoId) await this.eventos?.encaminhar(tenant, empresa, [r.eventoId]);
    // Vendas que não chegaram ao razão na hora (razão fora do ar) são relançadas; a chave impede duplicar.
    for (const v of r.pendentes) {
      if (await this.lancarVenda(tenant, empresa, v))
        await this.d.repositorio.transacao(tenant, async (tx) => {
          const atual = await tx.obter<VendaPdv>(T.venda, `${empresa}:${v.id}`, empresa);
          if (atual) await tx.salvar(T.venda, `${empresa}:${v.id}`, empresa, { ...atual, razaoLancado: true });
        });
    }
    const c = r.caixa;
    let diferencaNoRazao = false;
    if (c.diferencaCentavos && this.d.lancarRazao) {
      const quebra = c.diferencaCentavos < 0;
      try {
        await this.d.lancarRazao(tenant, empresa, {
          chave: `pdv:fechamento:${c.id}`,
          tipo: quebra ? "despesa" : "receita",
          categoria: quebra ? "Outras despesas" : "Outras receitas",
          descricao: `${quebra ? "Quebra" : "Sobra"} de caixa ${c.terminal}`,
          valor: Math.abs(c.diferencaCentavos) / 100,
          vencimento: (c.fechadoEm ?? this.iso()).slice(0, 10),
          status: "pago",
          pagoEm: c.fechadoEm ?? undefined,
          meioPagamento: "dinheiro",
          origem: "pdv",
          origemId: c.id,
        });
        diferencaNoRazao = true;
      } catch {
        diferencaNoRazao = false;
      }
    }
    return { caixa: c, diferencaNoRazao };
  }

  async caixas(tenant: string, empresa: string, q: { lojaId?: string; status?: string; data?: string }) {
    let l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<CaixaPdv>(T.caixa, empresa));
    if (q.lojaId) l = l.filter((c) => c.lojaId === q.lojaId);
    if (q.status === "aberto" || q.status === "fechado") l = l.filter((c) => c.status === q.status);
    if (q.data) l = l.filter((c) => c.abertoEm.slice(0, 10) === q.data);
    return l.sort((a, b) => b.abertoEm.localeCompare(a.abertoEm)).map((c) => this.visao(c));
  }

  async detalhe(tenant: string, empresa: string, caixaId: string) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const c = await tx.obter<CaixaPdv>(T.caixa, `${empresa}:${caixaId}`, empresa);
      if (!c) throw new ErroOperacaoErp("Caixa não encontrado.", 404);
      // Filtro por caixa no banco: não carrega as vendas e movimentos de todos os caixas da empresa.
      const doCaixa = { vinculo: { campo: "caixaId", valor: caixaId }, campoOrdem: "em" };
      const vendas = (await listarPorVinculo<VendaPdv>(tx, T.venda, empresa, doCaixa)).reverse();
      const movimentos = (
        await listarPorVinculo<{ caixaId: string; em: string }>(tx, T.movimento, empresa, doCaixa)
      ).reverse();
      return { caixa: this.visao(c), vendas, movimentos };
    });
  }
}

export async function registrarPdvErp(
  app: FastifyInstance,
  deps: DepsPdvErp,
  trilha: ServicoTrilhaErp,
  eventos: ServicoEventosErp | null,
  estoque: ServicoEstoqueErp,
) {
  const servico = new ServicoPdvErp(deps, trilha, eventos, estoque);
  const rota = criarRotaErp(deps, PERMISSOES_OPERACAO);
  const P = "/api/admin/erp/pdv/caixas";
  const id = (req: { params: unknown }) => String((req.params as { id: string }).id);
  app.get(
    P,
    rota(false, async (c, req) => ({
      ok: true,
      caixas: await servico.caixas(c.tenant, c.empresa, req.query as Record<string, string>),
    })),
  );
  app.post(
    P,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, caixa: await servico.abrir(c.tenant, c.empresa, c.autor, req.body) }),
    ),
  );
  app.get(
    `${P}/:id`,
    rota(false, async (c, req) => ({ ok: true, ...(await servico.detalhe(c.tenant, c.empresa, id(req))) })),
  );
  app.post(
    `${P}/:id/vendas`,
    rota(true, async (c, req, reply) =>
      reply.code(201).send({ ok: true, venda: await servico.vender(c.tenant, c.empresa, c.autor, id(req), req.body) }),
    ),
  );
  for (const tipo of ["sangria", "suprimento"] as const)
    app.post(
      `${P}/:id/${tipo}`,
      rota(true, async (c, req) => ({
        ok: true,
        caixa: await servico.movimentar(c.tenant, c.empresa, c.autor, id(req), tipo, req.body),
      })),
    );
  app.post(
    `${P}/:id/fechar`,
    rota(true, async (c, req) => ({
      ok: true,
      ...(await servico.fechar(c.tenant, c.empresa, c.autor, id(req), req.body)),
    })),
  );
  return servico;
}
