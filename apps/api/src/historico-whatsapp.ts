import type { RepositorioRegistros } from "@plataforma/db";
import type { ConversaWhatsAppOficial, MensagemWhatsAppOficial } from "@plataforma/mod-canais";

/** Mensagem do histórico: `idMensagem` é o id devolvido pelo provedor (WAHA) no envio. */
export type MensagemHistoricoWhatsApp = MensagemWhatsAppOficial & { idMensagem?: string };
export type ConversaHistoricoWhatsApp = Omit<ConversaWhatsAppOficial, "mensagens"> & {
  mensagens: MensagemHistoricoWhatsApp[];
  atualizadaEm?: string;
};
export interface EscopoHistoricoWhatsApp {
  tenant: string;
  empresa: string;
}

export const TIPO_CONVERSA_WHATSAPP = "whatsapp_conversa";

const ORDEM_STATUS: Record<MensagemWhatsAppOficial["statusEntrega"], number> = {
  pendente: 0,
  enviado: 1,
  entregue: 2,
  lido: 3,
};
const digitos = (v: string | undefined) => String(v ?? "").replace(/\D/g, "");

/**
 * Histórico de conversas do WhatsApp gravado no repositório da plataforma, por tenant e empresa.
 * Substitui o `Map` em memória (que sumia a cada partida e misturava empresas).
 */
export class HistoricoConversasWhatsApp {
  constructor(private readonly repositorio: RepositorioRegistros) {}

  private chave(e: EscopoHistoricoWhatsApp, id: string) {
    return `${e.empresa}:${id}`;
  }

  listar(e: EscopoHistoricoWhatsApp): Promise<ConversaHistoricoWhatsApp[]> {
    return this.repositorio.transacao(e.tenant, (tx) =>
      tx.listar<ConversaHistoricoWhatsApp>(TIPO_CONVERSA_WHATSAPP, e.empresa),
    );
  }

  async obter(e: EscopoHistoricoWhatsApp, id: string): Promise<ConversaHistoricoWhatsApp | null> {
    return this.repositorio.transacao(e.tenant, (tx) =>
      tx.obter<ConversaHistoricoWhatsApp>(TIPO_CONVERSA_WHATSAPP, this.chave(e, id), e.empresa),
    );
  }

  /** Procura pelo id da conversa, pelo chatId do WhatsApp ou pelo telefone (só dígitos). */
  async localizar(
    e: EscopoHistoricoWhatsApp,
    referencia: { id?: string; chatId?: string; telefone?: string },
  ): Promise<ConversaHistoricoWhatsApp | null> {
    if (referencia.id) {
      const direta = await this.obter(e, referencia.id);
      if (direta) return direta;
    }
    const tel = digitos(referencia.telefone);
    const todas = await this.listar(e);
    return (
      todas.find(
        (c) =>
          (referencia.chatId && c.chatId === referencia.chatId) ||
          (referencia.id && (c.chatId === referencia.id || digitos(c.telefone) === digitos(referencia.id))) ||
          (tel.length >= 8 && digitos(c.telefone) === tel),
      ) ?? null
    );
  }

  async salvar(e: EscopoHistoricoWhatsApp, conversa: ConversaHistoricoWhatsApp): Promise<void> {
    const valor = { ...conversa, atualizadaEm: new Date().toISOString() };
    await this.repositorio.transacao(e.tenant, (tx) =>
      tx.salvar(TIPO_CONVERSA_WHATSAPP, this.chave(e, conversa.id), e.empresa, valor),
    );
  }

  /**
   * Confirmação do provedor (ack do WAHA): muda o status da mensagem enviada com esse id.
   * Só avança (enviado → entregue → lido); nunca volta. Devolve se encontrou a mensagem.
   */
  async confirmarEntrega(
    e: EscopoHistoricoWhatsApp,
    idMensagem: string,
    status: "entregue" | "lido",
  ): Promise<boolean> {
    return this.repositorio.transacao(e.tenant, async (tx) => {
      const conversas = await tx.listar<ConversaHistoricoWhatsApp>(TIPO_CONVERSA_WHATSAPP, e.empresa);
      for (const c of conversas) {
        const m = c.mensagens.find((x) => x.idMensagem === idMensagem);
        if (!m) continue;
        if (ORDEM_STATUS[status] > ORDEM_STATUS[m.statusEntrega]) {
          m.statusEntrega = status;
          await tx.salvar(TIPO_CONVERSA_WHATSAPP, this.chave(e, c.id), e.empresa, {
            ...c,
            atualizadaEm: new Date().toISOString(),
          });
        }
        return true;
      }
      return false;
    });
  }
}
