export interface StatusIntegracaoPadrao {
  id: string;
  nome: string;
  categoria: string;
  provedor: string;
  tipoConexao: "evento_interno" | "api_governo" | "sonda_iot" | "webhook";
  sistemaParceiro:
    | "nossagente_rh"
    | "ultra_operacoes"
    | "governo_estadual"
    | "governo_federal"
    | "inmet"
    | "abnt_laboratorio"
    | "mercado_suprimentos";
  estado: "ativa" | "sincronizada" | "alerta" | "pendente";
  latenciaMs: number;
  ultimaSincronizacaoEm: string;
  protocoloOuContrato: string;
  detalhes: string;
  itensTrafegadosTotal: number;
  taxaConformidadePct: number;
}

export const INTEGRACOES_CANTEIRO_PADRAO: StatusIntegracaoPadrao[] = [
  {
    id: "int-ultra-almoxarifado",
    nome: "Ultra Almoxarifado · Three-Way Match e Kardex Canteiro",
    categoria: "Ultra Operações & Canteiro",
    provedor: "Ultra Sistemas MT · Gestão de Obras",
    tipoConexao: "evento_interno",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 14,
    ultimaSincronizacaoEm: "2026-12-14T19:00:00.000Z",
    protocoloOuContrato: "ULTRA-BUS-EVT-v2.6 / Guimarães Canteiro",
    detalhes: "Three-Way Match automatizado (Pedido × NF-e × Entrega Física) com conciliação contábil no Kardex.",
    itensTrafegadosTotal: 1248,
    taxaConformidadePct: 100,
  },
  {
    id: "int-ultra-logistica",
    nome: "Ultra Logística & Frotas · Rastreamento de Cargas e Despacho",
    categoria: "Ultra Operações & Canteiro",
    provedor: "Ultra Logística Integrada",
    tipoConexao: "evento_interno",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 18,
    ultimaSincronizacaoEm: "2026-12-14T19:05:00.000Z",
    protocoloOuContrato: "ULTRA-FROTAS-TRACK / Hub Tangará",
    detalhes:
      "Rastreamento GPS em tempo real de carretas de cimento, agregados e aço com previsão estimada de chegada no canteiro.",
    itensTrafegadosTotal: 842,
    taxaConformidadePct: 99.4,
  },
  {
    id: "int-ultra-operacoes",
    nome: "Ultra Operações & Canteiro · Acompanhamento e Medições",
    categoria: "Ultra Operações & Canteiro",
    provedor: "Ultra Operações de Engenharia",
    tipoConexao: "evento_interno",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 22,
    ultimaSincronizacaoEm: "2026-12-14T19:10:00.000Z",
    protocoloOuContrato: "ULTRA-OP-MEDICOES-2026",
    detalhes:
      "Medições de avanço físico de obra integradas com apropriação de materiais e boletins de produção diários.",
    itensTrafegadosTotal: 654,
    taxaConformidadePct: 100,
  },
  {
    id: "int-ultra-estoque",
    nome: "Ultra Estoque Multi-Obras · Transferência e Gestão de Lotes",
    categoria: "Ultra Operações & Canteiro",
    provedor: "Ultra Gestão de Estoques Regionais",
    tipoConexao: "evento_interno",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 16,
    ultimaSincronizacaoEm: "2026-12-14T19:12:00.000Z",
    protocoloOuContrato: "ULTRA-ESTOQUE-TRANSFER",
    detalhes:
      "Solicitação e controle de transferências de insumos entre canteiros e depósito central com baixa automática.",
    itensTrafegadosTotal: 920,
    taxaConformidadePct: 100,
  },
  {
    id: "int-nossagente-sst",
    nome: "Nossa Gente RH · SST Canteiro (NR-18 / NR-35 / ASO)",
    categoria: "Nossa Gente (RH & SST)",
    provedor: "Nossa Gente Sistemas de Pessoas e Saúde Ocupacional",
    tipoConexao: "evento_interno",
    sistemaParceiro: "nossagente_rh",
    estado: "ativa",
    latenciaMs: 19,
    ultimaSincronizacaoEm: "2026-12-14T19:15:00.000Z",
    protocoloOuContrato: "NG-SST-ESOCIAL-S2210 / S2240",
    detalhes:
      "Validação instantânea de ASO, treinamentos de trabalho em altura (NR-35) e fichas de EPI na entrada de obra.",
    itensTrafegadosTotal: 342,
    taxaConformidadePct: 100,
  },
  {
    id: "int-nossagente-engenharia",
    nome: "Nossa Gente Engenharia · ARTs e Responsáveis Técnicos",
    categoria: "Nossa Gente (RH & SST)",
    provedor: "Nossa Gente Gestão de Equipes Técnicas",
    tipoConexao: "evento_interno",
    sistemaParceiro: "nossagente_rh",
    estado: "ativa",
    latenciaMs: 25,
    ultimaSincronizacaoEm: "2026-12-14T19:18:00.000Z",
    protocoloOuContrato: "NG-CREA-EQUIPE-v1",
    detalhes: "Relação de engenheiros residentes, mestres de obras e estagiários com assinaturas e atribuições ativas.",
    itensTrafegadosTotal: 188,
    taxaConformidadePct: 100,
  },
  {
    id: "int-nossagente-aprovacoes",
    nome: "Nossa Gente Workflow · Alçadas de Aprovação de Compras",
    categoria: "Nossa Gente (RH & SST)",
    provedor: "Nossa Gente Hierarquia Corporativa",
    tipoConexao: "evento_interno",
    sistemaParceiro: "nossagente_rh",
    estado: "ativa",
    latenciaMs: 15,
    ultimaSincronizacaoEm: "2026-12-14T19:20:00.000Z",
    protocoloOuContrato: "NG-ALCADAS-WF-2026",
    detalhes:
      "Despacho de pedidos de compras acima da alçada do canteiro para diretoria com aprovação digital em 1 clique.",
    itensTrafegadosTotal: 512,
    taxaConformidadePct: 100,
  },
  {
    id: "int-nossagente-biometria",
    nome: "Nossa Gente Portaria & Biometria · Acesso ao Canteiro",
    categoria: "Nossa Gente (RH & SST)",
    provedor: "Nossa Gente Acesso e Ponto Canteiro",
    tipoConexao: "evento_interno",
    sistemaParceiro: "nossagente_rh",
    estado: "ativa",
    latenciaMs: 28,
    ultimaSincronizacaoEm: "2026-12-14T19:22:00.000Z",
    protocoloOuContrato: "NG-PORTARIA-WEBAUTHN",
    detalhes:
      "Catracas e reconhecimento facial de terceirizados e colaboradores com checagem de CND trabalhista e EPI.",
    itensTrafegadosTotal: 1840,
    taxaConformidadePct: 99.8,
  },
  {
    id: "int-sefaz-mt",
    nome: "SEFAZ-MT · CND, ICMS-ST, DIFAL e DistDFe",
    categoria: "Fiscal & Governamental",
    provedor: "Secretaria de Estado de Fazenda de Mato Grosso",
    tipoConexao: "api_governo",
    sistemaParceiro: "governo_estadual",
    estado: "ativa",
    latenciaMs: 145,
    ultimaSincronizacaoEm: "2026-12-14T19:25:00.000Z",
    protocoloOuContrato: "WS-DISTDFE-MT / Certificado A1 ICP-Brasil",
    detalhes:
      "Captura de NF-e e CT-e emitidos contra o CNPJ da construtora com cálculo de DIFAL e ICMS-ST para o canteiro.",
    itensTrafegadosTotal: 2890,
    taxaConformidadePct: 100,
  },
  {
    id: "int-crea-mt",
    nome: "CREA-MT & CONFEA · ART Eletrônica e Acervo Técnico",
    categoria: "Fiscal & Governamental",
    provedor: "Conselho Regional de Engenharia e Agronomia de Mato Grosso",
    tipoConexao: "api_governo",
    sistemaParceiro: "governo_estadual",
    estado: "ativa",
    latenciaMs: 210,
    ultimaSincronizacaoEm: "2026-12-14T18:00:00.000Z",
    protocoloOuContrato: "CREA-MT-WEBSERVICE-ART",
    detalhes: "Homologação e conferência de ART de execução de obras civis, instalações hidrossanitárias e elétricas.",
    itensTrafegadosTotal: 64,
    taxaConformidadePct: 100,
  },
  {
    id: "int-receita-federal",
    nome: "Receita Federal do Brasil · CNPJ, CND Conjunta e SPED",
    categoria: "Fiscal & Governamental",
    provedor: "Receita Federal do Brasil / Serpro",
    tipoConexao: "api_governo",
    sistemaParceiro: "governo_federal",
    estado: "ativa",
    latenciaMs: 180,
    ultimaSincronizacaoEm: "2026-12-14T18:30:00.000Z",
    protocoloOuContrato: "SERPRO-RFB-CND-CONJUNTA",
    detalhes:
      "CND Conjunta PGFN/RFB e consulta cadastral de fornecedores homologados para prevenção de riscos fiscais.",
    itensTrafegadosTotal: 412,
    taxaConformidadePct: 100,
  },
  {
    id: "int-reforma-tributaria",
    nome: "Reforma Tributária 2026 · Simulador CBS / IBS / Imposto Seletivo",
    categoria: "Fiscal & Governamental",
    provedor: "Motor Tributário Guimarães · Regra LC 2026",
    tipoConexao: "evento_interno",
    sistemaParceiro: "governo_federal",
    estado: "ativa",
    latenciaMs: 12,
    ultimaSincronizacaoEm: "2026-12-14T19:30:00.000Z",
    protocoloOuContrato: "MOTOR-CBS-IBS-2026",
    detalhes:
      "Simulação de crédito presumido de materiais da construção civil e regimes de transição para contratos de obra.",
    itensTrafegadosTotal: 730,
    taxaConformidadePct: 100,
  },
  {
    id: "int-inmet-clima",
    nome: "INMET · Estação A921 Tangará da Serra (Telemetria)",
    categoria: "Qualidade, Clima & ABNT",
    provedor: "Instituto Nacional de Meteorologia (INMET)",
    tipoConexao: "sonda_iot",
    sistemaParceiro: "inmet",
    estado: "sincronizada",
    latenciaMs: 95,
    ultimaSincronizacaoEm: "2026-12-14T19:35:00.000Z",
    protocoloOuContrato: "INMET-REST-A921-TGA",
    detalhes: "Condições meteorológicas para autorização técnica de concretagem, terraplenagem e pintura externa.",
    itensTrafegadosTotal: 5240,
    taxaConformidadePct: 100,
  },
  {
    id: "int-laudos-fck",
    nome: "Laboratório Tecnológico MT · Ensaios ABNT NBR 5739",
    categoria: "Qualidade, Clima & ABNT",
    provedor: "Laboratório de Ensaios Tecnológicos Credenciado Inmetro",
    tipoConexao: "evento_interno",
    sistemaParceiro: "abnt_laboratorio",
    estado: "ativa",
    latenciaMs: 24,
    ultimaSincronizacaoEm: "2026-12-14T19:40:00.000Z",
    protocoloOuContrato: "ABNT-NBR-5739 / Concreto Rompimento 7/14/28 dias",
    detalhes: "Integração digital de ensaios de compressão de corpos de prova com liberação estrutural de desforma.",
    itensTrafegadosTotal: 185,
    taxaConformidadePct: 100,
  },
  {
    id: "int-abnt-normas",
    nome: "ABNT NBR 14931 & NBR 6118 · Controle de Concretagem e Cura",
    categoria: "Qualidade, Clima & ABNT",
    provedor: "ABNT Coleção Digital / FVS Automatizada",
    tipoConexao: "evento_interno",
    sistemaParceiro: "abnt_laboratorio",
    estado: "ativa",
    latenciaMs: 15,
    ultimaSincronizacaoEm: "2026-12-14T19:42:00.000Z",
    protocoloOuContrato: "FVS-ABNT-NBR-14931",
    detalhes:
      "Fichas de Verificação de Serviços (FVS) com checklist obrigatório de recobrimento, vibração e cura úmida.",
    itensTrafegadosTotal: 620,
    taxaConformidadePct: 100,
  },
  {
    id: "int-iot-cameras",
    nome: "Câmeras e Sensores IoT de Canteiro · Monitoramento 24/7",
    categoria: "Qualidade, Clima & ABNT",
    provedor: "Hub IoT Canteiro Seguro Guimarães",
    tipoConexao: "sonda_iot",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 38,
    ultimaSincronizacaoEm: "2026-12-14T19:45:00.000Z",
    protocoloOuContrato: "RTSP-H265 / MQTT-TELEMETRIA",
    detalhes:
      "Sensores de vibração em lajes, pluviômetro local de canteiro e câmeras de segurança com IA para detecção de EPI.",
    itensTrafegadosTotal: 9850,
    taxaConformidadePct: 99.7,
  },
  {
    id: "int-sinapi-mt",
    nome: "SINAPI MT (Caixa / IBGE) · 3.420 Insumos Desonerados",
    categoria: "Mercado & Suprimentos",
    provedor: "Caixa Econômica Federal & IBGE",
    tipoConexao: "api_governo",
    sistemaParceiro: "mercado_suprimentos",
    estado: "sincronizada",
    latenciaMs: 160,
    ultimaSincronizacaoEm: "2026-12-14T19:48:00.000Z",
    protocoloOuContrato: "SINAPI-MT-BASE-MENSAL-2026",
    detalhes: "Tabela oficial de insumos e composições de custo unitário para validação de compras e orçamentos.",
    itensTrafegadosTotal: 3420,
    taxaConformidadePct: 100,
  },
  {
    id: "int-sicro-mt",
    nome: "SICRO MT (DNIT) · Infraestrutura e Terraplenagem",
    categoria: "Mercado & Suprimentos",
    provedor: "DNIT · Sistema de Custos Referenciais de Obras",
    tipoConexao: "api_governo",
    sistemaParceiro: "mercado_suprimentos",
    estado: "sincronizada",
    latenciaMs: 175,
    ultimaSincronizacaoEm: "2026-12-14T18:15:00.000Z",
    protocoloOuContrato: "SICRO-DNIT-CENTRO-OESTE",
    detalhes:
      "Custos de equipamentos pesados, pavimentação, drenagem e movimentação de terra na região de Tangará da Serra.",
    itensTrafegadosTotal: 1540,
    taxaConformidadePct: 100,
  },
  {
    id: "int-cub-incc",
    nome: "CUB/Sinduscon-MT & INCC (FGV) · Variação de Custos",
    categoria: "Mercado & Suprimentos",
    provedor: "Sinduscon-MT & Fundação Getulio Vargas (FGV)",
    tipoConexao: "api_governo",
    sistemaParceiro: "mercado_suprimentos",
    estado: "sincronizada",
    latenciaMs: 130,
    ultimaSincronizacaoEm: "2026-12-14T18:20:00.000Z",
    protocoloOuContrato: "SGS-BCB-192 / SINDUSCON-CUB-R8N",
    detalhes: "Atualização automática mensal para reajuste contratual e correção de orçamentos da construtora.",
    itensTrafegadosTotal: 120,
    taxaConformidadePct: 100,
  },
  {
    id: "int-marketplaces-industria",
    nome: "34 Canais de Suprimentos (Marketplaces, Fabricantes e Redes MT)",
    categoria: "Mercado & Suprimentos",
    provedor: "Comprador IA Guimarães · Cotação Multi-Canal",
    tipoConexao: "webhook",
    sistemaParceiro: "mercado_suprimentos",
    estado: "ativa",
    latenciaMs: 45,
    ultimaSincronizacaoEm: "2026-12-14T19:50:00.000Z",
    protocoloOuContrato: "COTA-HUB-34-FORNECEDORES-MT",
    detalhes: "Gerdau, Votorantim, Tigre, Amanco, Docol, Casa do Construtor Tangará e distribuidores regionais de MT.",
    itensTrafegadosTotal: 4890,
    taxaConformidadePct: 100,
  },
  {
    id: "int-ultra-balanca",
    nome: "Ultra Balança Rodoviária · Pesagem Automatizada de Cargas e Agregados",
    categoria: "Ultra Operações & Canteiro",
    provedor: "Ultra Automação de Canteiro & Balanças Rodoviárias MT",
    tipoConexao: "evento_interno",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 5,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "ULTRA-BALANCA-PESO-ACK",
    detalhes:
      "Pesagem automatizada de carretas de areia, brita, pedrisco e cimento a granel na guarita do canteiro com confronto tara x peso bruto e tolerância DNIT de até 2%.",
    itensTrafegadosTotal: 1420,
    taxaConformidadePct: 100,
  },
  {
    id: "int-ultra-manutencao",
    nome: "Ultra Manutenção de Frotas · Telemetria de Horímetro e Ativos de Canteiro",
    categoria: "Ultra Operações & Canteiro",
    provedor: "Ultra Gestão de Ativos & Manutenção Preditiva MT",
    tipoConexao: "evento_interno",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 6,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "ULTRA-HORIMETRO-TELEMETRIA",
    detalhes:
      "Leitura remota de horímetro, consumo de diesel S-10 e alertas preventivos para betoneiras, pás-carregadeiras e retroescavadeiras em operação.",
    itensTrafegadosTotal: 780,
    taxaConformidadePct: 100,
  },
  {
    id: "int-ultra-locacao",
    nome: "Ultra Locação de Equipamentos · Andaimes Fachadeiros e Escoramentos",
    categoria: "Ultra Operações & Canteiro",
    provedor: "Ultra Locação de Equipamentos & Ativos de Obra",
    tipoConexao: "evento_interno",
    sistemaParceiro: "ultra_operacoes",
    estado: "ativa",
    latenciaMs: 7,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "ULTRA-LOCACAO-CANTEIRO",
    detalhes:
      "Controle de diárias, devoluções parciais e vistorias de entrega de escoras metálicas, andaimes fachadeiros e betoneiras portáteis com baixa no Kardex.",
    itensTrafegadosTotal: 620,
    taxaConformidadePct: 99.8,
  },
  {
    id: "int-nossagente-folha",
    nome: "Nossa Gente Folha · Apropriação de Custo de Mão de Obra por Centro de Custo",
    categoria: "Nossa Gente (RH & SST)",
    provedor: "Nossa Gente Folha de Pagamento & Custos por Obra",
    tipoConexao: "evento_interno",
    sistemaParceiro: "nossagente_rh",
    estado: "ativa",
    latenciaMs: 5,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "NG-FOLHA-CENTRO-CUSTO-ACK",
    detalhes:
      "Rateio automático da folha de pedreiros, serventes, armadores e carpinteiros para o centro de custo da obra no ERP Guimarães (eSocial S-1200).",
    itensTrafegadosTotal: 940,
    taxaConformidadePct: 100,
  },
  {
    id: "int-nossagente-polivalencia",
    nome: "Nossa Gente Treinamentos · Matriz de Polivalência e Certificações Técnicas",
    categoria: "Nossa Gente (RH & SST)",
    provedor: "Nossa Gente Capacitação & Desenvolvimento Operacional",
    tipoConexao: "evento_interno",
    sistemaParceiro: "nossagente_rh",
    estado: "ativa",
    latenciaMs: 6,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "NG-POLIVALENCIA-CERT",
    detalhes:
      "Rastreamento de certificados de qualificação de soldadores, eletricistas (NR-10), operadores de grua e brigada de incêndio em atividade no canteiro.",
    itensTrafegadosTotal: 315,
    taxaConformidadePct: 100,
  },
  {
    id: "int-caixa-pls",
    nome: "Caixa Econômica Federal · PLS e Liberação de Recursos Habitacionais",
    categoria: "Fiscal & Governamental",
    provedor: "Caixa Econômica Federal · Gerência Executiva de Governo (GIGOV-MT)",
    tipoConexao: "api_governo",
    sistemaParceiro: "governo_federal",
    estado: "ativa",
    latenciaMs: 165,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "CEF-PLS-HABITACIONAL-API",
    detalhes:
      "Envio e validação eletrônica da Planilha de Levantamento de Serviços (PLS) para liberação de parcelas financeiras de obras com financiamento SBPE/MCMV.",
    itensTrafegadosTotal: 48,
    taxaConformidadePct: 100,
  },
  {
    id: "int-pmts-alvara",
    nome: "Prefeitura de Tangará da Serra · Alvará de Obra, Habite-se e ISSQN Construção",
    categoria: "Fiscal & Governamental",
    provedor: "Prefeitura Municipal de Tangará da Serra · Secretaria de Fazenda e Obras",
    tipoConexao: "api_governo",
    sistemaParceiro: "governo_estadual",
    estado: "ativa",
    latenciaMs: 140,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "PMTS-URBANISMO-ISSQN-OBRA",
    detalhes:
      "Consulta de alvará de construção digital, habite-se simplificado e cálculo de dedução de materiais na base de cálculo do ISSQN de obras.",
    itensTrafegadosTotal: 84,
    taxaConformidadePct: 100,
  },
  {
    id: "int-pbqph-qualidade",
    nome: "PBQP-H Nível A & NBR 15575 · Gestão da Qualidade e Norma de Desempenho",
    categoria: "Qualidade, Clima & ABNT",
    provedor: "Organismo Certificador Credenciado Inmetro · Qualidade Habitat",
    tipoConexao: "evento_interno",
    sistemaParceiro: "abnt_laboratorio",
    estado: "ativa",
    latenciaMs: 8,
    ultimaSincronizacaoEm: "2026-12-15T09:15:00.000Z",
    protocoloOuContrato: "PBQPH-NIVEL-A-DESEMPENHO",
    detalhes:
      "Gestão digital de Fichas de Verificação de Materiais (FVM), relatórios de não-conformidade e ensaios de desempenho acústico e térmico de vedações.",
    itensTrafegadosTotal: 520,
    taxaConformidadePct: 100,
  },
];

export interface LaudoFckPadrao {
  id: string;
  obraId: string;
  obraNome: string;
  elementoEstrutural: string;
  notaFiscalConcreto: string;
  usinaFornecedora: string;
  traçoConcreto: string;
  fckProjetoMpa: number;
  slumpTestMedidoCm: number;
  slumpTestEspecificadoCm: string;
  dataMoldagem: string;
  ensaiosRompimento: Array<{
    idadeDias: number;
    resistenciaMpa: number;
    percentualAtingido: number;
    conformidadeAbnt: boolean;
  }>;
  statusLaudo: "em_cura" | "aprovado" | "reprovado";
  responsavelTecnicoCrea: string;
  emitidoEm: string;
  sha256Laudo: string;
}

export const LAUDOS_FCK_PADRAO: LaudoFckPadrao[] = [
  {
    id: "laudo-fck-01",
    obraId: "obra-taruma-01",
    obraNome: "Residencial Tarumã - Casa 12",
    elementoEstrutural: "Vigas e Pilares do Pavimento Térreo",
    notaFiscalConcreto: "NF-8921",
    usinaFornecedora: "Polimix Concreto Tangará MT",
    traçoConcreto: "FCK 25 MPa - Brita 1 - Slump 12±2",
    fckProjetoMpa: 25,
    slumpTestMedidoCm: 12.5,
    slumpTestEspecificadoCm: "12 +/- 2 cm",
    dataMoldagem: "2026-11-20",
    ensaiosRompimento: [
      { idadeDias: 7, resistenciaMpa: 19.8, percentualAtingido: 79.2, conformidadeAbnt: true },
      { idadeDias: 14, resistenciaMpa: 23.2, percentualAtingido: 92.8, conformidadeAbnt: true },
      { idadeDias: 28, resistenciaMpa: 28.4, percentualAtingido: 113.6, conformidadeAbnt: true },
    ],
    statusLaudo: "aprovado",
    responsavelTecnicoCrea: "CREA-MT 145920-D",
    emitidoEm: "2026-12-14T18:00:00.000Z",
    sha256Laudo: "a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0",
  },
  {
    id: "laudo-fck-02",
    obraId: "obra-taruma-01",
    obraNome: "Residencial Tarumã - Casa 12",
    elementoEstrutural: "Laje Maciça do 1º Pavimento",
    notaFiscalConcreto: "NF-9014",
    usinaFornecedora: "Concrevale Tangará",
    traçoConcreto: "FCK 30 MPa - Brita 0/1 - Slump 11±2",
    fckProjetoMpa: 30,
    slumpTestMedidoCm: 11.0,
    slumpTestEspecificadoCm: "11 +/- 2 cm",
    dataMoldagem: "2026-11-26",
    ensaiosRompimento: [
      { idadeDias: 7, resistenciaMpa: 23.6, percentualAtingido: 78.6, conformidadeAbnt: true },
      { idadeDias: 14, resistenciaMpa: 27.8, percentualAtingido: 92.6, conformidadeAbnt: true },
    ],
    statusLaudo: "em_cura",
    responsavelTecnicoCrea: "CREA-MT 145920-D",
    emitidoEm: "2026-12-14T18:30:00.000Z",
    sha256Laudo: "b2c3d4e5f6a17890123456789abcdef0123456789abcdef0123456789abcdef1",
  },
  {
    id: "laudo-fck-03",
    obraId: "obra-taruma-01",
    obraNome: "Residencial Tarumã - Casa 12",
    elementoEstrutural: "Blocos de Coroamento e Baldrames",
    notaFiscalConcreto: "NF-7820",
    usinaFornecedora: "Usina Regional Parecis de Concreto",
    traçoConcreto: "FCK 25 MPa - Brita 1 - Slump 10±2",
    fckProjetoMpa: 25,
    slumpTestMedidoCm: 10.5,
    slumpTestEspecificadoCm: "10 +/- 2 cm",
    dataMoldagem: "2026-11-12",
    ensaiosRompimento: [
      { idadeDias: 7, resistenciaMpa: 20.1, percentualAtingido: 80.4, conformidadeAbnt: true },
      { idadeDias: 14, resistenciaMpa: 24.0, percentualAtingido: 96.0, conformidadeAbnt: true },
      { idadeDias: 28, resistenciaMpa: 27.5, percentualAtingido: 110.0, conformidadeAbnt: true },
    ],
    statusLaudo: "aprovado",
    responsavelTecnicoCrea: "CREA-MT 145920-D",
    emitidoEm: "2026-12-14T19:00:00.000Z",
    sha256Laudo: "c3d4e5f6a1b27890123456789abcdef0123456789abcdef0123456789abcdef2",
  },
];

export interface EntradaNfePadrao {
  id: string;
  chaveNfeSefaz: string;
  numeroNfe: string;
  fornecedorNome: string;
  fornecedorCnpj: string;
  pedidoCompraId: string;
  pedidoCompraNumero: string;
  obraId: string;
  dataEmissao: string;
  dataRecebimentoCanteiro: string;
  valorTotalCentavos: number;
  itens: Array<{
    sku: string;
    descricao: string;
    quantidadePedido: number;
    quantidadeNfe: number;
    quantidadeEntregue: number;
    unidade: string;
  }>;
  statusThreeWayMatch: "conciliado" | "divergencia" | "aguardando_inspecao";
  protocoloUltra: string;
  conferidoPorColaboradorNossaGente: string;
  conciliadoEm: string;
}

export const ENTRADAS_NFE_PADRAO: EntradaNfePadrao[] = [
  {
    id: "nfe-ultra-01",
    chaveNfeSefaz: "51261104252011000110550010000458921000458921",
    numeroNfe: "45892",
    fornecedorNome: "Gerdau Aços Brasil S/A",
    fornecedorCnpj: "04.252.011/0001-10",
    pedidoCompraId: "ped-comp-01",
    pedidoCompraNumero: "PC-2026-089",
    obraId: "obra-taruma-01",
    dataEmissao: "2026-11-22",
    dataRecebimentoCanteiro: "2026-12-14T18:00:00.000Z",
    valorTotalCentavos: 1850000,
    itens: [
      {
        sku: "ACO-CA50-10",
        descricao: "Barra de Aço CA-50 10.0mm 12m",
        quantidadePedido: 100,
        quantidadeNfe: 100,
        quantidadeEntregue: 100,
        unidade: "BR",
      },
    ],
    statusThreeWayMatch: "conciliado",
    protocoloUltra: "ULTRA-3WAY-2026-089-CONFORME",
    conferidoPorColaboradorNossaGente: "Marcos Vinícius (Encarregado de Obra)",
    conciliadoEm: "2026-12-14T18:15:00.000Z",
  },
  {
    id: "nfe-ultra-02",
    chaveNfeSefaz: "51261101838723000130550010001189421000118942",
    numeroNfe: "118942",
    fornecedorNome: "Votorantim Cimentos N/NE S/A",
    fornecedorCnpj: "01.838.723/0001-30",
    pedidoCompraId: "ped-comp-02",
    pedidoCompraNumero: "PC-2026-092",
    obraId: "obra-taruma-01",
    dataEmissao: "2026-11-25",
    dataRecebimentoCanteiro: "2026-12-14T18:30:00.000Z",
    valorTotalCentavos: 720000,
    itens: [
      {
        sku: "CIM-CP2-32",
        descricao: "Cimento Portland CP II-E-32 Saco 50kg",
        quantidadePedido: 200,
        quantidadeNfe: 200,
        quantidadeEntregue: 200,
        unidade: "SC",
      },
    ],
    statusThreeWayMatch: "conciliado",
    protocoloUltra: "ULTRA-3WAY-2026-092-CONFORME",
    conferidoPorColaboradorNossaGente: "Marcos Vinícius (Encarregado de Obra)",
    conciliadoEm: "2026-12-14T18:45:00.000Z",
  },
  {
    id: "nfe-ultra-03",
    chaveNfeSefaz: "51261184684497000109550010000782101000078210",
    numeroNfe: "78210",
    fornecedorNome: "Tigre Materiais para Construção S/A",
    fornecedorCnpj: "84.684.497/0001-09",
    pedidoCompraId: "ped-comp-03",
    pedidoCompraNumero: "PC-2026-095",
    obraId: "obra-taruma-01",
    dataEmissao: "2026-11-28",
    dataRecebimentoCanteiro: "2026-12-14T19:00:00.000Z",
    valorTotalCentavos: 435000,
    itens: [
      {
        sku: "TUB-PVC-100",
        descricao: "Tubo PVC Esgoto Série Normal 100mm 6m",
        quantidadePedido: 50,
        quantidadeNfe: 50,
        quantidadeEntregue: 50,
        unidade: "TB",
      },
    ],
    statusThreeWayMatch: "conciliado",
    protocoloUltra: "ULTRA-3WAY-2026-095-CONFORME",
    conferidoPorColaboradorNossaGente: "Juliana Santos (Técnica de Segurança SST)",
    conciliadoEm: "2026-12-14T19:10:00.000Z",
  },
];
