import { describe, expect, it, vi } from "vitest";
import { EmailResendFiscal } from "./resend.ts";
import type { EntregaFiscal, MensagemFiscal } from "./saida.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
const ID = "00000000-0000-4000-8000-000000000099";
const entrega: EntregaFiscal = {
  id: "entrega-ficticia",
  tipo: "recibo",
  documentoId: "recibo-teste",
  empresaId: E,
  autor: "teste",
  destinatario: { nome: "Pessoa fictícia", email: "teste@example.invalid" },
  estado: "enviando",
  tentativas: 1,
  proximaEm: 0,
  criadoEm: "2026-10-26T14:00:00Z",
  atualizadoEm: "2026-10-26T14:00:00Z",
};
const mensagem: MensagemFiscal = {
  assunto: "Recibo fictício",
  texto: "Documento de teste",
  anexos: [{ nome: "recibo.pdf", tipo: "application/pdf", base64: Buffer.from("%PDF-teste").toString("base64") }],
};
const config = { token: "re_token_ficticio", remetente: "fiscal@example.invalid", tenantId: T, empresaId: E };
describe("Resend fiscal", () => {
  it("envia anexos em memória com chave idempotente estável e vínculo de empresa", async () => {
    const enviar = vi.fn<typeof fetch>(async () => Response.json({ id: ID }));
    const transporte = new EmailResendFiscal(config, enviar);
    expect(transporte.disponivel(T, E)).toBe(true);
    expect(transporte.disponivel("00000000-0000-4000-8000-000000000002", E)).toBe(false);
    await transporte.enviar(entrega, mensagem);
    await transporte.enviar(entrega, mensagem);
    expect(enviar.mock.calls[0]![1]?.headers).toEqual(enviar.mock.calls[1]![1]?.headers);
    expect(enviar.mock.calls[0]![0]).toBe("https://api.resend.com/emails");
    expect(enviar.mock.calls[0]![1]?.redirect).toBe("error");
    expect(enviar.mock.calls[0]![1]?.body).toBe(enviar.mock.calls[1]![1]?.body);
    const corpo = JSON.parse(String(enviar.mock.calls[0]![1]?.body));
    expect(corpo).toMatchObject({
      to: ["teste@example.invalid"],
      text: mensagem.texto,
      attachments: [{ filename: "recibo.pdf", content: mensagem.anexos[0]!.base64 }],
    });
    expect(corpo.attachments[0]).not.toHaveProperty("path");
    await expect(
      transporte.enviar({ ...entrega, empresaId: "00000000-0000-4000-8000-000000000012" }, mensagem),
    ).rejects.toThrow();
  });
  it("classifica falhas sem expor respostas que contenham dados pessoais", async () => {
    const enviar = vi.fn<typeof fetch>();
    const transporte = new EmailResendFiscal(config, enviar);
    for (const [status, tipo] of [
      [429, "temporaria"],
      [503, "temporaria"],
      [null, "temporaria"],
      [401, "definitiva"],
      [422, "definitiva"],
      [409, "incerta"],
    ] as const) {
      if (status === null) enviar.mockRejectedValueOnce(new Error("Dados privados"));
      else enviar.mockResolvedValueOnce(Response.json({ message: "Dados privados" }, { status }));
      await expect(transporte.enviar(entrega, mensagem)).rejects.toMatchObject({ tipo });
    }
  });
});
