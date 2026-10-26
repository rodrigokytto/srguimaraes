import { createHmac } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { EventosEmailFiscal, verificarEventoResend } from "./eventos-email.ts";
import { type EntregaFiscal, enfileirarDocumento } from "./saida.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
const P = "00000000-0000-4000-8000-000000000099";
const segredo = `whsec_${Buffer.from("segredo-ficticio-para-teste").toString("base64")}`;
function assinar(payload: string, timestamp = String(Math.floor(Date.now() / 1000))) {
  const id = "msg_evento_ficticio";
  return {
    id,
    timestamp,
    signature: `v1,${createHmac("sha256", Buffer.from(segredo.slice(6), "base64"))
      .update(`${id}.${timestamp}.${payload}`)
      .digest("base64")}`,
  };
}
const corpo = JSON.stringify({
  type: "email.delivered",
  created_at: "2026-10-26T14:10:00Z",
  data: { email_id: P, to: ["privado@example.invalid"], subject: "Privado" },
});
describe("Confirmações de e-mail fiscal", () => {
  it("verifica o corpo exato, assinatura e prazo; descarta dados pessoais", () => {
    const evento = verificarEventoResend(segredo, corpo, assinar(corpo));
    expect(evento).toMatchObject({ estado: "entregue", provedorId: P });
    expect(JSON.stringify(evento)).not.toContain("privado");
    expect(() => verificarEventoResend(segredo, `${corpo} `, assinar(corpo))).toThrow();
    expect(() => verificarEventoResend(segredo, corpo, assinar(corpo, "1"))).toThrow();
    expect(() =>
      verificarEventoResend(segredo, corpo, assinar(corpo, String(Math.floor(Date.now() / 1000) + 600))),
    ).toThrow();
    const h = assinar(corpo);
    expect(verificarEventoResend(segredo, corpo, { ...h, signature: `v2,invalida ${h.signature}` })).toMatchObject({
      estado: "entregue",
    });
    expect(() => verificarEventoResend(segredo, corpo, { ...h, id: "msg_adulterado" })).toThrow();
    const abertura = corpo.replace("email.delivered", "email.opened");
    expect(verificarEventoResend(segredo, abertura, assinar(abertura))).toBeNull();
  });
  it("deduplica, concilia eventos antecipados e não regride entrega confirmada", async () => {
    const repo = new RegistrosMemoria(),
      eventos = new EventosEmailFiscal(repo);
    const evento = verificarEventoResend(segredo, corpo, assinar(corpo))!;
    // Eventos de outra conta antiga não podem ocupar toda a rodada de conciliação.
    await repo.transacao(T, async (tx) => {
      for (let i = 0; i < 101; i++)
        await tx.salvar("evento_email", `desconhecido-${i}`, E, {
          ...evento,
          id: `antigo-${i}`,
          empresaId: E,
          transporteId: "conta-antiga",
          em: "2026-10-25T14:00:00Z",
        });
    });
    await eventos.receber(T, E, "conta", evento);
    const entrega = await repo.transacao(T, async (tx) => {
      const d = await enfileirarDocumento(tx, {
        empresaId: E,
        tipo: "recibo",
        documentoId: "teste",
        autor: "teste",
        destinatario: { nome: "Pessoa fictícia", email: "teste@example.invalid" },
      });
      Object.assign(d, { estado: "aceito", transporte: "resend", transporteId: "conta", provedorId: P });
      await tx.salvar("entrega", d.id, E, d);
      return d;
    });
    await eventos.reconciliar(T, E);
    await eventos.receber(T, E, "conta", evento);
    await eventos.receber(T, E, "conta", {
      ...evento,
      id: "evento-atrasado",
      estado: "aceito",
      em: "2026-10-26T14:20:00Z",
      hash: "outro",
    });
    expect((await repo.transacao(T, (tx) => tx.obter<EntregaFiscal>("entrega", entrega.id)))?.estado).toBe("entregue");
    expect(await repo.transacao(T, (tx) => tx.listar("evento_email", E))).toHaveLength(103);
    await expect(eventos.receber(T, E, "conta", { ...evento, hash: "adulterado" })).rejects.toThrow();
    await eventos.receber(T, E, "outra-conta", { ...evento, id: "reclamacao", estado: "reclamado" });
    await eventos.receber(T, "00000000-0000-4000-8000-000000000012", "conta", {
      ...evento,
      id: "devolucao",
      estado: "devolvido",
    });
    expect((await repo.transacao(T, (tx) => tx.obter<EntregaFiscal>("entrega", entrega.id)))?.estado).toBe("entregue");
  });
});
