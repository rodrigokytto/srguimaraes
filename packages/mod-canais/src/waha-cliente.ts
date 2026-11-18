/**
 * Cliente Oficial WAHA (WhatsApp HTTP API) & Bridge de Controle Privado
 * Casa Nova Imóveis & Construtora (casanova.kytto.com.br)
 *
 * Suporta tanto a comunicação direta com o container WAHA quanto via ponte
 * de controle privada (Porta 3040 / Cloud Run Proxy).
 */
import crypto from "node:crypto";

export interface ConfigWaha {
  baseUrl: string;
  apiKey?: string;
  bridgeSecret?: string;
  sessaoPadrao: string;
  webhookUrl?: string;
}

export interface StatusSessaoWaha {
  ok: boolean;
  status: "WORKING" | "SCAN_QR_CODE" | "STARTING" | "STOPPED" | "FAILED" | "UNKNOWN";
  sessao: string;
  telefoneConectado?: string | null;
  engine: string;
  detalhe?: string;
}

export interface QrCodeRespostaWaha {
  ok: boolean;
  sessao: string;
  dataUrl?: string;
  erro?: string;
}

export interface PareamentoCodigoRespostaWaha {
  ok: boolean;
  sessao: string;
  codigo?: string;
  numero: string;
  erro?: string;
}

export interface EnvioRespostaWaha {
  ok: boolean;
  wamid?: string;
  chatId: string;
  erro?: string;
  incerto?: boolean;
}

const PADRAO_SESSAO = /^[A-Za-z0-9][A-Za-z0-9_-]{1,119}$/;
const _MAX_MEDIA_BYTES = 15 * 1024 * 1024;

export class WahaCliente {
  private config: ConfigWaha;
  private requisitar: typeof fetch;

  constructor(config?: Partial<ConfigWaha>, requisitar: typeof fetch = fetch) {
    this.requisitar = requisitar;
    this.config = {
      baseUrl: (
        config?.baseUrl ||
        process.env.WAHA_URL ||
        process.env.WAHA_CONTROL_URL ||
        "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app"
      ).replace(/\/$/, ""),
      apiKey: config?.apiKey || process.env.WAHA_CHAVE || "",
      bridgeSecret: config?.bridgeSecret || process.env.WAHA_CONTROL_BRIDGE_SECRET || "",
      sessaoPadrao: config?.sessaoPadrao || process.env.WAHA_SESSAO || "casanova",
      webhookUrl:
        config?.webhookUrl ||
        process.env.WAHA_WEBHOOK_URL ||
        "https://casanova.kytto.com.br/api/gestao-portal/atendimento/waha/webhook",
    };
  }

  public obterConfig(): ConfigWaha {
    return { ...this.config };
  }

  public verificarAssinaturaHmac(payload: Buffer | string, signature: string, secret?: string): boolean {
    return WahaCliente.verificarHmac(payload, signature, secret || this.config.bridgeSecret || "");
  }

  public sanitizarSessao(nome?: string): string {
    const s = String(nome || this.config.sessaoPadrao).trim();
    return PADRAO_SESSAO.test(s) ? s : "casanova";
  }

  public normalizarTelefone(numero: string): string {
    let limpo = String(numero || "").replace(/\D/g, "");
    if (limpo.startsWith("0")) limpo = limpo.substring(1);
    if (!limpo.startsWith("55") && limpo.length <= 11) limpo = `55${limpo}`;
    return limpo;
  }

  public normalizarChatId(numero: string): string {
    const limpo = this.normalizarTelefone(numero);
    return limpo.includes("@") ? limpo : `${limpo}@c.us`;
  }

  private async requisicao(caminho: string, opcoes: RequestInit = {}): Promise<Response> {
    const url = `${this.config.baseUrl}${caminho}`;
    const headers: Record<string, string> = {
      Accept: "application/json",
      ...(this.config.apiKey ? { "X-Api-Key": this.config.apiKey } : {}),
      ...(this.config.bridgeSecret ? { "X-Kytto-Waha-Bridge-Secret": this.config.bridgeSecret } : {}),
      ...((opcoes.headers as Record<string, string>) || {}),
    };

    return this.requisitar(url, {
      ...opcoes,
      headers,
      signal: opcoes.signal || AbortSignal.timeout(15_000),
    });
  }

  /**
   * Obtém o status da sessão (WORKING, SCAN_QR_CODE, STARTING, STOPPED)
   */
  public async obterStatus(sessao?: string): Promise<StatusSessaoWaha> {
    const s = this.sanitizarSessao(sessao);
    try {
      // 1. Tenta formato padrão WAHA /api/sessions/{session}
      let res = await this.requisicao(`/api/sessions/${encodeURIComponent(s)}`);
      // 2. Fallback para bridge /v1/sessions/{session}/status
      if (!res.ok && res.status === 404) {
        res = await this.requisicao(`/v1/sessions/${encodeURIComponent(s)}/status`);
      }

      if (res.ok) {
        const data = (await res.json()) as {
          status?: string;
          me?: { id?: string };
          phone?: string | null;
          engine?: { engine?: string } | string;
        };
        const rawStatus = String(data.status || "UNKNOWN").toUpperCase();
        const statusMapeado: StatusSessaoWaha["status"] =
          rawStatus === "WORKING"
            ? "WORKING"
            : rawStatus === "SCAN_QR_CODE"
              ? "SCAN_QR_CODE"
              : rawStatus === "STARTING"
                ? "STARTING"
                : rawStatus === "STOPPED"
                  ? "STOPPED"
                  : "UNKNOWN";

        const phone = data.phone || data.me?.id?.split("@")[0] || null;
        const engine = typeof data.engine === "string" ? data.engine : data.engine?.engine || "WEBJS";

        return {
          ok: true,
          status: statusMapeado,
          sessao: s,
          telefoneConectado: phone,
          engine,
          detalhe:
            statusMapeado === "WORKING"
              ? "Sessão conectada e operacional em produção!"
              : "Aguardando leitura de QR Code ou Pareamento por Código.",
        };
      }
    } catch (e) {
      return {
        ok: false,
        status: "UNKNOWN",
        sessao: s,
        engine: "WEBJS",
        detalhe: `Erro ao consultar status: ${e instanceof Error ? e.message : String(e)}`,
      };
    }

    return {
      ok: false,
      status: "STOPPED",
      sessao: s,
      engine: "WEBJS",
      detalhe: "Sessão não iniciada.",
    };
  }

  /**
   * Obtém a imagem do QR Code oficial em Base64 Data URL
   */
  public async obterQrCode(sessao?: string): Promise<QrCodeRespostaWaha> {
    const s = this.sanitizarSessao(sessao);
    try {
      // 1. Rota direta WAHA: /api/{session}/auth/qr?format=image
      let res = await this.requisicao(`/api/${encodeURIComponent(s)}/auth/qr?format=image`, {
        headers: { Accept: "image/png, image/jpeg, */*" },
      });
      if (res.ok) {
        const ct = res.headers.get("content-type") || "image/png";
        if (ct.includes("image/")) {
          const buf = await res.arrayBuffer();
          const b64 = Buffer.from(buf).toString("base64");
          return { ok: true, sessao: s, dataUrl: `data:${ct};base64,${b64}` };
        }
      }

      // 2. Rota Bridge: /v1/sessions/{session}/qr
      res = await this.requisicao(`/v1/sessions/${encodeURIComponent(s)}/qr`);
      if (res.ok) {
        const j = (await res.json()) as { ok?: boolean; dataUrl?: string; mime?: string; base64?: string };
        if (j.dataUrl) return { ok: true, sessao: s, dataUrl: j.dataUrl };
        if (j.base64) {
          const mime = j.mime || "image/png";
          return { ok: true, sessao: s, dataUrl: `data:${mime};base64,${j.base64}` };
        }
      }
    } catch (e) {
      return { ok: false, sessao: s, erro: e instanceof Error ? e.message : "Erro ao carregar QR Code." };
    }

    return { ok: false, sessao: s, erro: "O WAHA ainda está iniciando o Chromium. Tente novamente em instantes." };
  }

  /**
   * Pede código numérico de pareamento (8 dígitos) sem câmera
   */
  public async pedirCodigoPareamento(telefone: string, sessao?: string): Promise<PareamentoCodigoRespostaWaha> {
    const s = this.sanitizarSessao(sessao);
    const numLimpo = this.normalizarTelefone(telefone);
    try {
      // 1. Rota direta WAHA: /api/{session}/auth/request-code
      let res = await this.requisicao(`/api/${encodeURIComponent(s)}/auth/request-code`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phoneNumber: numLimpo }),
      });
      // 2. Rota Bridge: /v1/sessions/{session}/pairing-code
      if (!res.ok) {
        res = await this.requisicao(`/v1/sessions/${encodeURIComponent(s)}/pairing-code`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phoneNumber: numLimpo }),
        });
      }

      if (res.ok) {
        const j = (await res.json()) as { code?: string };
        if (j.code) {
          return { ok: true, sessao: s, codigo: j.code, numero: numLimpo };
        }
      }
    } catch (e) {
      return {
        ok: false,
        sessao: s,
        numero: numLimpo,
        erro: e instanceof Error ? e.message : "Falha ao requisitar código.",
      };
    }

    return { ok: false, sessao: s, numero: numLimpo, erro: "WAHA não gerou o código de pareamento para este número." };
  }

  /**
   * Envia mensagem de texto com simulação de digitação humana
   */
  public async enviarTexto(destinatario: string, texto: string, sessao?: string): Promise<EnvioRespostaWaha> {
    const s = this.sanitizarSessao(sessao);
    const chatId = this.normalizarChatId(destinatario);
    const msg = String(texto || "").trim();

    // Inicia simulação de digitação (Anti-Meta typing indicator)
    try {
      await this.requisicao("/api/startTyping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: s, chatId }),
      }).catch(() => {});
    } catch {}

    try {
      const res = await this.requisicao("/api/sendText", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: s, chatId, text: msg }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        id?: unknown;
        _serialized?: unknown;
        key?: { id?: unknown };
        error?: string;
        message?: string;
      };
      if (res.ok) {
        const idObjeto =
          data.id && typeof data.id === "object" ? (data.id as { id?: unknown; _serialized?: unknown }) : undefined;
        const wamid = [data.id, idObjeto?._serialized, idObjeto?.id, data._serialized, data.key?.id]
          .find((id): id is string => typeof id === "string" && id.trim().length > 0)
          ?.trim();
        if (!wamid)
          return {
            ok: false,
            chatId,
            incerto: true,
            erro: "O WAHA aceitou o envio, mas não devolveu o identificador da mensagem para conciliação.",
          };
        return { ok: true, wamid, chatId };
      }
      return { ok: false, chatId, erro: data.error || data.message || `Erro HTTP ${res.status}` };
    } catch (e) {
      return {
        ok: false,
        chatId,
        incerto: true,
        erro: e instanceof Error ? e.message : "Erro ao enviar texto.",
      };
    }
  }

  /**
   * Envia foto/imagem com legenda
   */
  public async enviarImagem(
    destinatario: string,
    base64OuDataUrl: string,
    legenda?: string,
    tipoMime = "image/png",
    sessao?: string,
  ): Promise<EnvioRespostaWaha> {
    const s = this.sanitizarSessao(sessao);
    const chatId = this.normalizarChatId(destinatario);
    let b64 = base64OuDataUrl.trim();
    if (b64.includes(",")) b64 = b64.split(",")[1] ?? b64;

    try {
      const res = await this.requisicao("/api/sendImage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session: s,
          chatId,
          file: { mimetype: tipoMime, filename: "imagem.png", data: b64 },
          caption: legenda || "",
        }),
      });
      const data = (await res.json()) as { id?: string; error?: string };
      if (res.ok) {
        return { ok: true, wamid: data.id || `waha_img_${Date.now()}`, chatId };
      }
      return { ok: false, chatId, erro: data.error || `Erro HTTP ${res.status}` };
    } catch (e) {
      return { ok: false, chatId, erro: e instanceof Error ? e.message : "Erro ao enviar imagem." };
    }
  }

  /**
   * Download seguro de mídias recebidas (áudios, fotos, contratos)
   */
  public async baixarMidia(
    urlReferencia: string,
    sessao?: string,
  ): Promise<{ buffer: Buffer; contentType: string } | null> {
    const s = this.sanitizarSessao(sessao);
    try {
      const res = await this.requisicao(`/v1/sessions/${encodeURIComponent(s)}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlReferencia }),
      });
      if (res.ok) {
        const j = (await res.json()) as { base64?: string; contentType?: string };
        if (j.base64) {
          return {
            buffer: Buffer.from(j.base64, "base64"),
            contentType: j.contentType || "application/octet-stream",
          };
        }
      }
    } catch {}
    return null;
  }

  /**
   * Reinicia o Chromium da sessão WAHA no GCP
   */
  public async reiniciarSessao(sessao?: string): Promise<{ ok: boolean; detalhe?: string }> {
    const s = this.sanitizarSessao(sessao);
    try {
      const res = await this.requisicao(`/api/sessions/${encodeURIComponent(s)}/restart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      return { ok: res.ok, detalhe: res.ok ? "Sessão reiniciada com sucesso!" : `HTTP ${res.status}` };
    } catch (e) {
      return { ok: false, detalhe: e instanceof Error ? e.message : "Erro ao reiniciar sessão." };
    }
  }

  /**
   * Validação criptográfica de HMAC-SHA512 para webhooks recebidos
   */
  public static verificarHmac(rawBody: Buffer | string, receivedHmac: string, secret: string): boolean {
    const provided = String(receivedHmac || "")
      .replace(/^sha512=/i, "")
      .toLowerCase()
      .trim();
    if (!provided || !secret || !/^[a-f0-9]{128}$/i.test(provided)) return false;
    const bodyBuf = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(String(rawBody), "utf8");
    const expected = crypto.createHmac("sha512", secret).update(bodyBuf).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(provided, "utf8"), Buffer.from(expected, "utf8"));
  }
}

export const wahaCliente = new WahaCliente();
