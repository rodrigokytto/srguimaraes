import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { lerWebhook } from "./meta.ts";
import {
  aplicarStatus,
  assinaturaValida,
  chaveTelefone,
  formatarProtocolo,
  janelaAberta,
  mascararTelefone,
  mascararTexto,
  pareceReceita,
  pedidoHumano,
  pedidoOptOut,
  preencherTemplate,
  proximaTentativa,
  situacaoSla,
  textoIgual,
  variaveisTemplate,
} from "./regras.ts";

const SEGREDO = "segredo-de-teste-do-app";
const assinar = (corpo: string, segredo = SEGREDO) =>
  `sha256=${createHmac("sha256", segredo).update(corpo).digest("hex")}`;

describe("regras do atendimento", () => {
  it("assinatura X-Hub-Signature-256: aceita só HMAC do corpo bruto com o app secret", () => {
    const corpo = '{"object":"whatsapp_business_account","entry":[]}';
    expect(assinaturaValida(Buffer.from(corpo), assinar(corpo), SEGREDO)).toBe(true);
    expect(assinaturaValida(corpo, assinar(corpo), SEGREDO)).toBe(true);
    // Corpo re-serializado (espaços diferentes) já não confere: a validação é sobre os bytes recebidos.
    expect(assinaturaValida(JSON.stringify(JSON.parse(corpo), null, 1), assinar(corpo), SEGREDO)).toBe(false);
    expect(assinaturaValida(corpo, assinar(corpo, "outro-segredo"), SEGREDO)).toBe(false);
    expect(assinaturaValida(corpo, undefined, SEGREDO)).toBe(false);
    expect(assinaturaValida(corpo, "sha256=abc", SEGREDO)).toBe(false);
    expect(assinaturaValida(corpo, assinar(corpo).replace("sha256=", "sha1="), SEGREDO)).toBe(false);
    expect(assinaturaValida(corpo, assinar(corpo), "")).toBe(false);
  });

  it("compara token de verificação sem atalho", () => {
    expect(textoIgual("abc", "abc")).toBe(true);
    expect(textoIgual("abc", "abd")).toBe(false);
    expect(textoIgual("abc", "abcd")).toBe(false);
  });

  it("janela de 24 h conta da última mensagem do cliente", () => {
    const agora = new Date("2026-10-21T15:00:00Z");
    expect(janelaAberta("2026-10-20T15:00:01Z", agora)).toBe(true);
    expect(janelaAberta("2026-10-20T15:00:00Z", agora)).toBe(false);
    expect(janelaAberta(null, agora)).toBe(false);
  });

  it("status só avança, inclusive fora de ordem", () => {
    expect(aplicarStatus("enviado", "read")).toBe("lido");
    expect(aplicarStatus("lido", "delivered")).toBe("lido");
    expect(aplicarStatus("entregue", "sent")).toBe("entregue");
    expect(aplicarStatus("enviado", "failed")).toBe("falhou");
    expect(aplicarStatus("lido", "failed")).toBe("lido");
    expect(aplicarStatus("falhou", "delivered")).toBe("entregue");
  });

  it("backoff de tentativas e fim das automáticas", () => {
    const agora = new Date("2026-10-21T15:00:00Z");
    expect(proximaTentativa(1, agora)).toBe("2026-10-21T15:00:30.000Z");
    expect(proximaTentativa(5, agora)).toBe("2026-10-21T17:00:00.000Z");
    expect(proximaTentativa(6, agora)).toBeNull();
  });

  it("reconhece descadastro, pedido de humano e possível receita", () => {
    for (const t of ["PARAR", "Sair.", "stop", "não quero mais"]) expect(pedidoOptOut(t)).toBe(true);
    expect(pedidoOptOut("vou sair agora e volto depois")).toBe(false);
    for (const t of ["Quero falar com um atendente", "falar com atendente", "pode chamar um corretor?", "humano"])
      expect(pedidoHumano(t)).toBe(true);
    expect(pedidoHumano("qual o valor do aluguel?")).toBe(false);
    expect(pareceReceita("OD esf -1,25 cil -0,50 eixo 90")).toBe(true);
    expect(pareceReceita("segue minha receita dos óculos")).toBe(true);
    expect(pareceReceita("meu grau é -2,00 no olho esquerdo")).toBe(true);
    expect(pareceReceita("quanto custa a armação?")).toBe(false);
    expect(pareceReceita("receita de bolo")).toBe(false);
  });

  it("mascara telefone e texto para log e guarda descadastro sem o número", () => {
    expect(mascararTelefone("+5565900000001")).toBe("+55 65 *****-0001");
    expect(mascararTexto("olá mundo")).toBe("[9 caracteres]");
    const chave = chaveTelefone("+5565900000001");
    expect(chave).toHaveLength(32);
    expect(chave).not.toContain("999998888");
    expect(chaveTelefone("5565999998888")).toBe(chave);
  });

  it("SLA de primeira resposta, protocolo e variáveis de template", () => {
    const agora = new Date("2026-10-21T15:00:00Z");
    const base = { abertaEm: "2026-10-21T14:50:00Z", primeiraRespostaEm: null, estado: "na_fila" as const };
    expect(situacaoSla(base, 15, agora)).toBe("dentro");
    expect(situacaoSla(base, 11, agora)).toBe("vencendo");
    expect(situacaoSla(base, 5, agora)).toBe("estourado");
    expect(situacaoSla({ ...base, primeiraRespostaEm: "2026-10-21T14:55:00Z" }, 15, agora)).toBe("cumprido");
    expect(formatarProtocolo(2026, 42)).toBe("ATD-2026-000042");
    expect(variaveisTemplate("Olá {{1}}, protocolo {{2}}")).toBe(2);
    expect(preencherTemplate("Olá {{1}}, protocolo {{2}}", ["Ana", "X"])).toBe("Olá Ana, protocolo X");
  });

  it("lê mensagens e status do webhook e ignora o que não é WhatsApp", () => {
    const corpo = {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "1",
          changes: [
            {
              field: "messages",
              value: {
                metadata: { phone_number_id: "123456" },
                contacts: [{ wa_id: "5565900000001", profile: { name: "Fulano" } }],
                messages: [
                  { from: "5565900000001", id: "wamid.A", timestamp: "1792594800", type: "text", text: { body: "oi" } },
                  { from: "5565900000001", id: "wamid.B", timestamp: "1792594800", type: "audio", audio: { id: "m1" } },
                  { from: "5565900000001", id: "wamid.C", timestamp: "1792594800", type: "sticker", sticker: {} },
                ],
                statuses: [
                  { id: "wamid.S", status: "failed", timestamp: "1792594800", errors: [{ code: 131026, title: "x" }] },
                ],
              },
            },
          ],
        },
      ],
    };
    const r = lerWebhook(corpo);
    expect(r.mensagens.map((m) => [m.tipo, m.nomePerfil])).toEqual([
      ["texto", "Fulano"],
      ["audio", "Fulano"],
      ["outro", "Fulano"],
    ]);
    expect(r.status[0]).toMatchObject({ status: "failed", erro: "131026 x" });
    expect(lerWebhook({ object: "page", entry: [] })).toEqual({ mensagens: [], status: [] });
    expect(lerWebhook("lixo")).toEqual({ mensagens: [], status: [] });
  });
});
