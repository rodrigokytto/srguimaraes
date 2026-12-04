/**
 * Rotas públicas da assinatura eletrônica (sem login): abrir o documento pelo link, pedir o código, assinar,
 * recusar e verificar a autenticidade pelo código impresso no PDF. O tenant vem do site do endereço acessado.
 */
import type { ServicoAssinaturas } from "@plataforma/mod-documentos";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

type Site = { tenantId: string } | null;

const janela = 15 * 60_000;
const tentativas = new Map<string, number[]>();
/** Limite simples por IP e ação (o código de 6 dígitos já tem limite próprio por signatário). */
function excedeu(chave: string, maximo: number) {
  const agora = Date.now();
  const lista = (tentativas.get(chave) ?? []).filter((t) => t > agora - janela);
  if (lista.length >= maximo) return true;
  lista.push(agora);
  tentativas.set(chave, lista);
  if (tentativas.size > 20_000)
    for (const [k, v] of tentativas) if (!v.some((t) => t > agora - janela)) tentativas.delete(k);
  return false;
}

export function registrarAssinaturaPublica(
  app: FastifyInstance,
  deps: { servico: () => ServicoAssinaturas | null; resolverSite: (host: string) => Promise<Site> },
) {
  const contexto = async (req: FastifyRequest, reply: FastifyReply) => {
    const servico = deps.servico();
    if (!servico) {
      reply.code(404).send({ erro: "Assinatura eletrônica não disponível." });
      return null;
    }
    const site = await deps.resolverSite(req.hostname.split(":")[0] ?? "");
    if (!site) {
      reply.code(404).send({ erro: "Endereço não reconhecido." });
      return null;
    }
    reply.header("cache-control", "no-store");
    reply.header("x-robots-tag", "noindex, nofollow");
    reply.header("referrer-policy", "no-referrer");
    return { servico, tenant: site.tenantId };
  };
  const rede = (req: FastifyRequest) => ({
    ip: req.ip ?? null,
    navegador: String(req.headers["user-agent"] ?? "").slice(0, 300) || null,
  });
  const falha = (reply: FastifyReply, e: unknown) => {
    const nome = (e as Error)?.name;
    if (nome === "ErroAssinatura" || nome === "ErroDocumentos")
      return reply.code(400).send({ erro: (e as Error).message });
    throw e;
  };
  const token = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{40,64}$/) });

  app.get("/assinar/api/:token", async (req, reply) => {
    const c = await contexto(req, reply);
    if (!c) return;
    const p = token.safeParse(req.params);
    if (!p.success) return reply.code(400).send({ erro: "Link de assinatura inválido." });
    if (excedeu(`abrir:${req.ip}`, 120))
      return reply.code(429).send({ erro: "Muitas tentativas. Aguarde alguns minutos." });
    try {
      return await c.servico.abrir(c.tenant, p.data.token, rede(req));
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.get("/assinar/api/:token/pdf", async (req, reply) => {
    const c = await contexto(req, reply);
    if (!c) return;
    const p = token.safeParse(req.params);
    if (!p.success) return reply.code(400).send({ erro: "Link de assinatura inválido." });
    try {
      if (excedeu(`pdf:${c.tenant}:${req.ip}`, 60))
        return reply.header("retry-after", "900").code(429).send({ erro: "Muitas consultas. Aguarde alguns minutos." });
      const r = await c.servico.pdfPublico(c.tenant, p.data.token);
      return reply
        .header("content-type", "application/pdf")
        .header("content-disposition", `inline; filename="${r.nomeArquivo.replace(/[^\w.-]/g, "_")}"`)
        .send(Buffer.from(r.bytes));
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.post("/assinar/api/:token/codigo", async (req, reply) => {
    const c = await contexto(req, reply);
    if (!c) return;
    const p = token.safeParse(req.params);
    if (!p.success) return reply.code(400).send({ erro: "Link de assinatura inválido." });
    if (excedeu(`codigo:${req.ip}`, 10))
      return reply.code(429).send({ erro: "Muitas tentativas. Aguarde alguns minutos." });
    try {
      return await c.servico.enviarCodigo(c.tenant, p.data.token);
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.post("/assinar/api/:token/assinar", async (req, reply) => {
    const c = await contexto(req, reply);
    if (!c) return;
    const p = token.safeParse(req.params);
    const corpo = z
      .object({
        cpf: z.string().max(20),
        codigo: z.string().max(10),
        aceite: z.literal(true),
        posicao: z
          .object({
            latitude: z.number().min(-90).max(90),
            longitude: z.number().min(-180).max(180),
            precisaoMetros: z.number().min(0).max(1_000_000),
          })
          .strict()
          .optional(),
      })
      .safeParse(req.body);
    if (!p.success) return reply.code(400).send({ erro: "Link de assinatura inválido." });
    if (!corpo.success) return reply.code(400).send({ erro: "Informe CPF, código e o aceite do termo." });
    if (excedeu(`assinar:${req.ip}`, 20))
      return reply.code(429).send({ erro: "Muitas tentativas. Aguarde alguns minutos." });
    try {
      return await c.servico.assinar(c.tenant, p.data.token, corpo.data, rede(req));
    } catch (e) {
      return falha(reply, e);
    }
  });

  app.post("/assinar/api/:token/recusar", async (req, reply) => {
    const c = await contexto(req, reply);
    if (!c) return;
    const p = token.safeParse(req.params);
    const corpo = z.object({ motivo: z.string().max(500) }).safeParse(req.body);
    if (!p.success || !corpo.success) return reply.code(400).send({ erro: "Dados inválidos." });
    try {
      if (excedeu(`recusar:${c.tenant}:${req.ip}`, 20))
        return reply
          .header("retry-after", "900")
          .code(429)
          .send({ erro: "Muitas tentativas. Aguarde alguns minutos." });
      return await c.servico.recusar(c.tenant, p.data.token, corpo.data.motivo, rede(req));
    } catch (e) {
      return falha(reply, e);
    }
  });

  const codigo = z.object({ codigo: z.string().min(6).max(36) });
  app.get("/verificar-assinatura/api/:codigo", async (req, reply) => {
    const c = await contexto(req, reply);
    if (!c) return;
    const p = codigo.safeParse(req.params);
    if (!p.success) return reply.code(400).send({ erro: "Código inválido." });
    if (excedeu(`verificar:${req.ip}`, 60))
      return reply.code(429).send({ erro: "Muitas consultas. Aguarde alguns minutos." });
    try {
      return await c.servico.verificar(c.tenant, p.data.codigo);
    } catch (e) {
      return falha(reply, e);
    }
  });
  app.post(
    "/verificar-assinatura/api/:codigo",
    {
      bodyLimit: 20 * 1024 * 1024,
      onRequest: async (req, reply) => {
        reply.header("cache-control", "no-store");
        if (excedeu(`verificar:${req.ip}`, 60))
          return reply.code(429).send({ erro: "Muitas consultas. Aguarde alguns minutos." });
      },
    },
    async (req, reply) => {
      const c = await contexto(req, reply);
      if (!c) return;
      const p = codigo.safeParse(req.params);
      const corpo = z
        .object({
          conteudoBase64: z
            .string()
            .max(Math.ceil((15 * 1024 * 1024 * 4) / 3))
            .regex(/^[A-Za-z0-9+/]*={0,2}$/),
        })
        .safeParse(req.body);
      if (!p.success || !corpo.success) return reply.code(400).send({ erro: "Envie o PDF (até 15 MB)." });
      try {
        return await c.servico.verificar(
          c.tenant,
          p.data.codigo,
          new Uint8Array(Buffer.from(corpo.data.conteudoBase64, "base64")),
        );
      } catch (e) {
        return falha(reply, e);
      }
    },
  );
}
