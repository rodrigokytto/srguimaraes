import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import type { ServicoSegundoFator } from "./segundo-fator.ts";
import type { ServicoUsuarios } from "./usuarios.ts";

export function registrarSegundoFator(
  app: FastifyInstance,
  deps: {
    sessao: (cabecalho: string | undefined) => Promise<Sessao | null>;
    usuarios: ServicoUsuarios;
    fator: ServicoSegundoFator;
    renovar: (sessao: Sessao, versao: number) => Promise<{ token: string; expiraEm: number }>;
  },
) {
  const sessoes = new WeakMap<FastifyRequest, Sessao>();
  const tentativas = new Map<string, number[]>();
  const antes = async (req: FastifyRequest, reply: FastifyReply) => {
    reply.header("cache-control", "no-store").header("referrer-policy", "no-referrer");
    const s = await deps.sessao(req.headers.authorization);
    if (!s?.versaoUsuario) return reply.code(401).send({ erro: "Entre novamente para configurar sua proteção." });
    if (req.method !== "GET" && !deps.fator.disponivel)
      return reply.code(503).send({ erro: "Proteção em duas etapas indisponível. Fale com o administrador." });
    if (req.method !== "GET") {
      const chave = `${s.tenantId}:${s.usuarioId}:${req.ip}`;
      const agora = Date.now();
      const recentes = (tentativas.get(chave) ?? []).filter((t) => t > agora - 15 * 60_000);
      if (recentes.length >= 20)
        return reply.header("retry-after", "900").code(429).send({ erro: "Muitas tentativas. Aguarde 15 minutos." });
      recentes.push(agora);
      tentativas.set(chave, recentes);
      if (tentativas.size > 5000)
        for (const [k, v] of tentativas) if (!v.some((t) => t > agora - 15 * 60_000)) tentativas.delete(k);
    }
    sessoes.set(req, s);
  };
  const contexto = (req: FastifyRequest) => {
    const s = sessoes.get(req)!;
    return { tenant: s.tenantId, site: s.site, usuarioId: s.usuarioId, versao: s.versaoUsuario! };
  };
  const opcoes = { onRequest: antes, bodyLimit: 4096 };
  const falha = (reply: FastifyReply) =>
    reply.code(400).send({
      erro: "Não foi possível concluir. Confira senha, código e prazo; se houve várias tentativas, aguarde 15 minutos.",
    });
  app.get("/painel/segundo-fator", opcoes, async (req, reply) => {
    try {
      return await deps.fator.estado(contexto(req));
    } catch {
      return reply.code(401).send({ erro: "Entre novamente." });
    }
  });
  app.post("/painel/segundo-fator/preparar", opcoes, async (req, reply) => {
    const b = z
      .object({ senhaAtual: z.string().min(1).max(200) })
      .strict()
      .safeParse(req.body);
    if (!b.success) return reply.code(400).send({ erro: "Informe sua senha atual." });
    if (!deps.fator.disponivel)
      return reply.code(503).send({ erro: "Proteção em duas etapas indisponível. Fale com o administrador." });
    try {
      return await deps.usuarios.prepararSegundoFator(contexto(req), b.data.senhaAtual);
    } catch {
      return falha(reply);
    }
  });
  app.post("/painel/segundo-fator/confirmar", opcoes, async (req, reply) => {
    const b = z
      .object({ codigo: z.string().regex(/^\d{6}$/) })
      .strict()
      .safeParse(req.body);
    if (!b.success) return reply.code(400).send({ erro: "Informe os seis dígitos do autenticador." });
    try {
      const r = await deps.fator.confirmar(contexto(req), b.data.codigo);
      return { codigosRecuperacao: r.codigosRecuperacao, ...(await deps.renovar(sessoes.get(req)!, r.versao)) };
    } catch {
      return falha(reply);
    }
  });
  app.post("/painel/segundo-fator/desativar", opcoes, async (req, reply) => {
    const b = z
      .object({ senhaAtual: z.string().min(1).max(200), codigo: z.string().min(1).max(32) })
      .strict()
      .safeParse(req.body);
    if (!b.success) return reply.code(400).send({ erro: "Informe senha e código do autenticador ou de recuperação." });
    try {
      const r = await deps.usuarios.desativarSegundoFator(contexto(req), b.data.senhaAtual, b.data.codigo);
      return { ok: true, ...(await deps.renovar(sessoes.get(req)!, r.versao)) };
    } catch {
      return falha(reply);
    }
  });
}
