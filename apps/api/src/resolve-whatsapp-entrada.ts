/**
 * Pedidos pelo WhatsApp com IA (item 18 da auditoria v37).
 *
 * A mensagem do cliente chega pelo webhook do Servidor Kytto (WAHA), com segredo no cabeçalho comparado em
 * tempo constante. Cada mensagem:
 * - entra na conversa gravada da Resolve (por empresa; uma por telefone);
 * - passa pela mesma triagem da tela da equipe (`triarComCerebro`: regra de segurança sempre + Cérebro moderado);
 * - recebe a resposta pelo canal oficial (é resposta ao cliente que escreveu, não contato ativo). Sem canal, a
 *   resposta fica gravada como sugestão e a tela diz que não foi enviada.
 *
 * Consentimento: o bot pede um "SIM" antes de qualquer pedido; só com ele a equipe abre a ordem a partir da
 * conversa (nome, endereço e serviço confirmados por ela). Telefone e texto nunca vão para log.
 */
import { randomUUID, timingSafeEqual } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao, type IaOnda33 } from "./ia-onda33.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";
import { triarComCerebro } from "./resolve-ia-onda32.ts";
import { ErroResolve, type ServicoResolve } from "./resolve-servidor.ts";
import { PERMISSOES_RESOLVE_EQUIPE } from "./resolve-sinapi.ts";
import { type CanalWhatsappResolve, hashTelefone } from "./resolve-whatsapp.ts";

const TIPO = "resolve_conversa";
const LIMITE_MENSAGENS = 60;

export const PEDIDO_CONSENTIMENTO =
  "Para abrirmos o seu pedido, responda SIM para autorizar a Resolve a usar seu nome, telefone e endereço neste atendimento.";

export interface MensagemConversa {
  id: string;
  de: "cliente" | "bot" | "equipe";
  texto: string;
  em: string;
  /** Resposta do bot/equipe: foi confirmada pelo canal? */
  enviada?: boolean;
  motivo?: string;
}

export interface ConversaResolve {
  id: string;
  telefone: string;
  mensagens: MensagemConversa[];
  idsRecebidos: string[];
  triagem: { categoria: string; urgencia: string; alerta: boolean; motor: string; iaReal: boolean } | null;
  consentimento: { em: string; texto: string } | null;
  aguardandoConsentimento: boolean;
  protocolo: string | null;
  criadaEm: string;
  atualizadaEm: string;
}

export interface DepsEntradaWhatsapp extends DepsProtecao {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  siteResolve: string;
  ia?: IaOnda33;
  canal?: CanalWhatsappResolve;
  /** Segredo do webhook do WAHA. Sem ele, o webhook responde 503. */
  segredoWebhook?: string;
  agora?: () => Date;
}

const ehConsentimento = (texto: string) =>
  /^(sim|s|autorizo|aceito|concordo|pode sim)[.! ]*$/i.test(texto.trim().normalize("NFD").replace(/[̀-ͯ]/g, ""));

const telefoneDoChat = (from: string) => {
  if (!/@c\.us$/.test(from)) return null;
  const d = from.replace(/@c\.us$/, "").replace(/\D/g, "");
  const local = d.startsWith("55") && (d.length === 12 || d.length === 13) ? d.slice(2) : d;
  return local.length === 10 || local.length === 11 ? local : null;
};

const mascarar = (t: string) => `(**) *****-${t.slice(-4)}`;

export function registrarEntradaWhatsappResolve(app: FastifyInstance, deps: DepsEntradaWhatsapp) {
  const agora = deps.agora ?? (() => new Date());
  const rota = criarProtecao(deps);

  const responder = async (
    alvo: { tenantId: string; empresaId: string },
    telefone: string,
    texto: string,
    de: "bot" | "equipe",
  ): Promise<MensagemConversa> => {
    const m: MensagemConversa = { id: randomUUID(), de, texto, em: agora().toISOString() };
    if (!deps.canal || !(await deps.canal.disponivel(alvo.tenantId, alvo.empresaId))) {
      m.enviada = false;
      m.motivo = "Canal WhatsApp não configurado: responda pelo seu canal.";
      return m;
    }
    try {
      await deps.canal.enviar(alvo.tenantId, alvo.empresaId, telefone, texto);
      m.enviada = true;
    } catch (erro) {
      m.enviada = false;
      m.motivo = erro instanceof Error ? erro.message : "Envio não confirmado pelo canal.";
    }
    return m;
  };

  const salvar = (tenant: string, empresa: string, c: ConversaResolve) => {
    c.mensagens = c.mensagens.slice(-LIMITE_MENSAGENS);
    c.idsRecebidos = c.idsRecebidos.slice(-LIMITE_MENSAGENS);
    c.atualizadaEm = agora().toISOString();
    return deps.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO, `${empresa}:${c.id}`, empresa, c));
  };

  app.post("/api/webhooks/whatsapp/waha/resolve", async (req, reply) => {
    if (!deps.segredoWebhook)
      return reply.code(503).send({ ok: false, erro: "Webhook do WhatsApp da Resolve não configurado." });
    const assinatura = Buffer.from(
      String(req.headers["x-kytto-waha-bridge-secret"] ?? req.headers["x-waha-signature"] ?? ""),
    );
    const segredo = Buffer.from(deps.segredoWebhook);
    if (assinatura.length !== segredo.length || !timingSafeEqual(assinatura, segredo))
      return reply.code(401).send({ ok: false, erro: "Assinatura do webhook inválida." });
    const corpo = z
      .object({
        event: z.string().max(40),
        payload: z
          .object({
            id: z.string().max(200).optional(),
            from: z.string().max(80).optional(),
            fromMe: z.boolean().optional(),
            body: z.string().max(4000).optional(),
          })
          .optional(),
      })
      .safeParse(req.body);
    if (!corpo.success) return reply.code(400).send({ ok: false, erro: "Aviso em formato inesperado." });
    const p = corpo.data.payload;
    if (corpo.data.event !== "message" || !p?.from || !p.body?.trim() || p.fromMe) return { ok: true, ignorado: true };
    const telefone = telefoneDoChat(p.from);
    // Grupo, lista de transmissão ou número fora do padrão: não abre conversa.
    if (!telefone) return { ok: true, ignorado: true };
    const loja = await deps.site(deps.siteResolve);
    if (!loja) return reply.code(503).send({ ok: false, erro: "Loja da Resolve não encontrada." });
    const id = hashTelefone(telefone).slice(0, 32);
    const em = agora().toISOString();
    const c: ConversaResolve = (await deps.repositorio.transacao(loja.tenantId, (tx) =>
      tx.obter<ConversaResolve>(TIPO, `${loja.empresaId}:${id}`),
    )) ?? {
      id,
      telefone,
      mensagens: [],
      idsRecebidos: [],
      triagem: null,
      consentimento: null,
      aguardandoConsentimento: false,
      protocolo: null,
      criadaEm: em,
      atualizadaEm: em,
    };
    const idMensagem = p.id ?? null;
    if (idMensagem && c.idsRecebidos.includes(idMensagem)) return { ok: true, repetido: true };
    if (idMensagem) c.idsRecebidos.push(idMensagem);
    const texto = p.body.trim().slice(0, 2000);
    c.mensagens.push({ id: randomUUID(), de: "cliente", texto, em });

    let resposta: string;
    if (!c.consentimento && c.aguardandoConsentimento && ehConsentimento(texto)) {
      c.consentimento = { em, texto };
      c.aguardandoConsentimento = false;
      resposta =
        "Obrigado! Já registramos sua autorização. Envie seu nome, endereço com bairro e o melhor período para a visita, e a equipe abre o seu pedido.";
    } else {
      const t = await triarComCerebro(deps.ia ?? {}, loja, texto);
      c.triagem = {
        categoria: t.triagem.categoria,
        urgencia: t.triagem.urgencia,
        alerta: t.triagem.alertaRiscoCritico,
        motor: t.motor,
        iaReal: t.iaReal,
      };
      resposta = t.triagem.resposta;
      if (!c.consentimento && !c.protocolo) {
        resposta = `${resposta}\n\n${PEDIDO_CONSENTIMENTO}`;
        c.aguardandoConsentimento = true;
      }
    }
    c.mensagens.push(await responder(loja, telefone, resposta, "bot"));
    await salvar(loja.tenantId, loja.empresaId, c);
    return { ok: true };
  });

  // ----- equipe -----
  const daLoja = async (e: { tenantId: string }) => {
    const loja = await deps.site(deps.siteResolve);
    if (!loja || loja.tenantId !== e.tenantId)
      throw new ErroHttp(403, "A Resolve não está disponível para esta empresa.");
    return loja;
  };
  const resumo = (c: ConversaResolve) => ({
    id: c.id,
    telefone: mascarar(c.telefone),
    ultimaMensagem: c.mensagens.at(-1) ?? null,
    triagem: c.triagem,
    consentimento: c.consentimento ? { em: c.consentimento.em } : null,
    protocolo: c.protocolo,
    atualizadaEm: c.atualizadaEm,
  });

  app.get(
    "/api/resolve/equipe/conversas",
    rota(PERMISSOES_RESOLVE_EQUIPE, async (e) => {
      const loja = await daLoja(e);
      const lista = await deps.repositorio.transacao(loja.tenantId, (tx) =>
        tx.listar<ConversaResolve>(TIPO, loja.empresaId),
      );
      return { ok: true, conversas: lista.sort((a, b) => b.atualizadaEm.localeCompare(a.atualizadaEm)).map(resumo) };
    }),
  );
  app.get(
    "/api/resolve/equipe/conversas/:id",
    rota(PERMISSOES_RESOLVE_EQUIPE, async (e, req) => {
      const loja = await daLoja(e);
      const id = String((req.params as { id: string }).id);
      const c = await deps.repositorio.transacao(loja.tenantId, (tx) =>
        tx.obter<ConversaResolve>(TIPO, `${loja.empresaId}:${id}`),
      );
      if (!c) throw new ErroHttp(404, "Conversa não encontrada.");
      return { ok: true, conversa: { ...resumo(c), mensagens: c.mensagens } };
    }),
  );

  /** Abre a ordem a partir da conversa: só com o "SIM" do cliente gravado. */
  app.post(
    "/api/resolve/equipe/conversas/:id/abrir-pedido",
    rota(PERMISSOES_RESOLVE_EQUIPE, async (e, req, reply) => {
      const loja = await daLoja(e);
      const id = String((req.params as { id: string }).id);
      const d = z
        .object({
          nome: z.string().trim().min(2).max(120),
          endereco: z.string().trim().min(5).max(200),
          bairro: z.string().trim().min(2).max(80),
          servicos: z
            .array(
              z.object({
                codigo: z.string().min(1).max(40).nullable().default(null),
                descricao: z.string().trim().min(2).max(160),
                quantidade: z.number().int().min(1).max(50).default(1),
              }),
            )
            .min(1)
            .max(20),
          observacao: z.string().trim().max(800).default(""),
        })
        .parse(req.body ?? {});
      const c = await deps.repositorio.transacao(loja.tenantId, (tx) =>
        tx.obter<ConversaResolve>(TIPO, `${loja.empresaId}:${id}`),
      );
      if (!c) throw new ErroHttp(404, "Conversa não encontrada.");
      if (!c.consentimento)
        throw new ErroHttp(409, "O cliente ainda não autorizou o uso dos dados (aguardando o SIM na conversa).");
      if (c.protocolo) throw new ErroHttp(409, `Esta conversa já tem o pedido ${c.protocolo}.`);
      let protocolo: string;
      try {
        const ordem = await deps.servico.abrirPedido(
          {
            site: deps.siteResolve,
            nome: d.nome,
            telefone: c.telefone,
            endereco: d.endereco,
            bairro: d.bairro,
            servicos: d.servicos,
            observacao: [
              "Aberto pela conversa de WhatsApp.",
              c.triagem ? `Triagem: ${c.triagem.categoria}, urgência ${c.triagem.urgencia}.` : "",
              d.observacao,
            ]
              .filter(Boolean)
              .join(" ")
              .slice(0, 1000),
            consentimento: true,
          },
          "whatsapp",
          e.usuarioId,
        );
        protocolo = ordem.protocolo;
      } catch (err) {
        if (err instanceof ErroResolve) throw new ErroHttp(err.status, err.message);
        throw err;
      }
      c.protocolo = protocolo;
      c.mensagens.push(
        await responder(
          loja,
          c.telefone,
          `Seu pedido ${protocolo} foi aberto. A equipe confirma data e técnico por aqui.`,
          "equipe",
        ),
      );
      await salvar(loja.tenantId, loja.empresaId, c);
      return reply.code(201).send({ ok: true, protocolo });
    }),
  );
}
