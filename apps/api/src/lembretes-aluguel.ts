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
  if (!token || !numero || !/^\d+$/.test(numero) || !versao || !/^v\d+\.\d+$/.test(versao)) return;
  return async (telefone: string, dia: DiaLembrete, parametros: string[]) => {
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
    if (!r.ok) throw new Error(`WhatsApp oficial retornou HTTP ${r.status}.`);
    return z.object({ messages: z.tuple([z.object({ id: z.string().min(1) })]) }).parse(await r.json()).messages[0].id;
  };
}
