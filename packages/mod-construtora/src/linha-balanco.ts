import { z } from "zod";

/**
 * Motor de cálculo da Linha de Balanço (Line of Balance - LOB), função pura.
 * A LOB de cada obra (unidades, atividades, ritmo e avanço gravados) fica em linha-balanco-obra.ts.
 *
 * Planejamento rítmico de obras repetitivas:
 * - Conjuntos habitacionais horizontais (casas repetidas);
 * - Pavimentos tipo de edifícios verticais;
 * - Loteamentos e redes lineares de infraestrutura.
 */

export const UnidadeRepeticaoSchema = z.object({
  id: z.string(),
  nome: z.string(), // Ex: "Casa 01", "Lote 12", "Pavimento 03"
  sequencia: z.number().int().positive(),
  setorOuQuadra: z.string().optional(),
});
export type UnidadeRepeticao = z.infer<typeof UnidadeRepeticaoSchema>;

export const AtividadeRitmicaSchema = z.object({
  id: z.string(),
  nome: z.string(), // Ex: "Fundação / Radier", "Alvenaria Estrutural", "Cobertura", "Instalações", "Pintura"
  cor: z.string(), // Código hexadecimal para visualização gráfica
  duracaoDiasPorUnidade: z.number().positive(),
  tamanhoEquipe: z.number().int().positive(),
  ritmoUnidadesPorSemana: z.number().positive(), // Cadência (ex: 2 casas / semana)
  predecessoraId: z.string().optional(),
  bufferDias: z.number().nonnegative().default(1), // Amortecedor entre atividades
});
export type AtividadeRitmica = z.infer<typeof AtividadeRitmicaSchema>;

export interface PontoLinhaBalanco {
  unidadeId: string;
  unidadeNome: string;
  sequenciaUnidade: number;
  dataInicioPrevista: string; // ISO string
  dataFimPrevista: string; // ISO string
  dataInicioReal?: string;
  dataFimReal?: string;
  status: "nao_iniciada" | "em_andamento" | "concluida" | "atrasada";
  percentualAvanco: number;
}

export interface LinhaBalancoAtividade {
  atividadeId: string;
  atividadeNome: string;
  cor: string;
  ritmoTeorico: number; // unidades/semana
  duracaoTotalDias: number;
  dataInicioGeral: string;
  dataFimGeral: string;
  pontos: PontoLinhaBalanco[];
}

export interface ConflitoFrenteTrabalho {
  atividadeAId: string;
  atividadeANome: string;
  atividadeBId: string;
  atividadeBNome: string;
  unidadeId: string;
  unidadeNome: string;
  tipoConflito: "sobreposicao_espaco" | "ritmo_convergente_risco_colisao" | "quebra_buffer";
  descricao: string;
  diasSobreposicao: number;
}

export interface ResultadoLinhaBalanco {
  obraId: string;
  nomeObra: string;
  totalUnidades: number;
  dataInicioObra: string;
  dataFimObraPrevista: string;
  duracaoTotalDiasCorridos: number;
  atividades: LinhaBalancoAtividade[];
  conflitosDetectados: ConflitoFrenteTrabalho[];
  taxaRendimentoMedioGeral: number; // Casas concluídas por mês
  resumoProdutividade: {
    gargaloAtividadeId: string;
    gargaloAtividadeNome: string;
    ritmoGargalo: number;
    recomendacaoAjusteEquipe: string;
  };
}

/**
 * Adiciona dias úteis (desconsiderando finais de semana) a uma data
 */
export function somarDiasUteis(dataBase: Date, dias: number): Date {
  const resultado = new Date(dataBase);
  let diasAdicionados = 0;
  while (diasAdicionados < dias) {
    resultado.setDate(resultado.getDate() + 1);
    const diaSemana = resultado.getDay();
    if (diaSemana !== 0 && diaSemana !== 6) {
      diasAdicionados++;
    }
  }
  return resultado;
}

/**
 * Calcula a diferença em dias úteis entre duas datas
 */
export function diferencaDiasUteis(inicio: Date, fim: Date): number {
  let contador = 0;
  const cursor = new Date(inicio);
  while (cursor < fim) {
    cursor.setDate(cursor.getDate() + 1);
    const diaSemana = cursor.getDay();
    if (diaSemana !== 0 && diaSemana !== 6) {
      contador++;
    }
  }
  return contador;
}

/**
 * Motor de Cálculo da Linha de Balanço
 */
export function calcularLinhaBalanco(params: {
  obraId: string;
  nomeObra: string;
  dataInicio: string | Date;
  unidades: UnidadeRepeticao[];
  atividades: AtividadeRitmica[];
  avancosReais?: Record<string, Record<string, { inicio?: string; fim?: string; percentual: number }>>;
}): ResultadoLinhaBalanco {
  const dataInicial = typeof params.dataInicio === "string" ? new Date(params.dataInicio) : new Date(params.dataInicio);
  const unidadesOrdenadas = [...params.unidades].sort((a, b) => a.sequencia - b.sequencia);

  const linhasAtividades: LinhaBalancoAtividade[] = [];
  const mapaTerminosPorAtividadeEUnidade: Record<string, Record<string, Date>> = {};
  const mapaIniciosPorAtividadeEUnidade: Record<string, Record<string, Date>> = {};

  let dataGlobalFim = new Date(dataInicial);

  for (let idxAtiv = 0; idxAtiv < params.atividades.length; idxAtiv++) {
    const ativ = params.atividades[idxAtiv]!;
    const pontos: PontoLinhaBalanco[] = [];
    mapaTerminosPorAtividadeEUnidade[ativ.id] = {};
    mapaIniciosPorAtividadeEUnidade[ativ.id] = {};

    let dataCursorInicioAtividade: Date;

    if (ativ.predecessoraId && mapaTerminosPorAtividadeEUnidade[ativ.predecessoraId]) {
      // Começa após a primeira unidade da predecessora estar pronta + buffer
      const terminoPrimeiraUnidadePred =
        mapaTerminosPorAtividadeEUnidade[ativ.predecessoraId]![unidadesOrdenadas[0]!.id]!;
      dataCursorInicioAtividade = somarDiasUteis(terminoPrimeiraUnidadePred, ativ.bufferDias);
    } else if (idxAtiv === 0) {
      dataCursorInicioAtividade = new Date(dataInicial);
    } else {
      const ativAnterior = params.atividades[idxAtiv - 1]!;
      const terminoPrimeiraAnt = mapaTerminosPorAtividadeEUnidade[ativAnterior.id]![unidadesOrdenadas[0]!.id]!;
      dataCursorInicioAtividade = somarDiasUteis(terminoPrimeiraAnt, ativ.bufferDias);
    }

    // Calcula os pontos da linha de balanço para cada unidade
    let dataInicioUnidadeCursor = new Date(dataCursorInicioAtividade);

    for (let uIdx = 0; uIdx < unidadesOrdenadas.length; uIdx++) {
      const unid = unidadesOrdenadas[uIdx]!;

      // Se houver predecessora, a atividade nesta unidade NÃO pode começar antes do término da predecessora nesta mesma unidade
      if (ativ.predecessoraId && mapaTerminosPorAtividadeEUnidade[ativ.predecessoraId]?.[unid.id]) {
        const terminoPredNestaUnidade = mapaTerminosPorAtividadeEUnidade[ativ.predecessoraId]![unid.id]!;
        const dataMinimaPermitida = somarDiasUteis(terminoPredNestaUnidade, ativ.bufferDias);
        if (dataInicioUnidadeCursor < dataMinimaPermitida) {
          dataInicioUnidadeCursor = new Date(dataMinimaPermitida);
        }
      }

      const dataFimUnidade = somarDiasUteis(dataInicioUnidadeCursor, ativ.duracaoDiasPorUnidade);

      mapaIniciosPorAtividadeEUnidade[ativ.id]![unid.id] = new Date(dataInicioUnidadeCursor);
      mapaTerminosPorAtividadeEUnidade[ativ.id]![unid.id] = new Date(dataFimUnidade);

      if (dataFimUnidade > dataGlobalFim) {
        dataGlobalFim = new Date(dataFimUnidade);
      }

      // Avanços reais opcionais
      const real = params.avancosReais?.[ativ.id]?.[unid.id];
      let statusPonto: PontoLinhaBalanco["status"] = "nao_iniciada";
      let perc = 0;

      if (real) {
        perc = real.percentual;
        if (perc >= 100) statusPonto = "concluida";
        else if (perc > 0) statusPonto = "em_andamento";
      }

      pontos.push({
        unidadeId: unid.id,
        unidadeNome: unid.nome,
        sequenciaUnidade: unid.sequencia,
        dataInicioPrevista: dataInicioUnidadeCursor.toISOString(),
        dataFimPrevista: dataFimUnidade.toISOString(),
        dataInicioReal: real?.inicio,
        dataFimReal: real?.fim,
        status: statusPonto,
        percentualAvanco: perc,
      });

      // Passo para a próxima unidade de acordo com o ritmo da equipe
      // Ritmo = unidades por semana (5 dias úteis) -> dias úteis entre inícios = 5 / ritmo
      const diasEntreInicios = Math.max(1, Math.round(5 / ativ.ritmoUnidadesPorSemana));
      dataInicioUnidadeCursor = somarDiasUteis(dataInicioUnidadeCursor, diasEntreInicios);
    }

    const dataInicioGeral = pontos[0]!.dataInicioPrevista;
    const dataFimGeral = pontos[pontos.length - 1]!.dataFimPrevista;
    const duracaoTotalDias = diferencaDiasUteis(new Date(dataInicioGeral), new Date(dataFimGeral));

    linhasAtividades.push({
      atividadeId: ativ.id,
      atividadeNome: ativ.nome,
      cor: ativ.cor,
      ritmoTeorico: ativ.ritmoUnidadesPorSemana,
      duracaoTotalDias,
      dataInicioGeral,
      dataFimGeral,
      pontos,
    });
  }

  // Detecção de Conflitos e Colisões de Equipes (quando atividade sucessora é mais rápida e bate na predecessora)
  const conflitos: ConflitoFrenteTrabalho[] = [];

  for (let i = 0; i < params.atividades.length - 1; i++) {
    const ativA = params.atividades[i]!;
    const ativB = params.atividades[i + 1]!;

    for (const unid of unidadesOrdenadas) {
      const fimA = mapaTerminosPorAtividadeEUnidade[ativA.id]![unid.id]!;
      const inicioB = mapaIniciosPorAtividadeEUnidade[ativB.id]![unid.id]!;

      if (inicioB < fimA) {
        const diasSobre = diferencaDiasUteis(inicioB, fimA);
        conflitos.push({
          atividadeAId: ativA.id,
          atividadeANome: ativA.nome,
          atividadeBId: ativB.id,
          atividadeBNome: ativB.nome,
          unidadeId: unid.id,
          unidadeNome: unid.nome,
          tipoConflito: "sobreposicao_espaco",
          descricao: `A atividade '${ativB.nome}' está prevista para iniciar antes do término de '${ativA.nome}' na unidade ${unid.nome}.`,
          diasSobreposicao: diasSobre,
        });
      }
    }

    // Alerta de ritmo convergente (risco de paralisação de equipe)
    if (ativB.ritmoUnidadesPorSemana > ativA.ritmoUnidadesPorSemana * 1.5) {
      conflitos.push({
        atividadeAId: ativA.id,
        atividadeANome: ativA.nome,
        atividadeBId: ativB.id,
        atividadeBNome: ativB.nome,
        unidadeId: "TODAS",
        unidadeNome: "Frente de Trabalho Geral",
        tipoConflito: "ritmo_convergente_risco_colisao",
        descricao: `A equipe de '${ativB.nome}' tem ritmo (${ativB.ritmoUnidadesPorSemana} un/sem) muito superior a '${ativA.nome}' (${ativA.ritmoUnidadesPorSemana} un/sem). Risco de ociosidade da equipe sucessora.`,
        diasSobreposicao: 0,
      });
    }
  }

  // Identifica atividade gargalo (menor ritmo de produção)
  let gargalo = params.atividades[0]!;
  for (const a of params.atividades) {
    if (a.ritmoUnidadesPorSemana < gargalo.ritmoUnidadesPorSemana) {
      gargalo = a;
    }
  }

  const duracaoTotalDiasCorridos = Math.ceil((dataGlobalFim.getTime() - dataInicial.getTime()) / (1000 * 60 * 60 * 24));
  const mesesTotais = Math.max(1, duracaoTotalDiasCorridos / 30);
  const taxaRendimentoMedioGeral = Number((unidadesOrdenadas.length / mesesTotais).toFixed(1));

  return {
    obraId: params.obraId,
    nomeObra: params.nomeObra,
    totalUnidades: unidadesOrdenadas.length,
    dataInicioObra: dataInicial.toISOString(),
    dataFimObraPrevista: dataGlobalFim.toISOString(),
    duracaoTotalDiasCorridos,
    atividades: linhasAtividades,
    conflitosDetectados: conflitos,
    taxaRendimentoMedioGeral,
    resumoProdutividade: {
      gargaloAtividadeId: gargalo.id,
      gargaloAtividadeNome: gargalo.nome,
      ritmoGargalo: gargalo.ritmoUnidadesPorSemana,
      recomendacaoAjusteEquipe: `Aumentar equipe de '${gargalo.nome}' para pelo menos ${Math.ceil(gargalo.tamanhoEquipe * 1.4)} operários para elevar o ritmo a ${(gargalo.ritmoUnidadesPorSemana * 1.4).toFixed(1)} un/sem.`,
    },
  };
}
