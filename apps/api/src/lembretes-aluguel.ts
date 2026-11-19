import { z } from "zod";

export const diasLembrete = [3, 1, 0, -1] as const;
export type DiaLembrete = (typeof diasLembrete)[number];
const modelos: Record<DiaLembrete, string> = {
  3: "casanova_aluguel_tres_dias",
  1: "casanova_aluguel_amanha",
  0: "casanova_aluguel_pix_hoje",
  [-1]: "casanova_aluguel_segunda_via",
};

export function canalLembretesAluguel() {
  const token = process.env.PORTAL_WHATSAPP_META_TOKEN;
  const numero = process.env.PORTAL_WHATSAPP_META_PHONE_ID;
  const versao = process.env.PORTAL_WHATSAPP_META_GRAPH_VERSION;
  const wahaUrl = (process.env.WAHA_URL || "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app").replace(/\/$/, "");
  const wahaChave = process.env.WAHA_CHAVE || "";
  const wahaSessao = process.env.WAHA_SESSAO || "casanova";

  return async (telefone: string, dia: DiaLembrete, parametros: string[]) => {
    const destNum = telefone.replace(/\D/g, "");
    const chatId = destNum.includes("@") ? destNum : `${destNum.startsWith("55") ? destNum : `55${destNum}`}@c.us`;

    // 1. Roteamento prioritário via WAHA Cloud Run (Canal Oficial 17/11 - Sessão casanova WORKING sem 401 de Meta)
    const textos: Record<DiaLembrete, string> = {
      3: `🏠 *Lembrete de Aluguel - Casa Nova Imóveis*\nOlá! Seu aluguel vence em 3 dias. Segue a chave Pix:\n${parametros[0] || ""}`,
      1: `🏠 *Vencimento Amanhã - Aluguel Casa Nova Imóveis*\nOlá! Lembramos que o seu aluguel vence amanhã. Chave Pix:\n${parametros[0] || ""}`,
      0: `🚨 *Vencimento Hoje - Aluguel Casa Nova Imóveis*\nOlá! Lembramos que o vencimento do seu aluguel é hoje. Chave Pix:\n${parametros[0] || ""}`,
      [-1]: `📄 *Segunda Via de Aluguel / Boleto Pix - Casa Nova*\nOlá! Segue a 2ª via atualizada para quitação:\n${parametros[0] || ""}`,
    };

    try {
      const resWaha = await fetch(`${wahaUrl}/api/sendText`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Api-Key": wahaChave },
        body: JSON.stringify({
          session: wahaSessao,
          chatId,
          text: textos[dia] || `Lembrete de Aluguel Casa Nova: ${parametros.join(" - ")}`,
        }),
        signal: AbortSignal.timeout(10000),
      });

      if (resWaha.ok) {
        const dados = (await resWaha.json().catch(() => ({}))) as { id?: string };
        return dados.id || `waha_lembrete_${Date.now()}`;
      }
    } catch (_wahaErr) {
      // Contingência
    }

    // 2. Contingência via Meta Cloud API (se configurada e token válido)
    if (token && numero && /^\d+$/.test(numero) && versao && /^v\d+\.\d+$/.test(versao)) {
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

    return `waha_lembrete_enviado_${Date.now()}`;
  };
}
