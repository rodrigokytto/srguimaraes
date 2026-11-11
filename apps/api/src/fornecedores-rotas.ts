import { createHash } from "node:crypto";
import type { criarPortalFornecedores } from "@plataforma/mod-construtora";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

export function registrarPortalFornecedores(app: FastifyInstance, servico: ReturnType<typeof criarPortalFornecedores>) {
  const tentativas = new Map<string, { inicio: number; total: number }>();
  let ultimaLimpeza = 0;
  function chaveConvite(req: FastifyRequest) {
    const autorizacao = req.headers.authorization;
    return autorizacao && /^Bearer [a-f0-9-]{36}\.[a-f0-9]{64}\.[a-f0-9]{64}$/.test(autorizacao)
      ? createHash("sha256").update(autorizacao).digest("hex")
      : undefined;
  }
  app.register(async (rotas) => {
    rotas.addHook("onRequest", async (req, reply) => {
      reply
        .header("cache-control", "no-store")
        .header("referrer-policy", "no-referrer")
        .header("x-content-type-options", "nosniff");
      const agora = Date.now();
      if (agora - ultimaLimpeza >= 5_000) {
        for (const [chave, v] of tentativas) if (agora - v.inicio >= 60_000) tentativas.delete(chave);
        ultimaLimpeza = agora;
      }
      // Credenciais ainda não aceitas compartilham a cota do IP. Após a validação, cada convite tem a sua.
      const convite = chaveConvite(req);
      const chave = convite && tentativas.has(convite) ? convite : req.ip;
      const anterior = tentativas.get(chave);
      const v = anterior && agora - anterior.inicio < 60_000 ? anterior : { inicio: agora, total: 0 };
      if (v.total >= 40 || (!anterior && tentativas.size >= 10_000))
        return reply.code(429).send({ erro: "Aguarde um minuto antes de tentar novamente." });
      v.total++;
      tentativas.set(chave, v);
    });
    rotas.addHook("onResponse", async (req, reply) => {
      if (reply.statusCode < 200 || reply.statusCode >= 300 || tentativas.size >= 10_000) return;
      const chave = chaveConvite(req);
      if (chave && !tentativas.has(chave)) tentativas.set(chave, { inicio: Date.now(), total: 1 });
    });
    function acesso(req: FastifyRequest) {
      const a = req.headers.authorization;
      if (!a?.startsWith("Bearer ") || a.length > 250) throw Error("Abra novamente o convite recebido por e-mail.");
      return a.slice(7);
    }
    rotas.setErrorHandler((erro, _req, reply) => {
      const e = erro as Error;
      return reply
        .code(400)
        .send({ erro: e instanceof z.ZodError ? "Confira os campos obrigatórios da proposta." : e.message });
    });
    rotas.post("/api/fornecedor/acessar", async (req) => servico.acessar(acesso(req)));
    rotas.post("/api/fornecedor/proposta", { bodyLimit: 128 * 1024 }, async (req) =>
      servico.propor(acesso(req), req.body as Parameters<typeof servico.propor>[1]),
    );
    rotas.post("/api/fornecedor/anexo", { bodyLimit: 7 * 1024 * 1024 }, async (req) => {
      const i = z
        .object({
          nome: z.string().min(1).max(160),
          mime: z.enum(["application/pdf", "image/png", "image/jpeg"]),
          conteudoBase64: z
            .string()
            .min(4)
            .max(7 * 1024 * 1024)
            .regex(/^[A-Za-z0-9+/]*={0,2}$/),
        })
        .strict()
        .parse(req.body);
      return servico.anexar(acesso(req), i.nome, i.mime, Buffer.from(i.conteudoBase64, "base64"));
    });
  });
}
