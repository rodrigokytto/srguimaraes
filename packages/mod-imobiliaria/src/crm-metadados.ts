/**
 * Utilitários, tipos e regras de negócio para CRM:
 * - Motivos de perda estruturados
 * - Histórico de movimentação de cartões (quem moveu e quando)
 * - Regras de passagem de etapa (imóvel e valor obrigatórios para fechamento)
 * - Prazos e SLAs de atendimento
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

/**
 * Extrai os metadados estruturados de CRM gravados nas observações internas.
 */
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

/**
 * Remove a tag oculta de metadados para exibir apenas o texto limpo de anotações da equipe.
 */
export function limparTextoObservacoes(observacoes: string | null | undefined): string {
  if (!observacoes || typeof observacoes !== "string") return "";
  const inicio = observacoes.indexOf(PREFIXO_METADADOS);
  if (inicio === -1) return observacoes;
  const fim = observacoes.indexOf(SUFIXO_METADADOS, inicio);
  if (fim === -1) return observacoes;
  return (observacoes.slice(0, inicio) + observacoes.slice(fim + SUFIXO_METADADOS.length)).trim();
}

/**
 * Serializa os metadados estruturados de volta às observações internas,
 * preservando qualquer anotação livre da equipe e adicionando o novo evento de histórico.
 */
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

  // Se o texto limpo estiver vazio, salva só a tag
  if (!textoLimpo) {
    return blocoTag;
  }
  return `${textoLimpo}\n${blocoTag}`;
}

/**
 * Validação de regras de passagem de etapa.
 */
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
): { valido: boolean; mensagem?: string } {
  if (novaEtapa === "ganho") {
    const temImovel = Boolean(lead.imovelId || lead.imovelCodigo || complemento?.imovelId || complemento?.imovelCodigo);
    const temValor = Boolean(
      (lead.proposta?.valor && lead.proposta.valor > 0) ||
        (complemento?.valorFechamento && complemento.valorFechamento > 0),
    );

    if (!temImovel && !temValor) {
      return {
        valido: false,
        mensagem:
          "Regra de passagem: Para marcar como 'Negócio fechado', é obrigatório vincular um imóvel e informar o valor da transação.",
      };
    }
    if (!temImovel) {
      return {
        valido: false,
        mensagem:
          "Regra de passagem: Para marcar como 'Negócio fechado', é obrigatório vincular o imóvel da transação.",
      };
    }
    if (!temValor) {
      return {
        valido: false,
        mensagem: "Regra de passagem: Para marcar como 'Negócio fechado', é obrigatório informar o valor do negócio.",
      };
    }
  }

  if (novaEtapa === "perdido") {
    if (!complemento?.motivoPerda) {
      return {
        valido: false,
        mensagem: "Regra de passagem: Para encerrar o atendimento, informe o motivo de perda.",
      };
    }
  }

  return { valido: true };
}

/**
 * Cálculo de SLA e Prazos de Atendimento para exibição nos cartões.
 */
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
  badgeClasse: string;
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

  // Regras de SLA por Etapa
  if (lead.status === "novo") {
    // SLA de 1º Contato: meta < 30 min (ideal), até 2h (atenção), > 2h (estourado)
    if (minutos < 30) {
      return {
        status: "dentro_prazo",
        badgeTexto: `SLA OK · ${minutos}m`,
        badgeClasse: "sla-ok",
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    if (horas < 2) {
      return {
        status: "alerta",
        badgeTexto: `SLA Atenção · ${horas}h ${minutos % 60}m`,
        badgeClasse: "sla-alerta",
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    return {
      status: "atrasado",
      badgeTexto: `SLA Estourado · ${horas}h`,
      badgeClasse: "sla-atrasado",
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  // Se tem próxima ação atrasada em qualquer outra etapa aberta
  if (proximaAcaoInfo?.atrasada) {
    return {
      status: "atrasado",
      badgeTexto: proximaAcaoInfo.texto,
      badgeClasse: "sla-atrasado",
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  if (lead.status === "em_atendimento") {
    if (horas < 24) {
      return {
        status: "dentro_prazo",
        badgeTexto: `Em dia · ${horas}h`,
        badgeClasse: "sla-ok",
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    if (horas < 72) {
      return {
        status: "alerta",
        badgeTexto: `Pendente follow · ${Math.floor(horas / 24)}d`,
        badgeClasse: "sla-alerta",
        tempoEsperaMinutos: minutos,
        proximaAcaoInfo,
      };
    }
    return {
      status: "atrasado",
      badgeTexto: `Estagnado · ${Math.floor(horas / 24)}d`,
      badgeClasse: "sla-atrasado",
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  if (lead.status === "ganho") {
    return {
      status: "dentro_prazo",
      badgeTexto: "Negócio Ganho",
      badgeClasse: "sla-ganho",
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  if (lead.status === "perdido") {
    return {
      status: "dentro_prazo",
      badgeTexto: "Encerrado",
      badgeClasse: "sla-perdido",
      tempoEsperaMinutos: minutos,
      proximaAcaoInfo,
    };
  }

  return {
    status: "dentro_prazo",
    badgeTexto: `${horas > 24 ? `${Math.floor(horas / 24)}d` : `${horas}h`}`,
    badgeClasse: "sla-ok",
    tempoEsperaMinutos: minutos,
    proximaAcaoInfo,
  };
}

/**
 * Função utilitária de paginação genérica.
 */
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
