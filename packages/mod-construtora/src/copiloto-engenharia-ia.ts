/**
 * Copiloto de Inteligência Artificial para Engenharia Vertical & Obras Prediais
 * Guimarães Construtora & Engenharia
 *
 * Especializado em:
 * - Otimização de Ciclo Estrutural e Lajes Protendidas
 * - Curva ABC e Estratégia de Compras Diretas de Indústrias (Gerdau, Votoran, Otis/Schindler)
 * - Memorial Descritivo Executivo para Incorporação Imobiliária (Lei 4.591/64)
 * - Matriz de Riscos de Obra Vertical (Segurança NR-18, Ação de Ventos NBR 6123, Lençol Freático)
 */

import type { RelatorioOrcamentoEdificioVertical } from "./edificios-verticais.ts";

export interface ParecerEngenhariaIa {
  resumoExecutivo: string;
  pontosAtencaoCriticos: string[];
  otimizacoesSugeridasPelaIa: {
    categoria: "ESTRUTURAL" | "SUPRIMENTOS" | "CRONOGRAMA" | "SUSTENTABILIDADE";
    titulo: string;
    impactoEstimado: string;
    recomendacao: string;
  }[];
  estrategiaComprasDiretas: {
    insumo: string;
    fabricanteHomologado: string;
    loteRecomendado: string;
    economiaEsperadaVsVarejoPct: number;
    prazoLeadTimeSemanas: number;
  }[];
  matrizRiscosVerticais: {
    fase: string;
    risco: string;
    severidade: "ALTA" | "MEDIA" | "CRITICA";
    mitigacaoEngenharia: string;
  }[];
  memorialDescritivoSintetico: string;
}

export function gerarParecerEngenhariaIa(orcamento: RelatorioOrcamentoEdificioVertical): ParecerEngenhariaIa {
  const edif = orcamento.edificio;
  const eng = orcamento.engenharia;
  const fin = orcamento.financeiro;

  const custoTotalFormatado = (fin.custoDiretoTotalCentavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const vgvFormatado = (fin.vgvEstimadoCentavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const precoM2Equiv = (fin.precoVendaPorM2EquivalenteCentavos / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const resumo = `O empreendimento ${edif.nome} (${edif.totalPavimentos} pavimentos totais, sendo ${edif.pavimentosTipo} pavimentos tipo e ${edif.subsolos} subsolos) no estado de ${edif.uf} apresenta viabilidade técnica e financeira sólida. A área total construída real é de ${orcamento.areas.areaConstruidaRealTotalM2.toLocaleString("pt-BR")} m² (${orcamento.areas.areaEquivalenteConstrucaoM2.toLocaleString("pt-BR")} m² de área equivalente NBR 12.721). O Custo Direto estimado é de ${custoTotalFormatado} (${precoM2Equiv}/m² equiv.), gerando um VGV potencial estimado de ${vgvFormatado} com margem bruta projetada de ${fin.margemLucroBrutoPercentual}%.`;

  const pontosCriticos: string[] = [
    `Ciclo de Laje: O projeto prevê ciclo de ${orcamento.cicloLajes.diasPorLajeCiclo} dias por pavimento. Para garantir este ritmo, é mandatória a utilização de concreto com resistência inicial rápida (fck 20 MPa em 48 horas) e reescoramento contínuo em 3 níveis inferiores.`,
    `Fundações e Contenções: Com carga total estimada de ${(eng.estrutural.cargaTotalEstimadaPilaresKn / 1000).toFixed(0)} MN, recomenda-se ensaio de carregamento dinâmico (PDA) em pelo menos 2% das estacas e monitoramento piezométrico contínuo no rebaixo do lençol freático.`,
    `Circulação Vertical: A bateria de ${eng.instalacoes.numeroElevadores} elevadores inteligentes com velocidade de ${eng.instalacoes.velocidadeElevadoresMs} m/s requer contratação com lead-time mínimo de 18 a 22 semanas antes da alvenaria do ático.`,
    `Segurança e PPCI: Devido à altura de ${eng.estrutural.alturaTotalEdificioMetros} metros, a pressurização de escadas (NBR 14880) é vital, exigindo gerador de emergência dedicado com comutação automática em menos de 10 segundos.`,
  ];

  const otimizacoes: ParecerEngenhariaIa["otimizacoesSugeridasPelaIa"] = [
    {
      categoria: "ESTRUTURAL",
      titulo: "Adoção de Lajes Planas Protendidas com Monocordoalhas Engraxadas",
      impactoEstimado: "Redução de 18% no volume de concreto e eliminação de 75% das vigas internas",
      recomendacao:
        "Substituir lajes convencionais por lajes protendidas pós-tracionadas CP-190 RB de 12,7mm. Além de reduzir o peso próprio da torre, agiliza a passagem de tubulações sob o teto sem necessidade de furos em vigas estruturais.",
    },
    {
      categoria: "SUPRIMENTOS",
      titulo: "Contratação de Aço Cortado e Dobrado Usinado Direto de Usina (Gerdau)",
      impactoEstimado: "Economia de até 14% em perdas de pontas e 30% em mão de obra de armação no canteiro",
      recomendacao:
        "Adquirir os elementos estruturais principais (armaduras de pilares e telas de laje) já cortados e soldados em esteira industrializada de usina siderúrgica homologada.",
    },
    {
      categoria: "CRONOGRAMA",
      titulo: "Grua Ascensional com Balancins e Cremalheira de Dupla Cabine",
      impactoEstimado: "Redução de 2,5 meses no cronograma global da fase de estrutura e alvenaria",
      recomendacao:
        "Instalar grua de torre telescópica centralizada para içamento de formas e concreto, associada a cremalheira de velocidade ampliada (40 m/min) para transporte de operários e insumos de acabamento.",
    },
    {
      categoria: "SUSTENTABILIDADE",
      titulo: "Barramento Blindado (Busway) e Prumada com Redutoras de Pressão Eletrônicas",
      impactoEstimado: "Redução de 40% na perda ôhmica de energia e economia de água potável no condomínio",
      recomendacao:
        "Utilizar busway de alumínio/cobre compacto no shaft primário e automação predial com medidores ultrassônicos IoT para individualização de água fria e gás.",
    },
  ];

  const comprasDiretas: ParecerEngenhariaIa["estrategiaComprasDiretas"] = [
    {
      insumo: "Aço CA-50 Cortado e Dobrado (Armação Pesada)",
      fabricanteHomologado: "Gerdau Aços Longos / ArcelorMittal",
      loteRecomendado: "Lote de 80 a 150 toneladas por medição mensal",
      economiaEsperadaVsVarejoPct: 18.5,
      prazoLeadTimeSemanas: 4,
    },
    {
      insumo: "Concreto Usinado fck 40/45 MPa Bombeado com Sílica Ativa",
      fabricanteHomologado: "Votorantim Cimentos / Polimix Concreto",
      loteRecomendado: "Contrato global com fornecimento programado por concretagem de laje",
      economiaEsperadaVsVarejoPct: 14.0,
      prazoLeadTimeSemanas: 1,
    },
    {
      insumo: "Bateria de Elevadores Gearless de Alta Velocidade",
      fabricanteHomologado: "Atlas Schindler / Otis Gen2",
      loteRecomendado: "Pacote completo com montagem, guias e comissionamento",
      economiaEsperadaVsVarejoPct: 22.0,
      prazoLeadTimeSemanas: 20,
    },
    {
      insumo: "Esquadrias de Alumínio Estrutural Linha Gold / Euroshow com Vidro Laminado",
      fabricanteHomologado: "CBA Companhia Brasileira de Alumínio / Hydro",
      loteRecomendado: "Contrato por fachada com contra-marcos entregues na fase de alvenaria",
      economiaEsperadaVsVarejoPct: 19.0,
      prazoLeadTimeSemanas: 10,
    },
    {
      insumo: "Tubulações CPVC e PPR Termofusão para Prumadas Hidráulicas",
      fabricanteHomologado: "Tigre S/A Tubos e Conexões",
      loteRecomendado: "Faturamento direto de fábrica por carretas fechadas para almoxarifado",
      economiaEsperadaVsVarejoPct: 16.5,
      prazoLeadTimeSemanas: 3,
    },
  ];

  const riscos: ParecerEngenhariaIa["matrizRiscosVerticais"] = [
    {
      fase: "Fundações e Escavação",
      risco: "Instabilidade de taludes ou descompressão de solo vizinho com lençol freático alto",
      severidade: "CRITICA",
      mitigacaoEngenharia:
        "Executar parede diafragma ancorada com tirantes antes de qualquer escavação profunda; instalar medidores de recalque (pinos) nos imóveis lindeiros.",
    },
    {
      fase: "Superestrutura Vertical",
      risco: "Ação de ventos fortes e ressonância dinâmica durante a elevação acima do 15º pavimento",
      severidade: "ALTA",
      mitigacaoEngenharia:
        "Dimensionamento com coeficiente de arrasto conforme NBR 6123; verificação da rigidez à torção e deslocamento horizontal de topo (H/500).",
    },
    {
      fase: "Fachada e Envoltória",
      risco: "Infiltrações em juntas de dilatação e descolamento de placas em altura por choque térmico",
      severidade: "ALTA",
      mitigacaoEngenharia:
        "Fachada ventilada com fixação mecânica oculta em inserts de aço inoxidável austenítico AISI 304/316 e mastique poliuretânico de alto módulo.",
    },
    {
      fase: "Segurança do Trabalho",
      risco: "Queda de ferramentas ou operários em trabalho em altura (NR-35 e NR-18)",
      severidade: "CRITICA",
      mitigacaoEngenharia:
        "Telas periféricas de fechamento total (fachadeiras) em 100% da torre, bandejas primárias e secundárias com sarrafo de borda e linha de vida travada em esperas estruturais.",
    },
  ];

  const memorial = `
MEMORIAL DESCRITIVO EXECUTIVO - GUIMARÃES CONSTRUTORA & ENGENHARIA
PROJETO: ${edif.nome.toUpperCase()}
TIPOLOGIA: ${orcamento.edificio.tipologia} | UF: ${edif.uf}
REGULAMENTAÇÃO: LEI FEDERAL 4.591/64 E ABNT NBR 12.721 / NBR 15575

1. CARACTERÍSTICAS GERAIS DO EMPREENDIMENTO
- Número de Pavimentos: ${edif.totalPavimentos} (${edif.subsolos} subsolos, térreo/lazer, ${edif.pavimentosTipo} pavimentos tipo e ático).
- Altura Total da Edificação: ${eng.estrutural.alturaTotalEdificioMetros} metros.
- Área Construída Total: ${orcamento.areas.areaConstruidaRealTotalM2.toLocaleString("pt-BR")} m².
- Área Equivalente de Construção: ${orcamento.areas.areaEquivalenteConstrucaoM2.toLocaleString("pt-BR")} m².
- Unidades Habitacionais / Comerciais: ${edif.unidadesTotais} unidades autônomas.

2. SISTEMA ESTRUTURAL E FUNDAÇÕES
- Fundações: ${eng.estrutural.tipoFundacaoIndicada}.
- Contenção Periférica: ${eng.estrutural.tipoContencaoSubsoloIndicada}.
- Superestrutura: ${eng.estrutural.fckConcretoRecomendado}, lajes maciças protendidas não-aderentes pós-tracionadas com aço CP-190 RB e armaduras convencionais CA-50 Gerdau.
- Consumo Total de Materiais Estruturais: ${eng.estrutural.volumeConcretoTotalM3.toLocaleString("pt-BR")} m³ de concreto e ${eng.estrutural.pesoAcoCa50Toneladas} toneladas de aço.

3. CIRCULAÇÃO VERTICAL E ELEVADORES
- Quantidade: ${eng.instalacoes.numeroElevadores} elevadores inteligentes com chamada antecipada.
- Velocidade Operacional: ${eng.instalacoes.velocidadeElevadoresMs} m/s com máquina de tração síncrona sem engrenagem e sistema de frenagem regenerativa de energia.
- Cabines: Aço inoxidável escovado, piso em granito polido e sistema de interfonia viva-voz conectado à portaria e central de manutenção.

4. SISTEMA DE PROTEÇÃO CONTRA INCÊNDIO E PÂNICO (PPCI)
- Escada enclausurada à prova de fumaça com pressurização mecânica NBR 14880.${eng.instalacoes.vazaoVeraoPressurizacaoM3h ? ` Vazão de ar calculada: ${eng.instalacoes.vazaoVeraoPressurizacaoM3h.toLocaleString("pt-BR")} m³/h.` : ""}
- Portas corta-fogo classe P-90 com barras antipânico e selagem intumescente em shafts de passagem.
- Rede de chuveiros automáticos sprinklers ampolas 68°C cobrindo todos os pavimentos (${eng.instalacoes.numeroBicosSprinklers} bicos).
- Reserva Técnica de Incêndio (RTI): ${eng.instalacoes.reservaTecnicaIncendioRtiLitros.toLocaleString("pt-BR")} litros em reservatório exclusivo.
- Gerador de Emergência: Grupo motor-gerador diesel cabinado atenuado (${eng.instalacoes.potenciaGeradorEmergenciakVa} kVA) com chave reversora automática QTA.

5. INSTALAÇÕES ELÉTRICAS E TELECOMUNICAÇÕES
- Prumadas principais em Barramento Blindado (Busway) de baixa impedância.
- Centro de Medição agrupada com telemetria inteligente IoT.
- Cabeamento estruturado em fibra óptica até os quadros de distribuição internos de cada unidade.

6. DESEMPENHO ACÚSTICO E TÉRMICO (NBR 15575)
- Esquadrias de alumínio estrutural Linha Gold com amortecimento perimetral em EPDM e vidros laminados acústicos (atenuação mínima RW 32 dB).
- Isolamento de impacto em lajes com manta acústica de polietileno expandido sob o contrapiso em áreas privativas.
  `.trim();

  return {
    resumoExecutivo: resumo,
    pontosAtencaoCriticos: pontosCriticos,
    otimizacoesSugeridasPelaIa: otimizacoes,
    estrategiaComprasDiretas: comprasDiretas,
    matrizRiscosVerticais: riscos,
    memorialDescritivoSintetico: memorial,
  };
}
