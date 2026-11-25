/** Regras de consentimento — lógica pura, sem banco, para ser testada isoladamente. */

export type Finalidade =
  | "atendimento"
  | "marketing_proprio"
  | "compartilhamento_grupo"
  | "analise_credito"
  | "open_finance"
  /** Perfil de consumo pelo Open Finance para atendimento e oferta (não é crédito). */
  | "perfil_consumo"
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
  "perfil_consumo",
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
  possuiBase(tenantId: string, pessoaId: string, finalidade: Finalidade, empresaId?: string): Promise<boolean>;
}

export interface DecisaoConsentimento {
  empresaId: string | null;
  finalidade: string;
  situacao: "concedido" | "negado" | "revogado";
  baseLegal: string;
  em: string;
}
/** Contrato consumido por Core/CRM, implementado por Pessoas sem importação circular. */
export interface ServicoIdentidade {
  resolver(tenantId: string, pessoaId: string): Promise<{ pessoaId: string; aliases: string[] } | null>;
  decisoes(tenantId: string, pessoaId: string): Promise<DecisaoConsentimento[]>;
}
export const NOME_SERVICO_IDENTIDADE = "pessoas.identidade";

export function autorizarDecisoes(
  decisoes: DecisaoConsentimento[],
  finalidade: Finalidade,
  empresaId?: string,
  agora = new Date(),
): boolean {
  const validas = decisoes
    .filter(
      (d) =>
        d.finalidade === finalidade &&
        new Date(d.em) <= agora &&
        (finalidade === "compartilhamento_grupo" ||
          (empresaId
            ? d.empresaId === empresaId || (d.empresaId === null && d.situacao !== "concedido")
            : d.empresaId === null)),
    )
    .sort(
      (a, b) => b.em.localeCompare(a.em) || Number(a.situacao === "concedido") - Number(b.situacao === "concedido"),
    );
  const ultima = validas[0];
  return (
    !!ultima &&
    ultima.situacao === "concedido" &&
    ["consentimento", "execucao_contrato", "legitimo_interesse", "obrigacao_legal", "protecao_credito"].includes(
      ultima.baseLegal,
    ) &&
    baseLegalAceita(finalidade, ultima.baseLegal as BaseLegal)
  );
}

export const NOME_SERVICO_CONSENTIMENTOS = "core.consentimentos";

export const NOME_SERVICO_CONSENTIMENTOS_PESSOAS = "pessoas.consentimentos";
export interface EvidenciaConsentimentoPessoa {
  empresaId: string;
  finalidade: string;
  situacao: "concedido" | "negado" | "revogado";
  em: string;
  baseLegal: string;
}
export interface FonteConsentimentosPessoas {
  consultar(tenant: string, pessoa: string, finalidade: Finalidade): Promise<EvidenciaConsentimentoPessoa[]>;
}
/** Uma decisão para os módulos; as fontes conservam a prova e nunca se somam para ampliar acesso. */
export function resolverConsentimentos(
  core: (RegistroConsentimento & { empresaId?: string | null })[],
  pessoas: EvidenciaConsentimentoPessoa[],
  pessoa: string,
  finalidade: Finalidade,
  empresa?: string,
  agora = new Date(),
) {
  if (finalidade === "marketing_proprio" && !empresa)
    return { permitido: false, motivo: "Marketing exige escopo de empresa.", fontes: ["core", "pessoas"] };
  const global = finalidade === "compartilhamento_grupo";
  const linhas = core.filter(
    (r) =>
      r.pessoaId === pessoa &&
      r.finalidade === finalidade &&
      r.concedidoEm <= agora &&
      (global || finalidade !== "marketing_proprio" || r.empresaId === empresa || (!r.empresaId && r.revogadoEm)),
  );
  const provas = pessoas.filter(
    (r) =>
      r.finalidade === finalidade &&
      Date.parse(r.em) <= agora.getTime() &&
      (global || !empresa || r.empresaId === empresa),
  );
  const ultimaRevogacao = Math.max(
    0,
    ...linhas.map((r) => (r.revogadoEm && r.revogadoEm <= agora ? r.revogadoEm.getTime() : 0)),
  );
  const ultimaConcessao = Math.max(
    0,
    ...linhas
      .filter((r) => !r.revogadoEm && baseLegalAceita(finalidade, r.baseLegal))
      .map((r) => r.concedidoEm.getTime()),
  );
  const negativa =
    provas.some((r) => r.situacao !== "concedido") || (ultimaRevogacao > 0 && ultimaRevogacao >= ultimaConcessao);
  const permitido =
    !negativa &&
    (ultimaConcessao > 0 || provas.some((r) => r.situacao === "concedido" && r.baseLegal === "consentimento"));
  return {
    permitido,
    motivo: negativa
      ? "Revogação ou negativa prevalece entre as fontes."
      : permitido
        ? "Base vigente conferida no escopo solicitado."
        : "Sem base vigente para a finalidade e empresa.",
    fontes: ["core", "pessoas"],
  };
}
