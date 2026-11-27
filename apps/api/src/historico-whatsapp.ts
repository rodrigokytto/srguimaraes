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
/** Índice por chatId, telefone e id de mensagem: evita ler todas as conversas da empresa a cada busca ou ack. */
export const TIPO_INDICE_WHATSAPP = "whatsapp_conversa_indice";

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

  /** Procura pelo id da conversa, pelo chatId do WhatsApp ou pelo telefone (só dígitos), sempre pelo índice. */
  async localizar(
    e: EscopoHistoricoWhatsApp,
    referencia: { id?: string; chatId?: string; telefone?: string },
  ): Promise<ConversaHistoricoWhatsApp | null> {
    if (referencia.id) {
      const direta = await this.obter(e, referencia.id);
      if (direta) return direta;
    }
    const chaves: string[] = [];
    if (referencia.chatId) chaves.push(this.indice(e, "chat", referencia.chatId));
    if (referencia.id) {
      chaves.push(this.indice(e, "chat", referencia.id));
      const telId = digitos(referencia.id);
      if (telId.length >= 8) chaves.push(this.indice(e, "tel", telId));
    }
    const tel = digitos(referencia.telefone);
    if (tel.length >= 8) chaves.push(this.indice(e, "tel", tel));
    return this.repositorio.transacao(e.tenant, async (tx) => {
      for (const chave of chaves) {
        const ref = await tx.obter<{ conversaId: string }>(TIPO_INDICE_WHATSAPP, chave, e.empresa);
        if (!ref) continue;
        const c = await tx.obter<ConversaHistoricoWhatsApp>(
          TIPO_CONVERSA_WHATSAPP,
          this.chave(e, ref.conversaId),
          e.empresa,
        );
        if (c) return c;
      }
      return null;
    });
  }

  private indice(e: EscopoHistoricoWhatsApp, tipo: "chat" | "tel" | "msg", valor: string) {
    return `${e.empresa}:${tipo}:${valor}`;
  }

  async salvar(e: EscopoHistoricoWhatsApp, conversa: ConversaHistoricoWhatsApp): Promise<void> {
    const valor = { ...conversa, atualizadaEm: new Date().toISOString() };
    await this.repositorio.transacao(e.tenant, async (tx) => {
      // Só grava índice novo: compara com a versão anterior da conversa (uma leitura), sem regravar o histórico todo.
      const anterior = await tx.obter<ConversaHistoricoWhatsApp>(
        TIPO_CONVERSA_WHATSAPP,
        this.chave(e, conversa.id),
        e.empresa,
      );
      await tx.salvar(TIPO_CONVERSA_WHATSAPP, this.chave(e, conversa.id), e.empresa, valor);
      const ref = { conversaId: conversa.id };
      const indices = new Set<string>();
      if (conversa.chatId && conversa.chatId !== anterior?.chatId) indices.add(this.indice(e, "chat", conversa.chatId));
      const tel = digitos(conversa.telefone);
      if (tel.length >= 8 && tel !== digitos(anterior?.telefone)) indices.add(this.indice(e, "tel", tel));
      const jaIndexadas = new Set((anterior?.mensagens ?? []).map((m) => m.idMensagem).filter(Boolean));
      for (const m of conversa.mensagens)
        if (m.idMensagem && !jaIndexadas.has(m.idMensagem)) indices.add(this.indice(e, "msg", m.idMensagem));
      for (const chave of indices) await tx.salvar(TIPO_INDICE_WHATSAPP, chave, e.empresa, ref);
    });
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
      const ref = await tx.obter<{ conversaId: string }>(
        TIPO_INDICE_WHATSAPP,
        this.indice(e, "msg", idMensagem),
        e.empresa,
      );
      if (!ref) return false;
      const c = await tx.obter<ConversaHistoricoWhatsApp>(
        TIPO_CONVERSA_WHATSAPP,
        this.chave(e, ref.conversaId),
        e.empresa,
      );
      const m = c?.mensagens.find((x) => x.idMensagem === idMensagem);
      if (!c || !m) return false;
      if (ORDEM_STATUS[status] > ORDEM_STATUS[m.statusEntrega]) {
        m.statusEntrega = status;
        await tx.salvar(TIPO_CONVERSA_WHATSAPP, this.chave(e, c.id), e.empresa, {
          ...c,
          atualizadaEm: new Date().toISOString(),
        });
      }
      return true;
    });
  }
}
