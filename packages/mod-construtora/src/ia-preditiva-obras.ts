import { z } from "zod";

/**
 * Módulo de IA Preditiva e Prescritiva de Obras e Gestão de Riscos
 * Casa Nova Engenharia & Construção
 *
 * Funcionalidades:
 * - Análise de Valor Agregado Preditivo (Earned Value Management - EVM):
 *   - SPI (Schedule Performance Index), CPI (Cost Performance Index);
 *   - EAC (Estimate at Completion), VAC (Variance at Completion), TCPI (To-Complete Performance Index);
 * - Detecção automática de anomalias na Curva S física e financeira;
 * - Previsão probabilística de data de conclusão e desvio de prazo;
 * - Recomendações prescritivas com IA para nivelamento de equipes e compra antecipada de insumos voláteis.
 */

export const MedicoesHistoricoSchema = z.object({
  numeroMedicao: z.number().int().positive(),
  dataMedicao: z.string(), // ISO ou AAAA-MM-DD
  percentualPlanejadoAcumulado: z.number().min(0).max(100),
  percentualRealizadoAcumulado: z.number().min(0).max(100),
  custoOrcadoTrabalhoAgendadoCentavos: z.number().nonnegative(), // PV (Planned Value)
  custoOrcadoTrabalhoRealizadoCentavos: z.number().nonnegative(), // EV (Earned Value)
  custoRealTrabalhoRealizadoCentavos: z.number().nonnegative(), // AC (Actual Cost)
});
export type MedicoesHistorico = z.infer<typeof MedicoesHistoricoSchema>;

export interface DiagnosticoSaudeObraIa {
  obraId: string;
  nomeObra: string;
  dataAnalise: string;
  orcamentoTotalObraCentavos: number; // BAC (Budget at Completion)
  prazoTotalDiasOriginal: number;
  dataInicioObra: string;
  dataTerminoContratual: string;

  // Indicadores EVM calculados
  indicesEvm: {
    pvCentavos: number;
    evCentavos: number;
    acCentavos: number;
    cvCentavos: number; // Cost Variance = EV - AC
    svCentavos: number; // Schedule Variance = EV - PV
    cpi: number; // Cost Performance Index = EV / AC
    spi: number; // Schedule Performance Index = EV / PV
    eacCentavos: number; // Estimate at Completion = BAC / CPI
    vacCentavos: number; // Variance at Completion = BAC - EAC
    tcpi: number; // To-Complete Performance Index = (BAC - EV) / (BAC - AC)
  };

  // Previsões da IA
  previsaoPrazo: {
    diasAtrasoEstimados: number;
    dataTerminoProjetada: string;
    probabilidadeAtrasoContratualPercentual: number;
    statusRitmo: "adiantada" | "no_prazo" | "atencao_desvio_leve" | "critico_atraso_grave";
  };

  previsaoCusto: {
    statusOrcamento: "sob_controle" | "risco_estouro_moderado" | "estouro_critico";
    percentualDesvioOrcamentario: number;
  };

  anomaliasDetectadas: Array<{
    tipo: "queda_subita_produtividade" | "estouro_custo_insumos" | "desalinhamento_fisico_financeiro";
    severidade: "baixa" | "media" | "alta" | "critica";
    descricao: string;
  }>;

  recomendacoesPrescritivasIa: string[];
}

/**
 * Motor de Diagnóstico Preditivo e Prescritivo com IA
 */
export function analisarSaudeObraPreditivaIa(params: {
  obraId: string;
  nomeObra: string;
  orcamentoTotalObraCentavos: number; // BAC
  prazoTotalDiasOriginal: number;
  dataInicioObra: string;
  dataTerminoContratual: string;
  historicoMedicoes: MedicoesHistorico[];
}): DiagnosticoSaudeObraIa {
  if (params.historicoMedicoes.length === 0) {
    throw new Error("Histórico de medições não pode ser vazio.");
  }

  // Pega a última medição
  const ultima = params.historicoMedicoes[params.historicoMedicoes.length - 1]!;
  const pv = ultima.custoOrcadoTrabalhoAgendadoCentavos;
  const ev = ultima.custoOrcadoTrabalhoRealizadoCentavos;
  const ac = ultima.custoRealTrabalhoRealizadoCentavos;
  const bac = params.orcamentoTotalObraCentavos;

  const cv = ev - ac;
  const sv = ev - pv;
  const cpi = ac > 0 ? Number((ev / ac).toFixed(3)) : 1.0;
  const spi = pv > 0 ? Number((ev / pv).toFixed(3)) : 1.0;

  // EAC = BAC / CPI
  const eac = cpi > 0 ? Math.round(bac / cpi) : bac;
  const vac = bac - eac;

  // TCPI = (BAC - EV) / (BAC - AC)
  const saldoRestanteOrcado = bac - ev;
  const saldoRestanteFinanceiro = bac - ac;
  const tcpi = saldoRestanteFinanceiro > 0 ? Number((saldoRestanteOrcado / saldoRestanteFinanceiro).toFixed(3)) : 1.0;

  // Estimativa de prazo: se SPI < 1.0, prazo aumenta proporcionalmente: PrazoReal = PrazoOriginal / SPI
  const diasAtrasoEstimados =
    spi > 0 ? Math.max(0, Math.round(params.prazoTotalDiasOriginal / spi - params.prazoTotalDiasOriginal)) : 0;

  const dataFimOriginal = new Date(params.dataTerminoContratual);
  const dataTerminoProjetada = new Date(dataFimOriginal);
  dataTerminoProjetada.setDate(dataTerminoProjetada.getDate() + diasAtrasoEstimados);

  let statusRitmo: DiagnosticoSaudeObraIa["previsaoPrazo"]["statusRitmo"] = "no_prazo";
  let probAtraso = 10;

  if (spi >= 1.02) {
    statusRitmo = "adiantada";
    probAtraso = 5;
  } else if (spi >= 0.95) {
    statusRitmo = "no_prazo";
    probAtraso = 15;
  } else if (spi >= 0.85) {
    statusRitmo = "atencao_desvio_leve";
    probAtraso = 65;
  } else {
    statusRitmo = "critico_atraso_grave";
    probAtraso = 95;
  }

  let statusCusto: DiagnosticoSaudeObraIa["previsaoCusto"]["statusOrcamento"] = "sob_controle";
  const desvioPct = Number((((eac - bac) / bac) * 100).toFixed(2));

  if (desvioPct > 10) {
    statusCusto = "estouro_critico";
  } else if (desvioPct > 3) {
    statusCusto = "risco_estouro_moderado";
  }

  // Detecção de anomalias
  const anomalias: DiagnosticoSaudeObraIa["anomaliasDetectadas"] = [];
  const recomendacoes: string[] = [];

  if (spi < 0.9) {
    anomalias.push({
      tipo: "queda_subita_produtividade",
      severidade: "alta",
      descricao: `O índice de desempenho de prazo (SPI = ${spi}) está abaixo do limite aceitável de 0.90.`,
    });
    recomendacoes.push(
      `Acionar mutirão nos finais de semana ou adicionar 1 equipe extra nas frentes de alvenaria e estrutura para recuperar ${diasAtrasoEstimados} dias previstos de atraso.`,
    );
  }

  if (cpi < 0.9) {
    anomalias.push({
      tipo: "estouro_custo_insumos",
      severidade: "alta",
      descricao: `O índice de desempenho de custo (CPI = ${cpi}) indica que para cada R$ 1,00 gasto a obra entrega apenas R$ ${cpi.toFixed(2)} de valor agregado.`,
    });
    recomendacoes.push(
      `Revisar composições de perdas de argamassa e aço no canteiro. Exigir aprovação de compras apenas com equalização prévia de 3 cotações.`,
    );
  }

  // Análise de histórico para detectar desaceleração recente
  if (params.historicoMedicoes.length >= 2) {
    const penultima = params.historicoMedicoes[params.historicoMedicoes.length - 2]!;
    const avancoPenultima = penultima.percentualRealizadoAcumulado;
    const avancoUltima = ultima.percentualRealizadoAcumulado;
    const incrementoReal = avancoUltima - avancoPenultima;

    const incrementoPlanejado = ultima.percentualPlanejadoAcumulado - penultima.percentualPlanejadoAcumulado;

    if (incrementoReal < incrementoPlanejado * 0.5) {
      anomalias.push({
        tipo: "desalinhamento_fisico_financeiro",
        severidade: "critica",
        descricao: `Avanço físico no último período foi de apenas ${incrementoReal.toFixed(1)}% contra ${incrementoPlanejado.toFixed(1)}% planejado. Desaceleração de 50%+ detectada.`,
      });
      recomendacoes.push(
        `Realizar reunião de alinhamento com encarregados de campo e mestre de obras para destravar frentes de trabalho paralisadas.`,
      );
    }
  }

  if (recomendacoes.length === 0) {
    recomendacoes.push("Obra operando dentro dos parâmetros de controle físico e orçamentário. Manter ritmo atual.");
  }

  return {
    obraId: params.obraId,
    nomeObra: params.nomeObra,
    dataAnalise: new Date().toISOString(),
    orcamentoTotalObraCentavos: bac,
    prazoTotalDiasOriginal: params.prazoTotalDiasOriginal,
    dataInicioObra: params.dataInicioObra,
    dataTerminoContratual: params.dataTerminoContratual,
    indicesEvm: {
      pvCentavos: pv,
      evCentavos: ev,
      acCentavos: ac,
      cvCentavos: cv,
      svCentavos: sv,
      cpi,
      spi,
      eacCentavos: eac,
      vacCentavos: vac,
      tcpi,
    },
    previsaoPrazo: {
      diasAtrasoEstimados,
      dataTerminoProjetada: dataTerminoProjetada.toISOString().split("T")[0]!,
      probabilidadeAtrasoContratualPercentual: probAtraso,
      statusRitmo,
    },
    previsaoCusto: {
      statusOrcamento: statusCusto,
      percentualDesvioOrcamentario: desvioPct,
    },
    anomaliasDetectadas: anomalias,
    recomendacoesPrescritivasIa: recomendacoes,
  };
}
