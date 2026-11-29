/**
 * Onda 11 da Resolve: liga as rotas que ainda decidiam por tabela fixa ou palavra-chave aos dados gravados e às
 * integrações reais da plataforma. Cada parte fica no seu arquivo; aqui só se registra tudo de uma vez, para o
 * servidor ganhar uma linha só.
 *
 * - Referência SINAPI carregada pela equipe (resolve-sinapi.ts).
 * - Cobrança da ordem no Asaas com baixa pelo webhook (resolve-pagamento.ts).
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import type { DepsProtecao } from "./ia-onda33.ts";
import type { EmissorCobrancaAsaas } from "./imobiliaria-cobranca-asaas.ts";
import { registrarPagamentoResolve } from "./resolve-pagamento.ts";
import type { ServicoResolve } from "./resolve-servidor.ts";
import { registrarSinapiResolve, type ServicoSinapiResolve } from "./resolve-sinapi.ts";

export interface DepsResolveOnda11 extends DepsProtecao {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  sinapi: ServicoSinapiResolve;
  /** Cliente do Asaas (o mesmo da imobiliária). Sem ele, cobrança responde 503. */
  cobranca?: Pick<EmissorCobrancaAsaas, "emitir">;
  tokenWebhookAsaas?: string;
  agora?: () => Date;
}

export function registrarResolveOnda11(app: FastifyInstance, deps: DepsResolveOnda11) {
  registrarSinapiResolve(app, { sessao: deps.sessao, site: deps.site, servico: deps.sinapi });
  registrarPagamentoResolve(app, {
    sessao: deps.sessao,
    site: deps.site,
    repositorio: deps.repositorio,
    servico: deps.servico,
    cobranca: deps.cobranca,
    tokenWebhookAsaas: deps.tokenWebhookAsaas,
    agora: deps.agora,
  });
}
