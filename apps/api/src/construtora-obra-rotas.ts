/**
 * Rotas da equipe da Construtora gravadas por tenant e empresa (schema "construtora"):
 * almoxarifado por obra (recebimento, requisição, transferência, saldo e kardex com custo médio).
 * 401 sem sessão, 403 sem permissão. A empresa é a construtora do tenant da sessão.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import { ErroAlmoxarifado, empresaConstrutoraPadrao, ServicoAlmoxarifadoObra } from "@plataforma/mod-construtora";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";

const LER = "construtora.ler";
const MOVIMENTAR = "construtora.medir";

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
}

type Escopo = { tenantId: string; empresaId: string; usuarioId: string };

export async function registrarConstrutoraObraRotas(app: FastifyInstance, deps: DepsConstrutoraObra) {
  const resolverEmpresa =
    deps.resolverEmpresa ?? ((t: string) => process.env.CONSTRUTORA_EMPRESA_ID ?? empresaConstrutoraPadrao(t));
  const almox = new ServicoAlmoxarifadoObra(deps.repositorio, deps.agora);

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
        if (e instanceof ErroHttp || e instanceof ErroAlmoxarifado)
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
}
