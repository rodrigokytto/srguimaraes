/**
 * Onda 11 da Resolve: liga as rotas que ainda decidiam por tabela fixa ou palavra-chave aos dados gravados e às
 * integrações reais da plataforma. Cada parte fica no seu arquivo; aqui só se registra tudo de uma vez, para o
 * servidor ganhar uma linha só.
 *
 * - Referência SINAPI carregada pela equipe (resolve-sinapi.ts).
 * - Cobrança da ordem no Asaas com baixa pelo webhook (resolve-pagamento.ts).
 * - Vistoria da locação vira ordem gravada e ligada ao Cliente 360 (resolve-locacao.ts, resolve-cliente360.ts).
 * - Orçamento express com o catálogo gravado, enviado pelo canal oficial com governança (resolve-whatsapp.ts).
 * - Entrada do WhatsApp (WAHA) com triagem e pedido aberto a partir da conversa (resolve-whatsapp-entrada.ts).
 * - Copiloto de diagnóstico pelo Cérebro com o histórico de ordens (resolve-copiloto.ts).
 * - Parâmetros financeiros por empresa e aviso da transferência Pix do repasse (resolve-financeiro.ts).
 * - NFS-e da ordem pelo emissor do módulo Fiscal (resolve-nfse.ts).
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import type { DepsProtecao, IaOnda33 } from "./ia-onda33.ts";
import type { EmissorCobrancaAsaas } from "./imobiliaria-cobranca-asaas.ts";
import type { DiarioContatosGrupo } from "./imobiliaria-exclusivas-2.ts";
import { registrarCopilotoResolve } from "./resolve-copiloto.ts";
import {
  lerReferenciaRepasse,
  registrarParametrosResolve,
  type ServicoParametrosResolve,
} from "./resolve-financeiro.ts";
import { registrarLocacaoResolve } from "./resolve-locacao.ts";
import { type EmissorNfseResolve, registrarNfseResolve } from "./resolve-nfse.ts";
import type { OperacaoResolve } from "./resolve-operacao.ts";
import { registrarPagamentoResolve } from "./resolve-pagamento.ts";
import type { ServicoResolve } from "./resolve-servidor.ts";
import { registrarSinapiResolve, type ServicoSinapiResolve } from "./resolve-sinapi.ts";
import { type CanalWhatsappResolve, registrarWhatsappResolve, ServicoWhatsappResolve } from "./resolve-whatsapp.ts";
import { registrarEntradaWhatsappResolve } from "./resolve-whatsapp-entrada.ts";

export interface DepsResolveOnda11 extends DepsProtecao {
  repositorio: RepositorioRegistros;
  servico: ServicoResolve;
  operacao: OperacaoResolve;
  sinapi: ServicoSinapiResolve;
  parametros: ServicoParametrosResolve;
  /** Cliente do Asaas (o mesmo da imobiliária). Sem ele, cobrança responde 503. */
  cobranca?: Pick<EmissorCobrancaAsaas, "emitir">;
  tokenWebhookAsaas?: string;
  /** Chave do site da Resolve (RESOLVE_SITE), onde nascem as ordens vindas da imobiliária e do WhatsApp. */
  siteResolve: string;
  /** Cérebro da plataforma (sem ele, regra marcada como regra). */
  ia?: IaOnda33;
  /** Canal oficial (Servidor Kytto/WAHA; Meta só se configurada). Sem ele, só grava. */
  canal?: CanalWhatsappResolve;
  /** Diário único de contatos do grupo (crm.contatos). */
  diarioContatos?: DiarioContatosGrupo;
  /** Emissor de NFS-e do módulo Fiscal (`fiscal.notas`). Sem ele, 503. */
  nfse?: EmissorNfseResolve;
  /** Segredo do webhook do WAHA (cabeçalho x-kytto-waha-bridge-secret). Sem ele, a entrada responde 503. */
  segredoWebhookWaha?: string;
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
    // Aviso da transferência Pix do repasse: concluída vira paga; falha volta para pendente.
    aoAvisoTransferencia: async (a) => {
      const ref = lerReferenciaRepasse(a.referencia ?? "");
      const loja = ref ? await deps.site(ref.site) : null;
      if (!ref || !loja) return;
      await deps.operacao.avisoTransferencia(loja.tenantId, loja.empresaId, ref.protocolo, a.transferenciaId, a.evento);
    },
    agora: deps.agora,
  });
  registrarParametrosResolve(app, { sessao: deps.sessao, site: deps.site, parametros: deps.parametros });
  registrarNfseResolve(app, {
    sessao: deps.sessao,
    site: deps.site,
    repositorio: deps.repositorio,
    servico: deps.servico,
    parametros: deps.parametros,
    nfse: deps.nfse,
    agora: deps.agora,
  });
  registrarLocacaoResolve(app, {
    sessao: deps.sessao,
    site: deps.site,
    servico: deps.servico,
    siteResolve: deps.siteResolve,
  });
  const whatsapp = new ServicoWhatsappResolve({
    sessao: deps.sessao,
    site: deps.site,
    repositorio: deps.repositorio,
    servico: deps.servico,
    ia: deps.ia,
    canal: deps.canal,
    diarioContatos: deps.diarioContatos,
    agora: deps.agora,
  });
  registrarWhatsappResolve(app, whatsapp, { sessao: deps.sessao, site: deps.site });
  registrarEntradaWhatsappResolve(app, {
    sessao: deps.sessao,
    site: deps.site,
    repositorio: deps.repositorio,
    servico: deps.servico,
    siteResolve: deps.siteResolve,
    ia: deps.ia,
    canal: deps.canal,
    segredoWebhook: deps.segredoWebhookWaha,
    agora: deps.agora,
  });
  registrarCopilotoResolve(app, {
    sessao: deps.sessao,
    site: deps.site,
    repositorio: deps.repositorio,
    servico: deps.servico,
    ia: deps.ia,
  });
}
