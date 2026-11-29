/**
 * Plataforma e IA (onda 11): rotas que substituem as respostas fixas das ondas 33 e 34.
 *
 * - SDR no WhatsApp: envio real pelo canal oficial do grupo (Servidor Kytto/WAHA; Cloud API da Meta só se
 *   configurada), com consentimento vigente e limite de contato do grupo (diário único do CRM: 4 contatos
 *   ativos em 30 dias, 48 h entre contatos). Sem canal ou sem como conferir o limite, 503; nada de "enviado".
 * - Pós-venda: agente com ferramentas reais (andamento da OS da ótica, protocolo da Resolve, segunda via da
 *   cobrança pelo Asaas quando houver). O texto final sai do Cérebro quando há IA; sem IA, por regra marcada
 *   (`origem: "regra"`). A ferramenta escolhida e o resultado vêm do dado gravado, nunca de texto fixo.
 *
 * Toda rota exige sessão da equipe (401), permissão (403) e grava por tenant e empresa.
 */
import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { Lead, SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { CanalLembrete, DiarioContatosGrupo } from "./imobiliaria-exclusivas-2.ts";

const reais = (centavos: number) =>
  (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 2 });
const dataBr = (iso: string) =>
  /^\d{4}-\d{2}-\d{2}/.test(iso) ? iso.slice(0, 10).split("-").reverse().join("/") : iso;

const TIPO = {
  envioSdr: "plataforma_sdr_envio",
  posVenda: "plataforma_pos_venda",
};

/** Cérebro da plataforma (mod-ia): executa a tarefa com moderação, rastro e custo. */
export type ExecutarCerebro = (p: {
  tenantId: string;
  tarefa: string;
  prompt: string;
}) => Promise<{ texto: string; bloqueado?: boolean }>;

export interface StatusOsOtica {
  protocolo: string;
  loja: string | null;
  laboratorio: string | null;
  status: string;
  prazoPrometido: string;
  atrasada: boolean;
  diasAtraso: number;
}
export interface AndamentoResolve {
  protocolo: string;
  status: string;
  agendamento: { data: string; faixa: string } | null;
  pago: boolean;
}
export interface SegundaVia {
  cobrancaId: string;
  vencimento: string;
  valorCentavos: number;
  pago: boolean;
  /** Links atuais do Asaas (consultados na hora); null quando a cobrança não foi emitida lá. */
  boletoUrl: string | null;
  faturaUrl: string | null;
}

export class ErroHttp extends Error {
  status: number;
  extra?: Record<string, unknown>;
  constructor(status: number, m: string, extra?: Record<string, unknown>) {
    super(m);
    this.status = status;
    this.extra = extra;
  }
}

export interface DepsPlataformaIaOnda11 {
  sessao: (cabecalho?: string) => Promise<Sessao | null>;
  site: (chave: string) => Promise<SiteImobiliaria | null>;
  registros: RepositorioRegistros;
  /** Leitura dos pedidos (leads) da imobiliária. */
  leads?: { obterLead: (tenantId: string, id: string) => Promise<Lead | null> };
  /** Canal oficial do grupo para mensagem ao cliente (WAHA; Meta como alternativa). Sem ele, o SDR responde 503. */
  canalWhatsapp?: CanalLembrete;
  /** Pessoa do Cliente 360 ligada ao lead. */
  pessoaDoLead?: (tenantId: string, empresaId: string, lead: Lead) => Promise<string | null>;
  /** Consentimento vigente no Core: a revogação registrada lá vence o aceite antigo do pedido. */
  consentimentoCore?: (
    tenantId: string,
    empresaId: string,
    pessoaId: string,
    finalidade: "marketing_proprio" | "compartilhamento_grupo",
  ) => Promise<boolean>;
  /** Diário único de contatos do grupo (`crm.contatos`): é ele que aplica o limite de 4 em 30 dias e 48 h. */
  diarioContatos?: DiarioContatosGrupo;
  /** Ferramentas do pós-venda (cada uma só lê o dado gravado do próprio tenant e empresa). */
  posVenda?: {
    statusOsOtica?: (tenantId: string, protocolo: string) => Promise<StatusOsOtica | null>;
    andamentoResolve?: (tenantId: string, protocolo: string) => Promise<AndamentoResolve | null>;
    segundaVia?: (tenantId: string, empresaId: string, cobrancaId: string) => Promise<SegundaVia | null>;
  };
  /** Cérebro (mod-ia). Sem ele, as respostas saem por regra e dizem isso. */
  cerebro?: ExecutarCerebro;
  agora?: () => Date;
}

export interface EscopoEquipe {
  tenantId: string;
  empresaId: string;
  usuarioId: string;
  permissoes: string[];
}

export async function registrarPlataformaIaOnda11(app: FastifyInstance, deps: DepsPlataformaIaOnda11) {
  const agora = deps.agora ?? (() => new Date());
  const repo = deps.registros;

  const escopo = async (req: FastifyRequest, permissao: string): Promise<EscopoEquipe> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Acesso restrito à equipe autorizada. Faça login na plataforma.");
    if (!s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    const site = await deps.site(s.site);
    if (!site || site.tenantId !== s.tenantId) throw new ErroHttp(403, "Empresa da sessão não encontrada.");
    return { tenantId: s.tenantId, empresaId: site.empresaId, usuarioId: s.usuarioId, permissoes: s.permissoes };
  };
  const rota =
    (permissao: string, fn: (e: EscopoEquipe, req: FastifyRequest) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        const e = await escopo(req, permissao);
        return reply.send(await fn(e, req));
      } catch (err) {
        if (err instanceof ErroHttp) return reply.code(err.status).send({ ok: false, erro: err.message, ...err.extra });
        if (err instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: "Dados inválidos.", detalhes: err.issues });
        throw err;
      }
    };

  // -----------------------------------------------------------------------------------------------------------
  // SDR no WhatsApp: envio real pelo canal oficial, com consentimento e limite de contato do grupo
  // -----------------------------------------------------------------------------------------------------------
  app.post(
    "/api/plataforma/atendimento/sdr/enviar",
    rota("imobiliaria.lead.gravar", async (e, req) => {
      const b = z
        .object({ leadId: z.string().min(1).max(80), mensagem: z.string().trim().min(2).max(1000) })
        .parse(req.body ?? {});
      if (!deps.leads) throw new ErroHttp(503, "Pedidos da imobiliária indisponíveis neste servidor.");
      const lead = await deps.leads.obterLead(e.tenantId, b.leadId);
      if (!lead || lead.empresaId !== e.empresaId) throw new ErroHttp(404, "Pedido não encontrado.");
      const canal = deps.canalWhatsapp;
      if (!canal || !(await canal.disponivel(e.tenantId, e.empresaId)))
        throw new ErroHttp(503, "Canal WhatsApp oficial (Servidor Kytto/WAHA ou Cloud API) não configurado.");
      // Consentimento: o Core (Cliente 360) decide quando a pessoa é conhecida; senão vale o aceite do pedido.
      const pessoaId = deps.pessoaDoLead
        ? await deps.pessoaDoLead(e.tenantId, e.empresaId, lead).catch(() => {
            throw new ErroHttp(503, "Não foi possível identificar o cliente no Cliente 360.");
          })
        : null;
      let consentido: boolean;
      if (pessoaId && deps.consentimentoCore) {
        consentido = await deps.consentimentoCore(e.tenantId, e.empresaId, pessoaId, "marketing_proprio").catch(() => {
          throw new ErroHttp(503, "Não foi possível conferir o consentimento no Cliente 360.");
        });
      } else consentido = lead.consentimentoContato === true;
      if (!consentido)
        throw new ErroHttp(409, "Sem consentimento vigente para o contato.", { bloqueio: "consentimento" });
      // Limite do grupo: só o diário único sabe dos contatos das outras empresas. Sem ele, não dá para garantir.
      if (!deps.diarioContatos || !pessoaId)
        throw new ErroHttp(
          503,
          "Limite de contato do grupo indisponível (diário do CRM ou cliente no Cliente 360): envio não feito.",
          { bloqueio: "limite_indisponivel" },
        );
      const chave = `sdr:${e.empresaId}:${lead.id}:${randomUUID()}`;
      const reserva = await deps.diarioContatos.reservar(e.tenantId, {
        pessoaId,
        empresaId: e.empresaId,
        chave,
        canal: "whatsapp",
      });
      if (!reserva.permitido)
        throw new ErroHttp(409, reserva.motivo ?? "Limite de contato do grupo atingido.", {
          bloqueio: "limite",
          liberadoEm: reserva.liberadoEm?.toISOString() ?? null,
        });
      let enviado: { canal: string; idMensagem: string | null };
      try {
        enviado = await canal.enviar(e.tenantId, e.empresaId, lead, b.mensagem);
      } catch (err) {
        await deps.diarioContatos.cancelar(e.tenantId, chave).catch(() => undefined);
        throw new ErroHttp(502, err instanceof Error ? err.message : "Envio não confirmado pelo canal.");
      }
      await deps.diarioContatos.confirmar(e.tenantId, chave);
      const registro = {
        id: randomUUID(),
        leadId: lead.id,
        canal: enviado.canal,
        idMensagem: enviado.idMensagem,
        caracteres: b.mensagem.length,
        autor: e.usuarioId,
        em: agora().toISOString(),
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.envioSdr, registro.id, e.empresaId, registro));
      return { ok: true, envio: registro };
    }),
  );

  // -----------------------------------------------------------------------------------------------------------
  // Pós-venda pela IA: ferramenta real escolhida pelo protocolo/pedido; texto pelo Cérebro ou por regra
  // -----------------------------------------------------------------------------------------------------------
  app.post(
    "/api/plataforma/atendimento/pos-venda/perguntar",
    rota("canais.atender", async (e, req) => {
      const b = z
        .object({
          pergunta: z.string().trim().min(3).max(1000),
          protocolo: z.string().trim().toUpperCase().max(40).optional(),
          cobrancaId: z.string().trim().min(1).max(80).optional(),
        })
        .parse(req.body ?? {});
      const texto = `${b.protocolo ?? ""} ${b.pergunta}`.toUpperCase();
      const os = /\bOS-\d{4}-\d{6}\b/.exec(texto)?.[0];
      const res = /\bRES-\d{4}-\d{6}\b/.exec(texto)?.[0];
      const querSegundaVia = !!b.cobrancaId || /SEGUNDA VIA|2[ªA] VIA|BOLETO|FATURA/.test(texto);
      const ferramentas = deps.posVenda ?? {};
      let ferramenta: "otica_status_os" | "resolve_andamento" | "asaas_segunda_via" | null = null;
      let resultado: StatusOsOtica | AndamentoResolve | SegundaVia | null = null;
      let regra: string;
      if (os) {
        ferramenta = "otica_status_os";
        if (!ferramentas.statusOsOtica) throw new ErroHttp(503, "Consulta de OS da ótica indisponível neste servidor.");
        const r = await ferramentas.statusOsOtica(e.tenantId, os);
        resultado = r;
        regra = r
          ? `A OS ${r.protocolo} está na etapa "${r.status}"${r.laboratorio ? ` (laboratório ${r.laboratorio})` : ""}, com prazo prometido para ${dataBr(r.prazoPrometido)}${r.atrasada ? `, atrasada ${r.diasAtraso} dia(s)` : ""}.`
          : `Não encontramos a OS ${os}. Confira o número no comprovante.`;
      } else if (res) {
        ferramenta = "resolve_andamento";
        if (!ferramentas.andamentoResolve) throw new ErroHttp(503, "Consulta de protocolo da Resolve indisponível.");
        const r = await ferramentas.andamentoResolve(e.tenantId, res);
        resultado = r;
        regra = r
          ? `O pedido ${r.protocolo} está "${r.status}"${r.agendamento ? `, com visita em ${dataBr(r.agendamento.data)} (${r.agendamento.faixa})` : ""}${r.pago ? "; pagamento confirmado" : ""}.`
          : `Não encontramos o protocolo ${res}.`;
      } else if (querSegundaVia) {
        ferramenta = "asaas_segunda_via";
        if (!b.cobrancaId) throw new ErroHttp(400, "Informe a cobrança para a segunda via.");
        if (!ferramentas.segundaVia)
          throw new ErroHttp(503, "Segunda via indisponível: cobrança (Asaas) não configurada.");
        const r = await ferramentas.segundaVia(e.tenantId, e.empresaId, b.cobrancaId);
        resultado = r;
        regra = !r
          ? "Não encontramos esta cobrança."
          : r.pago
            ? `A cobrança de ${dataBr(r.vencimento)} (${reais(r.valorCentavos)}) já está paga.`
            : r.boletoUrl || r.faturaUrl
              ? `Segunda via da cobrança de ${dataBr(r.vencimento)} (${reais(r.valorCentavos)}): ${r.boletoUrl ?? r.faturaUrl}`
              : `A cobrança de ${dataBr(r.vencimento)} não foi emitida no Asaas; a segunda via sai pela equipe financeira.`;
      } else {
        regra =
          "Para consultar, informe o número da OS da ótica (OS-AAAA-NNNNNN), o protocolo da Resolve (RES-AAAA-NNNNNN) ou a cobrança da segunda via.";
      }
      let resposta = regra;
      let origem: "ia" | "regra" = "regra";
      if (deps.cerebro && ferramenta) {
        const r = await deps
          .cerebro({
            tenantId: e.tenantId,
            tarefa: "atendimento_whatsapp",
            prompt: [
              "Responda ao cliente em português do Brasil, em até 3 frases, usando só os dados da ferramenta abaixo.",
              "Não invente prazo, valor nem status. Se o resultado for nulo, diga que não encontrou.",
              `Pergunta: ${b.pergunta}`,
              `Ferramenta ${ferramenta}: ${JSON.stringify(resultado)}`,
            ].join("\n"),
          })
          .catch(() => null);
        if (r && !r.bloqueado && r.texto.trim()) {
          resposta = r.texto.trim();
          origem = "ia";
        }
      }
      const registro = {
        id: randomUUID(),
        ferramenta,
        encontrado: !!resultado,
        origem,
        autor: e.usuarioId,
        em: agora().toISOString(),
      };
      await repo.transacao(e.tenantId, (tx) => tx.salvar(TIPO.posVenda, registro.id, e.empresaId, registro));
      return { ok: true, resposta, origem, ferramenta, resultado, registroId: registro.id };
    }),
  );

  app.get(
    "/api/plataforma/atendimento/sdr/envios",
    rota("imobiliaria.lead.ler", async (e) => {
      const envios = await repo.transacao(e.tenantId, (tx) =>
        tx.listar<{ id: string; em: string }>(TIPO.envioSdr, e.empresaId),
      );
      return { ok: true, envios: envios.sort((a, b) => b.em.localeCompare(a.em)).slice(0, 200) };
    }),
  );
}

/**
 * Ferramentas do pós-venda montadas a partir dos serviços do servidor: andamento da OS da ótica (sem receita nem
 * cliente), ordem da Resolve pelo protocolo e segunda via da cobrança (links atuais do Asaas quando emitida lá).
 */
export function depsPosVendaDoServidor(f: {
  statusOs: (tenantId: string, protocolo: string) => Promise<StatusOsOtica | null>;
  ordensResolve: (tenantId: string) => Promise<
    {
      protocolo: string;
      status: string;
      agendamento?: { data: string; faixa: string } | null;
      pagamento?: unknown;
    }[]
  >;
  cobrancas: RepositorioRegistros;
  asaas?: { consultar?: (asaasId: string) => Promise<{ bankSlipUrl: string; invoiceUrl: string } | null> };
}): NonNullable<DepsPlataformaIaOnda11["posVenda"]> {
  return {
    statusOsOtica: f.statusOs,
    andamentoResolve: async (tenantId, protocolo) => {
      const o = (await f.ordensResolve(tenantId)).find((x) => x.protocolo === protocolo);
      return o
        ? {
            protocolo: o.protocolo,
            status: o.status,
            agendamento: o.agendamento ? { data: o.agendamento.data, faixa: o.agendamento.faixa } : null,
            pago: !!o.pagamento,
          }
        : null;
    },
    segundaVia: async (tenantId, empresaId, cobrancaId) => {
      const dados = await f.cobrancas.transacao(tenantId, async (tx) => {
        const c = await tx.obter<{
          id: string;
          valorCentavos: number;
          vencimento: string;
          cancelada: boolean;
          dadosProvedor?: { asaasId?: string; bankSlipUrl?: string; invoiceUrl?: string };
        }>("cobranca", cobrancaId, empresaId);
        if (!c || c.cancelada) return null;
        const movs = (
          await tx.listar<{ cobrancaId: string; tipo: string; valorCentavos: number }>("movimento", empresaId)
        ).filter((m) => m.cobrancaId === cobrancaId);
        const liquidado = movs.reduce((t, m) => t + (m.tipo === "liquidacao" ? m.valorCentavos : -m.valorCentavos), 0);
        return { c, pago: liquidado >= c.valorCentavos };
      });
      if (!dados) return null;
      const { c, pago } = dados;
      let boleto = c.dadosProvedor?.bankSlipUrl || null;
      let fatura = c.dadosProvedor?.invoiceUrl || null;
      if (!pago && c.dadosProvedor?.asaasId && f.asaas?.consultar) {
        const atual = await f.asaas.consultar(c.dadosProvedor.asaasId).catch(() => null);
        if (atual) {
          boleto = atual.bankSlipUrl || boleto;
          fatura = atual.invoiceUrl || fatura;
        }
      }
      return {
        cobrancaId: c.id,
        vencimento: c.vencimento,
        valorCentavos: c.valorCentavos,
        pago,
        boletoUrl: pago ? null : boleto,
        faturaUrl: pago ? null : fatura,
      };
    },
  };
}
