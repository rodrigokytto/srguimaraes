import type { FastifyInstance } from "fastify";
import { OAuth2Client } from "google-auth-library";
import { z } from "zod";
export async function registrarAgendadorRedes(
  app: FastifyInstance,
  c: {
    conta?: string;
    caminho?: "/api/estudio/producoes/agendar" | "/api/estudio/servidor/agendar";
    audiencia: string;
    habilitado: () => boolean;
    processar: () => Promise<boolean>;
    verificar?: (
      token: string,
      audiencia: string,
    ) => Promise<{ email?: string; email_verified?: boolean; aud?: string; iss?: string; exp?: number }>;
  },
) {
  const cliente = new OAuth2Client();
  const verificar =
    c.verificar ??
    (async (token, audiencia) => {
      const ticket = await cliente.verifyIdToken({ idToken: token, audience: audiencia });
      return z
        .object({
          email: z.string().optional(),
          email_verified: z.boolean().optional(),
          aud: z.string().optional(),
          iss: z.string().optional(),
          exp: z.number().optional(),
        })
        .parse(ticket.getPayload() ?? {});
    });
  app.post(c.caminho ?? "/api/estudio/redes/agendar", { bodyLimit: 1024 }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    if (!c.habilitado() || !c.conta) return reply.code(404).send({ erro: "Agendador não configurado." });
    const auth = req.headers.authorization;
    if (!auth?.startsWith("Bearer ") || auth.length > 12000)
      return reply.code(401).send({ erro: "Identidade do agendador necessária." });
    try {
      const d = await verificar(auth.slice(7), c.audiencia);
      if (
        d.email !== c.conta ||
        d.email_verified !== true ||
        d.aud !== c.audiencia ||
        !["accounts.google.com", "https://accounts.google.com"].includes(d.iss ?? "") ||
        !d.exp ||
        d.exp * 1000 < Date.now()
      )
        return reply.code(403).send({ erro: "Identidade do agendador não autorizada." });
    } catch {
      return reply.code(403).send({ erro: "Identidade do agendador não autorizada." });
    }
    const inicio = Date.now();
    let processados = 0;
    for (let i = 0; i < 6 && Date.now() - inicio < 50000; i++) {
      if (!(await c.processar())) break;
      processados++;
    }
    return { ok: true, processados };
  });
}
