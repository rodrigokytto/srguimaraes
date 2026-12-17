import { randomUUID } from "node:crypto";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { coletarMercadoLivre, diagnosticarAplicacaoMercadoLivre, ErroLeituraLoja } from "./fontes-lojas.ts";
import type { criarOAuthMercadoLivre } from "./mercadolivre-oauth.ts";
import { ErroOAuthMercadoLivre, RETORNO_MERCADO_LIVRE } from "./mercadolivre-oauth.ts";

const COOKIE = "__Secure-guimaraes-ml";
const PATH = "/integracoes/mercadolivre/callback";
export function registrarMercadoLivre(
  app: FastifyInstance,
  c: {
    oauth: ReturnType<typeof criarOAuthMercadoLivre>;
    testarLeitura?: typeof coletarMercadoLivre;
    aplicacaoId?: string;
    diagnosticar?: typeof diagnosticarAplicacaoMercadoLivre;
    sessao: (header: string | undefined) => Promise<Sessao | null>;
  },
) {
  const autorizar = async (header: string | undefined, escrita = false) => {
    const s = await c.sessao(header);
    if (!s) return null;
    const tem = (p: string) => s.permissoes.includes("*") || s.permissoes.includes(p);
    return tem("construtora.orcar") && (!escrita || tem("automacao.administrar")) ? s : null;
  };
  const testesRecentes = new Map<string, number>();
  const entradaTeste = z
    .object({
      codigo: z.string().regex(/^MLB\d{6,14}$/),
      cep: z.string().regex(/^\d{8}$/),
      confirmado: z.literal(true),
    })
    .strict();
  app.post("/painel/mercadolivre/testar", { logLevel: "silent" }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const sessao = await autorizar(req.headers.authorization, true);
    if (!sessao) return reply.code(403).send({ erro: "Acesso de orçamento e administração necessário." });
    const entrada = entradaTeste.safeParse(req.body);
    if (!entrada.success)
      return reply.code(400).send({ erro: "Confirme um código MLB válido e o CEP com oito números." });
    const agora = Date.now();
    for (const [t, expira] of testesRecentes) if (expira <= agora) testesRecentes.delete(t);
    if (testesRecentes.has(sessao.tenantId))
      return reply
        .code(429)
        .header("retry-after", "60")
        .send({ erro: "Aguarde um minuto entre testes desta empresa." });
    if (testesRecentes.size >= 10_000) return reply.code(503).send({ erro: "Diagnóstico ocupado. Tente mais tarde." });
    testesRecentes.set(sessao.tenantId, agora + 60_000);
    const referencia = randomUUID();
    try {
      const coleta = await (c.testarLeitura ?? coletarMercadoLivre)(
        [
          {
            provedor: "mercadolivre",
            codigo: entrada.data.codigo,
            cep: entrada.data.cep,
            rotulo: "Teste de leitura solicitado pela equipe",
          },
        ],
        await c.oauth.credencial(sessao.tenantId),
      );
      const r = coleta.registros[0];
      if (!r) throw Error("Sem registro válido.");
      app.log.info(
        { evento: "mercadolivre.leitura.testada", referencia, sucesso: true },
        "Teste consultivo, sem compra ou alteração de monitoramentos.",
      );
      return {
        referencia,
        coletadoEm: coleta.coletadoEm,
        registro: {
          descricao: r.descricao,
          sku: r.sku,
          marca: r.marca,
          url: r.url,
          valorCentavos: r.valorCentavos,
          unidade: r.unidade,
          cep: r.cep,
          disponibilidade: r.disponibilidade,
          freteEstimadoCentavos: r.freteEstimadoCentavos,
          entregaEstimada: r.entregaEstimada,
        },
        homologacaoAutomatica: false,
      };
    } catch (erro) {
      const motivo = erro instanceof ErroLeituraLoja ? erro.motivo : erro instanceof z.ZodError ? "formato" : "interna";
      app.log.warn(
        {
          evento: "mercadolivre.leitura.testada",
          referencia,
          sucesso: false,
          motivo,
          ...(erro instanceof ErroLeituraLoja ? { statusHttp: erro.statusHttp, etapa: erro.etapa } : {}),
        },
        "Leitura não homologada.",
      );
      return reply.code(409).send({
        erro: "Não foi possível validar este anúncio e destino. Confira se o item está ativo, novo, sem variações e acessível à aplicação. Bloqueios do provedor não são contornados.",
        motivo,
        etapa: erro instanceof ErroLeituraLoja ? erro.etapa : undefined,
        referencia,
      });
    }
  });
  app.post("/painel/mercadolivre/diagnostico", { logLevel: "silent" }, async (req, reply) => {
    reply.header("cache-control", "no-store");
    const sessao = await autorizar(req.headers.authorization, true);
    if (!sessao) return reply.code(403).send({ erro: "Acesso de orçamento e administração necessário." });
    if (
      !z
        .object({ confirmado: z.literal(true) })
        .strict()
        .safeParse(req.body).success
    )
      return reply.code(400).send({ erro: "Confirme a consulta de metadados da aplicação." });
    const chave = `diagnostico:${sessao.tenantId}`,
      agora = Date.now();
    for (const [t, expira] of testesRecentes) if (expira <= agora) testesRecentes.delete(t);
    if (testesRecentes.has(chave))
      return reply.code(429).header("retry-after", "60").send({ erro: "Aguarde um minuto entre diagnósticos." });
    if (testesRecentes.size >= 10_000) return reply.code(503).send({ erro: "Diagnóstico ocupado." });
    testesRecentes.set(chave, agora + 60_000);
    try {
      return await (c.diagnosticar ?? diagnosticarAplicacaoMercadoLivre)(
        c.aplicacaoId ?? "",
        await c.oauth.credencial(sessao.tenantId),
      );
    } catch {
      return reply.code(409).send({ erro: "Diagnóstico não concluído. Confira a conexão da conta." });
    }
  });
  app.get("/painel/mercadolivre", async (req, reply) => {
    const s = await autorizar(req.headers.authorization);
    if (!s) return reply.code(401).send({ erro: "Acesso de orçamento necessário." });
    reply.header("cache-control", "no-store");
    try {
      return await c.oauth.estado(s.tenantId);
    } catch {
      return reply.code(503).send({ erro: "Não foi possível conferir a conexão." });
    }
  });
  app.post("/painel/mercadolivre/iniciar", async (req, reply) => {
    const s = await autorizar(req.headers.authorization, true);
    if (!s) return reply.code(403).send({ erro: "Acesso de orçamento e administração necessário." });
    if (
      req.headers.origin !== new URL(RETORNO_MERCADO_LIVRE).origin ||
      (req.body as { confirmado?: boolean })?.confirmado !== true
    )
      return reply.code(400).send({ erro: "Inicie pelo domínio principal e confirme a autorização." });
    try {
      const inicio = await c.oauth.iniciar(s.tenantId, s.usuarioId);
      reply
        .header("cache-control", "no-store")
        .header("set-cookie", `${COOKIE}=${inicio.cookie}; Path=${PATH}; HttpOnly; Secure; SameSite=Lax; Max-Age=600`);
      return { url: inicio.url };
    } catch {
      return reply
        .code(409)
        .send({ erro: "Conexão indisponível. Confira Client ID, segredo no cofre e configuração da aplicação." });
    }
  });
  app.post("/painel/mercadolivre/desconectar", async (req, reply) => {
    const s = await autorizar(req.headers.authorization, true);
    if (!s) return reply.code(403).send({ erro: "Acesso de orçamento e administração necessário." });
    if (
      req.headers.origin !== new URL(RETORNO_MERCADO_LIVRE).origin ||
      (req.body as { confirmado?: boolean })?.confirmado !== true
    )
      return reply.code(400).send({ erro: "Confirme a desconexão pelo domínio principal." });
    try {
      await c.oauth.desconectar(s.tenantId, s.usuarioId);
      return { desconectado: true };
    } catch {
      return reply.code(409).send({ erro: "Não foi possível desconectar a conta." });
    }
  });
  app.get(PATH, { logLevel: "silent" }, async (req, reply) => {
    reply
      .header("cache-control", "no-store")
      .header("referrer-policy", "no-referrer")
      .header("set-cookie", `${COOKIE}=; Path=${PATH}; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
    const q = req.query as Record<string, string | undefined>,
      cookie =
        (req.headers.cookie ?? "")
          .split(";")
          .map((x) => x.trim())
          .find((x) => x.startsWith(`${COOKIE}=`))
          ?.slice(COOKIE.length + 1) ?? "";
    const falhar = (motivo: string) => {
      const referencia = randomUUID();
      // Somente categoria controlada e referência aleatória: nunca código, state, cookie, corpo ou erro bruto.
      app.log.warn({ evento: "mercadolivre.oauth.falhou", motivo, referencia }, "Autorização não concluída.");
      return reply
        .code(303)
        .header(
          "location",
          `/plataforma/construtora/suprimentos?mercadolivre=erro&motivo=${motivo}&referencia=${referencia}`,
        )
        .send();
    };
    if (q.error || typeof q.state !== "string" || typeof q.code !== "string")
      return falhar(q.error ? "provedor" : "invalida");
    try {
      await c.oauth.concluir(q.state, q.code, cookie);
      return reply.code(303).header("location", "/plataforma/construtora/suprimentos?mercadolivre=conectado").send();
    } catch (erro) {
      return falhar(erro instanceof ErroOAuthMercadoLivre ? erro.motivo : "interna");
    }
  });
}
