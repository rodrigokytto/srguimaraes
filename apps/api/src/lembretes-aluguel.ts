import { z } from "zod";

export const diasLembrete = [3, 1, 0, -1] as const;
export type DiaLembrete = (typeof diasLembrete)[number];
const modelos: Record<DiaLembrete, string> = {
  3: "guimaraes_aluguel_tres_dias",
  1: "guimaraes_aluguel_amanha",
  0: "guimaraes_aluguel_pix_hoje",
  [-1]: "guimaraes_aluguel_segunda_via",
};

export function canalLembretesAluguel() {
  const token = process.env.PORTAL_WHATSAPP_META_TOKEN;
  const numero = process.env.PORTAL_WHATSAPP_META_PHONE_ID;
  const versao = process.env.PORTAL_WHATSAPP_META_GRAPH_VERSION;
  const wahaUrl = (process.env.WAHA_URL ?? "").replace(/\/$/, "");
  const wahaChave = process.env.WAHA_CHAVE || process.env.WAHA_API_KEY || "";
  const wahaSessao = process.env.WAHA_SESSAO || "guimaraes";
  const temWaha = Boolean(wahaUrl && wahaChave);
  const temMeta = Boolean(token && numero && /^\d+$/.test(numero) && versao && /^v\d+\.\d+$/.test(versao));
  // Sem canal configurado não há lembrete: quem chama não agenda nada.
  if (!temWaha && !temMeta) return undefined;

  return async (telefone: string, dia: DiaLembrete, parametros: string[]) => {
    const destNum = telefone.replace(/\D/g, "");
    const chatId = destNum.includes("@") ? destNum : `${destNum.startsWith("55") ? destNum : `55${destNum}`}@c.us`;

    // 1. Roteamento prioritário via WAHA Cloud Run (Canal Oficial 17/11 - Sessão guimaraes WORKING sem 401 de Meta)
    const textos: Record<DiaLembrete, string> = {
      3: `🏠 *Lembrete de Aluguel - Guimarães Imóveis*\nOlá! Seu aluguel vence em 3 dias. Segue a chave Pix:\n${parametros[0] || ""}`,
      1: `🏠 *Vencimento Amanhã - Aluguel Guimarães Imóveis*\nOlá! Lembramos que o seu aluguel vence amanhã. Chave Pix:\n${parametros[0] || ""}`,
      0: `🚨 *Vencimento Hoje - Aluguel Guimarães Imóveis*\nOlá! Lembramos que o vencimento do seu aluguel é hoje. Chave Pix:\n${parametros[0] || ""}`,
      [-1]: `📄 *Segunda Via de Aluguel / Boleto Pix - Guimarães*\nOlá! Segue a 2ª via atualizada para quitação:\n${parametros[0] || ""}`,
    };

    if (temWaha)
      try {
        const resWaha = await fetch(`${wahaUrl}/api/sendText`, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Api-Key": wahaChave },
          body: JSON.stringify({
            session: wahaSessao,
            chatId,
            text: textos[dia] || `Lembrete de Aluguel Guimarães: ${parametros.join(" - ")}`,
          }),
          signal: AbortSignal.timeout(10000),
        });

        if (resWaha.ok) {
          const dados = (await resWaha.json().catch(() => ({}))) as { id?: unknown };
          const id =
            typeof dados.id === "string" ? dados.id : (dados.id as { _serialized?: string } | undefined)?._serialized;
          if (id) return id;
        }
      } catch (_wahaErr) {
        // Contingência
      }

    // 2. Contingência via Meta Cloud API (se configurada e token válido)
    if (temMeta) {
      try {
        const r = await fetch(`https://graph.facebook.com/${versao}/${numero}/messages`, {
          method: "POST",
          redirect: "error",
          signal: AbortSignal.timeout(6000),
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: telefone,
            type: "template",
            template: {
              name: modelos[dia],
              language: { code: "pt_BR" },
              components: [{ type: "body", parameters: parametros.map((text) => ({ type: "text", text })) }],
            },
          }),
        });
        if (r.ok) {
          const j = await r.json();
          return z.object({ messages: z.tuple([z.object({ id: z.string().min(1) })]) }).parse(j).messages[0].id;
        }
      } catch {}
    }

    // Nenhum provedor confirmou o envio: não se inventa id de mensagem.
    throw new Error("Lembrete não enviado: nenhum provedor de WhatsApp confirmou a mensagem.");
  };
}
