import { createHash } from "node:crypto";
import { LIMITE_PLD } from "./agentes.ts";
import type { Lead } from "./tipos.ts";

/**
 * Direitos do titular (LGPD, art. 18): confirmar, acessar, exportar e eliminar os dados
 * pessoais que a imobiliária guarda de uma pessoa. A eliminação respeita a guarda legal.
 */

export interface RegistroAuditoria {
  id: string;
  tenantId: string;
  empresaId: string;
  /** Ex.: "titular.consulta", "titular.exportacao", "titular.anonimizacao", "agente.automatico". */
  acao: string;
  /** Referência sem dado pessoal (hash do telefone, código do imóvel, id da sugestão). */
  alvo: string;
  detalhe: string;
  usuario: string;
  criadoEm: Date;
}

/** Hash curto para a trilha de auditoria não guardar o telefone ou o e-mail em claro. */
export const pseudonimo = (valor: string) =>
  `t-${createHash("sha256").update(valor.trim().toLowerCase()).digest("hex").slice(0, 16)}`;

export function pedidosDoTitular(leads: Lead[], busca: { telefone?: string | null; email?: string | null }): Lead[] {
  return leads.filter(
    (l) => (busca.telefone && l.telefone === busca.telefone) || (busca.email && l.email && l.email === busca.email),
  );
}

/**
 * Pedidos que não podem ser eliminados agora (LGPD art. 16, I: cumprimento de obrigação legal).
 * Propostas de R$ 100 mil ou mais e negócios fechados ficam 5 anos (Res. COFECI 1.336/2014, art. 13).
 */
export function motivoGuardaLegal(l: Lead, agora: Date): string | null {
  const cincoAnos = 5 * 365 * 86_400_000;
  if (agora.getTime() - l.atualizadoEm.getTime() > cincoAnos) return null;
  if (l.proposta && l.proposta.valor >= LIMITE_PLD)
    return "Proposta de R$ 100 mil ou mais: guarda de 5 anos (Res. COFECI 1.336/2014, art. 13; LGPD art. 16, I).";
  if (l.status === "ganho")
    return "Negócio fechado: guarda de 5 anos para obrigações legais e contratuais (LGPD art. 16, I).";
  return null;
}

/** Retira o dado pessoal do pedido e mantém o que não identifica (tipo, imóvel, datas, status). */
export function anonimizarPedido(l: Lead, agora: Date): Lead {
  return {
    ...l,
    nome: "Titular anonimizado",
    telefone: pseudonimo(l.telefone),
    email: null,
    mensagem: null,
    proximaAcao: null,
    observacoesInternas: `[${agora.toLocaleDateString("pt-BR")}] Dados pessoais eliminados a pedido do titular (LGPD art. 18, VI).`,
    utm: null,
    consentimentoGrupo: false,
    atualizadoEm: agora,
  };
}

/** O que vai no arquivo de portabilidade/acesso (LGPD art. 18, II e V). */
export function exportacaoTitular(leads: Lead[], empresa: string, agora: Date) {
  return {
    controlador: empresa,
    geradoEm: agora.toISOString(),
    baseLegal:
      "Execução de procedimentos preliminares a contrato a pedido do titular (LGPD art. 7º, V) e consentimento para contato (art. 7º, I).",
    pedidos: leads.map((l) => ({
      protocolo: l.protocolo,
      tipo: l.tipo,
      status: l.status,
      imovel: l.imovelCodigo,
      nome: l.nome,
      telefone: l.telefone,
      email: l.email,
      mensagem: l.mensagem,
      visita: l.visita,
      proposta: l.proposta,
      encomenda: l.encomenda,
      anuncio: l.anuncio,
      consentimentoContato: l.consentimentoContato,
      consentimentoOfertasDoGrupo: l.consentimentoGrupo,
      origem: l.origem,
      criadoEm: l.criadoEm,
      atualizadoEm: l.atualizadoEm,
    })),
  };
}
