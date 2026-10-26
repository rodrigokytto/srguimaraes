import { type criarModuloFiscal, verificarEventoResend } from "@plataforma/mod-fiscal";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

export async function registrarEmailFiscal(
  app: FastifyInstance,
  config: {
    fiscal: ReturnType<typeof criarModuloFiscal>;
    ambiente: Record<string, string | undefined>;
    habilitado: () => boolean;
    persistente: boolean;
  },
) {
  await app.register(async (rotas) => {
    // Parser isolado: a assinatura depende dos bytes exatos, não de JSON reconstruído.
    rotas.removeContentTypeParser("application/json");
    rotas.addContentTypeParser("application/json", { parseAs: "string" }, (_req, corpo, done) => done(null, corpo));
    rotas.post("/fiscal/email/resend", { bodyLimit: 128 * 1024 }, async (req, reply) => {
      reply.header("cache-control", "no-store");
      const a = config.ambiente;
      const escopo = z
        .object({ tenant: z.string().uuid(), empresa: z.string().uuid(), segredo: z.string().min(16) })
        .safeParse({
          tenant: a.FISCAL_EMAIL_TENANT_ID,
          empresa: a.FISCAL_EMAIL_EMPRESA_ID,
          segredo: a.FISCAL_RESEND_WEBHOOK_SECRET,
        });
      const conta = config.fiscal.saida.identidade();
      if (
        !config.habilitado() ||
        !escopo.success ||
        !conta ||
        config.fiscal.saida.canal() !== "resend" ||
        !config.fiscal.saida.disponivel(escopo.data.tenant, escopo.data.empresa) ||
        (a.NODE_ENV === "production" && !config.persistente)
      )
        return reply.code(503).send({ erro: "Confirmação de e-mail indisponível." });
      let evento: ReturnType<typeof verificarEventoResend>;
      try {
        if (typeof req.body !== "string") throw new Error("Corpo inválido.");
        const header = (nome: string) => (typeof req.headers[nome] === "string" ? (req.headers[nome] as string) : "");
        evento = verificarEventoResend(escopo.data.segredo, req.body, {
          id: header("svix-id"),
          timestamp: header("svix-timestamp"),
          signature: header("svix-signature"),
        });
      } catch {
        return reply.code(401).send({ erro: "Notificação inválida." });
      }
      try {
        if (evento) await config.fiscal.eventosEmail.receber(escopo.data.tenant, escopo.data.empresa, conta, evento);
        return reply.code(202).send({ recebido: true });
      } catch {
        return reply.code(503).send({ erro: "Não foi possível registrar a notificação. Tente novamente." });
      }
    });
  });
}
