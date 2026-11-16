/**
 * Histórico de pagamento de aluguel na própria carteira como fonte da mesa de crédito.
 *
 * Dado próprio (relação de consumo com a imobiliária), não birô: vem das cobranças de locação do portal do cliente,
 * pela função injetada `historico` (na API, `ServicoPortal.historicoPagamentosLocacao`). Só roda dentro de um
 * dossiê, com consentimento `analise_credito` vigente. Sem locação na carteira, o resumo diz isso; não é negativo.
 */
import type { FonteConsulta } from "./bancos.ts";

export interface HistoricoPagamentosLocacao {
  contratos: number;
  competencias: number;
  emDia: number;
  atraso1a30: number;
  atrasoMais30: number;
  emAberto: number;
  mediaDiasAtraso: number;
  aluguelMedioCentavos: number;
  /** AAAA-MM da primeira e da última competência vencida. */
  desde: string | null;
  ate: string | null;
}

export class FonteHistoricoLocacao implements FonteConsulta {
  readonly tipo = "historico_locacao" as const;
  readonly nome = "Carteira própria · pagamentos de aluguel no portal";
  private readonly historico: (tenant: string, pessoaId: string) => Promise<HistoricoPagamentosLocacao>;
  private readonly agora: () => Date;
  constructor(c: {
    historico: (tenant: string, pessoaId: string) => Promise<HistoricoPagamentosLocacao>;
    agora?: () => Date;
  }) {
    this.historico = c.historico;
    this.agora = c.agora ?? (() => new Date());
  }

  async consultar(tenantId: string, pessoaId: string) {
    const h = await this.historico(tenantId, pessoaId);
    const resumo: Record<string, string | number | boolean> = {
      possuiHistorico: h.competencias > 0,
      contratos: h.contratos,
      competencias: h.competencias,
      emDia: h.emDia,
      atraso1a30: h.atraso1a30,
      atrasoMais30: h.atrasoMais30,
      emAberto: h.emAberto,
      mediaDiasAtraso: h.mediaDiasAtraso,
      consultadoEm: this.agora().toISOString(),
      fonte: this.nome,
    };
    if (h.competencias) resumo.aluguelMedioCentavos = h.aluguelMedioCentavos;
    if (h.desde) resumo.desde = h.desde;
    if (h.ate) resumo.ate = h.ate;
    return { resumo };
  }
}
