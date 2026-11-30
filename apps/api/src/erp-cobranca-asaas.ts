/**
 * Cobrança do ERP pelo Asaas, gateway único: boleto, Pix dinâmico e cartão (fatura do provedor) para um título a
 * receber do razão, ou avulsa (cria o título e emite).
 *
 * - Sem ASAAS_API_KEY a emissão responde 503; nada de BR Code montado localmente nem linha digitável inventada.
 * - A cobrança fica gravada por empresa (RepositorioRegistros) com a referência do Asaas; o documento do pagador
 *   vai só para o Asaas (não é gravado aqui nem em log).
 * - O webhook (/api/webhooks/erp/asaas) exige o token ASAAS_WEBHOOK_TOKEN e não confia no corpo: consulta o
 *   pagamento no Asaas e só então baixa o título no razão, com a data e o valor do provedor (idempotente).
 * - A referência externa leva o tenant e o id da cobrança (`erp:<tenant>:<id>`), sem dado pessoal.
 * - A taxa é a que o Asaas informa (valor − valor líquido) e vira despesa paga no razão; não há taxa fixa nem
 *   aprovação imediata: o status é sempre o do provedor.
 * - A baixa é reprocessável: a cobrança paga é gravada com `baixaRazao: "pendente"` antes de mexer no razão e só
 *   vira "concluida" quando título, taxa e aviso ao fluxo de origem confirmam. Se o razão falhar, o webhook
 *   repetido (5xx faz o Asaas reenviar) ou a rota de sincronizar conclui o que ficou pendente, sem duplicar.
 */
import { randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { type ClienteAsaas, ErroAsaas, type FormaCobrancaAsaas, STATUS_PAGO_ASAAS } from "./asaas-cliente.ts";
import { criarRotaFinanceiro, type DepsRazao, ErroRazao, type ServicoRazao } from "./erp-razao.ts";

export interface CobrancaErp {
  id: string;
  empresaId: string;
  lancamentoId: string;
  provedor: "asaas";
  asaasId: string;
  referenciaExterna: string;
  forma: FormaCobrancaAsaas;
  valor: number;
  vencimento: string;
  descricao: string;
  pagadorNome: string;
  status: "pendente" | "paga" | "vencida" | "estornada" | "cancelada";
  statusProvedor: string;
  nossoNumero: string | null;
  linhaDigitavel: string | null;
  codigoBarras: string | null;
  pixCopiaECola: string | null;
  pixQrCode: string | null;
  invoiceUrl: string | null;
  bankSlipUrl: string | null;
  valorPago: number | null;
  valorLiquido: number | null;
  /** Taxa do provedor: valor pago − valor líquido informado pelo Asaas (nunca uma taxa fixa). */
  taxa: number | null;
  pagoEm: string | null;
  /** Baixa no razão da cobrança paga: "pendente" até título, taxa e aviso confirmarem. */
  baixaRazao?: "pendente" | "concluida";
  origem: "razao" | "gateway" | "loja";
  origemId: string | null;
  ambiente: "homologacao" | "producao";
  criadoEm: string;
  atualizadoEm: string;
  criadoPor: string;
}

const TIPO_COBRANCA = "erp_cobranca_asaas";
const REF = /^erp:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):(cob-[0-9a-f-]{36})$/i;
const reais = (v: number) => Math.round(v * 100) / 100;
const MEIO: Record<string, "boleto" | "pix" | "credito" | "outro"> = {
  BOLETO: "boleto",
  PIX: "pix",
  CREDIT_CARD: "credito",
};

export const pagadorSchema = z.object({
  nome: z.string().trim().min(2).max(160),
  cpfCnpj: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .refine((v) => v.length === 11 || v.length === 14, "CPF ou CNPJ do pagador inválido."),
  email: z.string().trim().email().max(160).optional(),
  telefone: z.string().trim().max(30).optional(),
});

export interface DepsCobrancaErp {
  repositorio: RepositorioRegistros;
  razao: ServicoRazao;
  asaas: () => ClienteAsaas;
  agora?: () => Date;
}

type OuvintePagamento = (tenant: string, empresa: string, c: CobrancaErp) => Promise<void>;

export class ServicoCobrancaErp {
  private d: DepsCobrancaErp;
  private agora: () => Date;
  private ouvintes = new Map<CobrancaErp["origem"], OuvintePagamento>();
  constructor(d: DepsCobrancaErp) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }

  /** Outro fluxo (loja, por exemplo) é avisado quando a cobrança dele é paga. */
  aoPagar(origem: CobrancaErp["origem"], fn: OuvintePagamento) {
    this.ouvintes.set(origem, fn);
  }

  asaasDisponivel() {
    return this.d.asaas().temChave();
  }

  private asaasConfigurado() {
    const a = this.d.asaas();
    if (!a.temChave()) throw new ErroRazao("Integração Asaas não configurada (ASAAS_API_KEY).", 503);
    return a;
  }

  async listar(tenant: string, empresa: string, q: { lancamentoId?: string; status?: string } = {}) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<CobrancaErp>(TIPO_COBRANCA, empresa));
    return l
      .filter((c) => (!q.lancamentoId || c.lancamentoId === q.lancamentoId) && (!q.status || c.status === q.status))
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  async obter(tenant: string, empresa: string, id: string) {
    const c = await this.d.repositorio.transacao(tenant, (tx) => tx.obter<CobrancaErp>(TIPO_COBRANCA, id, empresa));
    if (!c) throw new ErroRazao("Cobrança não encontrada.", 404);
    return c;
  }

  /** Emite no Asaas a cobrança de um título a receber pendente do razão. */
  async emitirParaLancamento(
    tenant: string,
    empresa: string,
    autor: string,
    lancamentoId: string,
    corpo: unknown,
    formas: FormaCobrancaAsaas[] = ["BOLETO", "PIX", "CREDIT_CARD", "UNDEFINED"],
    origem: { origem: CobrancaErp["origem"]; origemId: string | null } = { origem: "razao", origemId: null },
  ) {
    const b = z
      .object({
        forma: z.enum(["BOLETO", "PIX", "CREDIT_CARD", "UNDEFINED"]).default("UNDEFINED"),
        pagador: pagadorSchema,
      })
      .parse(corpo);
    if (!formas.includes(b.forma)) throw new ErroRazao("Forma de cobrança não aceita nesta rota.");
    const lanc = await this.d.razao.obter(tenant, empresa, lancamentoId);
    if (lanc.tipo !== "receita" || lanc.status !== "pendente")
      throw new ErroRazao("Só título a receber pendente pode ser cobrado.", 409);
    const ativas = (await this.listar(tenant, empresa, { lancamentoId })).filter((c) =>
      ["pendente", "vencida", "paga"].includes(c.status),
    );
    if (ativas.length) throw new ErroRazao("Este título já tem cobrança emitida no Asaas.", 409);
    const asaas = this.asaasConfigurado();

    const id = `cob-${randomUUID()}`;
    const referenciaExterna = `erp:${tenant}:${id}`;
    const cliente = await asaas.garantirCliente({
      nome: b.pagador.nome,
      cpfCnpj: b.pagador.cpfCnpj,
      email: b.pagador.email,
      telefone: b.pagador.telefone,
      escopo: { tenant, empresa },
    });
    const vencimento = lanc.vencimento < this.d.razao.hoje() ? this.d.razao.hoje() : lanc.vencimento;
    const p = await asaas.criarCobranca({
      cliente,
      forma: b.forma,
      valorCentavos: Math.round(lanc.valor * 100),
      vencimento,
      descricao: lanc.descricao.slice(0, 500),
      referenciaExterna,
    });
    const temBoleto = b.forma === "BOLETO" || b.forma === "UNDEFINED";
    const temPix = b.forma === "PIX" || b.forma === "UNDEFINED";
    const boleto = temBoleto
      ? await asaas.linhaDigitavel(p.id)
      : { linhaDigitavel: "", codigoBarras: "", nossoNumero: "" };
    const pix = temPix ? await asaas.pixQrCode(p.id) : { imagem: "", copiaECola: "" };
    const agora = this.agora().toISOString();
    const c: CobrancaErp = {
      id,
      empresaId: empresa,
      lancamentoId,
      provedor: "asaas",
      asaasId: p.id,
      referenciaExterna,
      forma: b.forma,
      valor: lanc.valor,
      vencimento,
      descricao: lanc.descricao,
      pagadorNome: b.pagador.nome,
      status: "pendente",
      statusProvedor: p.status ?? "PENDING",
      nossoNumero: boleto.nossoNumero || p.nossoNumero || null,
      linhaDigitavel: boleto.linhaDigitavel || null,
      codigoBarras: boleto.codigoBarras || null,
      pixCopiaECola: pix.copiaECola || null,
      pixQrCode: pix.imagem || null,
      invoiceUrl: p.invoiceUrl ?? null,
      bankSlipUrl: p.bankSlipUrl ?? null,
      valorPago: null,
      valorLiquido: null,
      taxa: null,
      pagoEm: null,
      origem: origem.origem,
      origemId: origem.origemId,
      ambiente: asaas.ambiente,
      criadoEm: agora,
      atualizadoEm: agora,
      criadoPor: autor,
    };
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_COBRANCA, id, empresa, c));
    // O nosso número entra no documento do título: é por ele que o retorno CNAB e o extrato casam.
    await this.d.razao.editar(tenant, empresa, autor, lancamentoId, {
      ...(lanc.documentoRef ? {} : { documentoRef: (c.nossoNumero ?? p.id).slice(0, 80) }),
      ...(MEIO[b.forma] ? { meioPagamento: MEIO[b.forma] } : {}),
    });
    return c;
  }

  /**
   * Gateway único (Asaas): cobrança avulsa por cartão, Pix ou boleto. Cria o título a receber no razão e emite no
   * provedor; o cartão é digitado na fatura do Asaas (a plataforma nunca vê o número do cartão).
   */
  async cobrarAvulso(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const b = z
      .object({
        descricao: z.string().trim().min(2).max(300),
        valor: z.number().positive().max(1_000_000),
        vencimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        categoria: z.string().trim().min(2).max(120).default("Serviços prestados"),
        forma: z.enum(["BOLETO", "PIX", "CREDIT_CARD", "UNDEFINED"]),
        pagador: pagadorSchema,
      })
      .parse(corpo);
    this.asaasConfigurado();
    const [lanc] = await this.d.razao.criar(tenant, empresa, autor, {
      tipo: "receita",
      categoria: b.categoria,
      descricao: b.descricao,
      valor: b.valor,
      vencimento: b.vencimento,
      contraparteNome: b.pagador.nome,
    });
    if (!lanc) throw new ErroRazao("Não foi possível criar o título.", 500);
    try {
      return await this.emitirParaLancamento(tenant, empresa, autor, lanc.id, b, undefined, {
        origem: "gateway",
        origemId: null,
      });
    } catch (e) {
      // Sem cobrança no provedor, o título criado agora não fica pendurado.
      await this.d.razao.mudarStatus(tenant, empresa, autor, lanc.id, {
        status: "cancelado",
        observacao: "Cobrança não emitida no Asaas.",
      });
      throw e;
    }
  }

  /** Consulta o Asaas e aplica o status: paga → baixa no razão com data e valor do provedor. */
  async sincronizar(tenant: string, id: string, ator = "asaas") {
    const reg = await this.d.repositorio.transacao(tenant, (tx) => tx.obterRegistro<CobrancaErp>(TIPO_COBRANCA, id));
    if (!reg?.empresaId) return { encontrada: false as const };
    const empresa = reg.empresaId;
    const atual = reg.valor;
    const p = await this.asaasConfigurado().obterCobranca(atual.asaasId);
    if (p.id !== atual.asaasId || (p.externalReference && p.externalReference !== atual.referenciaExterna))
      throw new ErroRazao("Pagamento do Asaas não corresponde à cobrança.", 409);
    const status: CobrancaErp["status"] = STATUS_PAGO_ASAAS.has(p.status)
      ? "paga"
      : /REFUND|CHARGEBACK/.test(p.status)
        ? "estornada"
        : p.status === "OVERDUE"
          ? "vencida"
          : p.status === "DELETED"
            ? "cancelada"
            : "pendente";
    // Baixa nova ou baixa anterior que não terminou no razão.
    const novaBaixa = status === "paga" && (atual.status !== "paga" || atual.baixaRazao === "pendente");
    const c: CobrancaErp = { ...atual, status, statusProvedor: p.status, atualizadoEm: this.agora().toISOString() };
    if (status === "paga") {
      c.valorPago = reais(p.value);
      c.valorLiquido = typeof p.netValue === "number" ? reais(p.netValue) : null;
      c.taxa = c.valorLiquido === null ? null : reais(c.valorPago - c.valorLiquido);
      c.pagoEm = (p.paymentDate || p.clientPaymentDate || p.confirmedDate || this.d.razao.hoje()).slice(0, 10);
    }
    if (novaBaixa) c.baixaRazao = "pendente";
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_COBRANCA, id, empresa, c));
    if (novaBaixa) {
      // Cada passo é idempotente (título só baixa se pendente; taxa por chave; ouvinte com marca própria), então
      // repetir depois de uma falha conclui sem duplicar.
      const lanc = await this.d.razao.obter(tenant, empresa, c.lancamentoId).catch((e) => {
        if (e instanceof ErroRazao && e.status === 404) return null;
        throw e;
      });
      if (lanc?.status === "pendente")
        await this.d.razao.mudarStatus(tenant, empresa, ator, c.lancamentoId, {
          status: "pago",
          dataPagamento: c.pagoEm ?? undefined,
          meioPagamento: MEIO[p.billingType ?? c.forma] ?? "outro",
          autenticacaoBancaria: `Asaas ${c.asaasId}`,
          observacao: `Pago no Asaas (${p.status}).`,
        });
      // A taxa do provedor (valor pago − líquido informado pelo Asaas) entra como despesa paga, sem taxa fixa.
      if (c.taxa && c.taxa > 0)
        await this.d.razao.lancar(tenant, empresa, {
          chave: `asaas:taxa:${c.asaasId}`,
          tipo: "despesa",
          categoria: "Taxas de cartão e Pix",
          descricao: `Taxa Asaas da cobrança ${c.asaasId}`,
          valor: c.taxa,
          vencimento: c.pagoEm ?? this.d.razao.hoje(),
          status: "pago",
          pagoEm: `${c.pagoEm ?? this.d.razao.hoje()}T12:00:00.000Z`,
          meioPagamento: MEIO[p.billingType ?? c.forma] ?? "outro",
          documentoRef: c.asaasId,
          origem: "asaas",
          origemId: c.id,
        });
      await this.ouvintes.get(c.origem)?.(tenant, empresa, c);
      c.baixaRazao = "concluida";
      c.atualizadoEm = this.agora().toISOString();
      await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_COBRANCA, id, empresa, c));
    }
    return { encontrada: true as const, cobranca: c, baixou: novaBaixa };
  }

  /** Evento do webhook: só a referência importa; o status vem da consulta ao Asaas. */
  async processarWebhook(corpo: unknown) {
    const ev = z
      .object({
        event: z.string().max(100).optional(),
        payment: z.object({ id: z.string().max(120), externalReference: z.string().max(200).nullish() }).optional(),
      })
      .safeParse(corpo);
    const ref = ev.success ? (ev.data.payment?.externalReference ?? "") : "";
    const m = REF.exec(ref);
    if (!m) return { recebido: true, ignorado: true };
    const [, tenant, id] = m;
    const r = await this.sincronizar(tenant!.toLowerCase(), id!, "webhook-asaas");
    return r.encontrada
      ? { recebido: true, status: r.cobranca.status, baixou: r.baixou }
      : { recebido: true, ignorado: true };
  }
}

export interface DepsRotasCobrancaErp extends DepsCobrancaErp {
  sessao: DepsRazao["sessao"];
  resolverSite: DepsRazao["resolverSite"];
  tokenWebhook?: () => string | undefined;
}

function tokenConfere(recebido: string, esperado: string) {
  const a = Buffer.from(recebido);
  const b = Buffer.from(esperado);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function registrarCobrancaErp(app: FastifyInstance, deps: DepsRotasCobrancaErp) {
  const servico = new ServicoCobrancaErp(deps);
  const rota = criarRotaFinanceiro(deps);
  const P = "/api/admin/razao";
  const idDe = (req: FastifyRequest) => String((req.params as { id: string }).id);
  const comErroAsaas =
    <T>(fn: () => Promise<T>) =>
    async () => {
      try {
        return await fn();
      } catch (e) {
        if (e instanceof ErroAsaas) throw new ErroRazao(e.message, e.status);
        throw e;
      }
    };

  app.get(
    `${P}/cobrancas`,
    rota(false, (c, req) =>
      servico.listar(c.tenant, c.empresa, req.query as { lancamentoId?: string; status?: string }),
    ),
  );
  app.get(
    `${P}/cobrancas/:id`,
    rota(false, (c, req) => servico.obter(c.tenant, c.empresa, idDe(req))),
  );
  app.post(
    `${P}/lancamentos/:id/cobranca`,
    rota(true, async (c, req, reply) => {
      const cobranca = await comErroAsaas(() =>
        servico.emitirParaLancamento(c.tenant, c.empresa, c.autor, idDe(req), req.body),
      )();
      return reply.code(201).send({ ok: true, cobranca });
    }),
  );
  app.post(
    `${P}/cobrancas`,
    rota(true, async (c, req, reply) => {
      const cobranca = await comErroAsaas(() => servico.cobrarAvulso(c.tenant, c.empresa, c.autor, req.body))();
      return reply.code(201).send({ ok: true, cobranca });
    }),
  );
  app.post(
    `${P}/cobrancas/:id/sincronizar`,
    rota(true, async (c, req) => {
      await servico.obter(c.tenant, c.empresa, idDe(req));
      return comErroAsaas(() => servico.sincronizar(c.tenant, idDe(req), c.autor))();
    }),
  );

  app.post("/api/webhooks/erp/asaas", async (req, reply) => {
    const esperado = deps.tokenWebhook?.() ?? process.env.ASAAS_WEBHOOK_TOKEN;
    if (!esperado) return reply.code(503).send({ erro: "Webhook do Asaas não configurado (ASAAS_WEBHOOK_TOKEN)." });
    const recebido = req.headers["asaas-access-token"];
    if (typeof recebido !== "string" || !tokenConfere(recebido, esperado))
      return reply.code(401).send({ erro: "Token do webhook do Asaas inválido." });
    try {
      return await servico.processarWebhook(req.body);
    } catch (e) {
      // 5xx faz o Asaas reenviar o evento mais tarde.
      const status = e instanceof ErroAsaas || e instanceof ErroRazao ? e.status : 500;
      return reply.code(status >= 500 ? status : 409).send({ erro: e instanceof Error ? e.message : "Falha." });
    }
  });
  return servico;
}
