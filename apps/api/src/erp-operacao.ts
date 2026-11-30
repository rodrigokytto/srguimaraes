/**
 * ERP operacional gravado por empresa: liga as rotas de trilha, eventos, estoque, PDV, compras, folha e perguntas
 * ao razão com as mesmas dependências (sessão, empresa e repositório do schema `dados`).
 */
import type { FastifyInstance } from "fastify";
import { registrarComprasErp } from "./erp-compras.ts";
import { registrarEstoqueErp } from "./erp-estoque.ts";
import { type DepsEventosErp, registrarEventosErp } from "./erp-eventos.ts";
import { registrarFolhaErp } from "./erp-folha.ts";
import { type EmissorNfce, registrarPdvErp } from "./erp-pdv.ts";
import { type DepsPerguntasErp, registrarPerguntasErp } from "./erp-perguntas.ts";
import type { LancamentoErp } from "./erp-razao.ts";
import { registrarTrilhaErp } from "./erp-trilha.ts";

export interface DepsErpOperacao extends DepsEventosErp {
  /** Serviço fiscal de NFC-e (mod-fiscal). Sem ele, a venda do PDV responde "NFC-e não configurada". */
  nfce?: EmissorNfce | null;
  /** Lançamentos do razão da empresa (comissões da folha e perguntas ao razão). */
  lancamentosRazao?: (tenant: string, empresa: string) => Promise<LancamentoErp[]>;
  /** Cérebro da plataforma para as perguntas ao razão; sem ele, resposta por regra. */
  executarIa?: DepsPerguntasErp["executarIa"];
}

export async function registrarErpOperacao(app: FastifyInstance, deps: DepsErpOperacao) {
  const trilha = await registrarTrilhaErp(app, deps);
  const eventos = await registrarEventosErp(app, deps);
  const estoque = await registrarEstoqueErp(app, deps, trilha, eventos);
  const pdv = await registrarPdvErp(app, deps, trilha, eventos, estoque);
  const compras = await registrarComprasErp(app, deps, trilha, eventos, estoque);
  const folha = await registrarFolhaErp(app, deps, trilha, eventos);
  await registrarPerguntasErp(app, deps);
  return { trilha, eventos, estoque, pdv, compras, folha };
}
