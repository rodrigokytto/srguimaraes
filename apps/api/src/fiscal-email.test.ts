import { createHmac } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { criarModuloFiscal } from "@plataforma/mod-fiscal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarEmailFiscal } from "./fiscal-email.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
const segredo = `whsec_${Buffer.from("segredo-ficticio-para-teste").toString("base64")}`;
describe("HTTP de confirmação fiscal", () => {
  it("exige assinatura, fixa escopo no servidor e preserva o parser das outras rotas", async () => {
    const repo = new RegistrosMemoria();
    const fiscal = criarModuloFiscal({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Fictícia" }),
      producao: false,
      nfse: { ambiente: "homologacao", producaoLiberada: false, padraoMunicipalValidado: false },
      transporteEmail: {
        nome: "resend",
        identidade: "conta-ficticia",
        disponivel: (t, e) => t === T && e === E,
        enviar: async () => ({ id: "ficticio" }),
      },
    });
    const app = Fastify();
    app.post("/outra", async (req) => ({ objeto: typeof req.body === "object" }));
    const ambiente = { FISCAL_EMAIL_TENANT_ID: T, FISCAL_EMAIL_EMPRESA_ID: E, FISCAL_RESEND_WEBHOOK_SECRET: segredo };
    await registrarEmailFiscal(app, { fiscal, ambiente, habilitado: () => true, persistente: false });
    const payload = JSON.stringify({
      type: "email.delivered",
      created_at: "2026-10-26T14:00:00Z",
      tenant: "outro",
      empresa: "outra",
      data: { email_id: "00000000-0000-4000-8000-000000000099" },
    });
    const timestamp = String(Math.floor(Date.now() / 1000)),
      id = "msg_teste_http";
    const headers = {
      "content-type": "application/json",
      "svix-id": id,
      "svix-timestamp": timestamp,
      "svix-signature": `v1,${createHmac("sha256", Buffer.from(segredo.slice(6), "base64"))
        .update(`${id}.${timestamp}.${payload}`)
        .digest("base64")}`,
    };
    try {
      expect(
        (
          await app.inject({
            method: "POST",
            url: "/fiscal/email/resend",
            payload,
            headers: { "content-type": "application/json" },
          })
        ).statusCode,
      ).toBe(401);
      expect((await app.inject({ method: "POST", url: "/fiscal/email/resend", payload, headers })).statusCode).toBe(
        202,
      );
      expect((await app.inject({ method: "POST", url: "/fiscal/email/resend", payload, headers })).statusCode).toBe(
        202,
      );
      expect(await repo.transacao(T, (tx) => tx.listar("evento_email", E))).toHaveLength(1);
      expect((await app.inject({ method: "POST", url: "/outra", payload: { teste: true } })).json()).toEqual({
        objeto: true,
      });
      expect(
        (await app.inject({ method: "POST", url: "/fiscal/email/resend", payload: `${payload} `, headers })).statusCode,
      ).toBe(401);
      ambiente.FISCAL_RESEND_WEBHOOK_SECRET = "";
      expect((await app.inject({ method: "POST", url: "/fiscal/email/resend", payload, headers })).statusCode).toBe(
        503,
      );
    } finally {
      await app.close();
    }
  });
});
