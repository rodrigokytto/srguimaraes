/**
 * Utilitários e helpers de CRM para a interface do usuário (Site / Plataforma):
 * - Motivos de perda estruturados
 * - Histórico de movimentações de cartões (quem moveu e quando)
 * - Validações de passagem de etapa (exigência de imóvel e valor para fechamento)
 * - Prazos e SLAs de atendimento visual
 * - Paginação
 */

export interface ItemHistoricoMovimentacao {
  id: string;
  de: string;
  para: string;
  usuario: string;
  usuarioNome?: string;
  data: string; // ISO 8601
  motivoPerda?: string;
  detalhePerda?: string;
  imovelCodigo?: string;
  valorFechamento?: number;
  observacao?: string;
}

export interface MetadadosCrm {
  motivoPerda?: string | null;
  detalhePerda?: string | null;
  valorFechamento?: number | null;
  imovelCodigoFechamento?: string | null;
  historico: ItemHistoricoMovimentacao[];
}

export const MOTIVOS_PERDA = [
  { chave: "preco_alto", label: "Preço fora do orçamento / achou caro" },
  { chave: "outro_corretor", label: "Comprou ou alugou com outro corretor / imobiliária" },
  { chave: "imovel_indisponivel", label: "Imóvel indisponível (já vendido ou alugado)" },
  { chave: "sem_contato", label: "Sem resposta / contato não localizado (sumiu)" },
  { chave: "desistencia", label: "Desistiu da negociação / adiou planos familiares" },
  { chave: "localizacao", label: "Localização / bairro / condomínio não atendeu" },
  { chave: "credito_reprovado", label: "Financiamento bancário / análise de crédito reprovada" },
  { chave: "condicoes_comerciais", label: "Proposta não aceita pelo proprietário" },
  { chave: "outro", label: "Outro motivo (especificar)" },
] as const;

export type ChaveMotivoPerda = (typeof MOTIVOS_PERDA)[number]["chave"];

export function obterLabelMotivoPerda(chave: string | null | undefined): string {
  if (!chave) return "Não informado";
  const m = MOTIVOS_PERDA.find((item) => item.chave === chave);
  return m ? m.label : chave;
}

const PREFIXO_METADADOS = "<!--METADADOS_CRM:";
const SUFIXO_METADADOS = "-->";

export function extrairMetadadosCrm(observacoes: string | null | undefined): MetadadosCrm {
  const padrao: MetadadosCrm = {
    motivoPerda: null,
    detalhePerda: null,
    valorFechamento: null,
    imovelCodigoFechamento: null,
    historico: [],
  };

  if (!observacoes || typeof observacoes !== "string") {
    return padrao;
  }

  const inicio = observacoes.indexOf(PREFIXO_METADADOS);
  if (inicio === -1) {
    return padrao;
  }

  const fim = observacoes.indexOf(SUFIXO_METADADOS, inicio);
  if (fim === -1) {
    return padrao;
  }

  try {
    const jsonStr = observacoes.slice(inicio + PREFIXO_METADADOS.length, fim);
    const parsed = JSON.parse(jsonStr) as Partial<MetadadosCrm>;
    return {
      motivoPerda: parsed.motivoPerda || null,
      detalhePerda: parsed.detalhePerda || null,
      valorFechamento: parsed.valorFechamento || null,
      imovelCodigoFechamento: parsed.imovelCodigoFechamento || null,
      historico: Array.isArray(parsed.historico) ? parsed.historico : [],
    };
  } catch {
    return padrao;
  }
}

export function limparTextoObservacoes(observacoes: string | null | undefined): string {
  if (!observacoes || typeof observacoes !== "string") return "";
  const inicio = observacoes.indexOf(PREFIXO_METADADOS);
  if (inicio === -1) return observacoes;
  const fim = observacoes.indexOf(SUFIXO_METADADOS, inicio);
  if (fim === -1) return observacoes;
  return (observacoes.slice(0, inicio) + observacoes.slice(fim + SUFIXO_METADADOS.length)).trim();
}

export function gravarMetadadosCrm(
  observacoesExistentes: string | null | undefined,
  novosMetadados: Partial<MetadadosCrm>,
  novoMovimento?: ItemHistoricoMovimentacao,
): string {
  const atuais = extrairMetadadosCrm(observacoesExistentes);
  const textoLimpo = limparTextoObservacoes(observacoesExistentes);

  const historicoAtualizado = [...atuais.historico];
  if (novoMovimento) {
    historicoAtualizado.push(novoMovimento);
  }

  const consolidados: MetadadosCrm = {
    motivoPerda: novosMetadados.motivoPerda !== undefined ? novosMetadados.motivoPerda : atuais.motivoPerda,
    detalhePerda: novosMetadados.detalhePerda !== undefined ? novosMetadados.detalhePerda : atuais.detalhePerda,
    valorFechamento:
      novosMetadados.valorFechamento !== undefined ? novosMetadados.valorFechamento : atuais.valorFechamento,
    imovelCodigoFechamento:
      novosMetadados.imovelCodigoFechamento !== undefined
        ? novosMetadados.imovelCodigoFechamento
        : atuais.imovelCodigoFechamento,
    historico: historicoAtualizado,
  };

  const payloadJson = JSON.stringify(consolidados);
  const blocoTag = `${PREFIXO_METADADOS}${payloadJson}${SUFIXO_METADADOS}`;

  if (!textoLimpo) {
    return blocoTag;
  }
  return `${textoLimpo}\n${blocoTag}`;
}

export function validarPassagemEtapa(
  lead: {
    imovelId?: string | null;
    imovelCodigo?: string | null;
    proposta?: { valor: number } | null;
  },
  novaEtapa: string,
  complemento?: {
    imovelId?: string | null;
    imovelCodigo?: string | null;
    valorFechamento?: number | null;
    motivoPerda?: string | null;
  },
): { valido: boolean; mensagem?: string; precisaModalFechamento?: boolean; precisaModalPerda?: boolean } {
  if (novaEtapa === "ganho") {
    const temImovel = Boolean(lead.imovelId || lead.imovelCodigo || complemento?.imovelId || complemento?.imovelCodigo);
    const temValor = Boolean(
      (lead.proposta?.valor && lead.proposta.valor > 0) ||
        (complemento?.valorFechamento && complemento.valorFechamento > 0),
    );

    if (!temImovel || !temValor) {
      return {
        valido: false,
        precisaModalFechamento: true,
        mensagem:
          "Regra de passagem: Para marcar como 'Negócio fechado', é obrigatório vincular um imóvel e informar o valor da transação.",
      };
    }
  }

  if (novaEtapa === "perdido") {
    if (!complemento?.motivoPerda) {
      return {
        valido: false,
        precisaModalPerda: true,
        mensagem: "Regra de passagem: Para encerrar o atendimento, informe o motivo de perda.",
      };
    }
  }

  return { valido: true };
}

export function calcularSlaAtendimento(
  lead: {
    status: string;
    criadoEm: Date | string;
    atualizadoEm?: Date | string;
    proximaAcao?: { prazo: Date | string; concluidaEm: Date | string | null; descricao: string } | null;
  },
  agora = new Date(),
): {
  status: "dentro_prazo" | "alerta" | "atrasado";
  badgeTexto: string;
  badgeCor: { bg: string; text: string; border: string };
  tempoEsperaMinutos: number;
  proximaAcaoInfo?: { atrasada: boolean; texto: string };
} {
  const dataCriacao = new Date(lead.criadoEm);
  const tempoDecorridoMs = Math.max(0, agora.getTime() - dataCriacao.getTime());
  const minutos = Math.floor(tempoDecorridoMs / 60000);
  const horas = Math.floor(minutos / 60);

  let proximaAcaoInfo: { atrasada: boolean; texto: string } | undefined;
  if (lead.proximaAcao && !lead.proximaAcao.concluidaEm) {
    const prazoAcao = new Date(lead.proximaAcao.prazo);
    const diffMs = prazoAcao.getTime() - agora.getTime();
    const atrasada = diffMs < 0;
    const diffMin = Math.abs(Math.floor(diffMs / 60000));
    const diffH = Math.floor(diffMin / 60);

    const tempoStr = diffH > 24 ? `${Math.floor(diffH / 24)}d` : diffH > 0 ? `${diffH}h` : `${diffMin}m`;

    proximaAcaoInfo = {
      atrasada,
      texto: atrasada ? `Ação atrasada há ${tempoStr}` : `Ação em ${tempoStr}`,
    };
  }

  if (lead.status === "novo") {
    if (minutos < 30) {
      return {
        status: "dentro_prazo",
        badgeTexto: `SLA OK · ${minutos}m`,
        badgeCor: { bg: "#ecfdf5", text: "#065f46", border: "#a7f3d0" },
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    if (horas < 2) {
      return {
        status: "alerta",
        badgeTexto: `SLA Atenção · ${horas}h ${minutos % 60}m`,
        badgeCor: { bg: "#fefce8", text: "#854d0e", border: "#fef08a" },
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    return {
      status: "atrasado",
      badgeTexto: `SLA Estourado · ${horas}h`,
      badgeCor: { bg: "#fef2f2", text: "#991b1b", border: "#fecaca" },
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  if (proximaAcaoInfo?.atrasada) {
    return {
      status: "atrasado",
      badgeTexto: proximaAcaoInfo.texto,
      badgeCor: { bg: "#fef2f2", text: "#991b1b", border: "#fecaca" },
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  if (lead.status === "em_atendimento") {
    if (horas < 24) {
      return {
        status: "dentro_prazo",
        badgeTexto: `Em dia · ${horas}h`,
        badgeCor: { bg: "#f0fdf4", text: "#166534", border: "#bbf7d0" },
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    if (horas < 72) {
      return {
        status: "alerta",
        badgeTexto: `Follow-up · ${Math.floor(horas / 24)}d`,
        badgeCor: { bg: "#fffbeb", text: "#92400e", border: "#fde68a" },
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    return {
      status: "atrasado",
      badgeTexto: `Estagnado · ${Math.floor(horas / 24)}d`,
      badgeCor: { bg: "#fef2f2", text: "#991b1b", border: "#fecaca" },
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  if (lead.status === "ganho") {
    return {
      status: "dentro_prazo",
      badgeTexto: "Negócio Ganho",
      badgeCor: { bg: "#ecfdf5", text: "#065f46", border: "#a7f3d0" },
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  if (lead.status === "perdido") {
    return {
      status: "dentro_prazo",
      badgeTexto: "Encerrado",
      badgeCor: { bg: "#f1f5f9", text: "#475569", border: "#cbd5e1" },
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  return {
    status: "dentro_prazo",
    badgeTexto: `${horas > 24 ? `${Math.floor(horas / 24)}d` : `${horas}h`}`,
    badgeCor: { bg: "#f8fafc", text: "#334155", border: "#e2e8f0" },
    tempoEsperaMinutos: minutos,
    proximaAcaoInfo,
  };
}

export function paginarColecao<T>(
  itens: T[],
  pagina = 1,
  porPagina = 25,
): {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
  totalPaginas: number;
  de: number;
  ate: number;
} {
  const total = itens.length;
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const paginaAjustada = Math.min(Math.max(1, pagina), totalPaginas);
  const inicio = (paginaAjustada - 1) * porPagina;
  const fim = Math.min(inicio + porPagina, total);
  const fatiados = itens.slice(inicio, fim);

  return {
    itens: fatiados,
    total,
    pagina: paginaAjustada,
    porPagina,
    totalPaginas,
    de: total === 0 ? 0 : inicio + 1,
    ate: fim,
  };
}
