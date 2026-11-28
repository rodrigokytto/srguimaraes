/**
 * Rotas da equipe da Construtora gravadas por tenant e empresa (schema "construtora"):
 * almoxarifado por obra (recebimento, requisição, transferência, saldo e kardex com custo médio),
 * conferência 3 vias (pedido × recebimento × nota), carimbo do tempo RFC 3161 pela ACT de `ACT_URL`
 * e linha de balanço por obra (configuração, avanço por unidade e ritmo derivado das medições).
 * 401 sem sessão, 403 sem permissão. A empresa é a construtora do tenant da sessão.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import {
  type ConfiguracaoAct,
  ErroAlmoxarifado,
  ErroCarimboTempo,
  ErroConferencia,
  ErroLinhaBalanco,
  empresaConstrutoraPadrao,
  lerConfiguracaoAct,
  ServicoAlmoxarifadoObra,
  ServicoConferenciaTresVias,
  ServicoLinhaBalancoObra,
  solicitarCarimboRfc3161,
} from "@plataforma/mod-construtora";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

const LER = "construtora.ler";
const MOVIMENTAR = "construtora.medir";
const CONFERIR = "construtora.orcar";
const PLANEJAR = "construtora.planejar";

class ErroHttp extends Error {
  readonly status: number;
  constructor(status: number, mensagem: string) {
    super(mensagem);
    this.status = status;
  }
}

export interface DepsConstrutoraObra {
  sessao: (cabecalho?: string) => Promise<Sessao | null | undefined>;
  repositorio: RepositorioRegistros;
  /** Empresa construtora do tenant (mesma regra do módulo). */
  resolverEmpresa?: (tenant: string) => string;
  agora?: () => Date;
  /** ACT do carimbo do tempo (padrão: variáveis ACT_URL, ACT_AUTORIZACAO e ACT_POLITICA_OID). */
  act?: () => ConfiguracaoAct | null;
  enviar?: typeof fetch;
}

type Escopo = { tenantId: string; empresaId: string; usuarioId: string };

export async function registrarConstrutoraObraRotas(app: FastifyInstance, deps: DepsConstrutoraObra) {
  const resolverEmpresa =
    deps.resolverEmpresa ?? ((t: string) => process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(t));
  const almox = new ServicoAlmoxarifadoObra(deps.repositorio, deps.agora);
  const lob = new ServicoLinhaBalancoObra(deps.repositorio, deps.agora);
  const act = deps.act ?? (() => lerConfiguracaoAct());
  const conferencia = new ServicoConferenciaTresVias(deps.repositorio, {
    ...(deps.agora ? { agora: deps.agora } : {}),
    act,
    ...(deps.enviar ? { enviar: deps.enviar } : {}),
  });

  const escopo = async (req: FastifyRequest, permissao: string): Promise<Escopo> => {
    const s = await deps.sessao(req.headers.authorization);
    if (!s) throw new ErroHttp(401, "Autenticação obrigatória para acesso à Construtora.");
    if (!s.permissoes.includes("*") && !s.permissoes.includes(permissao))
      throw new ErroHttp(403, "Seu perfil não tem permissão para esta ação.");
    return { tenantId: s.tenantId, empresaId: resolverEmpresa(s.tenantId), usuarioId: s.usuarioId };
  };
  const rota =
    (permissao: string, fn: (e: Escopo, req: FastifyRequest, reply: FastifyReply) => Promise<unknown>) =>
    async (req: FastifyRequest, reply: FastifyReply) => {
      try {
        return await fn(await escopo(req, permissao), req, reply);
      } catch (e) {
        if (
          e instanceof ErroHttp ||
          e instanceof ErroAlmoxarifado ||
          e instanceof ErroConferencia ||
          e instanceof ErroLinhaBalanco
        )
          return reply.code(e.status).send({ ok: false, erro: e.message });
        if (e instanceof z.ZodError)
          return reply.code(400).send({ ok: false, erro: e.issues[0]?.message ?? "Dados inválidos." });
        throw e;
      }
    };
  const param = (req: FastifyRequest, nome: string) => String((req.params as Record<string, string>)[nome] ?? "");

  // ------------------------------------------------------------ almoxarifado por obra
  app.get(
    "/api/construtora/almoxarifado/obras",
    rota(LER, async (e) => ({ ok: true, obras: await almox.resumoObras(e.tenantId, e.empresaId) })),
  );
  app.get(
    "/api/construtora/almoxarifado/obras/:obraId/saldos",
    rota(LER, async (e, req) => ({ ok: true, ...(await almox.saldos(e.tenantId, e.empresaId, param(req, "obraId"))) })),
  );
  app.get(
    "/api/construtora/almoxarifado/obras/:obraId/kardex/:material",
    rota(LER, async (e, req) => ({
      ok: true,
      movimentos: await almox.kardex(e.tenantId, e.empresaId, param(req, "obraId"), param(req, "material")),
    })),
  );
  app.get(
    "/api/construtora/almoxarifado/recebimentos",
    rota(LER, async (e, req) => {
      const q = z
        .object({ obraId: z.string().max(80).optional(), pedidoCompraId: z.string().max(80).optional() })
        .parse(req.query ?? {});
      return { ok: true, recebimentos: await almox.recebimentos(e.tenantId, e.empresaId, q) };
    }),
  );
  app.post(
    "/api/construtora/almoxarifado/recebimentos",
    rota(MOVIMENTAR, async (e, req, reply) =>
      reply.code(201).send({
        ok: true,
        ...(await almox.registrarRecebimento(e.tenantId, e.empresaId, e.usuarioId, req.body as never)),
      }),
    ),
  );
  app.post(
    "/api/construtora/almoxarifado/requisitar",
    rota(MOVIMENTAR, async (e, req, reply) =>
      reply
        .code(201)
        .send({ ok: true, ...(await almox.requisitar(e.tenantId, e.empresaId, e.usuarioId, req.body as never)) }),
    ),
  );
  app.post(
    "/api/construtora/almoxarifado/transferencias",
    rota(MOVIMENTAR, async (e, req, reply) =>
      reply
        .code(201)
        .send({ ok: true, ...(await almox.transferir(e.tenantId, e.empresaId, e.usuarioId, req.body as never)) }),
    ),
  );
  app.put(
    "/api/construtora/almoxarifado/estoque-minimo",
    rota(MOVIMENTAR, async (e, req) => ({
      ok: true,
      saldo: await almox.definirEstoqueMinimo(e.tenantId, e.empresaId, req.body as never),
    })),
  );

  app.get(
    "/api/construtora/almoxarifado/recebimentos/:id",
    rota(LER, async (e, req) => ({
      ok: true,
      ...(await conferencia.preparar(e.tenantId, e.empresaId, param(req, "id"))),
    })),
  );

  // ------------------------------------------------------------ conferência 3 vias
  app.get(
    "/api/construtora/conferencias-3vias",
    rota(LER, async (e, req) => {
      const q = z.object({ pedidoCompraId: z.string().max(80).optional() }).parse(req.query ?? {});
      return { ok: true, conferencias: await conferencia.listar(e.tenantId, e.empresaId, q) };
    }),
  );
  app.post(
    "/api/construtora/conferencias-3vias",
    rota(CONFERIR, async (e, req, reply) =>
      reply.code(201).send({
        ok: true,
        conferencia: await conferencia.conferir(e.tenantId, e.empresaId, e.usuarioId, req.body as never),
      }),
    ),
  );
  app.get(
    "/api/construtora/conferencias-3vias/tolerancia",
    rota(LER, async (e) => ({ ok: true, tolerancia: await conferencia.tolerancia(e.tenantId, e.empresaId) })),
  );
  app.put(
    "/api/construtora/conferencias-3vias/tolerancia",
    rota(CONFERIR, async (e, req) => ({
      ok: true,
      tolerancia: await conferencia.definirTolerancia(e.tenantId, e.empresaId, req.body),
    })),
  );

  // ------------------------------------------------------------ carimbo do tempo (RFC 3161)
  app.get(
    "/api/construtora/carimbo-tempo/situacao",
    rota(LER, async () => {
      const c = act();
      let host: string | null = null;
      try {
        host = c ? new URL(c.url).host : null;
      } catch {
        host = null;
      }
      return {
        ok: true,
        configurada: !!c,
        act: host,
        padrao: "RFC 3161",
        icpBrasil: false,
        mensagem: c ? `ACT configurada: ${host ?? "endereço inválido"}.` : "ACT não configurada (ACT_URL).",
      };
    }),
  );
  app.post(
    "/api/construtora/carimbo-tempo",
    rota(CONFERIR, async (_e, req, reply) => {
      const { hashSha256 } = z
        .object({ hashSha256: z.string().regex(/^[0-9a-fA-F]{64}$/, "Resumo SHA-256 inválido.") })
        .strict()
        .parse(req.body);
      const c = act();
      if (!c) return reply.code(503).send({ ok: false, erro: "ACT não configurada (ACT_URL)." });
      try {
        return { ok: true, carimbo: await solicitarCarimboRfc3161(hashSha256, c, deps.enviar ?? fetch) };
      } catch (erro) {
        if (erro instanceof ErroCarimboTempo) return reply.code(502).send({ ok: false, erro: erro.message });
        throw erro;
      }
    }),
  );

  // ------------------------------------------------------------ linha de balanço por obra
  app.get(
    "/api/construtora/obras/:obraId/linha-balanco",
    rota(LER, async (e, req) => ({ ok: true, ...(await lob.obter(e.tenantId, e.empresaId, param(req, "obraId"))) })),
  );
  app.put(
    "/api/construtora/obras/:obraId/linha-balanco/configuracao",
    rota(PLANEJAR, async (e, req) => ({
      ok: true,
      linhaBalanco: await lob.configurar(e.tenantId, e.empresaId, e.usuarioId, param(req, "obraId"), req.body),
    })),
  );
  app.post(
    "/api/construtora/obras/:obraId/linha-balanco/avanco",
    rota(MOVIMENTAR, async (e, req) => ({
      ok: true,
      linhaBalanco: await lob.registrarAvanco(e.tenantId, e.empresaId, e.usuarioId, param(req, "obraId"), req.body),
    })),
  );
  app.post(
    "/api/construtora/obras/:obraId/linha-balanco/recalcular",
    rota(PLANEJAR, async (e, req) => ({
      ok: true,
      linhaBalanco: await lob.recalcular(e.tenantId, e.empresaId, e.usuarioId, param(req, "obraId")),
    })),
  );
}
