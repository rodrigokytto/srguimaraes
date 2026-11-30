/**
 * Conta digital do grupo pela API do Asaas: uma subconta por empresa, saldo e extrato lidos do provedor e
 * transferências entre empresas do grupo.
 *
 * - A subconta é criada com a chave principal (ASAAS_API_KEY) em /accounts; a chave da subconta vem uma vez só e
 *   fica cifrada (AES-256-GCM, chave derivada do segredo do painel). Sem segredo, a criação responde 503 antes de
 *   chamar o Asaas, para não perder a chave.
 * - Saldo (/finance/balance) e extrato (/financialTransactions) são os do provedor, no momento da consulta; não há
 *   saldo guardado nem número de conta inventado.
 * - Transferência (/transfers) entre empresas do grupo: grava a referência e o status devolvido pelo Asaas
 *   (PENDING, BANK_PROCESSING, DONE...). Nada é "liquidado instantâneo" por conta própria.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import { type ClienteAsaas, ErroAsaas } from "./asaas-cliente.ts";
import { type CtxRazao, criarRotaFinanceiro, type DepsRazao, ErroRazao } from "./erp-razao.ts";

export interface ContaDigitalErp {
  empresaId: string;
  provedor: "asaas";
  asaasContaId: string;
  walletId: string;
  apiKeyCifrada: string;
  nome: string;
  ambiente: "homologacao" | "producao";
  criadaEm: string;
  criadaPor: string;
}

export interface TransferenciaErp {
  id: string;
  empresaId: string;
  destinoEmpresaId: string;
  walletDestino: string;
  valor: number;
  descricao: string;
  asaasTransferenciaId: string;
  statusProvedor: string;
  taxa: number | null;
  dataEfetivacao: string | null;
  criadoEm: string;
  atualizadoEm: string;
  criadoPor: string;
}

export interface CofreSegredos {
  disponivel: boolean;
  cifrar(texto: string): string;
  decifrar(valor: string): string;
}

const TIPO_CONTA = "erp_conta_digital";
const TIPO_TRANSF = "erp_transferencia_digital";
const ADMIN = ["*", "financeiro.admin", "acesso.gerenciar"];
const data = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data no formato AAAA-MM-DD.");

export interface DepsContaDigital {
  repositorio: RepositorioRegistros;
  asaas: () => ClienteAsaas;
  cofre: CofreSegredos;
  sessao: DepsRazao["sessao"];
  resolverSite: DepsRazao["resolverSite"];
  agora?: () => Date;
}

export class ServicoContaDigital {
  private d: DepsContaDigital;
  private agora: () => Date;
  constructor(d: DepsContaDigital) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }

  private conta(tenant: string, empresa: string) {
    return this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<ContaDigitalErp>(TIPO_CONTA, `conta:${empresa}`, empresa),
    );
  }

  private async clienteDaEmpresa(tenant: string, empresa: string) {
    const principal = this.d.asaas();
    if (!principal.temChave()) throw new ErroRazao("Integração Asaas não configurada (ASAAS_API_KEY).", 503);
    const c = await this.conta(tenant, empresa);
    if (!c) throw new ErroRazao("Conta digital ainda não criada para esta empresa.", 404);
    if (!this.d.cofre.disponivel)
      throw new ErroRazao("Cofre indisponível: o serviço está sem o segredo do painel.", 503);
    return { conta: c, cliente: principal.comChave(this.d.cofre.decifrar(c.apiKeyCifrada)) };
  }

  async situacao(tenant: string, empresa: string) {
    const c = await this.conta(tenant, empresa);
    return {
      asaasConfigurado: this.d.asaas().temChave(),
      conta: c
        ? {
            asaasContaId: c.asaasContaId,
            walletId: c.walletId,
            nome: c.nome,
            ambiente: c.ambiente,
            criadaEm: c.criadaEm,
          }
        : null,
    };
  }

  async criarSubconta(ctx: CtxRazao, corpo: unknown) {
    if (!ctx.permissoes.some((p) => ADMIN.includes(p)))
      throw new ErroRazao("Somente a administração financeira cria a conta digital da empresa.", 403);
    const b = z
      .object({
        nome: z.string().trim().min(2).max(160),
        email: z.string().trim().email().max(160),
        cnpj: z
          .string()
          .transform((v) => v.replace(/\D/g, ""))
          .refine((v) => v.length === 14, "CNPJ da empresa inválido."),
        tipoEmpresa: z.enum(["MEI", "LIMITED", "INDIVIDUAL", "ASSOCIATION"]),
        telefone: z.string().trim().min(10).max(20),
        endereco: z.string().trim().min(2).max(160),
        numero: z.string().trim().min(1).max(20),
        bairro: z.string().trim().min(2).max(80),
        cep: z
          .string()
          .transform((v) => v.replace(/\D/g, ""))
          .refine((v) => v.length === 8, "CEP inválido."),
        faturamentoMensal: z.number().positive(),
      })
      .parse(corpo);
    const principal = this.d.asaas();
    if (!principal.temChave()) throw new ErroRazao("Integração Asaas não configurada (ASAAS_API_KEY).", 503);
    if (!this.d.cofre.disponivel)
      throw new ErroRazao(
        "Cofre indisponível: sem o segredo do painel a chave da subconta não pode ser guardada.",
        503,
      );
    if (await this.conta(ctx.tenant, ctx.empresa)) throw new ErroRazao("Esta empresa já tem conta digital.", 409);
    const s = await principal.criarSubconta({
      name: b.nome,
      email: b.email,
      cpfCnpj: b.cnpj,
      companyType: b.tipoEmpresa,
      mobilePhone: b.telefone.replace(/\D/g, ""),
      address: b.endereco,
      addressNumber: b.numero,
      province: b.bairro,
      postalCode: b.cep,
      incomeValue: b.faturamentoMensal,
    });
    if (!s.apiKey || !s.walletId) throw new ErroRazao("O Asaas não devolveu a chave e a carteira da subconta.", 502);
    const conta: ContaDigitalErp = {
      empresaId: ctx.empresa,
      provedor: "asaas",
      asaasContaId: s.id,
      walletId: s.walletId,
      apiKeyCifrada: this.d.cofre.cifrar(s.apiKey),
      nome: b.nome,
      ambiente: principal.ambiente,
      criadaEm: this.agora().toISOString(),
      criadaPor: ctx.autor,
    };
    await this.d.repositorio.transacao(ctx.tenant, (tx) =>
      tx.salvar(TIPO_CONTA, `conta:${ctx.empresa}`, ctx.empresa, conta),
    );
    return this.situacao(ctx.tenant, ctx.empresa);
  }

  async saldo(tenant: string, empresa: string) {
    const { cliente } = await this.clienteDaEmpresa(tenant, empresa);
    const r = await cliente.saldo();
    return { saldo: r.balance, origem: "asaas", consultadoEm: this.agora().toISOString() };
  }

  async extrato(tenant: string, empresa: string, q: unknown) {
    const p = z
      .object({ inicio: data, fim: data, pagina: z.coerce.number().int().min(0).max(1000).default(0) })
      .parse(q);
    const { cliente } = await this.clienteDaEmpresa(tenant, empresa);
    const r = await cliente.extrato({ inicio: p.inicio, fim: p.fim, offset: p.pagina * 50, limite: 50 });
    return {
      origem: "asaas",
      movimentos: (r.data ?? []).map((m) => ({
        id: m.id,
        data: m.date,
        valor: m.value,
        saldoApos: m.balance ?? null,
        tipo: m.type,
        descricao: m.description ?? "",
        cobrancaId: m.paymentId ?? null,
        transferenciaId: m.transferId ?? null,
      })),
      temMais: r.hasMore ?? false,
    };
  }

  /** Transferência para a conta digital de outra empresa do mesmo grupo (tenant). */
  async transferir(ctx: CtxRazao, corpo: unknown) {
    if (!ctx.permissoes.some((p) => ADMIN.includes(p)))
      throw new ErroRazao("Somente a administração financeira transfere entre contas digitais do grupo.", 403);
    const b = z
      .object({
        destinoEmpresaId: z.string().min(1).max(120),
        valor: z.number().positive().max(10_000_000),
        descricao: z.string().trim().min(2).max(200),
      })
      .parse(corpo);
    if (b.destinoEmpresaId === ctx.empresa) throw new ErroRazao("Escolha outra empresa do grupo como destino.");
    const { cliente } = await this.clienteDaEmpresa(ctx.tenant, ctx.empresa);
    const destino = await this.conta(ctx.tenant, b.destinoEmpresaId);
    if (!destino) throw new ErroRazao("A empresa de destino não tem conta digital no grupo.", 404);
    const t = await cliente.transferirParaCarteira({
      valorCentavos: Math.round(b.valor * 100),
      walletId: destino.walletId,
      descricao: b.descricao,
    });
    const agora = this.agora().toISOString();
    const reg: TransferenciaErp = {
      id: `trf-${randomUUID()}`,
      empresaId: ctx.empresa,
      destinoEmpresaId: b.destinoEmpresaId,
      walletDestino: destino.walletId,
      valor: b.valor,
      descricao: b.descricao,
      asaasTransferenciaId: t.id,
      statusProvedor: t.status,
      taxa: typeof t.transferFee === "number" ? t.transferFee : null,
      dataEfetivacao: t.effectiveDate ?? null,
      criadoEm: agora,
      atualizadoEm: agora,
      criadoPor: ctx.autor,
    };
    await this.d.repositorio.transacao(ctx.tenant, (tx) => tx.salvar(TIPO_TRANSF, reg.id, ctx.empresa, reg));
    return reg;
  }

  async transferencias(tenant: string, empresa: string) {
    const l = await this.d.repositorio.transacao(tenant, (tx) => tx.listar<TransferenciaErp>(TIPO_TRANSF, empresa));
    return l.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  async sincronizarTransferencia(tenant: string, empresa: string, id: string) {
    const atual = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.obter<TransferenciaErp>(TIPO_TRANSF, id, empresa),
    );
    if (!atual) throw new ErroRazao("Transferência não encontrada.", 404);
    const { cliente } = await this.clienteDaEmpresa(tenant, empresa);
    const t = await cliente.obterTransferencia(atual.asaasTransferenciaId);
    const novo: TransferenciaErp = {
      ...atual,
      statusProvedor: t.status,
      taxa: typeof t.transferFee === "number" ? t.transferFee : atual.taxa,
      dataEfetivacao: t.effectiveDate ?? atual.dataEfetivacao,
      atualizadoEm: this.agora().toISOString(),
    };
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO_TRANSF, id, empresa, novo));
    return novo;
  }
}

export function registrarContaDigitalErp(app: FastifyInstance, deps: DepsContaDigital) {
  const servico = new ServicoContaDigital(deps);
  const rota = criarRotaFinanceiro(deps);
  const P = "/api/admin/financeiro/conta-digital";
  const idDe = (req: FastifyRequest) => String((req.params as { id: string }).id);
  const asaas = async <T>(fn: () => Promise<T>) => {
    try {
      return await fn();
    } catch (e) {
      if (e instanceof ErroAsaas) throw new ErroRazao(e.message, e.status);
      throw e;
    }
  };
  app.get(
    P,
    rota(false, (c) => servico.situacao(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/subconta`,
    rota(true, async (c, req, reply) => reply.code(201).send(await asaas(() => servico.criarSubconta(c, req.body)))),
  );
  app.get(
    `${P}/saldo`,
    rota(false, (c) => asaas(() => servico.saldo(c.tenant, c.empresa))),
  );
  app.get(
    `${P}/extrato`,
    rota(false, (c, req) => asaas(() => servico.extrato(c.tenant, c.empresa, req.query))),
  );
  app.get(
    `${P}/transferencias`,
    rota(false, (c) => servico.transferencias(c.tenant, c.empresa)),
  );
  app.post(
    `${P}/transferencias`,
    rota(true, async (c, req, reply) => reply.code(201).send(await asaas(() => servico.transferir(c, req.body)))),
  );
  app.post(
    `${P}/transferencias/:id/sincronizar`,
    rota(true, (c, req) => asaas(() => servico.sincronizarTransferencia(c.tenant, c.empresa, idDe(req)))),
  );
  return servico;
}
