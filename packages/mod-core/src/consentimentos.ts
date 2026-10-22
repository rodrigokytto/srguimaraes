/** Regras de consentimento — lógica pura, sem banco, para ser testada isoladamente. */

export type Finalidade =
  | "atendimento"
  | "marketing_proprio"
  | "compartilhamento_grupo"
  | "analise_credito"
  | "open_finance"
  /** Lembrete de revisão da receita (usa dado de saúde): só com consentimento específico. */
  | "lembrete_saude_visual";

export type BaseLegal =
  | "consentimento"
  | "execucao_contrato"
  | "legitimo_interesse"
  | "obrigacao_legal"
  | "protecao_credito";

export interface RegistroConsentimento {
  pessoaId: string;
  finalidade: Finalidade;
  baseLegal: BaseLegal;
  concedidoEm: Date;
  revogadoEm: Date | null;
}

/**
 * Finalidades que só podem se apoiar em consentimento explícito.
 * Compartilhar dados entre empresas do grupo para oferta cruzada e usar Open Finance
 * dependem de opt-in do titular — nunca de legítimo interesse.
 */
const EXIGEM_CONSENTIMENTO: ReadonlySet<Finalidade> = new Set([
  "compartilhamento_grupo",
  "open_finance",
  "lembrete_saude_visual",
]);

export function baseLegalAceita(finalidade: Finalidade, base: BaseLegal): boolean {
  if (EXIGEM_CONSENTIMENTO.has(finalidade)) return base === "consentimento";
  return true;
}

/** Retorna true se existe um registro vigente para a pessoa e a finalidade. */
export function possuiBaseVigente(
  registros: RegistroConsentimento[],
  pessoaId: string,
  finalidade: Finalidade,
  agora: Date = new Date(),
): boolean {
  return registros.some(
    (r) =>
      r.pessoaId === pessoaId &&
      r.finalidade === finalidade &&
      baseLegalAceita(finalidade, r.baseLegal) &&
      r.concedidoEm <= agora &&
      (r.revogadoEm === null || r.revogadoEm > agora),
  );
}

/** Serviço exposto aos outros módulos como "core.consentimentos". */
export interface ServicoConsentimentos {
  possuiBase(tenantId: string, pessoaId: string, finalidade: Finalidade): Promise<boolean>;
}

export const NOME_SERVICO_CONSENTIMENTOS = "core.consentimentos";
