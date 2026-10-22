import type { ResumoDocumento, TipoDocumento } from "@plataforma/mod-documentos";
import type { Operacao } from "./calculos.ts";

export type Papel = "titular" | "conjuge" | "coobrigado" | "fiador";
export interface ItemExigido {
  chave: string;
  descricao: string;
  papel: Papel;
  tiposAceitos: TipoDocumento[];
  obrigatorio: boolean;
}

const identificacao: TipoDocumento[] = ["rg", "cnh", "cin"];
const doTitular = (chave: string, descricao: string, tipos: TipoDocumento[], obrigatorio = true): ItemExigido => ({
  chave,
  descricao,
  papel: "titular",
  tiposAceitos: tipos,
  obrigatorio,
});

/** Documentos exigidos por tipo de operação (checklist ligado à central de documentos). */
export const CHECKLIST: Record<Operacao, ItemExigido[]> = {
  financiamento_imobiliario: [
    doTitular("identificacao", "Documento de identificação (RG, CNH ou CIN)", identificacao),
    doTitular("renda", "Comprovante de renda (3 últimos holerites ou equivalente)", ["comprovante_renda"]),
    doTitular("extrato", "Extratos bancários dos últimos 3 meses", ["extrato_bancario"]),
    doTitular("residencia", "Comprovante de residência", ["comprovante_residencia"]),
    doTitular("estado_civil", "Certidão de estado civil", ["certidao"]),
    doTitular("matricula", "Matrícula atualizada do imóvel", ["matricula_imovel"]),
  ],
  venda_planta: [
    doTitular("identificacao", "Documento de identificação (RG, CNH ou CIN)", identificacao),
    doTitular("renda", "Comprovante de renda", ["comprovante_renda"]),
    doTitular("residencia", "Comprovante de residência", ["comprovante_residencia"]),
    doTitular("estado_civil", "Certidão de estado civil", ["certidao"]),
    doTitular("proposta", "Proposta/reserva assinada", ["contrato"]),
  ],
  locacao_fiador: [
    doTitular("identificacao", "Documento de identificação do locatário", identificacao),
    doTitular("renda", "Comprovante de renda do locatário", ["comprovante_renda"]),
    doTitular("residencia", "Comprovante de residência do locatário", ["comprovante_residencia"]),
    {
      chave: "fiador_identificacao",
      descricao: "Documento de identificação do fiador",
      papel: "fiador",
      tiposAceitos: identificacao,
      obrigatorio: true,
    },
    {
      chave: "fiador_renda",
      descricao: "Comprovante de renda do fiador",
      papel: "fiador",
      tiposAceitos: ["comprovante_renda"],
      obrigatorio: true,
    },
    {
      chave: "fiador_imovel",
      descricao: "Matrícula de imóvel do fiador",
      papel: "fiador",
      tiposAceitos: ["matricula_imovel"],
      obrigatorio: false,
    },
  ],
  crediario_otica: [
    doTitular("identificacao", "Documento de identificação (RG, CNH ou CIN)", identificacao),
    doTitular("residencia", "Comprovante de residência", ["comprovante_residencia"]),
    doTitular("renda", "Comprovante de renda", ["comprovante_renda"], false),
  ],
};

export type SituacaoItem = "pendente" | "recebido" | "aprovado";
export interface ItemChecklist extends ItemExigido {
  situacao: SituacaoItem;
  documentoIds: string[];
}

/**
 * Situação de cada item a partir dos documentos das pessoas do papel: "aprovado" quando há documento apto para
 * uso decisivo (revisado e com antivírus limpo); "recebido" quando há documento ainda não aprovado;
 * "pendente" quando não há (ou só há rejeitado/descartado).
 */
export function montarChecklist(
  operacao: Operacao,
  participantes: { pessoaId: string; papel: Papel }[],
  documentos: ResumoDocumento[],
): ItemChecklist[] {
  return CHECKLIST[operacao].map((item) => {
    const pessoas = new Set(participantes.filter((p) => p.papel === item.papel).map((p) => p.pessoaId));
    const docs = documentos.filter(
      (d) =>
        pessoas.has(d.pessoaId) &&
        item.tiposAceitos.includes(d.tipo) &&
        !["rejeitado", "descartado"].includes(d.estado),
    );
    const situacao: SituacaoItem = docs.some((d) => d.aptoUsoDecisivo)
      ? "aprovado"
      : docs.length
        ? "recebido"
        : "pendente";
    return { ...item, situacao, documentoIds: docs.map((d) => d.id) };
  });
}
export const checklistCompleto = (itens: ItemChecklist[]) =>
  itens.every((i) => !i.obrigatorio || i.situacao === "aprovado");
