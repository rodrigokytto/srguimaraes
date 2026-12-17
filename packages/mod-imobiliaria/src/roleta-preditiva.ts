/**
 * Roleta de Distribuição Preditiva de Leads com SLA e Transbordo Inteligente
 * Guimarães Imóveis & Construtora
 *
 * Distribui oportunidades de atendimento considerando nicho (venda, locação, alto padrão),
 * carga de trabalho ativa, SLA de 15 minutos para primeiro contato e transbordo automático.
 */

export interface CorretorRoleta {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  especialidades: ("venda" | "locacao" | "alto_padrao" | "mcmv" | "rural" | "comercial")[];
  ativoNoPlantao: boolean;
  leadsEmAberto: number;
  capacidadeMaximaLeads: number;
  scoreConversaoHistorico: number; // 0 a 100
  ultimoLeadRecebidoEm?: string;
}

export interface EntradaDistribuicaoLead {
  leadId: string;
  protocolo: string;
  nomeCliente: string;
  telefoneCliente: string;
  tipoInteresse: "venda" | "locacao" | "alto_padrao" | "mcmv" | "rural" | "comercial";
  valorImovelInteresse?: number;
  origem: "site" | "whatsapp_guimaraes" | "zap_vrsync" | "imovelweb" | "meta_lead_ads" | "indicacao";
  dataHoraChegada: string;
}

export interface ResultadoDistribuicaoRoleta {
  leadId: string;
  protocolo: string;
  corretorAtribuido: {
    id: string;
    nome: string;
    telefone: string;
  };
  motivoAtribuicao: string;
  slaPrimeiroContatoMinutos: number;
  dataHoraLimiteSla: string;
  transbordoAtivo: boolean;
  transbordoSubstitutoId?: string;
}

// biome-ignore lint/complexity/noStaticOnlyClass: API de serviço já publicada, sem estado de instância.
export class RoletaPreditivaLeads {
  /**
   * Determina o corretor ideal para o lead respeitando especialidade, carga e plantão
   */
  public static distribuir(
    lead: EntradaDistribuicaoLead,
    corretores: CorretorRoleta[],
    agora = new Date(),
  ): ResultadoDistribuicaoRoleta {
    const disponiveis = corretores.filter((c) => c.ativoNoPlantao && c.leadsEmAberto < c.capacidadeMaximaLeads);

    if (disponiveis.length === 0) {
      // Fallback para plantonista geral se todos estiverem lotados
      const fallback = corretores[0] ?? {
        id: "plantao-geral",
        nome: "Plantão Geral Guimarães",
        telefone: "65999998888",
      };
      const limiteSla = new Date(agora.getTime() + 15 * 60_000).toISOString();
      return {
        leadId: lead.leadId,
        protocolo: lead.protocolo,
        corretorAtribuido: { id: fallback.id, nome: fallback.nome, telefone: fallback.telefone },
        motivoAtribuicao: "Plantonista de contingência (todos os corretores atingiram capacidade máxima).",
        slaPrimeiroContatoMinutos: 15,
        dataHoraLimiteSla: limiteSla,
        transbordoAtivo: false,
      };
    }

    // 1. Filtrar por especialidade de interesse
    let candidatos = disponiveis.filter((c) => c.especialidades.includes(lead.tipoInteresse));
    if (candidatos.length === 0) candidatos = disponiveis;

    // 2. Ordenar por: menor carga de leads -> maior taxa de conversão -> quem está há mais tempo sem receber lead
    candidatos.sort((a, b) => {
      if (a.leadsEmAberto !== b.leadsEmAberto) return a.leadsEmAberto - b.leadsEmAberto;
      if (b.scoreConversaoHistorico !== a.scoreConversaoHistorico) {
        return b.scoreConversaoHistorico - a.scoreConversaoHistorico;
      }
      const tempoA = a.ultimoLeadRecebidoEm ? new Date(a.ultimoLeadRecebidoEm).getTime() : 0;
      const tempoB = b.ultimoLeadRecebidoEm ? new Date(b.ultimoLeadRecebidoEm).getTime() : 0;
      return tempoA - tempoB;
    });

    const escolhido = candidatos[0];
    if (!escolhido) {
      throw new Error("Nenhum corretor disponível na escala de plantão.");
    }
    const substituto = candidatos[1] ?? escolhido;

    const limiteSla = new Date(agora.getTime() + 15 * 60_000).toISOString();

    return {
      leadId: lead.leadId,
      protocolo: lead.protocolo,
      corretorAtribuido: {
        id: escolhido.id,
        nome: escolhido.nome,
        telefone: escolhido.telefone,
      },
      motivoAtribuicao: `Especialista em ${lead.tipoInteresse} com menor carga ativa (${escolhido.leadsEmAberto} atendimentos) e histórico de conversão ${escolhido.scoreConversaoHistorico}%.`,
      slaPrimeiroContatoMinutos: 15,
      dataHoraLimiteSla: limiteSla,
      transbordoAtivo: true,
      transbordoSubstitutoId: substituto.id !== escolhido.id ? substituto.id : undefined,
    };
  }
}
