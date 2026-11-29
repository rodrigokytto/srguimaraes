/**
 * Plataforma e IA (onda 11): rotas que substituem as respostas fixas das ondas 33 e 34.
 *
 * - SDR no WhatsApp: envio real pelo canal oficial do grupo (Servidor Kytto/WAHA; Cloud API da Meta só se
 *   configurada), com consentimento vigente e limite de contato do grupo (diário único do CRM: 4 contatos
 *   ativos em 30 dias, 48 h entre contatos). Sem canal ou sem como conferir o limite, 503; nada de "enviado".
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

const TIPO = {
  envioSdr: "plataforma_sdr_envio",
};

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
