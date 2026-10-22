import { CHECKLIST } from "./analise.ts";
import type { Acompanhamento, ItemChecklist, SituacaoAnalise, SituacaoChecklist } from "./tipos.ts";

/**
 * Análise humana de uma oportunidade (veio do antigo radar de oportunidades): a fila anda por
 * transições permitidas, com regras de due diligence, e toda mudança é decisão de uma pessoa.
 */
export class ErroRegra extends Error {}

export const NOME_SITUACAO: Record<SituacaoAnalise, string> = {
  acompanhando: "Acompanhando",
  em_analise: "Em análise",
  oferecido: "Oferecido a cliente",
  proposta: "Proposta / lance",
  arrematado: "Arrematado",
  descartado: "Descartado",
};

export const TRANSICOES: Record<SituacaoAnalise, SituacaoAnalise[]> = {
  acompanhando: ["em_analise", "descartado"],
  em_analise: ["acompanhando", "oferecido", "proposta", "descartado"],
  oferecido: ["em_analise", "proposta", "descartado"],
  proposta: ["em_analise", "descartado", "arrematado"],
  descartado: ["acompanhando", "em_analise"],
  arrematado: [],
};

export const NOME_SITUACAO_CHECKLIST: Record<SituacaoChecklist, string> = {
  pendente: "Pendente",
  ok: "Conferido",
  atencao: "Atenção",
  nao_se_aplica: "Não se aplica",
};

/** Antes da proposta, matrícula e edital precisam estar conferidos. */
export const EXIGIDOS_PARA_PROPOSTA = ["matricula", "edital"];
const LIMITE_ITENS = 30;

export function checklistPadrao(): ItemChecklist[] {
  return CHECKLIST.map((c) => ({
    chave: c.chave,
    texto: c.texto,
    situacao: "pendente",
    responsavel: null,
    anotacao: "",
    atualizadoEm: null,
    atualizadoPor: null,
  }));
}

/** Aceita o formato antigo (chave → marcado) e completa com os itens padrão que faltarem. */
export function normalizarChecklist(bruto: unknown): ItemChecklist[] {
  const padrao = checklistPadrao();
  if (Array.isArray(bruto)) {
    const itens = bruto as ItemChecklist[];
    const faltam = padrao.filter((p) => !itens.some((i) => i.chave === p.chave));
    return [...itens, ...faltam];
  }
  if (bruto && typeof bruto === "object") {
    const marcados = bruto as Record<string, boolean>;
    return padrao.map((p) => (marcados[p.chave] ? { ...p, situacao: "ok" } : p));
  }
  return padrao;
}

export function novaAnalise(
  base: Pick<Acompanhamento, "id" | "tenantId" | "oportunidadeId">,
  ator: string,
  agora: Date,
): Acompanhamento {
  return {
    ...base,
    situacao: "acompanhando",
    checklist: checklistPadrao(),
    parametros: {},
    nota: "",
    responsavel: null,
    anotacoes: [],
    motivoDescarte: null,
    atualizadoEm: agora,
    atualizadoPor: ator,
  };
}

/** Muda a situação respeitando as transições e as regras; devolve o texto para a auditoria. */
export function mudarSituacao(a: Acompanhamento, nova: SituacaoAnalise, motivo?: string): string {
  const atual = a.situacao;
  if (atual === nova) throw new ErroRegra(`A oportunidade já está como “${NOME_SITUACAO[nova]}”.`);
  if (!TRANSICOES[atual].includes(nova))
    throw new ErroRegra(`Não é possível passar de “${NOME_SITUACAO[atual]}” para “${NOME_SITUACAO[nova]}”.`);
  const pendentes = (chaves?: string[]) =>
    a.checklist.filter((c) => (!chaves || chaves.includes(c.chave)) && c.situacao === "pendente").map((c) => c.texto);
  if (nova === "descartado") {
    if (!motivo || motivo.trim().length < 3) throw new ErroRegra("Informe o motivo do descarte.");
    a.motivoDescarte = motivo.trim();
  } else a.motivoDescarte = null;
  if (nova === "proposta") {
    const faltam = pendentes(EXIGIDOS_PARA_PROPOSTA);
    if (faltam.length) throw new ErroRegra(`Antes da proposta, confira: ${faltam.join("; ")}.`);
  }
  if (nova === "arrematado") {
    const faltam = pendentes();
    if (faltam.length) throw new ErroRegra(`Checklist com itens pendentes: ${faltam.join("; ")}.`);
  }
  a.situacao = nova;
  return `Situação: ${NOME_SITUACAO[atual]} → ${NOME_SITUACAO[nova]}${motivo?.trim() ? ` (${motivo.trim()})` : ""}.`;
}

export function atualizarItem(
  a: Acompanhamento,
  chave: string,
  mudanca: { situacao?: SituacaoChecklist; responsavel?: string | null; anotacao?: string },
  ator: string,
  agora: Date,
): string {
  const item = a.checklist.find((c) => c.chave === chave);
  if (!item) throw new ErroRegra("Item do checklist não encontrado.");
  const partes: string[] = [];
  if (mudanca.situacao && mudanca.situacao !== item.situacao) {
    partes.push(`${NOME_SITUACAO_CHECKLIST[item.situacao]} → ${NOME_SITUACAO_CHECKLIST[mudanca.situacao]}`);
    item.situacao = mudanca.situacao;
  }
  if (mudanca.responsavel !== undefined && (mudanca.responsavel?.trim() || null) !== item.responsavel) {
    item.responsavel = mudanca.responsavel?.trim() || null;
    partes.push(`responsável ${item.responsavel ?? "nenhum"}`);
  }
  if (mudanca.anotacao !== undefined && mudanca.anotacao.trim() !== item.anotacao) {
    item.anotacao = mudanca.anotacao.trim();
    partes.push("anotação atualizada");
  }
  if (!partes.length) throw new ErroRegra("Nada mudou neste item.");
  item.atualizadoEm = agora.toISOString();
  item.atualizadoPor = ator;
  return `Checklist “${item.texto}”: ${partes.join(", ")}.`;
}

export function adicionarItem(
  a: Acompanhamento,
  texto: string,
  ator: string,
  agora: Date,
  gerarChave: () => string,
): string {
  const limpo = texto.trim();
  if (limpo.length < 3) throw new ErroRegra("Descreva o item do checklist.");
  if (a.checklist.length >= LIMITE_ITENS) throw new ErroRegra(`Limite de ${LIMITE_ITENS} itens no checklist.`);
  a.checklist.push({
    chave: `extra-${gerarChave().slice(0, 8)}`,
    texto: limpo,
    situacao: "pendente",
    responsavel: null,
    anotacao: "",
    atualizadoEm: agora.toISOString(),
    atualizadoPor: ator,
  });
  return `Checklist: item “${limpo}” incluído.`;
}

export function anotar(a: Acompanhamento, texto: string, ator: string, agora: Date): string {
  const limpo = texto.trim();
  if (!limpo) throw new ErroRegra("Anotação vazia.");
  if (limpo.length > 4000) throw new ErroRegra("Anotação longa demais (até 4.000 caracteres).");
  a.anotacoes.push({ em: agora.toISOString(), autor: ator, texto: limpo });
  return `Anotação: ${limpo.slice(0, 140)}`;
}
