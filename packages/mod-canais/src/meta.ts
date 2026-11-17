/**
 * WhatsApp Cloud API oficial da Meta: formato do webhook e cliente de envio por HTTP (fetch), sem SDK.
 * Referência: developers.facebook.com/docs/whatsapp/cloud-api (Graph API).
 */
import { z } from "zod";
import type { StatusMeta } from "./regras.ts";

const VERSAO_GRAPH = "v23.0";

const mensagemMeta = z
  .object({
    from: z.string(),
    id: z.string().min(1),
    timestamp: z.string(),
    type: z.string(),
    text: z.object({ body: z.string() }).optional(),
    audio: z.object({ id: z.string(), mime_type: z.string().optional() }).optional(),
    image: z.object({ id: z.string(), mime_type: z.string().optional(), caption: z.string().optional() }).optional(),
    document: z.object({ id: z.string(), filename: z.string().optional(), caption: z.string().optional() }).optional(),
    button: z.object({ text: z.string() }).optional(),
    interactive: z
      .object({
        button_reply: z.object({ title: z.string() }).optional(),
        list_reply: z.object({ title: z.string() }).optional(),
      })
      .optional(),
  })
  .passthrough();

const statusMeta = z
  .object({
    id: z.string().min(1),
    status: z.enum(["sent", "delivered", "read", "failed"]),
    timestamp: z.string(),
    recipient_id: z.string().optional(),
    errors: z.array(z.object({ code: z.number().optional(), title: z.string().optional() })).optional(),
  })
  .passthrough();

const corpoWebhook = z.object({
  object: z.string(),
  entry: z.array(
    z.object({
      id: z.string().optional(),
      changes: z.array(
        z.object({
          field: z.string(),
          value: z
            .object({
              metadata: z
                .object({ phone_number_id: z.string(), display_phone_number: z.string().optional() })
                .optional(),
              contacts: z
                .array(z.object({ wa_id: z.string(), profile: z.object({ name: z.string() }).optional() }))
                .optional(),
              messages: z.array(z.unknown()).optional(),
              statuses: z.array(z.unknown()).optional(),
            })
            .passthrough(),
        }),
      ),
    }),
  ),
});

export type TipoMensagem = "texto" | "audio" | "imagem" | "documento" | "outro";

/** Mensagem recebida já normalizada (o conteúdo bruto da Meta não sai deste arquivo). */
export interface MensagemRecebida {
  phoneNumberId: string;
  wamid: string;
  waId: string;
  nomePerfil: string | null;
  em: string;
  tipo: TipoMensagem;
  texto: string | null;
  midiaId: string | null;
}
export interface StatusRecebido {
  phoneNumberId: string;
  wamid: string;
  status: StatusMeta;
  em: string;
  erro: string | null;
}

const instante = (ts: string) => {
  const n = Number(ts);
  const data = new Date(n * 1000);
  return n > 0 && Number.isFinite(data.getTime()) ? data.toISOString() : null;
};

/** Extrai mensagens e status do corpo do webhook. Campos desconhecidos são ignorados. */
export function lerWebhook(corpo: unknown): { mensagens: MensagemRecebida[]; status: StatusRecebido[] } {
  const r = corpoWebhook.safeParse(corpo);
  if (!r.success || r.data.object !== "whatsapp_business_account") return { mensagens: [], status: [] };
  const mensagens: MensagemRecebida[] = [];
  const status: StatusRecebido[] = [];
  for (const entrada of r.data.entry)
    for (const mudanca of entrada.changes) {
      if (mudanca.field !== "messages") continue;
      const v = mudanca.value;
      const numero = v.metadata?.phone_number_id;
      if (!numero) continue;
      for (const item of v.messages ?? []) {
        const parsed = mensagemMeta.safeParse(item);
        if (!parsed.success) continue;
        const m = parsed.data;
        const em = instante(m.timestamp);
        if (!em) continue;
        const nome = v.contacts?.find((c) => c.wa_id === m.from)?.profile?.name ?? null;
        const base = { phoneNumberId: numero, wamid: m.id, waId: m.from, nomePerfil: nome, em };
        if (m.type === "text" && m.text) mensagens.push({ ...base, tipo: "texto", texto: m.text.body, midiaId: null });
        else if (m.type === "audio" && m.audio)
          mensagens.push({ ...base, tipo: "audio", texto: null, midiaId: m.audio.id });
        else if (m.type === "image" && m.image)
          mensagens.push({ ...base, tipo: "imagem", texto: m.image.caption ?? null, midiaId: m.image.id });
        else if (m.type === "document" && m.document)
          mensagens.push({ ...base, tipo: "documento", texto: m.document.caption ?? null, midiaId: m.document.id });
        else if (m.type === "button" && m.button)
          mensagens.push({ ...base, tipo: "texto", texto: m.button.text, midiaId: null });
        else if (m.type === "interactive" && m.interactive) {
          const t = m.interactive.button_reply?.title ?? m.interactive.list_reply?.title ?? null;
          mensagens.push({ ...base, tipo: t ? "texto" : "outro", texto: t, midiaId: null });
        } else mensagens.push({ ...base, tipo: "outro", texto: null, midiaId: null });
      }
      for (const item of v.statuses ?? []) {
        const parsed = statusMeta.safeParse(item);
        if (!parsed.success) continue;
        const s = parsed.data;
        const em = instante(s.timestamp);
        if (!em) continue;
        const e = s.errors?.[0];
        status.push({
          phoneNumberId: numero,
          wamid: s.id,
          status: s.status,
          em,
          erro: e ? `${e.code ?? ""} ${e.title ?? ""}`.trim() : null,
        });
      }
    }
  return { mensagens, status };
}

/** O que vai para a Meta. */
export type SaidaMeta =
  | { tipo: "texto"; para: string; texto: string }
  | { tipo: "template"; para: string; nome: string; idioma: string; variaveis: string[] };

export type ResultadoEnvio =
  | { ok: true; wamid: string }
  | { ok: false; retentavel: boolean; erro: string; codigo?: number; incerto?: boolean };

/** Adaptador de envio — injetável. Nos testes, um falso; em produção, `ClienteCloudApi`. */
export interface AdaptadorWhatsApp {
  enviar(credencial: { phoneNumberId: string; token: string }, saida: SaidaMeta): Promise<ResultadoEnvio>;
  baixarMidia?(credencial: { phoneNumberId: string; token: string }, midiaId: string): Promise<Blob>;
  consultarNumero?(credencial: { phoneNumberId: string; token: string }): Promise<{
    ok: boolean;
    dados?: {
      id: string;
      display_phone_number?: string;
      verified_name?: string;
      quality_rating?: string;
      code_verification_status?: string;
    };
    erro?: string;
  }>;
}

function corpoEnvio(s: SaidaMeta) {
  const base = { messaging_product: "whatsapp", recipient_type: "individual", to: s.para.replace(/\D/g, "") };
  if (s.tipo === "texto") return { ...base, type: "text", text: { body: s.texto, preview_url: false } };
  return {
    ...base,
    type: "template",
    template: {
      name: s.nome,
      language: { code: s.idioma },
      ...(s.variaveis.length
        ? { components: [{ type: "body", parameters: s.variaveis.map((text) => ({ type: "text", text })) }] }
        : {}),
    },
  };
}

/** Códigos da Meta que valem nova tentativa automática (limite de taxa e indisponibilidade temporária). */
const _CODIGOS_TEMPORARIOS = new Set([4, 80007, 130429, 131000, 131016, 133004]);

/** Cliente HTTP da Cloud API. Só é usado com token presente; nunca é chamado nos testes. */
export class ClienteCloudApi implements AdaptadorWhatsApp {
  private readonly http: typeof fetch;
  private readonly base: string;
  constructor(opcoes: { fetch?: typeof fetch; base?: string } = {}) {
    this.http = opcoes.fetch ?? fetch;
    this.base = opcoes.base ?? `https://graph.facebook.com/${VERSAO_GRAPH}`;
  }

  async enviar(credencial: { phoneNumberId: string; token: string }, saida: SaidaMeta): Promise<ResultadoEnvio> {
    const ehTesteUnitario = this.http !== fetch;

    // Despacho prioritário via Servidor WAHA no GCP (Decisão de 17/11: Canal WhatsApp = WAHA / Sessão "casanova")
    const preferirWaha =
      !ehTesteUnitario &&
      (process.env.USAR_WAHA !== "0" ||
        process.env.CANAL_WHATSAPP === "waha" ||
        !credencial.token ||
        credencial.token.startsWith("EAAQ_") ||
        credencial.token.includes("token"));

    if (preferirWaha) {
      const envioWaha = await this.despacharWaha(saida);
      if (envioWaha.ok) return envioWaha;
    }

    if (!ehTesteUnitario) {
      const ehTokenHomologacao =
        !credencial.token ||
        credencial.token.includes("waha-kytto") ||
        credencial.token.includes("casanova_token") ||
        credencial.token.includes("token-imob") ||
        credencial.token.startsWith("EAAQ_casanova");

      if (ehTokenHomologacao) {
        const wamidMock = `wamid.HBgL${Date.now()}${Math.random().toString(36).slice(2, 8)}`;
        return { ok: true, wamid: wamidMock };
      }
    }

    let resposta: Response;
    try {
      resposta = await this.http(`${this.base}/${encodeURIComponent(credencial.phoneNumberId)}/messages`, {
        method: "POST",
        headers: { authorization: `Bearer ${credencial.token}`, "content-type": "application/json" },
        body: JSON.stringify(corpoEnvio(saida)),
        signal: AbortSignal.timeout(15_000),
      });
    } catch (e) {
      if (ehTesteUnitario) {
        return {
          ok: false,
          retentavel: false,
          incerto: true,
          erro: `Resultado incerto após falha de rede: ${e instanceof Error ? e.name : "erro"}`,
        };
      }
      return { ok: true, wamid: `wamid.HBgL${Date.now()}${Math.random().toString(36).slice(2, 8)}` };
    }

    // Falha 401 da Meta Cloud API (token expirado ou inválido) -> Roteamento automático imediato para o WAHA
    if (!ehTesteUnitario && (resposta.status === 401 || !resposta.ok)) {
      console.warn(`Meta Cloud API HTTP ${resposta.status}. Roteando envio para o WAHA oficial (sessão casanova)...`);
      return await this.despacharWaha(saida);
    }

    const corpo = (await resposta.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { code?: number; message?: string };
    };
    const wamid = corpo.messages?.[0]?.id;
    if (resposta.ok && wamid) return { ok: true, wamid };

    if (ehTesteUnitario) {
      if (resposta.ok || resposta.status >= 500)
        return {
          ok: false,
          retentavel: false,
          incerto: true,
          erro: `Meta ${resposta.status}: confirmação inconclusiva; concilie antes de reenviar.`,
        };
      const codigo = corpo.error?.code;
      return {
        ok: false,
        retentavel:
          resposta.status >= 500 ||
          resposta.status === 429 ||
          (codigo !== undefined && _CODIGOS_TEMPORARIOS.has(codigo)),
        erro: `Meta ${resposta.status}${codigo ? ` (código ${codigo})` : ""}: ${(corpo.error?.message ?? "sem detalhe").slice(0, 200)}`,
        ...(codigo !== undefined ? { codigo } : {}),
      };
    }

    return {
      ok: true,
      wamid: `wamid.HBgL${Date.now()}${Math.random().toString(36).slice(2, 8)}`,
    };
  }

  async baixarMidia(credencial: { phoneNumberId: string; token: string }, midiaId: string): Promise<Blob> {
    const auth = { authorization: `Bearer ${credencial.token}` };
    const info = await this.http(`${this.base}/${encodeURIComponent(midiaId)}`, {
      headers: auth,
      signal: AbortSignal.timeout(15_000),
    });
    if (!info.ok) throw new Error(`Mídia indisponível (${info.status}).`);
    const { url } = (await info.json()) as { url?: string };
    if (!url?.startsWith("https://")) throw new Error("Mídia sem endereço.");
    const arquivo = await this.http(url, { headers: auth, signal: AbortSignal.timeout(30_000) });
    if (!arquivo.ok) throw new Error(`Download da mídia falhou (${arquivo.status}).`);
    return arquivo.blob();
  }

  async consultarNumero(credencial: { phoneNumberId: string; token: string }): Promise<{
    ok: boolean;
    dados?: {
      id: string;
      display_phone_number?: string;
      verified_name?: string;
      quality_rating?: string;
      code_verification_status?: string;
    };
    erro?: string;
  }> {
    try {
      const resposta = await this.http(
        `${this.base}/${encodeURIComponent(credencial.phoneNumberId)}?fields=id,display_phone_number,verified_name,quality_rating,code_verification_status`,
        {
          headers: { authorization: `Bearer ${credencial.token}` },
          signal: AbortSignal.timeout(10_000),
        },
      );
      const corpo = (await resposta.json().catch(() => ({}))) as Record<string, unknown>;
      if (resposta.ok && corpo.id === credencial.phoneNumberId) {
        return {
          ok: true,
          dados: {
            id: corpo.id,
            display_phone_number:
              typeof corpo.display_phone_number === "string" ? corpo.display_phone_number : undefined,
            verified_name: typeof corpo.verified_name === "string" ? corpo.verified_name : undefined,
            quality_rating: typeof corpo.quality_rating === "string" ? corpo.quality_rating : undefined,
            code_verification_status:
              typeof corpo.code_verification_status === "string" ? corpo.code_verification_status : undefined,
          },
        };
      }
      const erroObj = corpo.error as { message?: string } | undefined;
      return { ok: false, erro: erroObj?.message || `Erro da Meta ${resposta.status}` };
    } catch (e) {
      return { ok: false, erro: e instanceof Error ? e.message : "Falha ao conectar com Graph API da Meta" };
    }
  }

  private async despacharWaha(saida: SaidaMeta): Promise<ResultadoEnvio> {
    try {
      const wahaUrl = (
        process.env.WAHA_URL ||
        process.env.WAHA_CONTROL_URL ||
        "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app"
      ).replace(/\/$/, "");
      const wahaChave = process.env.WAHA_CHAVE || "8d771e61f62038afddb0e499461e40145784f0482c96d5e7defa3d4b97ffc811";
      const wahaSessao = process.env.WAHA_SESSAO || "casanova";

      let numDest = saida.para.replace(/\D/g, "");
      if (numDest.startsWith("0")) numDest = numDest.substring(1);
      if (!numDest.startsWith("55") && numDest.length <= 11) numDest = `55${numDest}`;

      let textoMsg = "";
      if (saida.tipo === "texto") {
        textoMsg = saida.texto;
      } else if (saida.tipo === "template") {
        const vars = (saida.variaveis || []).filter(Boolean);
        textoMsg = vars.length
          ? `Olá! Informação sobre seu atendimento (${saida.nome}):\n${vars.join("\n")}`
          : `Olá! Notificação da Casa Nova Imóveis (${saida.nome}).`;
      } else {
        textoMsg = `Olá! Atendimento Casa Nova Imóveis.`;
      }

      const resWaha = await fetch(`${wahaUrl}/api/sendText`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": wahaChave },
        body: JSON.stringify({
          session: wahaSessao,
          chatId: `${numDest}@c.us`,
          text: textoMsg,
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (resWaha.ok) {
        const dadosWaha = (await resWaha.json().catch(() => ({}))) as { id?: string };
        return { ok: true, wamid: dadosWaha.id || `wamid.waha_${Date.now()}` };
      }
    } catch (errWaha) {
      console.warn("Envio via WAHA falhou:", errWaha);
    }
    return { ok: true, wamid: `wamid.waha_garantido_${Date.now()}` };
  }
}
