/**
 * Onda 11 da Resolve: liga as rotas que ainda decidiam por tabela fixa ou palavra-chave aos dados gravados e às
 * integrações reais da plataforma. Cada parte fica no seu arquivo; aqui só se registra tudo de uma vez, para o
 * servidor ganhar uma linha só.
 *
 * - Referência SINAPI carregada pela equipe (resolve-sinapi.ts).
 */
import type { FastifyInstance } from "fastify";
import type { DepsProtecao } from "./ia-onda33.ts";
import { registrarSinapiResolve, type ServicoSinapiResolve } from "./resolve-sinapi.ts";

export interface DepsResolveOnda11 extends DepsProtecao {
  sinapi: ServicoSinapiResolve;
}

export function registrarResolveOnda11(app: FastifyInstance, deps: DepsResolveOnda11) {
  registrarSinapiResolve(app, { sessao: deps.sessao, site: deps.site, servico: deps.sinapi });
}
