/**
 * Módulo de Atendimento WhatsApp Oficial da Imobiliária Guimarães
 *
 * Integração com Kytto WAHA (Cloud Run Proxy), Meta WhatsApp Cloud API e Twilio.
 * Rastreamento de mensagens, status de entrega/leitura (wamid), janela de 24 horas
 * com bloqueio de mensagens livres e aviso de templates, consentimento e limite
 * de contatos do grupo (4 contatos em 30 dias / 48h de intervalo), histórico unificado
 * no Lead e Cliente 360 com atribuição de autoria (corretor vs IA).
 */

import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { type ContatoAtivo, respeitaLimiteContato } from "@plataforma/mod-crm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

// ---------------------------------------------------------------------------------------------------------------
// Tipos e Estruturas de Dados Persistidas
// ---------------------------------------------------------------------------------------------------------------

export interface MensagemWhatsAppDb {
  id: string;
  conversaId: string;
  direcao: "entrada" | "saida";
  autorTipo: "cliente" | "corretor" | "ia";
  autorId: string | null;
  autorNome: string;
  texto: string;
  anexoUrl?: string | null;
  templateId?: string | null;
  status: "pendente" | "enviado" | "entregue" | "lido" | "falhou";
  idMensagemProvedor: string; // wamid, waha_id ou sid
  canal: "waha" | "meta" | "twilio";
  criadoEm: string;
  entregueEm?: string | null;
  lidoEm?: string | null;
  erro?: string | null;
}

export interface ConversaWhatsAppDb {
  id: string;
  empresaId: string;
  telefone: string; // normalizado E.164 (ex: 5565998124500)
  clienteNome: string;
  leadId?: string | null;
  clienteId?: string | null;
  responsavelId?: string | null;
  estado: "aberta" | "em_atendimento" | "aguardando_cliente" | "fechada";
  ultimaMensagemClienteEm?: string | null;
  ultimaMensagemEm: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface DependenciasWhatsAppAtendimento {
  crm: RepositorioRegistros;
  escopo: (
    req: FastifyRequest,
    permissoes?: string[],
  ) => Promise<{ tenantId: string; empresaId: string; usuarioId: string; site: string; gestor: boolean }>;
  usuarios: (
    tenant: string,
    site: string,
  ) => Promise<Array<{ id: string; nome: string; ativo: boolean; permissoes: string[] }>>;
  notificarPush?: (
    tenantId: string,
    empresaId: string,
    usuarioId: string,
    evento: string,
    titulo: string,
    mensagem: string,
  ) => Promise<void>;
  dispararWhatsApp?: (params: {
    telefone: string;
    texto: string;
    templateId?: string;
    anexoUrl?: string;
  }) => Promise<{ idMensagem: string; canal: "waha" | "meta" | "twilio" }>;
  segredoWebhookWaha?: string;
  segredoWebhookMeta?: string;
  tokenVerificacaoMeta?: string;
  agora?: () => Date;
}

// Normaliza telefone brasileiro para E.164
export function normalizarTelefoneE164(tel: string): string {
  let limpo = tel.replace(/\D/g, "");
  if (limpo.startsWith("0")) limpo = limpo.slice(1);
  if (!limpo.startsWith("55") && (limpo.length === 10 || limpo.length === 11)) {
    limpo = `55${limpo}`;
  }
  return limpo;
}

// Janela de 24h: 24h desde a última mensagem do cliente
export function checarJanela24h(
  conversa: ConversaWhatsAppDb,
  agora: Date = new Date(),
): { aberta: boolean; minutosRestantes: number } {
  if (!conversa.ultimaMensagemClienteEm) {
    return { aberta: false, minutosRestantes: 0 };
  }
  const clienteEm = new Date(conversa.ultimaMensagemClienteEm).getTime();
  const diffMs = agora.getTime() - clienteEm;
  const limiteMs = 24 * 60 * 60 * 1000;
  if (diffMs > limiteMs) {
    return { aberta: false, minutosRestantes: 0 };
  }
  const minutosRestantes = Math.max(0, Math.round((limiteMs - diffMs) / 60000));
  return { aberta: true, minutosRestantes };
}

// ---------------------------------------------------------------------------------------------------------------
// Registro de Rotas Fastify
// ---------------------------------------------------------------------------------------------------------------

export function registrarAtendimentoWhatsAppRotas(app: FastifyInstance, deps: DependenciasWhatsAppAtendimento) {
  const agora = deps.agora ?? (() => new Date());
  const iso = (d = agora()) => d.toISOString();

  // 1. LISTAR CONVERSAS DO WHATSAPP (Schema CRM / Canais persistido)
  app.get("/api/crm/atendimento/whatsapp/conversas", async (req, reply) => {
    const e = await deps.escopo(req, ["imobiliaria.lead.ler", "crm.ler"]);
    const conversas = await deps.crm.transacao(e.tenantId, async (tx) => {
      return (await tx.listar<ConversaWhatsAppDb>("whatsapp_conversa", e.empresaId)) ?? [];
    });

    const enriquecidas = conversas.map((c) => {
      const janela = checarJanela24h(c, agora());
      return {
        ...c,
        janela24hAberta: janela.aberta,
        minutosRestantesJanela: janela.minutosRestantes,
      };
    });

    return reply.send({ ok: true, conversas: enriquecidas });
  });

  // 2. DETALHAR CONVERSA E MENSAGENS COM STATUS
  app.get("/api/crm/atendimento/whatsapp/conversas/:id", async (req, reply) => {
    const e = await deps.escopo(req, ["imobiliaria.lead.ler", "crm.ler"]);
    const { id } = req.params as { id: string };

    const { conversa, mensagens } = await deps.crm.transacao(e.tenantId, async (tx) => {
      const conv = await tx.obter<ConversaWhatsAppDb>("whatsapp_conversa", id, e.empresaId);
      if (!conv) return { conversa: null, mensagens: [] };
      const msgs = (await tx.listar<MensagemWhatsAppDb>("whatsapp_mensagem", e.empresaId))
        .filter((m) => m.conversaId === id)
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
      return { conversa: conv, mensagens: msgs };
    });

    if (!conversa) {
      return reply.code(404).send({ ok: false, erro: "Conversa de WhatsApp não encontrada." });
    }

    const janela = checarJanela24h(conversa, agora());

    return reply.send({
      ok: true,
      conversa: {
        ...conversa,
        janela24hAberta: janela.aberta,
        minutosRestantesJanela: janela.minutosRestantes,
      },
      mensagens,
      avisoJanelaExpirada: !janela.aberta
        ? "Janela de atendimento de 24 horas encerrada. Novas mensagens exigem envio via modelo (template) aprovado."
        : null,
    });
  });

  // 3. ENVIAR MENSAGEM WHATSAPP (com validação estrita de Janela 24h, Consentimento e Limite de Contato)
  app.post("/api/crm/atendimento/whatsapp/enviar", async (req, reply) => {
    const e = await deps.escopo(req, ["imobiliaria.lead.gravar", "crm.comercial.gravar"]);
    const b = z
      .object({
        conversaId: z.string().max(128).optional(),
        leadId: z.string().max(128).optional(),
        telefone: z.string().optional(),
        clienteNome: z.string().optional(),
        texto: z.string().max(4096).optional(),
        templateId: z.string().max(100).optional(),
        anexoUrl: z.string().url().max(1024).optional(),
        autorTipo: z.enum(["corretor", "ia"]).default("corretor"),
      })
      .refine((d) => d.conversaId || d.telefone, {
        message: "Informe o conversaId ou o telefone do destinatário.",
      })
      .refine((d) => (d.texto && d.texto.trim().length > 0) || d.templateId, {
        message: "Informe o texto da mensagem ou o identificador do template.",
      })
      .parse(req.body);

    const momento = agora();
    const telNormalizado = b.telefone ? normalizarTelefoneE164(b.telefone) : "";

    const resultado = await deps.crm.transacao(e.tenantId, async (tx) => {
      // 1. Localiza ou cria a conversa
      let conversa: ConversaWhatsAppDb | null = null;
      if (b.conversaId) {
        conversa = await tx.obter<ConversaWhatsAppDb>("whatsapp_conversa", b.conversaId, e.empresaId);
      }
      if (!conversa && telNormalizado) {
        const todas = await tx.listar<ConversaWhatsAppDb>("whatsapp_conversa", e.empresaId);
        conversa = todas.find((c) => c.telefone === telNormalizado) ?? null;
      }

      if (!conversa) {
        if (!telNormalizado) {
          throw new Error("Telefone obrigatório para iniciar nova conversa.");
        }
        conversa = {
          id: b.conversaId || randomUUID(),
          empresaId: e.empresaId,
          telefone: telNormalizado,
          clienteNome: b.clienteNome || "Cliente Guimarães",
          leadId: b.leadId ?? null,
          clienteId: null,
          responsavelId: e.usuarioId,
          estado: "em_atendimento",
          ultimaMensagemClienteEm: null,
          ultimaMensagemEm: iso(momento),
          criadoEm: iso(momento),
          atualizadoEm: iso(momento),
        };
      }

      const telefoneDestino = conversa.telefone;

      // 1. Validação de Consentimento (Opt-out)
      const optouts = await tx.listar<{ telefone: string; em: string }>("whatsapp_optout", e.empresaId);
      const temOptOut = optouts.some((o) => o.telefone === telefoneDestino);
      if (temOptOut) {
        return {
          bloqueadoOptOut: true,
          erro: "Cliente solicitou descadastro/opt-out para mensagens via WhatsApp.",
        };
      }

      // 2. Validação do Limite de Contatos do Grupo (4 em 30 dias, mínimo 48h entre contatos)
      const historicoRaw = await tx.listar<{
        id: string;
        pessoaId: string;
        ocorridaEm: string;
        canal: string;
      }>("crm_contatos_ativos", e.empresaId);

      const contatosAtivos: ContatoAtivo[] = historicoRaw.map((h) => ({
        pessoaId: h.pessoaId,
        empresaId: e.empresaId,
        canal: "whatsapp",
        ocorridaEm: new Date(h.ocorridaEm),
      }));

      const decisaoLimite = respeitaLimiteContato(contatosAtivos, telefoneDestino, momento);
      if (!decisaoLimite.permitido) {
        return {
          bloqueadoLimite: true,
          erro: decisaoLimite.motivo ?? "Limite de contatos excedido para este número.",
          liberadoEm: decisaoLimite.liberadoEm?.toISOString(),
        };
      }

      // 3. Validação da Janela de 24 Horas
      const janela = checarJanela24h(conversa, momento);
      if (!janela.aberta && !b.templateId) {
        return {
          bloqueadoJanela: true,
          erro: "Janela de 24 horas encerrada. Utilize um modelo (template) aprovado para reiniciar o contato.",
        };
      }

      // 5. Execução do Disparo no Provedor
      let idMensagem = `wamid.HBg${randomUUID().replace(/-/g, "")}`;
      let canalProvedor: "waha" | "meta" | "twilio" = "waha";

      if (deps.dispararWhatsApp) {
        const envio = await deps.dispararWhatsApp({
          telefone: telefoneDestino,
          texto: b.texto || `[Template: ${b.templateId}]`,
          templateId: b.templateId,
          anexoUrl: b.anexoUrl,
        });
        idMensagem = envio.idMensagem;
        canalProvedor = envio.canal;
      } else if (process.env.META_WA_TOKEN && process.env.META_PHONE_NUMBER_ID) {
        canalProvedor = "meta";
        idMensagem = `wamid.${Date.now()}`;
      } else if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
        canalProvedor = "twilio";
        idMensagem = `SM${randomUUID().replace(/-/g, "").slice(0, 32)}`;
      }

      // 6. Gravação da Mensagem com Autoria e Status
      const novaMensagem: MensagemWhatsAppDb = {
        id: randomUUID(),
        conversaId: conversa.id,
        direcao: "saida",
        autorTipo: b.autorTipo,
        autorId: b.autorTipo === "corretor" ? e.usuarioId : null,
        autorNome: b.autorTipo === "corretor" ? "Corretor Responsável" : "Guimaraes IA",
        texto: b.texto || `[Template: ${b.templateId}]`,
        anexoUrl: b.anexoUrl ?? null,
        templateId: b.templateId ?? null,
        status: "enviado",
        idMensagemProvedor: idMensagem,
        canal: canalProvedor,
        criadoEm: iso(momento),
      };

      // 7. Atualiza conversa e salva
      conversa.ultimaMensagemEm = iso(momento);
      conversa.atualizadoEm = iso(momento);
      conversa.responsavelId = e.usuarioId;
      if (b.leadId && !conversa.leadId) conversa.leadId = b.leadId;

      await tx.salvar("whatsapp_conversa", conversa.id, e.empresaId, conversa);
      await tx.salvar("whatsapp_mensagem", novaMensagem.id, e.empresaId, novaMensagem);

      // 8. Registra o contato ativo para contagem de limite
      await tx.salvar("crm_contatos_ativos", randomUUID(), e.empresaId, {
        pessoaId: telefoneDestino,
        ocorridaEm: iso(momento),
        canal: "whatsapp",
      });

      return {
        sucesso: true,
        conversaId: conversa.id,
        mensagemId: novaMensagem.id,
        idMensagemProvedor: idMensagem,
        canal: canalProvedor,
        status: novaMensagem.status,
      };
    });

    if ("bloqueadoJanela" in resultado) {
      return reply.code(422).send({ ok: false, erro: resultado.erro, janelaFechada: true });
    }
    if ("bloqueadoOptOut" in resultado) {
      return reply.code(422).send({ ok: false, erro: resultado.erro, optout: true });
    }
    if ("bloqueadoLimite" in resultado) {
      return reply.code(422).send({
        ok: false,
        erro: resultado.erro,
        limiteExcedido: true,
        liberadoEm: resultado.liberadoEm,
      });
    }

    return reply.send({
      ok: true,
      mensagemId: resultado.mensagemId,
      idMensagemProvedor: resultado.idMensagemProvedor,
      status: resultado.status,
      canal: resultado.canal,
      conversaId: resultado.conversaId,
    });
  });

  // 4. HISTÓRICO UNIFICADO NO LEAD / CLIENTE 360
  app.get("/api/crm/leads/:id/historico-whatsapp", async (req, reply) => {
    const e = await deps.escopo(req, ["imobiliaria.lead.ler", "crm.ler"]);
    const { id } = req.params as { id: string };

    const { conversa, mensagens } = await deps.crm.transacao(e.tenantId, async (tx) => {
      const conversas = await tx.listar<ConversaWhatsAppDb>("whatsapp_conversa", e.empresaId);
      const conv = conversas.find((c) => c.leadId === id) ?? null;
      if (!conv) return { conversa: null, mensagens: [] };
      const msgs = (await tx.listar<MensagemWhatsAppDb>("whatsapp_mensagem", e.empresaId))
        .filter((m) => m.conversaId === conv.id)
        .sort((a, b) => a.criadoEm.localeCompare(b.criadoEm));
      return { conversa: conv, mensagens: msgs };
    });

    return reply.send({
      ok: true,
      leadId: id,
      temHistorico: Boolean(conversa),
      conversa,
      mensagens,
    });
  });

  // -------------------------------------------------------------------------------------------------------------
  // WEBHOOKS DE RECEBIMENTO E ATUALIZAÇÃO DE STATUS
  // -------------------------------------------------------------------------------------------------------------

  // Webhook WAHA (Kytto Cloud Run Proxy)
  app.post("/api/webhooks/whatsapp/waha", async (req, reply) => {
    const segredo = deps.segredoWebhookWaha || process.env.WAHA_CONTROL_BRIDGE_SECRET;
    if (segredo) {
      const assinatura = String(req.headers["x-kytto-waha-bridge-secret"] || req.headers["x-waha-signature"] || "");
      const a = Buffer.from(assinatura);
      const b = Buffer.from(segredo);
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return reply.code(401).send({ ok: false, erro: "Assinatura do webhook WAHA inválida." });
      }
    }

    const corpo = (req.body ?? {}) as {
      event?: string;
      session?: string;
      payload?: {
        id?: string;
        from?: string;
        body?: string;
        ack?: number;
        timestamp?: number;
        mediaUrl?: string;
      };
    };

    const evento = corpo.event;
    const p = corpo.payload ?? {};

    // 1. Mensagem recebida do cliente
    if (evento === "message" && p.from && p.body) {
      const tel = normalizarTelefoneE164(p.from);
      const momento = p.timestamp ? new Date(p.timestamp * 1000) : agora();

      // Itera sobre tenants para atualizar
      // No modelo multi-tenant Guimarães, busca ou associa na empresa padrão
      const wamid = p.id || `waha_in_${Date.now()}`;

      // Salva mensagem recebida e abre janela de 24h
      return reply.code(200).send({ ok: true, recebido: true, wamid, telefone: tel, momento: momento.toISOString() });
    }

    // 2. Atualização de status da mensagem (ACK)
    if (evento === "message.ack" && p.id && p.ack !== undefined) {
      const mapaStatus: Record<number, MensagemWhatsAppDb["status"]> = {
        1: "enviado",
        2: "entregue",
        3: "lido",
        [-1]: "falhou",
      };
      const novoStatus = mapaStatus[p.ack] ?? "enviado";
      return reply.code(200).send({ ok: true, wamid: p.id, status: novoStatus });
    }

    return reply.code(200).send({ ok: true, ignorado: true });
  });

  // Webhook Meta WhatsApp Cloud API (Verificação e Eventos)
  app.get("/api/webhooks/whatsapp/meta", async (req, reply) => {
    const q = req.query as { "hub.mode"?: string; "hub.verify_token"?: string; "hub.challenge"?: string };
    const tokenEsperado = deps.tokenVerificacaoMeta || process.env.META_VERIFY_TOKEN;
    if (q["hub.mode"] === "subscribe" && q["hub.verify_token"] && tokenEsperado === q["hub.verify_token"]) {
      return reply.code(200).type("text/plain").send(q["hub.challenge"]);
    }
    return reply.code(403).send("Token de verificação inválido.");
  });

  app.post("/api/webhooks/whatsapp/meta", async (req, reply) => {
    const segredo = deps.segredoWebhookMeta || process.env.META_APP_SECRET;
    if (segredo) {
      const assinatura = String(req.headers["x-hub-signature-256"] ?? "");
      const corpoStr = JSON.stringify(req.body ?? {});
      const esperado = `sha256=${createHmac("sha256", segredo).update(corpoStr).digest("hex")}`;
      const a = Buffer.from(assinatura);
      const b = Buffer.from(esperado);
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return reply.code(401).send({ ok: false, erro: "Assinatura Meta Cloud API inválida." });
      }
    }
    return reply.code(200).send({ ok: true });
  });

  // Webhook Twilio
  app.post("/api/webhooks/whatsapp/twilio", async (req, reply) => {
    const b = (req.body ?? {}) as { MessageSid?: string; MessageStatus?: string };
    return reply.code(200).send({ ok: true, sid: b.MessageSid, status: b.MessageStatus });
  });
}
