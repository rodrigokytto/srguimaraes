import type { EtapaObra, IaCronogramaInfo, ObraConstrucao, ServicoTecnicoObra } from "./tiposObrasSinapi";

// Converte string "DD/MM/AAAA" para Date
export function parsearDataBr(str: string): Date {
  if (!str) return new Date();
  const partes = str.split(/[/-]/);
  if (partes.length === 3) {
    const dia = parseInt(partes[0]!, 10);
    const mes = parseInt(partes[1]!, 10) - 1;
    const ano = parseInt(partes[2]!, 10);
    if (!Number.isNaN(dia) && !Number.isNaN(mes) && !Number.isNaN(ano)) {
      return new Date(ano, mes, dia);
    }
  }
  return new Date();
}

// Converte Date para string "DD/MM/AAAA"
export function formatarDataBr(date: Date): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const a = date.getFullYear();
  return `${d}/${m}/${a}`;
}

// Verifica se é dia útil (segunda a sexta)
export function ehDiaUtil(date: Date): boolean {
  const diaSemana = date.getDay();
  return diaSemana !== 0 && diaSemana !== 6; // 0 = Domingo, 6 = Sábado
}

// Adiciona N dias úteis a uma data
export function adicionarDiasUteis(dataInicial: Date, diasUteis: number): Date {
  const res = new Date(dataInicial.getTime());
  let adicionados = 0;
  // se a data inicial cai em fim de semana, avança para o próximo dia útil
  while (!ehDiaUtil(res)) {
    res.setDate(res.getDate() + 1);
  }
  while (adicionados < Math.max(1, diasUteis - 1)) {
    res.setDate(res.getDate() + 1);
    if (ehDiaUtil(res)) {
      adicionados++;
    }
  }
  return res;
}

// Diferença em dias úteis entre duas datas
export function diferencaDiasUteis(inicio: Date, fim: Date): number {
  if (fim < inicio) return 0;
  const cursor = new Date(inicio.getTime());
  let count = 0;
  while (cursor <= fim) {
    if (ehDiaUtil(cursor)) {
      count++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return Math.max(1, count);
}

// Tabela de produtividade referencial SINAPI/TCPO por tipologia de serviço
export const PRODUTIVIDADE_REFERENCIAL_SINAPI: Record<
  string,
  { produtividadeDiaria: number; unidade: string; equipePadrao: string; operarios: number }
> = {
  demolicao: { produtividadeDiaria: 10, unidade: "m³", equipePadrao: "1 Pedreiro + 2 Serventes", operarios: 3 },
  terraplenagem: { produtividadeDiaria: 80, unidade: "m³", equipePadrao: "1 Operador + 1 Caminhão", operarios: 2 },
  fundacao_estacas: {
    produtividadeDiaria: 15,
    unidade: "m",
    equipePadrao: "1 Perfuratriz + 3 Auxiliares",
    operarios: 4,
  },
  baldrame_concreto: { produtividadeDiaria: 6, unidade: "m³", equipePadrao: "1 Pedreiro + 2 Serventes", operarios: 3 },
  estrutura_concreto: {
    produtividadeDiaria: 8,
    unidade: "m³",
    equipePadrao: "2 Carpinteiros + 1 Armador + 3 Serventes",
    operarios: 6,
  },
  reforco_metalico: {
    produtividadeDiaria: 250,
    unidade: "kg",
    equipePadrao: "1 Soldador + 1 Montador + 1 Ajudante",
    operarios: 3,
  },
  alvenaria_vedacao: { produtividadeDiaria: 18, unidade: "m²", equipePadrao: "1 Pedreiro + 1 Servente", operarios: 2 },
  alvenaria_estrutural: {
    produtividadeDiaria: 14,
    unidade: "m²",
    equipePadrao: "1 Pedreiro + 1 Servente",
    operarios: 2,
  },
  cobertura_telhas: { produtividadeDiaria: 40, unidade: "m²", equipePadrao: "1 Montador + 2 Ajudantes", operarios: 3 },
  instalacao_hidraulica: {
    produtividadeDiaria: 12,
    unidade: "m",
    equipePadrao: "1 Encanador + 1 Auxiliar",
    operarios: 2,
  },
  instalacao_eletrica: {
    produtividadeDiaria: 15,
    unidade: "pt",
    equipePadrao: "1 Eletricista + 1 Auxiliar",
    operarios: 2,
  },
  instalacao_gas: { produtividadeDiaria: 8, unidade: "m", equipePadrao: "1 Instalador Gás + 1 Auxiliar", operarios: 2 },
  exaustao_dutos: { produtividadeDiaria: 6, unidade: "m", equipePadrao: "2 Montadores Mecânicos", operarios: 2 },
  reboco_argamassa: { produtividadeDiaria: 20, unidade: "m²", equipePadrao: "1 Pedreiro + 1 Servente", operarios: 2 },
  revestimento_ceramico: {
    produtividadeDiaria: 12,
    unidade: "m²",
    equipePadrao: "1 Ladrilhista + 1 Servente",
    operarios: 2,
  },
  piso_epoxi: {
    produtividadeDiaria: 45,
    unidade: "m²",
    equipePadrao: "1 Aplicador Especializado + 1 Auxiliar",
    operarios: 2,
  },
  pintura_paredes: { produtividadeDiaria: 35, unidade: "m²", equipePadrao: "1 Pintor + 1 Ajudante", operarios: 2 },
  fachada_acm: {
    produtividadeDiaria: 10,
    unidade: "m²",
    equipePadrao: "2 Instaladores ACM + 1 Ajudante",
    operarios: 3,
  },
  avcb_incendio: {
    produtividadeDiaria: 1,
    unidade: "vb",
    equipePadrao: "1 Técnico Segurança + 1 Encanador",
    operarios: 2,
  },
  padrao: { produtividadeDiaria: 15, unidade: "un", equipePadrao: "1 Oficial + 1 Servente", operarios: 2 },
};

// Infere a produtividade e equipe por análise semântica da descrição do serviço
export function estimarProdutividadePorDescricao(descricao: string, unidadeInformada?: string) {
  const d = descricao.toLowerCase();
  if (d.includes("demoli") || d.includes("remoção")) return PRODUTIVIDADE_REFERENCIAL_SINAPI.demolicao!;
  if (d.includes("terrapl") || d.includes("escava") || d.includes("aterro"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.terraplenagem!;
  if (d.includes("estaca") || d.includes("hélice") || d.includes("sondagem"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.fundacao_estacas!;
  if (d.includes("baldrame") || d.includes("sapata") || d.includes("bloco de coroamento"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.baldrame_concreto!;
  if (d.includes("estrutura") || d.includes("pilar") || d.includes("viga") || d.includes("laje"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.estrutura_concreto!;
  if (d.includes("metálic") || d.includes("perfil") || d.includes("aço") || d.includes("solda"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.reforco_metalico!;
  if (d.includes("alvenaria") || d.includes("bloco") || d.includes("tijolo"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.alvenaria_vedacao!;
  if (d.includes("cobertura") || d.includes("telhado") || d.includes("telha"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.cobertura_telhas!;
  if (d.includes("hidro") || d.includes("água") || d.includes("esgoto") || d.includes("tubo"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.instalacao_hidraulica!;
  if (d.includes("elétric") || d.includes("fio") || d.includes("quadro") || d.includes("ilumin"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.instalacao_eletrica!;
  if (d.includes("gás") || d.includes("glp") || d.includes("spoiler"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.instalacao_gas!;
  if (d.includes("exaust") || d.includes("coifa") || d.includes("duto"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.exaustao_dutos!;
  if (d.includes("epóxi") || d.includes("antiderrapante") || d.includes("resina"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.piso_epoxi!;
  if (d.includes("porcelanato") || d.includes("piso") || d.includes("azulejo") || d.includes("cerâmica"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.revestimento_ceramico!;
  if (d.includes("pintura") || d.includes("massa") || d.includes("selador"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.pintura_paredes!;
  if (d.includes("acm") || d.includes("letreiro") || d.includes("fachada"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.fachada_acm!;
  if (d.includes("avcb") || d.includes("bombeiro") || d.includes("hidrante") || d.includes("extintor"))
    return PRODUTIVIDADE_REFERENCIAL_SINAPI.avcb_incendio!;

  if (unidadeInformada === "m²") return PRODUTIVIDADE_REFERENCIAL_SINAPI.alvenaria_vedacao!;
  if (unidadeInformada === "m³") return PRODUTIVIDADE_REFERENCIAL_SINAPI.estrutura_concreto!;
  if (unidadeInformada === "kg") return PRODUTIVIDADE_REFERENCIAL_SINAPI.reforco_metalico!;

  return PRODUTIVIDADE_REFERENCIAL_SINAPI.padrao!;
}

/**
 * MOTOR DE CÁLCULO DE PRAZOS VIA IA & ENGENHARIA DE CRONOGRAMA (CPM)
 * Recebe a obra com seus serviços técnicos (ou cria a partir de etapas existentes)
 * e calcula:
 * - Duração exata de cada serviço em dias úteis
 * - Datas de Início e Término encadeadas logicamente
 * - Caminho Crítico (CPM)
 * - Folga livre de cada serviço
 * - Prazos e custos consolidados das macro-etapas
 * - Diagnóstico completo da IA Copiloto
 */
export function calcularPrazosCronogramaComIa(
  obra: ObraConstrucao,
  servicosIniciais?: ServicoTecnicoObra[],
  opcoes?: {
    tamanhoEquipeMultiplicador?: number; // 0.8 (enxuta), 1.0 (normal), 1.3 (reforçada)
    incluirAlertasClimaticosMt?: boolean;
  },
): {
  obraAtualizada: ObraConstrucao;
  servicosAtualizados: ServicoTecnicoObra[];
  iaInfo: IaCronogramaInfo;
} {
  const multiplicadorEquipe = opcoes?.tamanhoEquipeMultiplicador ?? 1.0;
  const dataInicioObraDate = parsearDataBr(obra.dataInicio || "01/09/2026");

  // Se não houver serviços técnicos informados, extrai das etapas ou usa serviços existentes
  let servicos: ServicoTecnicoObra[] =
    servicosIniciais && servicosIniciais.length > 0
      ? servicosIniciais.map((s) => ({ ...s }))
      : obra.servicosTecnicos && obra.servicosTecnicos.length > 0
        ? obra.servicosTecnicos.map((s) => ({ ...s }))
        : criarServicosPadraoPorEtapas(obra);

  // 1. CALCULAR DURAÇÕES EM DIAS ÚTEIS DE CADA SERVIÇO
  servicos = servicos.map((s, idx) => {
    let prod = s.produtividadeDiaria;
    let equipeNome = s.equipePadrao;
    let operarios = s.equipeQtdOperarios || 2;

    if (!prod || prod <= 0) {
      const ref = estimarProdutividadePorDescricao(s.descricao, s.unidade);
      prod = ref.produtividadeDiaria;
      equipeNome = equipeNome || ref.equipePadrao;
      operarios = ref.operarios;
    }

    const prodAjustada = Math.max(0.5, prod * multiplicadorEquipe);
    const duracaoEstimada = Math.max(1, Math.ceil(s.quantidade / prodAjustada));

    // Se o serviço não tem predecessoras explícitas e não é o primeiro,
    // encadeia naturalmente com o anterior se for de etapas sequenciais
    let predecessoras = s.predecessoras || [];
    if (predecessoras.length === 0 && idx > 0) {
      predecessoras = [servicos[idx - 1]!.id || servicos[idx - 1]!.itemEap];
    }

    const custoTotal = Math.round((s.custoUnitario || 0) * (s.quantidade || 0) * 100) / 100;
    const custoRealizado = Math.round((custoTotal * (s.realizadoPct || 0)) / 100);

    return {
      ...s,
      produtividadeDiaria: prod,
      equipePadrao: equipeNome,
      equipeQtdOperarios: operarios,
      duracaoDias: duracaoEstimada,
      custoTotal,
      custoRealizado,
      predecessoras,
      status: s.realizadoPct >= 100 ? "concluido" : s.realizadoPct > 0 ? "em_andamento" : "pendente",
    };
  });

  // 2. CRITICAL PATH METHOD (CPM) - PASSAGEM PROGRESSIVA (FORWARD PASS)
  // Mapeamento por ID ou itemEap para rápido acesso
  const mapaServicos = new Map<string, ServicoTecnicoObra>();
  for (const s of servicos) {
    mapaServicos.set(s.id, s);
    mapaServicos.set(s.itemEap, s);
  }

  // Define datas de início e fim
  const earlyStart = new Map<string, Date>();
  const earlyFinish = new Map<string, Date>();

  for (let i = 0; i < servicos.length; i++) {
    const s = servicos[i]!;
    let dataInicioMaisCedo = new Date(dataInicioObraDate.getTime());

    // Procura término mais tarde das predecessoras
    if (s.predecessoras && s.predecessoras.length > 0) {
      let maxFimPredecessoras: Date | null = null;
      for (const predRef of s.predecessoras) {
        const predFim = earlyFinish.get(predRef);
        if (predFim) {
          if (!maxFimPredecessoras || predFim > maxFimPredecessoras) {
            maxFimPredecessoras = new Date(predFim.getTime());
          }
        }
      }
      if (maxFimPredecessoras) {
        // Avança 1 dia útil após a predecessora terminar
        const proximoDia = new Date(maxFimPredecessoras.getTime());
        proximoDia.setDate(proximoDia.getDate() + 1);
        while (!ehDiaUtil(proximoDia)) {
          proximoDia.setDate(proximoDia.getDate() + 1);
        }
        dataInicioMaisCedo = proximoDia;
      }
    }

    const dataFimMaisCedo = adicionarDiasUteis(dataInicioMaisCedo, s.duracaoDias);
    earlyStart.set(s.id, dataInicioMaisCedo);
    earlyStart.set(s.itemEap, dataInicioMaisCedo);
    earlyFinish.set(s.id, dataFimMaisCedo);
    earlyFinish.set(s.itemEap, dataFimMaisCedo);

    s.dataInicio = formatarDataBr(dataInicioMaisCedo);
    s.dataFim = formatarDataBr(dataFimMaisCedo);
  }

  // 3. CPM - PASSAGEM REGRESSIVA (BACKWARD PASS) & CÁLCULO DE FOLGAS
  // Acha a data máxima de conclusão de todo o projeto
  let dataTerminoProjeto = new Date(dataInicioObraDate.getTime());
  for (const s of servicos) {
    const fim = earlyFinish.get(s.id);
    if (fim && fim > dataTerminoProjeto) {
      dataTerminoProjeto = new Date(fim.getTime());
    }
  }

  const lateFinish = new Map<string, Date>();
  const lateStart = new Map<string, Date>();

  // Passagem reversa
  for (let i = servicos.length - 1; i >= 0; i--) {
    const s = servicos[i]!;
    // Descobre se este serviço é predecessora de alguém
    const sucessores = servicos.filter(
      (suc) => suc.predecessoras?.includes(s.id) || suc.predecessoras?.includes(s.itemEap),
    );

    let dataFimMaisTarde = new Date(dataTerminoProjeto.getTime());
    if (sucessores.length > 0) {
      let minInicioSucessores: Date | null = null;
      for (const suc of sucessores) {
        const sucInicio = lateStart.get(suc.id);
        if (sucInicio) {
          if (!minInicioSucessores || sucInicio < minInicioSucessores) {
            minInicioSucessores = new Date(sucInicio.getTime());
          }
        }
      }
      if (minInicioSucessores) {
        // Retrocede 1 dia útil
        const diaAnterior = new Date(minInicioSucessores.getTime());
        diaAnterior.setDate(diaAnterior.getDate() - 1);
        while (!ehDiaUtil(diaAnterior)) {
          diaAnterior.setDate(diaAnterior.getDate() - 1);
        }
        dataFimMaisTarde = diaAnterior;
      }
    }

    // Calcula lateStart retrocedendo duracaoDias
    const dataInicioMaisTarde = new Date(dataFimMaisTarde.getTime());
    let diasVoltar = Math.max(1, s.duracaoDias - 1);
    while (diasVoltar > 0) {
      dataInicioMaisTarde.setDate(dataInicioMaisTarde.getDate() - 1);
      if (ehDiaUtil(dataInicioMaisTarde)) {
        diasVoltar--;
      }
    }

    lateFinish.set(s.id, dataFimMaisTarde);
    lateFinish.set(s.itemEap, dataFimMaisTarde);
    lateStart.set(s.id, dataInicioMaisTarde);
    lateStart.set(s.itemEap, dataInicioMaisTarde);

    // Folga livre e total
    const es = earlyStart.get(s.id) || dataInicioObraDate;
    const folga = Math.max(0, diferencaDiasUteis(es, dataInicioMaisTarde) - 1);
    s.folgaDias = folga;
    s.caminhoCritico = folga <= 1; // Folga zero ou 1 dia de tolerância = crítico
  }

  // 4. ATUALIZAR ETAPAS MACRO E RESUMO FINANCEIRO
  const gruposEtapas = new Map<string, ServicoTecnicoObra[]>();
  for (const s of servicos) {
    const nomeEtapa = s.etapaNome || "Serviços Gerais";
    if (!gruposEtapas.has(nomeEtapa)) {
      gruposEtapas.set(nomeEtapa, []);
    }
    gruposEtapas.get(nomeEtapa)!.push(s);
  }

  const custoTotalOrcado = servicos.reduce((acc, s) => acc + s.custoTotal, 0);
  const custoTotalRealizado = servicos.reduce((acc, s) => acc + s.custoRealizado, 0);

  const etapasAtualizadas: EtapaObra[] = [];
  gruposEtapas.forEach((itensEtapa, nomeEtapa) => {
    const custoEtapa = itensEtapa.reduce((acc, i) => acc + i.custoTotal, 0);
    const realizadoEtapa = itensEtapa.reduce((acc, i) => acc + i.custoRealizado, 0);

    const pesoPct =
      custoTotalOrcado > 0 ? Math.round((custoEtapa / custoTotalOrcado) * 100) : Math.round(100 / gruposEtapas.size);
    const realizadoPct = custoEtapa > 0 ? Math.round((realizadoEtapa / custoEtapa) * 100) : 0;

    // Datas limites da etapa
    const inicioPrimeiro = itensEtapa[0]?.dataInicio || obra.dataInicio;
    const fimUltimo = itensEtapa[itensEtapa.length - 1]?.dataFim || obra.previsaoTermino;
    const duracaoEtapa = itensEtapa.reduce((acc, i) => acc + i.duracaoDias, 0);

    etapasAtualizadas.push({
      nome: nomeEtapa,
      pesoPct: Math.max(1, pesoPct),
      previstoPct: 100,
      realizadoPct: Math.min(100, Math.max(0, realizadoPct)),
      status: realizadoPct >= 100 ? "concluido" : realizadoPct > 0 ? "em_andamento" : "pendente",
      custoOrcado: custoEtapa,
      custoRealizado: realizadoEtapa,
      duracaoDias: duracaoEtapa,
      dataInicio: inicioPrimeiro,
      dataFim: fimUltimo,
    });
  });

  // Ajusta a soma dos pesos para 100% exatamente se houver pequenas diferenças de arredondamento
  const somaPesos = etapasAtualizadas.reduce((acc, e) => acc + e.pesoPct, 0);
  if (etapasAtualizadas.length > 0 && somaPesos !== 100) {
    etapasAtualizadas[0]!.pesoPct += 100 - somaPesos;
  }

  // Avanço físico ponderado
  const avancoGlobal = custoTotalOrcado > 0 ? Math.round((custoTotalRealizado / custoTotalOrcado) * 1000) / 10 : 0;

  // 5. DIAGNÓSTICO E ALERTA DA IA COPILOTO
  const totalDiasUteis = diferencaDiasUteis(dataInicioObraDate, dataTerminoProjeto);
  const totalHorasHomem = servicos.reduce((acc, s) => acc + s.duracaoDias * 8.8 * s.equipeQtdOperarios, 0);

  const caminhoCriticoServicos = servicos.filter((s) => s.caminhoCritico);
  const caminhoCriticoIds = caminhoCriticoServicos.map((s) => s.id);

  const gargalos = caminhoCriticoServicos
    .filter((s) => s.duracaoDias >= 5)
    .map((s) => `${s.itemEap} ${s.descricao} (${s.duracaoDias} dias úteis no Caminho Crítico)`);

  const alertasClimaticos: string[] = [];
  const mesTermino = dataTerminoProjeto.getMonth() + 1;
  if (mesTermino >= 11 || mesTermino <= 3) {
    alertasClimaticos.push(
      "Período chuvoso no Médio-Norte de Mato Grosso: proteger armaduras expostas e planejar drenagem de águas pluviais no canteiro.",
    );
  }
  if (
    servicos.some((s) => s.descricao.toLowerCase().includes("epóxi") || s.descricao.toLowerCase().includes("pintura"))
  ) {
    alertasClimaticos.push(
      "Piso Epóxi / Pintura: umidade do ar e do substrato de concreto deve estar inferior a 4% (NBR 14050) antes da aplicação.",
    );
  }

  const recomendacoes: string[] = [
    `Caminho Crítico monitorado: ${caminhoCriticoServicos.length} de ${servicos.length} serviços determinam o prazo final da obra.`,
    `Equipe média recomendada no canteiro: ${Math.ceil(totalHorasHomem / (totalDiasUteis * 8.8))} operários em tempo integral.`,
  ];
  if (gargalos.length > 0) {
    recomendacoes.push(`Acelerar "${gargalos[0]}" com mais 1 oficial pode reduzir até 3 dias no cronograma global.`);
  }

  const iaInfo: IaCronogramaInfo = {
    totalDiasUteis,
    totalHorasHomem: Math.round(totalHorasHomem),
    dataInicioProjeto: formatarDataBr(dataInicioObraDate),
    dataTerminoCalculada: formatarDataBr(dataTerminoProjeto),
    caminhoCriticoIds,
    produtividadeMediaDiaria: `${(servicos.length / Math.max(1, totalDiasUteis)).toFixed(2)} serviços/dia`,
    gargalosIdentificados: gargalos,
    alertasRiscosClimaticos: alertasClimaticos,
    recomendacoesOtimizacao: recomendacoes,
    dataCalculo: `${new Date().toLocaleDateString("pt-BR")} ${new Date().toLocaleTimeString("pt-BR")}`,
  };

  const obraAtualizada: ObraConstrucao = {
    ...obra,
    dataInicio: formatarDataBr(dataInicioObraDate),
    previsaoTermino: formatarDataBr(dataTerminoProjeto),
    custoOrcadoSinapi: custoTotalOrcado > 0 ? custoTotalOrcado : obra.custoOrcadoSinapi,
    custoRealizado: custoTotalRealizado > 0 ? custoTotalRealizado : obra.custoRealizado,
    percentualConcluido: avancoGlobal > 0 ? avancoGlobal : obra.percentualConcluido,
    etapas: etapasAtualizadas.length > 0 ? etapasAtualizadas : obra.etapas,
    servicosTecnicos: servicos,
    iaCronogramaInfo: iaInfo,
    status: avancoGlobal >= 95 ? "Fase Final" : avancoGlobal >= 100 ? "Habite-se Concluído" : "No Prazo",
  };

  return {
    obraAtualizada,
    servicosAtualizados: servicos,
    iaInfo,
  };
}

/**
 * Cria serviços técnicos padrão detalhados caso a obra venha apenas com macro-etapas
 */
function criarServicosPadraoPorEtapas(obra: ObraConstrucao): ServicoTecnicoObra[] {
  const lista: ServicoTecnicoObra[] = [];
  let itemCounter = 1;

  for (const et of obra.etapas) {
    const custoEtapa = (obra.custoOrcadoSinapi * et.pesoPct) / 100;
    // Cria 2 a 3 serviços analíticos para cada etapa
    const subItens = [
      {
        sufixo: "Preparação & Execução Principal",
        pctCusto: 0.6,
        prodDiaria: 15,
        unidade: "m²",
        qtd: Math.round(obra.areaM2 * 0.8),
      },
      {
        sufixo: "Fixação, Reforço & Conexões Técnicas",
        pctCusto: 0.25,
        prodDiaria: 20,
        unidade: "m",
        qtd: Math.round(obra.areaM2 * 0.4),
      },
      {
        sufixo: "Acabamento & Verificação de Conformidade NBR",
        pctCusto: 0.15,
        prodDiaria: 30,
        unidade: "vb",
        qtd: 1,
      },
    ];

    subItens.forEach((sub, subIdx) => {
      const id = `srv-${obra.id}-${itemCounter}`;
      const itemEap = `${obra.etapas.indexOf(et) + 1}.${subIdx + 1}`;
      const custoItem = Math.round(custoEtapa * sub.pctCusto);
      const custoUnit = sub.qtd > 0 ? Math.round((custoItem / sub.qtd) * 100) / 100 : custoItem;

      lista.push({
        id,
        obraId: obra.id,
        etapaNome: et.nome,
        itemEap,
        codigoSinapi: `SINAPI-${90000 + itemCounter * 37}`,
        descricao: `${et.nome} — ${sub.sufixo}`,
        unidade: sub.unidade,
        quantidade: sub.qtd,
        custoUnitario: custoUnit,
        custoTotal: custoItem,
        produtividadeDiaria: sub.prodDiaria,
        equipePadrao: "1 Pedreiro + 2 Serventes",
        equipeQtdOperarios: 3,
        duracaoDias: Math.max(1, Math.ceil(sub.qtd / sub.prodDiaria)),
        dataInicio: obra.dataInicio,
        dataFim: obra.previsaoTermino,
        predecessoras: itemCounter > 1 ? [`srv-${obra.id}-${itemCounter - 1}`] : [],
        caminhoCritico: subIdx === 0,
        folgaDias: subIdx === 0 ? 0 : 2,
        realizadoPct: et.realizadoPct,
        custoRealizado: Math.round((custoItem * et.realizadoPct) / 100),
        status: et.status,
      });

      itemCounter++;
    });
  }

  return lista;
}
