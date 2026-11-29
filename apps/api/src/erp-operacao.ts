/**
 * ERP operacional gravado por empresa: liga as rotas de trilha, eventos, estoque, PDV, compras, folha e perguntas
 * ao razão com as mesmas dependências (sessão, empresa e repositório do schema `dados`).
 */
import type { FastifyInstance } from "fastify";
import { type DepsEventosErp, registrarEventosErp } from "./erp-eventos.ts";
import { registrarTrilhaErp } from "./erp-trilha.ts";

export type DepsErpOperacao = DepsEventosErp;

export async function registrarErpOperacao(app: FastifyInstance, deps: DepsErpOperacao) {
  const trilha = await registrarTrilhaErp(app, deps);
  const eventos = await registrarEventosErp(app, deps);
  return { trilha, eventos };
}
