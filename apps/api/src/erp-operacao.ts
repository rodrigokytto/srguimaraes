/**
 * ERP operacional gravado por empresa: liga as rotas de trilha, eventos, estoque, PDV, compras, folha e perguntas
 * ao razão com as mesmas dependências (sessão, empresa e repositório do schema `dados`).
 */
import type { FastifyInstance } from "fastify";
import type { DepsBaseErp } from "./erp-operacao-base.ts";
import { registrarTrilhaErp } from "./erp-trilha.ts";

export type DepsErpOperacao = DepsBaseErp;

export async function registrarErpOperacao(app: FastifyInstance, deps: DepsErpOperacao) {
  const trilha = await registrarTrilhaErp(app, deps);
  return { trilha };
}
