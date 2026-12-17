/**
 * Dados Reais Homologados de Tangará da Serra/MT
 * Acervo Guimarães Imóveis, Construtora & Resolve Serviços (CRECI-MT J 6949)
 */

export type CategoriaFato =
  | "intencao"
  | "preferencia_imovel"
  | "orcamento_renda"
  | "garantia_locaticia"
  | "documentacao"
  | "objecao"
  | "perfil_familiar"
  | "temperatura"
  | "resolve_servicos"
  | "construcao_obras"
  | "financeiro";

export interface FatoAprendidoCliente {
  id: string;
  dataHora: string;
  categoria: CategoriaFato;
  chave: string;
  fato: string;
  evidenciaPergunta: string;
  grauCerteza: number; // 0.0 a 1.0
}

export interface EventoLinhaDoTempoCliente {
  id: string;
  dataHora: string;
  origem: "whatsapp" | "portal" | "crm" | "simulacao";
  perguntaCliente: string;
  respostaGuimaraes: string;
  intencaoDetectada: string;
  fatosExtraidos: string[];
  impactoScore: number;
}

export interface ProximaMelhorAcaoCliente {
  acao: string;
  descricao: string;
  motivo: string;
  prioridade: "alta" | "media" | "baixa";
  canalSugerido: "whatsapp" | "ligacao" | "visita_presencial";
  dataLimite?: string;
}

export interface ProntuarioCognitivoCliente {
  telefone: string; // E164 normalizado
  nome: string;
  cpf: string | null;
  scoreMaturidade: number; // 0 a 100
  temperatura: "frio" | "morno" | "quente" | "super_quente";
  perfil: {
    tipoInteresse: "locacao" | "compra" | "investimento" | "construcao" | "venda" | "resolve_servicos" | "indefinido";
    imoveisCitados: string[];
    bairrosDesejados: string[];
    tipologiaDesejada?: string;
    dormitoriosMinimos?: number;
    faixaOrcamento: {
      aluguelMax?: number;
      compraMax?: number;
      rendaDeclaradaOuEstimada?: number;
      orcamentoServicoOuObra?: number;
    };
    garantiaLocaticia: "seguro_fianca" | "caucao_3meses" | "credpago" | "fiador" | "indefinido";
    documentosRecebidos: string[];
    documentosPendentes: string[];
    statusAnaliseCredito:
      | "nao_iniciada"
      | "documentos_solicitados"
      | "em_analise"
      | "pre_aprovado"
      | "aprovado"
      | "reprovado";
  };
  fatosAprendidos: FatoAprendidoCliente[];
  linhaDoTempo: EventoLinhaDoTempoCliente[];
  proximaMelhorAcao: ProximaMelhorAcaoCliente;
  criadoEm: string;
  atualizadoEm: string;
}

export interface ItemCatalogoResolveServicos {
  id: string;
  categoria:
    | "eletrica"
    | "hidraulica"
    | "climatizacao"
    | "pintura_reforma"
    | "pacotes"
    | "decks_madeira"
    | "marcenaria"
    | "materiais_madeira";
  titulo: string;
  descricao: string;
  precoEstimado: string;
  unidadeOuPrazo: string;
  garantiaDias: number;
  tags: string[];
}

export interface ProjetoConstrutoraGuimaraes {
  id: string;
  nome: string;
  areaConstruidaM2: number;
  tipologia: string;
  bairroSugerido: string;
  custoObraEstimado: number;
  custoMetroQuadrado: number;
  loteEstimado: number;
  totalFinanciadoCaixa: number;
  parcelaEstimadaCaixa: number;
  garantiaEstruturalAnos: number;
  memorialDescritivo: string[];
  cronogramaMedicaoCaixa: Array<{ etapa: string; percentual: number }>;
}

export const CATALOGO_RESOLVE_SERVICOS: ItemCatalogoResolveServicos[] = [
  {
    id: "resolve_eletrica_padrao_mono",
    categoria: "eletrica",
    titulo: "Padrão Energisa Monofásico Homologado",
    descricao:
      "Instalação completa de caixa de medição padrão Energisa MT, haste de aterramento cobreada, disjuntor geral DIN 50A e fiação multiplexada com laudo técnico.",
    precoEstimado: "R$ 850,00",
    unidadeOuPrazo: "Instalação em até 2 dias úteis",
    garantiaDias: 90,
    tags: ["elétrica", "energisa", "padrão monofásico", "disjuntor", "aterramento"],
  },
  {
    id: "resolve_eletrica_padrao_tri",
    categoria: "eletrica",
    titulo: "Padrão Energisa Trifásico para Cargas Especiais",
    descricao:
      "Montagem de padrão trifásico homologado para residências de alto padrão e comércios com alta carga de climatização (múltiplos Splits) e usina solar.",
    precoEstimado: "R$ 1.850,00",
    unidadeOuPrazo: "Execução em 2 a 3 dias úteis",
    garantiaDias: 90,
    tags: ["trifásico", "energisa", "energia solar", "climatização pesada", "alta tensão"],
  },
  {
    id: "resolve_eletrica_revisao_fiacao",
    categoria: "eletrica",
    titulo: "Revisão Geral de Fiação e Quadro de Distribuição (QDT)",
    descricao:
      "Substituição de barramentos, instalação de DPS anti-raios e DR contra choques elétricos, balanceamento de fases e emissão de ART de responsabilidade técnica.",
    precoEstimado: "R$ 650,00",
    unidadeOuPrazo: "Conclusão em 1 dia útil",
    garantiaDias: 90,
    tags: ["curto-circuito", "dps", "dr", "segurança", "art crea-mt"],
  },
  {
    id: "resolve_hidraulica_desentupimento",
    categoria: "hidraulica",
    titulo: "Desentupimento Mecanizado de Esgoto e Ralos",
    descricao:
      "Desobstrução rápida com máquina rotativa R-550 e cabos flexíveis sem quebrar pisos ou azulejos em residências, condomínios e estabelecimentos comerciais.",
    precoEstimado: "R$ 220,00",
    unidadeOuPrazo: "Atendimento emergencial em até 2 horas",
    garantiaDias: 90,
    tags: ["desentupimento", "esgoto", "pia", "ralo", "máquina rotativa"],
  },
  {
    id: "resolve_hidraulica_caca_vazamento",
    categoria: "hidraulica",
    titulo: "Caça-Vazamento Eletrônico por Geofone Acústico",
    descricao:
      "Detecção não destrutiva de vazamentos subterrâneos e em paredes com geofone digital de alta precisão, evitando desperdício de água e contas abusivas do SAMAE.",
    precoEstimado: "R$ 380,00",
    unidadeOuPrazo: "Laudo técnico no mesmo dia",
    garantiaDias: 90,
    tags: ["vazamento", "geofone", "conta alta samae", "sem quebra-quebra"],
  },
  {
    id: "resolve_clima_higienizacao_split",
    categoria: "climatizacao",
    titulo: "Higienização Antibacteriana Completa de Ar-Condicionado Split",
    descricao:
      "Desmonte da carenagem e turbina, lavagem de serpentina de cobre/alumínio com produto bactericida homologado Anvisa e aplicação de neutralizador de odores.",
    precoEstimado: "R$ 180,00 (9k a 12k BTUs) · R$ 240,00 (18k a 24k BTUs)",
    unidadeOuPrazo: "Atendimento em 2 horas por aparelho",
    garantiaDias: 90,
    tags: ["ar-condicionado", "split", "higienização", "saúde", "tangará quente"],
  },
  {
    id: "resolve_clima_instalacao_split",
    categoria: "climatizacao",
    titulo: "Instalação Técnica de Ar-Condicionado Split Inverter",
    descricao:
      "Instalação com suporte reforçado, tubulação de cobre até 3m isolada termicamente, cabo de comando, teste de estanqueidade e vácuo mecânico de 500 microns.",
    precoEstimado: "R$ 480,00 a R$ 680,00",
    unidadeOuPrazo: "Instalação em 1 dia útil",
    garantiaDias: 90,
    tags: ["instalação split", "tubulação cobre", "bomba de vácuo", "inverter"],
  },
  {
    id: "resolve_clima_carga_gas",
    categoria: "climatizacao",
    titulo: "Recarga de Gás Ecológico R410A / R32 com Eliminação de Vazamento",
    descricao:
      "Vácuo no sistema, teste de vedação das flanges e carga de gás com balança de precisão digital atendendo a recomendação técnica do fabricante.",
    precoEstimado: "R$ 280,00",
    unidadeOuPrazo: "Atendimento em 3 horas",
    garantiaDias: 90,
    tags: ["gás r410a", "r32", "ar não gela", "recarga garantida"],
  },
  {
    id: "resolve_pintura_interna",
    categoria: "pintura_reforma",
    titulo: "Pintura Interna Profissional com Tintas Laváveis Suvinil",
    descricao:
      "Preparação de superfícies com selador, correção de trincas e furos com massa acrílica, lixamento orbital e 2 demãos de tinta Suvinil Fosco Completo ou Toque de Seda.",
    precoEstimado: "R$ 20,00 / m²",
    unidadeOuPrazo: "Casas até 150m² em 4 a 5 dias úteis",
    garantiaDias: 90,
    tags: ["pintura", "suvinil", "antimofo", "acabamento fino"],
  },
  {
    id: "resolve_pacote_entrega_facil",
    categoria: "pacotes",
    titulo: "Pacote Resolve Entrega Fácil (Inquilinos em Desocupação)",
    descricao:
      "Pacote unificado de desocupação: pintura geral nos padrões do contrato de locação, substituição de lâmpadas/reparos pontuais, limpeza fina pós-obra e acompanhamento da vistoria final de saída para liberação imediata da caução de 3 meses.",
    precoEstimado: "A partir de R$ 1.450,00",
    unidadeOuPrazo: "Entrega expressa em 3 dias úteis",
    garantiaDias: 90,
    tags: ["entrega fácil", "desocupação", "caução devolvida", "vistoria aprovada"],
  },
  {
    id: "resolve_deck_cumaru_ipe",
    categoria: "decks_madeira",
    titulo: "Construção de Deck de Madeira Cumaru / Ipê para Piscinas",
    descricao:
      "Estrutura de vigas de lei tratadas, réguas secas em estufa, fixação em parafusos inox 304 ocultos e acabamento com 3 demãos de Stain UV náutico para sol forte.",
    precoEstimado: "R$ 380,00 / m²",
    unidadeOuPrazo: "Execução em 4 a 6 dias úteis",
    garantiaDias: 90,
    tags: ["deck", "piscina", "cumaru", "ipê", "madeira nobre", "área gourmet"],
  },
  {
    id: "resolve_deck_ecologico_wpc",
    categoria: "decks_madeira",
    titulo: "Construção de Deck Ecológico em Madeira Plástica (WPC Anti-Térmico)",
    descricao:
      "Réguas frisadas antiderrapantes imunes a cupins, não empenam e não requerem verniz. Alta durabilidade sob o sol e chuvas de Tangará da Serra.",
    precoEstimado: "R$ 420,00 / m²",
    unidadeOuPrazo: "Execução em 3 a 5 dias úteis",
    garantiaDias: 90,
    tags: ["deck ecológico", "wpc", "madeira plástica", "piscina", "sem manutenção"],
  },
  {
    id: "resolve_deck_restauracao_lixamento",
    categoria: "decks_madeira",
    titulo: "Restauração, Lixamento Pesado e Revitalização de Deck Envelhecido",
    descricao:
      "Lixamento mecânico em 3 grãos, substituição de parafusos frouxos, aplicação de clareador de madeira e 3 demãos de Stain Osmocolor UV com fungicida.",
    precoEstimado: "R$ 85,00 / m²",
    unidadeOuPrazo: "Conclusão em 1 a 2 dias úteis",
    garantiaDias: 90,
    tags: ["lixamento deck", "restauração", "stain uv", "verniz náutico", "deck velho"],
  },
  {
    id: "resolve_deck_reparo_pontual",
    categoria: "decks_madeira",
    titulo: "Reparo Pontual de Réguas Podres, Barrotes e Fixações de Deck",
    descricao:
      "Troca cirúrgica de tábuas podres, reforço estrutural de barrotes de apoio e reaperto com parafusos inox 304 com calafetação em PU.",
    precoEstimado: "R$ 290,00",
    unidadeOuPrazo: "Atendimento em até 4 horas",
    garantiaDias: 90,
    tags: ["reparo deck", "tábua podre", "madeira solta", "conserto piscina"],
  },
  {
    id: "resolve_marcenaria_ajuste_portas_gavetas",
    categoria: "marcenaria",
    titulo: "Ajuste Fino, Alinhamento e Regulagem de Portas e Gavetas Planejadas",
    descricao:
      "Regulagem milimétrica de dobradiças e corrediças em armários de cozinha, banheiros e closets. Eliminação de desníveis e portas que raspam.",
    precoEstimado: "R$ 160,00",
    unidadeOuPrazo: "Atendimento em 2 a 3 horas",
    garantiaDias: 90,
    tags: ["marcenaria", "ajuste de porta", "gaveta emperrada", "cozinha planejada", "guarda-roupa"],
  },
  {
    id: "resolve_marcenaria_troca_dobradicas_slow",
    categoria: "marcenaria",
    titulo: "Troca de Dobradiças com Amortecedor Slow-Motion (Fechamento Suave)",
    descricao:
      "Substituição de dobradiças caneco 35mm simples por dobradiças com pistão de amortecimento hidráulico integrado. Portas fecham sem bater.",
    precoEstimado: "R$ 35,00",
    unidadeOuPrazo: "Execução imediata",
    garantiaDias: 90,
    tags: ["dobradiça", "slow motion", "amortecedor", "móveis planejados"],
  },
  {
    id: "resolve_marcenaria_troca_corredicas_telescopicas",
    categoria: "marcenaria",
    titulo: "Troca de Corrediças Telescópicas Reforçadas (45kg)",
    descricao:
      "Instalação de trilhos telescópicos de extração total em aço com esferas e alta resistência para gavetas pesadas de panelas ou escritório.",
    precoEstimado: "R$ 75,00",
    unidadeOuPrazo: "Conclusão em 1 hora por gaveta",
    garantiaDias: 90,
    tags: ["corrediça telescópica", "gaveta pesada", "trilho", "marcenaria"],
  },
  {
    id: "resolve_marcenaria_painel_ripado",
    categoria: "marcenaria",
    titulo: "Fabricação e Instalação de Painel Ripado sob Medida",
    descricao:
      "Painel ripado em madeira nobre ou MDF melamínico com espaçamento milimétrico, passa-fios embutido para TV e preparação para iluminação LED.",
    precoEstimado: "R$ 340,00 / m²",
    unidadeOuPrazo: "Instalação em 1 a 2 dias úteis",
    garantiaDias: 90,
    tags: ["painel ripado", "sala tv", "cabeceira", "marcenaria sob medida"],
  },
  {
    id: "resolve_marcenaria_plainamento_porta",
    categoria: "marcenaria",
    titulo: "Plainamento e Ajuste de Portas de Madeira que Raspam no Piso",
    descricao:
      "Aplainamento elétrico inferior e lateral de portas de madeira maciça que emperram pelo calor ou umidade, com lixamento e selador.",
    precoEstimado: "R$ 140,00",
    unidadeOuPrazo: "Atendimento em 1h30",
    garantiaDias: 90,
    tags: ["plainar porta", "porta emperrada", "madeira maciça", "carpintaria"],
  },
  {
    id: "resolve_madeira_pergolado",
    categoria: "decks_madeira",
    titulo: "Construção de Pergolado em Madeira Nobre Maciça (Garapeira / Itaúba)",
    descricao:
      "Pilares 15x15cm maciços com sapatas metálicas elevadas, vigas aparelhadas e acabamento com verniz triplo filtro solar UV para áreas gourmet.",
    precoEstimado: "R$ 450,00 / m²",
    unidadeOuPrazo: "Execução em 5 a 8 dias úteis",
    garantiaDias: 90,
    tags: ["pergolado", "madeira maciça", "garapeira", "itaúba", "área gourmet"],
  },
  {
    id: "resolve_material_regua_cumaru",
    categoria: "materiais_madeira",
    titulo: "Régua de Deck Cumaru Extra Seca em Estufa (Metro Linear)",
    descricao:
      "Madeira nobre cumaru champanhe seca em estufa (10cm x 2cm), cantos boleados e imunizada. Venda por metro linear com entrega em Tangará.",
    precoEstimado: "R$ 38,50 / m",
    unidadeOuPrazo: "Pronta Entrega em Tangará da Serra",
    garantiaDias: 90,
    tags: ["régua cumaru", "madeira deck", "piscina", "metro linear"],
  },
  {
    id: "resolve_material_stain_osmocolor",
    categoria: "materiais_madeira",
    titulo: "Stain Preservativo Osmocolor Montana UV Gold (Galão 3,6L)",
    descricao:
      "Stain impregnante de alta performance com triplo filtro solar UV e fungicida para proteção máxima de madeiras expostas ao clima de MT.",
    precoEstimado: "R$ 265,00",
    unidadeOuPrazo: "Pronta Entrega em Tangará da Serra",
    garantiaDias: 90,
    tags: ["stain", "osmocolor", "montana", "verniz deck", "filtro uv"],
  },
  {
    id: "resolve_material_parafusos_inox_deck",
    categoria: "materiais_madeira",
    titulo: "Parafusos Inox 304 Especial para Deck (Caixa com 100 un)",
    descricao:
      "Parafusos autoperfurantes em aço inoxidável 304 com cabeça cônica e fenda Torx. Não enferrujam em contato com água clorada de piscina.",
    precoEstimado: "R$ 89,00",
    unidadeOuPrazo: "Pronta Entrega em Tangará da Serra",
    garantiaDias: 90,
    tags: ["parafusos inox", "deck inox 304", "não enferruja", "torx"],
  },
];

export const PROJETOS_CONSTRUTORA_GUIMARAES: ProjetoConstrutoraGuimaraes[] = [
  {
    id: "projeto_gaia_118m2",
    nome: "Residência Gaia 118 m² (Linha Conforto Contemporâneo)",
    areaConstruidaM2: 118,
    tipologia: "Casa Térrea de 3 Quartos (1 Suíte Master)",
    bairroSugerido: "Jardim Tarumã ou Jardim Buritis II",
    custoObraEstimado: 295000,
    custoMetroQuadrado: 2500,
    loteEstimado: 135000,
    totalFinanciadoCaixa: 430000,
    parcelaEstimadaCaixa: 3250,
    garantiaEstruturalAnos: 5,
    memorialDescritivo: [
      "Laje maciça de concreto estrutural impermeabilizada",
      "Piso em porcelanato polido 80x80cm Portobello em toda a área social e íntima",
      "Esquadrias de alumínio preto com vidros temperados de 8mm",
      "Varanda gourmet com bancada em granito São Gabriel e churrasqueira integrada",
      "Metais e louças sanitárias de primeira linha (Docol e Deca)",
      "Tubulações de esgoto e água fria certificadas Tigre",
    ],
    cronogramaMedicaoCaixa: [
      { etapa: "Fundação e Baldrame", percentual: 15 },
      { etapa: "Alvenaria e Laje", percentual: 20 },
      { etapa: "Cobertura e Platibanda", percentual: 12 },
      { etapa: "Instalações Elétricas e Hidrossanitárias", percentual: 15 },
      { etapa: "Esquadrias de Alumínio e Vidros", percentual: 10 },
      { etapa: "Revestimentos, Louças e Porcelanato", percentual: 20 },
      { etapa: "Pintura Geral e Limpeza Final de Obra", percentual: 8 },
    ],
  },
  {
    id: "projeto_imperial_142m2",
    nome: "Residência Imperial 142 m² (Linha Elegance)",
    areaConstruidaM2: 142,
    tipologia: "Casa Térrea de 3 Quartos (1 Suíte Master com Closet)",
    bairroSugerido: "Jardim Tarumã (Terrenos de 250m² a 360m²)",
    custoObraEstimado: 369200,
    custoMetroQuadrado: 2600,
    loteEstimado: 135000,
    totalFinanciadoCaixa: 504200,
    parcelaEstimadaCaixa: 3820,
    garantiaEstruturalAnos: 5,
    memorialDescritivo: [
      "Sala com pé-direito elevado de 4,20 metros para maior ventilação e conforto térmico",
      "Espaço gourmet climatizado com ilha central e ponto para coifa",
      "Forro de gesso acartonado tabicado com sancas e iluminação em fita LED embutida",
      "Banheiro da suíte com bancada dupla esculpida em quartzo branco e nicho embutido",
      "Garagem coberta para 2 veículos e portão basculante automatizado",
      "Tubulação para aquecimento solar nos chuveiros e torneiras monocomando",
    ],
    cronogramaMedicaoCaixa: [
      { etapa: "Fundação com Estacas Perfuradas", percentual: 15 },
      { etapa: "Estrutura e Lajes Maciças", percentual: 20 },
      { etapa: "Cobertura com Telha Termoacústica", percentual: 12 },
      { etapa: "Tubulações de Água Quente e Elétrica", percentual: 15 },
      { etapa: "Esquadrias Gold e Portas Laqueadas", percentual: 10 },
      { etapa: "Porcelanato Acetinado 90x90 e Louças", percentual: 20 },
      { etapa: "Textura Projetada Externa e Entrega", percentual: 8 },
    ],
  },
  {
    id: "projeto_buritis_sobrado_185m2",
    nome: "Sobrado Buritis Premium 185 m² (Linha Exclusive)",
    areaConstruidaM2: 185,
    tipologia: "Sobrado de 3 Suítes Plenas + Piscina em Alvenaria",
    bairroSugerido: "Jardim Buritis II (Quadras Nobres 12 e 14)",
    custoObraEstimado: 518000,
    custoMetroQuadrado: 2800,
    loteEstimado: 165000,
    totalFinanciadoCaixa: 683000,
    parcelaEstimadaCaixa: 5180,
    garantiaEstruturalAnos: 5,
    memorialDescritivo: [
      "3 Suítes plenas no piso superior com piso laminado vinílico de alta resistência acústica",
      "Suíte master com closet amplo, banheira de hidromassagem e varanda com vista aberta",
      "Pavimento térreo 100% integrado com home office conversível para 4º quarto de hóspedes",
      "Piscina privativa em alvenaria com revestimento cerâmico Eliane, cascata e prainha",
      "Infraestrutura completa para microgeração solar fotovoltaica e tomada para carro elétrico",
      "Garantia estrutural de 5 anos com ART averbada no CREA-MT e Habite-se averbado",
    ],
    cronogramaMedicaoCaixa: [
      { etapa: "Fundação Profunda e Contenções", percentual: 15 },
      { etapa: "Estrutura de 2 Pavimentos e Lajes", percentual: 22 },
      { etapa: "Cobertura e Impermeabilização de Sacadas", percentual: 10 },
      { etapa: "Infra Solar, Hidráulica e Elétrica", percentual: 15 },
      { etapa: "Esquadrias Automatizadas e Gradil", percentual: 10 },
      { etapa: "Piscina, Porcelanatos Nobres e Metais", percentual: 20 },
      { etapa: "Pintura Especial, Paisagismo e Habite-se", percentual: 8 },
    ],
  },
];

export const PRONTUARIOS_REAIS_INICIAIS: ProntuarioCognitivoCliente[] = [
  {
    telefone: "+5565990000001",
    nome: "Cliente Homologado 01",
    cpf: "***.000.000-**",
    scoreMaturidade: 85,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["AP2670"],
      bairrosDesejados: ["Jardim Tarumã"],
      faixaOrcamento: {
        aluguelMax: 2450,
        rendaDeclaradaOuEstimada: 8575.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_0_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_0",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Tarumã com 3 quartos até R$ 2450.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 01! Temos excelentes opções no Jardim Tarumã e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Tarumã", "R$ 2450", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Jardim Tarumã.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000002",
    nome: "Cliente Homologado 02",
    cpf: "***.000.000-**",
    scoreMaturidade: 90,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["TE2669"],
      bairrosDesejados: ["Jardim Buritis II"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_1_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Jardim Buritis II (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Jardim Buritis II.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Jardim Buritis II? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 02! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Jardim Buritis II"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Jardim Buritis II com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000003",
    nome: "Cliente Homologado 03",
    cpf: "***.000.000-**",
    scoreMaturidade: 96,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2668"],
      bairrosDesejados: ["Centro"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 410000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_2_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Centro com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Centro pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_2",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Centro pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 03! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000004",
    nome: "Cliente Homologado 04",
    cpf: "***.000.000-**",
    scoreMaturidade: 84,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2665"],
      bairrosDesejados: ["Jardim Europa"],
      faixaOrcamento: {
        aluguelMax: 4250,
        rendaDeclaradaOuEstimada: 14875.0,
      },
      garantiaLocaticia: "caucao_3meses",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_3_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "caucao_3meses_interesse",
        fato: "Cliente solicitou detalhes da caução de 3 meses em conta garantia vinculada restituível com rendimentos (Lei 8.245/91).",
        evidenciaPergunta: "Como funciona a caução de 3 meses?",
        grauCerteza: 0.95,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_3",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Europa com 3 quartos até R$ 4250.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 04! Temos excelentes opções no Jardim Europa e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Europa", "R$ 4250", "caucao_3meses"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Preparação de Minuta de Locação com Cláusula de Caução Vinculada",
      descricao: "Gerar minuta de contrato com dados da conta garantia de poupança vinculada em Tangará da Serra.",
      motivo: "Cliente optou pela modalidade de caução em dinheiro prevista na lei.",
      prioridade: "media",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000005",
    nome: "Cliente Homologado 05",
    cpf: "***.000.000-**",
    scoreMaturidade: 82,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "compra",
      imoveisCitados: ["CA2659"],
      bairrosDesejados: ["Alto da Boa Vista"],
      faixaOrcamento: {
        compraMax: 670000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa Pronta ou Terreno Residencial",
    },
    fatosAprendidos: [
      {
        id: "fato_real_4_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "intencao",
        chave: "compra_imovel",
        fato: "Busca imóvel pronto ou lote no Alto da Boa Vista com financiamento Caixa SBPE e uso do FGTS na entrada.",
        evidenciaPergunta: "Quais casas ou lotes vocês têm à venda no Alto da Boa Vista?",
        grauCerteza: 0.96,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_4",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês têm casas prontas para financiamento Caixa no Alto da Boa Vista?",
        respostaGuimaraes:
          "Excelente, Cliente Homologado 05! Temos casas com 3 quartos prontas para morar no Alto da Boa Vista e correspondente Caixa próprio...",
        intencaoDetectada: "compra",
        fatosExtraidos: ["Alto da Boa Vista", "Financiamento Caixa"],
        impactoScore: 20,
      },
    ],
    proximaMelhorAcao: {
      acao: "Simulação Habitacional Caixa & Agendamento de Visita no Local",
      descricao:
        "Montar espelho de financiamento Caixa com parcelas SAC e agendar visita presencial no Alto da Boa Vista.",
      motivo: "Interesse firme em compra com financiamento bancário.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000006",
    nome: "Cliente Homologado 06",
    cpf: "***.000.000-**",
    scoreMaturidade: 100,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CA2660"],
      bairrosDesejados: ["Vila Alta"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 2450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_5_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Vila Alta (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Vila Alta.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_5",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Vila Alta? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 06! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Vila Alta"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Vila Alta com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000007",
    nome: "Cliente Homologado 07",
    cpf: "***.000.000-**",
    scoreMaturidade: 94,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2658"],
      bairrosDesejados: ["Parque do Bosque"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 530000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_6_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Parque do Bosque com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Parque do Bosque pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_6",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Parque do Bosque pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 07! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000008",
    nome: "Cliente Homologado 08",
    cpf: "***.000.000-**",
    scoreMaturidade: 65,
    temperatura: "morno",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2655"],
      bairrosDesejados: ["Jardim Tarumã"],
      faixaOrcamento: {
        aluguelMax: 3650,
        rendaDeclaradaOuEstimada: 12775.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "pre_aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_7_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_7",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Tarumã com 3 quartos até R$ 3650.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 08! Temos excelentes opções no Jardim Tarumã e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Tarumã", "R$ 3650", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Jardim Tarumã.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000009",
    nome: "Cliente Homologado 09",
    cpf: "***.000.000-**",
    scoreMaturidade: 87,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CS1042"],
      bairrosDesejados: ["Jardim Buritis II"],
      faixaOrcamento: {
        aluguelMax: 4250,
        rendaDeclaradaOuEstimada: 14875.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_8_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_8",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Buritis II com 3 quartos até R$ 4250.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 09! Temos excelentes opções no Jardim Buritis II e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Buritis II", "R$ 4250", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Jardim Buritis II.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000010",
    nome: "Cliente Homologado 10",
    cpf: "***.000.000-**",
    scoreMaturidade: 92,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CS9010"],
      bairrosDesejados: ["Centro"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 3450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_9_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Centro (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Centro.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_9",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Centro? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 10! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Centro"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Centro com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000011",
    nome: "Cliente Homologado 11",
    cpf: "***.000.000-**",
    scoreMaturidade: 98,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["AP2670"],
      bairrosDesejados: ["Jardim Europa"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 650000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_10_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Jardim Europa com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Jardim Europa pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_10",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Jardim Europa pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 11! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000012",
    nome: "Cliente Homologado 12",
    cpf: "***.000.000-**",
    scoreMaturidade: 86,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["TE2669"],
      bairrosDesejados: ["Alto da Boa Vista"],
      faixaOrcamento: {
        aluguelMax: 3050,
        rendaDeclaradaOuEstimada: 10675.0,
      },
      garantiaLocaticia: "caucao_3meses",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_11_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "caucao_3meses_interesse",
        fato: "Cliente solicitou detalhes da caução de 3 meses em conta garantia vinculada restituível com rendimentos (Lei 8.245/91).",
        evidenciaPergunta: "Como funciona a caução de 3 meses?",
        grauCerteza: 0.95,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_11",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Alto da Boa Vista com 3 quartos até R$ 3050.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 12! Temos excelentes opções no Alto da Boa Vista e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Alto da Boa Vista", "R$ 3050", "caucao_3meses"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Preparação de Minuta de Locação com Cláusula de Caução Vinculada",
      descricao: "Gerar minuta de contrato com dados da conta garantia de poupança vinculada em Tangará da Serra.",
      motivo: "Cliente optou pela modalidade de caução em dinheiro prevista na lei.",
      prioridade: "media",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000013",
    nome: "Cliente Homologado 13",
    cpf: "***.000.000-**",
    scoreMaturidade: 84,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "compra",
      imoveisCitados: ["CA2668"],
      bairrosDesejados: ["Vila Alta"],
      faixaOrcamento: {
        compraMax: 350000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa Pronta ou Terreno Residencial",
    },
    fatosAprendidos: [
      {
        id: "fato_real_12_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "intencao",
        chave: "compra_imovel",
        fato: "Busca imóvel pronto ou lote no Vila Alta com financiamento Caixa SBPE e uso do FGTS na entrada.",
        evidenciaPergunta: "Quais casas ou lotes vocês têm à venda no Vila Alta?",
        grauCerteza: 0.96,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_12",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês têm casas prontas para financiamento Caixa no Vila Alta?",
        respostaGuimaraes:
          "Excelente, Cliente Homologado 13! Temos casas com 3 quartos prontas para morar no Vila Alta e correspondente Caixa próprio...",
        intencaoDetectada: "compra",
        fatosExtraidos: ["Vila Alta", "Financiamento Caixa"],
        impactoScore: 20,
      },
    ],
    proximaMelhorAcao: {
      acao: "Simulação Habitacional Caixa & Agendamento de Visita no Local",
      descricao: "Montar espelho de financiamento Caixa com parcelas SAC e agendar visita presencial no Vila Alta.",
      motivo: "Interesse firme em compra com financiamento bancário.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000014",
    nome: "Cliente Homologado 14",
    cpf: "***.000.000-**",
    scoreMaturidade: 100,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CA2665"],
      bairrosDesejados: ["Parque do Bosque"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 4450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_13_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Parque do Bosque (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Parque do Bosque.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_13",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Parque do Bosque? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 14! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Parque do Bosque"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Parque do Bosque com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000015",
    nome: "Cliente Homologado 15",
    cpf: "***.000.000-**",
    scoreMaturidade: 82,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2659"],
      bairrosDesejados: ["Jardim Tarumã"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 770000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_14_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Jardim Tarumã com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Jardim Tarumã pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_14",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Jardim Tarumã pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 15! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000016",
    nome: "Cliente Homologado 16",
    cpf: "***.000.000-**",
    scoreMaturidade: 67,
    temperatura: "morno",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2660"],
      bairrosDesejados: ["Jardim Buritis II"],
      faixaOrcamento: {
        aluguelMax: 2450,
        rendaDeclaradaOuEstimada: 8575.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "pre_aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_15_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_15",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Buritis II com 3 quartos até R$ 2450.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 16! Temos excelentes opções no Jardim Buritis II e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Buritis II", "R$ 2450", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Jardim Buritis II.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000017",
    nome: "Cliente Homologado 17",
    cpf: "***.000.000-**",
    scoreMaturidade: 89,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2658"],
      bairrosDesejados: ["Centro"],
      faixaOrcamento: {
        aluguelMax: 3050,
        rendaDeclaradaOuEstimada: 10675.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_16_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_16",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Centro com 3 quartos até R$ 3050.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 17! Temos excelentes opções no Centro e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Centro", "R$ 3050", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Centro.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000018",
    nome: "Cliente Homologado 18",
    cpf: "***.000.000-**",
    scoreMaturidade: 94,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CA2655"],
      bairrosDesejados: ["Jardim Europa"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 5450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_17_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Jardim Europa (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Jardim Europa.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_17",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Jardim Europa? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 18! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Jardim Europa"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Jardim Europa com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000019",
    nome: "Cliente Homologado 19",
    cpf: "***.000.000-**",
    scoreMaturidade: 100,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CS1042"],
      bairrosDesejados: ["Alto da Boa Vista"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 890000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_18_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Alto da Boa Vista com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Alto da Boa Vista pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_18",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Alto da Boa Vista pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 19! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000020",
    nome: "Cliente Homologado 20",
    cpf: "***.000.000-**",
    scoreMaturidade: 88,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CS9010"],
      bairrosDesejados: ["Vila Alta"],
      faixaOrcamento: {
        aluguelMax: 4850,
        rendaDeclaradaOuEstimada: 16975.0,
      },
      garantiaLocaticia: "caucao_3meses",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_19_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "caucao_3meses_interesse",
        fato: "Cliente solicitou detalhes da caução de 3 meses em conta garantia vinculada restituível com rendimentos (Lei 8.245/91).",
        evidenciaPergunta: "Como funciona a caução de 3 meses?",
        grauCerteza: 0.95,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_19",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Vila Alta com 3 quartos até R$ 4850.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 20! Temos excelentes opções no Vila Alta e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Vila Alta", "R$ 4850", "caucao_3meses"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Preparação de Minuta de Locação com Cláusula de Caução Vinculada",
      descricao: "Gerar minuta de contrato com dados da conta garantia de poupança vinculada em Tangará da Serra.",
      motivo: "Cliente optou pela modalidade de caução em dinheiro prevista na lei.",
      prioridade: "media",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000021",
    nome: "Cliente Homologado 21",
    cpf: "***.000.000-**",
    scoreMaturidade: 86,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "compra",
      imoveisCitados: ["AP2670"],
      bairrosDesejados: ["Parque do Bosque"],
      faixaOrcamento: {
        compraMax: 510000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa Pronta ou Terreno Residencial",
    },
    fatosAprendidos: [
      {
        id: "fato_real_20_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "intencao",
        chave: "compra_imovel",
        fato: "Busca imóvel pronto ou lote no Parque do Bosque com financiamento Caixa SBPE e uso do FGTS na entrada.",
        evidenciaPergunta: "Quais casas ou lotes vocês têm à venda no Parque do Bosque?",
        grauCerteza: 0.96,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_20",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês têm casas prontas para financiamento Caixa no Parque do Bosque?",
        respostaGuimaraes:
          "Excelente, Cliente Homologado 21! Temos casas com 3 quartos prontas para morar no Parque do Bosque e correspondente Caixa próprio...",
        intencaoDetectada: "compra",
        fatosExtraidos: ["Parque do Bosque", "Financiamento Caixa"],
        impactoScore: 20,
      },
    ],
    proximaMelhorAcao: {
      acao: "Simulação Habitacional Caixa & Agendamento de Visita no Local",
      descricao:
        "Montar espelho de financiamento Caixa com parcelas SAC e agendar visita presencial no Parque do Bosque.",
      motivo: "Interesse firme em compra com financiamento bancário.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000022",
    nome: "Cliente Homologado 22",
    cpf: "***.000.000-**",
    scoreMaturidade: 90,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["TE2669"],
      bairrosDesejados: ["Jardim Tarumã"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 6450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_21_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Jardim Tarumã (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Jardim Tarumã.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_21",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Jardim Tarumã? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 22! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Jardim Tarumã"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Jardim Tarumã com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000023",
    nome: "Cliente Homologado 23",
    cpf: "***.000.000-**",
    scoreMaturidade: 84,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2668"],
      bairrosDesejados: ["Jardim Buritis II"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1010000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_22_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Jardim Buritis II com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Jardim Buritis II pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_22",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Jardim Buritis II pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 23! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000024",
    nome: "Cliente Homologado 24",
    cpf: "***.000.000-**",
    scoreMaturidade: 69,
    temperatura: "morno",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2665"],
      bairrosDesejados: ["Centro"],
      faixaOrcamento: {
        aluguelMax: 4250,
        rendaDeclaradaOuEstimada: 14875.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "pre_aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_23_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_23",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Centro com 3 quartos até R$ 4250.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 24! Temos excelentes opções no Centro e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Centro", "R$ 4250", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Centro.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000025",
    nome: "Cliente Homologado 25",
    cpf: "***.000.000-**",
    scoreMaturidade: 91,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2659"],
      bairrosDesejados: ["Jardim Europa"],
      faixaOrcamento: {
        aluguelMax: 4850,
        rendaDeclaradaOuEstimada: 16975.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_24_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_24",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Europa com 3 quartos até R$ 4850.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 25! Temos excelentes opções no Jardim Europa e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Europa", "R$ 4850", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Jardim Europa.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000026",
    nome: "Cliente Homologado 26",
    cpf: "***.000.000-**",
    scoreMaturidade: 96,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CA2660"],
      bairrosDesejados: ["Alto da Boa Vista"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 7450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_25_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Alto da Boa Vista (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Alto da Boa Vista.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_25",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Alto da Boa Vista? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 26! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Alto da Boa Vista"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Alto da Boa Vista com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000027",
    nome: "Cliente Homologado 27",
    cpf: "***.000.000-**",
    scoreMaturidade: 100,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2658"],
      bairrosDesejados: ["Vila Alta"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1130000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_26_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Vila Alta com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Vila Alta pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_26",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Vila Alta pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 27! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000028",
    nome: "Cliente Homologado 28",
    cpf: "***.000.000-**",
    scoreMaturidade: 90,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2655"],
      bairrosDesejados: ["Parque do Bosque"],
      faixaOrcamento: {
        aluguelMax: 3650,
        rendaDeclaradaOuEstimada: 12775.0,
      },
      garantiaLocaticia: "caucao_3meses",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_27_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "caucao_3meses_interesse",
        fato: "Cliente solicitou detalhes da caução de 3 meses em conta garantia vinculada restituível com rendimentos (Lei 8.245/91).",
        evidenciaPergunta: "Como funciona a caução de 3 meses?",
        grauCerteza: 0.95,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_27",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Parque do Bosque com 3 quartos até R$ 3650.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 28! Temos excelentes opções no Parque do Bosque e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Parque do Bosque", "R$ 3650", "caucao_3meses"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Preparação de Minuta de Locação com Cláusula de Caução Vinculada",
      descricao: "Gerar minuta de contrato com dados da conta garantia de poupança vinculada em Tangará da Serra.",
      motivo: "Cliente optou pela modalidade de caução em dinheiro prevista na lei.",
      prioridade: "media",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000029",
    nome: "Cliente Homologado 29",
    cpf: "***.000.000-**",
    scoreMaturidade: 74,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "compra",
      imoveisCitados: ["CS1042"],
      bairrosDesejados: ["Jardim Tarumã"],
      faixaOrcamento: {
        compraMax: 670000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa Pronta ou Terreno Residencial",
    },
    fatosAprendidos: [
      {
        id: "fato_real_28_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "intencao",
        chave: "compra_imovel",
        fato: "Busca imóvel pronto ou lote no Jardim Tarumã com financiamento Caixa SBPE e uso do FGTS na entrada.",
        evidenciaPergunta: "Quais casas ou lotes vocês têm à venda no Jardim Tarumã?",
        grauCerteza: 0.96,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_28",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês têm casas prontas para financiamento Caixa no Jardim Tarumã?",
        respostaGuimaraes:
          "Excelente, Cliente Homologado 29! Temos casas com 3 quartos prontas para morar no Jardim Tarumã e correspondente Caixa próprio...",
        intencaoDetectada: "compra",
        fatosExtraidos: ["Jardim Tarumã", "Financiamento Caixa"],
        impactoScore: 20,
      },
    ],
    proximaMelhorAcao: {
      acao: "Simulação Habitacional Caixa & Agendamento de Visita no Local",
      descricao: "Montar espelho de financiamento Caixa com parcelas SAC e agendar visita presencial no Jardim Tarumã.",
      motivo: "Interesse firme em compra com financiamento bancário.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000030",
    nome: "Cliente Homologado 30",
    cpf: "***.000.000-**",
    scoreMaturidade: 92,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CS9010"],
      bairrosDesejados: ["Jardim Buritis II"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 8450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_29_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Jardim Buritis II (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Jardim Buritis II.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_29",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Jardim Buritis II? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 30! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Jardim Buritis II"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Jardim Buritis II com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000031",
    nome: "Cliente Homologado 31",
    cpf: "***.000.000-**",
    scoreMaturidade: 86,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["AP2670"],
      bairrosDesejados: ["Centro"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1250000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_30_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Centro com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Centro pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_30",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Centro pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 31! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000032",
    nome: "Cliente Homologado 32",
    cpf: "***.000.000-**",
    scoreMaturidade: 71,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["TE2669"],
      bairrosDesejados: ["Jardim Europa"],
      faixaOrcamento: {
        aluguelMax: 3050,
        rendaDeclaradaOuEstimada: 10675.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_31_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_31",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Europa com 3 quartos até R$ 3050.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 32! Temos excelentes opções no Jardim Europa e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Europa", "R$ 3050", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Jardim Europa.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000033",
    nome: "Cliente Homologado 33",
    cpf: "***.000.000-**",
    scoreMaturidade: 93,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2668"],
      bairrosDesejados: ["Alto da Boa Vista"],
      faixaOrcamento: {
        aluguelMax: 3650,
        rendaDeclaradaOuEstimada: 12775.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_32_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_32",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Alto da Boa Vista com 3 quartos até R$ 3650.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 33! Temos excelentes opções no Alto da Boa Vista e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Alto da Boa Vista", "R$ 3650", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Alto da Boa Vista.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000034",
    nome: "Cliente Homologado 34",
    cpf: "***.000.000-**",
    scoreMaturidade: 98,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CA2665"],
      bairrosDesejados: ["Vila Alta"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 9450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_33_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Vila Alta (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Vila Alta.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_33",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Vila Alta? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 34! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Vila Alta"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Vila Alta com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000035",
    nome: "Cliente Homologado 35",
    cpf: "***.000.000-**",
    scoreMaturidade: 100,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2659"],
      bairrosDesejados: ["Parque do Bosque"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1370000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_34_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Parque do Bosque com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Parque do Bosque pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_34",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Parque do Bosque pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 35! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000036",
    nome: "Cliente Homologado 36",
    cpf: "***.000.000-**",
    scoreMaturidade: 78,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2660"],
      bairrosDesejados: ["Jardim Tarumã"],
      faixaOrcamento: {
        aluguelMax: 2450,
        rendaDeclaradaOuEstimada: 8575.0,
      },
      garantiaLocaticia: "caucao_3meses",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_35_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "caucao_3meses_interesse",
        fato: "Cliente solicitou detalhes da caução de 3 meses em conta garantia vinculada restituível com rendimentos (Lei 8.245/91).",
        evidenciaPergunta: "Como funciona a caução de 3 meses?",
        grauCerteza: 0.95,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_35",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Tarumã com 3 quartos até R$ 2450.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 36! Temos excelentes opções no Jardim Tarumã e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Tarumã", "R$ 2450", "caucao_3meses"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Preparação de Minuta de Locação com Cláusula de Caução Vinculada",
      descricao: "Gerar minuta de contrato com dados da conta garantia de poupança vinculada em Tangará da Serra.",
      motivo: "Cliente optou pela modalidade de caução em dinheiro prevista na lei.",
      prioridade: "media",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000037",
    nome: "Cliente Homologado 37",
    cpf: "***.000.000-**",
    scoreMaturidade: 76,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "compra",
      imoveisCitados: ["CA2658"],
      bairrosDesejados: ["Jardim Buritis II"],
      faixaOrcamento: {
        compraMax: 350000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa Pronta ou Terreno Residencial",
    },
    fatosAprendidos: [
      {
        id: "fato_real_36_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "intencao",
        chave: "compra_imovel",
        fato: "Busca imóvel pronto ou lote no Jardim Buritis II com financiamento Caixa SBPE e uso do FGTS na entrada.",
        evidenciaPergunta: "Quais casas ou lotes vocês têm à venda no Jardim Buritis II?",
        grauCerteza: 0.96,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_36",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês têm casas prontas para financiamento Caixa no Jardim Buritis II?",
        respostaGuimaraes:
          "Excelente, Cliente Homologado 37! Temos casas com 3 quartos prontas para morar no Jardim Buritis II e correspondente Caixa próprio...",
        intencaoDetectada: "compra",
        fatosExtraidos: ["Jardim Buritis II", "Financiamento Caixa"],
        impactoScore: 20,
      },
    ],
    proximaMelhorAcao: {
      acao: "Simulação Habitacional Caixa & Agendamento de Visita no Local",
      descricao:
        "Montar espelho de financiamento Caixa com parcelas SAC e agendar visita presencial no Jardim Buritis II.",
      motivo: "Interesse firme em compra com financiamento bancário.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000038",
    nome: "Cliente Homologado 38",
    cpf: "***.000.000-**",
    scoreMaturidade: 94,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CA2655"],
      bairrosDesejados: ["Centro"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 10450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_37_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Centro (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Centro.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_37",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Centro? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 38! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Centro"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Centro com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000039",
    nome: "Cliente Homologado 39",
    cpf: "***.000.000-**",
    scoreMaturidade: 88,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CS1042"],
      bairrosDesejados: ["Jardim Europa"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1490000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_38_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Jardim Europa com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Jardim Europa pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_38",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Jardim Europa pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 39! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000040",
    nome: "Cliente Homologado 40",
    cpf: "***.000.000-**",
    scoreMaturidade: 73,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CS9010"],
      bairrosDesejados: ["Alto da Boa Vista"],
      faixaOrcamento: {
        aluguelMax: 4850,
        rendaDeclaradaOuEstimada: 16975.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_39_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_39",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Alto da Boa Vista com 3 quartos até R$ 4850.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 40! Temos excelentes opções no Alto da Boa Vista e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Alto da Boa Vista", "R$ 4850", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Alto da Boa Vista.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000041",
    nome: "Cliente Homologado 41",
    cpf: "***.000.000-**",
    scoreMaturidade: 95,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["AP2670"],
      bairrosDesejados: ["Vila Alta"],
      faixaOrcamento: {
        aluguelMax: 2450,
        rendaDeclaradaOuEstimada: 8575.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_40_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_40",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Vila Alta com 3 quartos até R$ 2450.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 41! Temos excelentes opções no Vila Alta e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Vila Alta", "R$ 2450", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Vila Alta.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000042",
    nome: "Cliente Homologado 42",
    cpf: "***.000.000-**",
    scoreMaturidade: 100,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["TE2669"],
      bairrosDesejados: ["Parque do Bosque"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 11450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_41_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Parque do Bosque (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Parque do Bosque.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_41",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Parque do Bosque? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 42! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Parque do Bosque"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Parque do Bosque com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000043",
    nome: "Cliente Homologado 43",
    cpf: "***.000.000-**",
    scoreMaturidade: 92,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2668"],
      bairrosDesejados: ["Jardim Tarumã"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1610000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_42_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Jardim Tarumã com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Jardim Tarumã pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_42",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Jardim Tarumã pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 43! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000044",
    nome: "Cliente Homologado 44",
    cpf: "***.000.000-**",
    scoreMaturidade: 80,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2665"],
      bairrosDesejados: ["Jardim Buritis II"],
      faixaOrcamento: {
        aluguelMax: 4250,
        rendaDeclaradaOuEstimada: 14875.0,
      },
      garantiaLocaticia: "caucao_3meses",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_43_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "caucao_3meses_interesse",
        fato: "Cliente solicitou detalhes da caução de 3 meses em conta garantia vinculada restituível com rendimentos (Lei 8.245/91).",
        evidenciaPergunta: "Como funciona a caução de 3 meses?",
        grauCerteza: 0.95,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_43",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Jardim Buritis II com 3 quartos até R$ 4250.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 44! Temos excelentes opções no Jardim Buritis II e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Jardim Buritis II", "R$ 4250", "caucao_3meses"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Preparação de Minuta de Locação com Cláusula de Caução Vinculada",
      descricao: "Gerar minuta de contrato com dados da conta garantia de poupança vinculada em Tangará da Serra.",
      motivo: "Cliente optou pela modalidade de caução em dinheiro prevista na lei.",
      prioridade: "media",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000045",
    nome: "Cliente Homologado 45",
    cpf: "***.000.000-**",
    scoreMaturidade: 78,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "compra",
      imoveisCitados: ["CA2659"],
      bairrosDesejados: ["Centro"],
      faixaOrcamento: {
        compraMax: 510000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa Pronta ou Terreno Residencial",
    },
    fatosAprendidos: [
      {
        id: "fato_real_44_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "intencao",
        chave: "compra_imovel",
        fato: "Busca imóvel pronto ou lote no Centro com financiamento Caixa SBPE e uso do FGTS na entrada.",
        evidenciaPergunta: "Quais casas ou lotes vocês têm à venda no Centro?",
        grauCerteza: 0.96,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_44",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês têm casas prontas para financiamento Caixa no Centro?",
        respostaGuimaraes:
          "Excelente, Cliente Homologado 45! Temos casas com 3 quartos prontas para morar no Centro e correspondente Caixa próprio...",
        intencaoDetectada: "compra",
        fatosExtraidos: ["Centro", "Financiamento Caixa"],
        impactoScore: 20,
      },
    ],
    proximaMelhorAcao: {
      acao: "Simulação Habitacional Caixa & Agendamento de Visita no Local",
      descricao: "Montar espelho de financiamento Caixa com parcelas SAC e agendar visita presencial no Centro.",
      motivo: "Interesse firme em compra com financiamento bancário.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000046",
    nome: "Cliente Homologado 46",
    cpf: "***.000.000-**",
    scoreMaturidade: 96,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "resolve_servicos",
      imoveisCitados: ["CA2660"],
      bairrosDesejados: ["Jardim Europa"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 12450,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
    },
    fatosAprendidos: [
      {
        id: "fato_real_45_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "resolve_servicos",
        chave: "demanda_tecnica",
        fato: "Demanda de manutenção predial no Jardim Europa (elétrica padrão Energisa e climatização com garantia de 90 dias).",
        evidenciaPergunta: "Preciso de técnico credenciado Resolve Serviços para atendimento no Jardim Europa.",
        grauCerteza: 0.98,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_45",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Vocês atendem emergência de elétrica e ar-condicionado no Jardim Europa? Tem garantia?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 46! A equipe Resolve Serviços tem técnicos credenciados de prontidão em Tangará com garantia formal de 90 dias...",
        intencaoDetectada: "resolve_servicos",
        fatosExtraidos: ["Resolve Serviços", "Garantia 90 dias", "Jardim Europa"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Agendamento de Visita Técnica Resolve Serviços em Tangará",
      descricao:
        "Despachar técnico credenciado para vistoria técnica no Jardim Europa com orçamento sem compromisso e garantia formal de 90 dias.",
      motivo: "Demanda prioritária de manutenção predial com alta intenção de contratação.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000047",
    nome: "Cliente Homologado 47",
    cpf: "***.000.000-**",
    scoreMaturidade: 90,
    temperatura: "super_quente",
    perfil: {
      tipoInteresse: "construcao",
      imoveisCitados: ["CA2658"],
      bairrosDesejados: ["Alto da Boa Vista"],
      faixaOrcamento: {
        orcamentoServicoOuObra: 1730000,
      },
      garantiaLocaticia: "indefinido",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "aprovado",
      tipologiaDesejada: "Construção Financiada Caixa SBPE",
    },
    fatosAprendidos: [
      {
        id: "fato_real_46_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "construcao_obras",
        chave: "projeto_obra_caixa",
        fato: "Interesse em projeto arquitetônico e construção civil financiada Caixa no Alto da Boa Vista com garantia estrutural de 5 anos.",
        evidenciaPergunta: "Quero construir minha casa no Alto da Boa Vista pela Caixa, quanto fica o m²?",
        grauCerteza: 0.97,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_46",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "portal",
        perguntaCliente:
          "Tenho interesse em construir no Alto da Boa Vista pela Construtora Guimarães. A Caixa financia o terreno junto?",
        respostaGuimaraes:
          "Olá, Cliente Homologado 47! Sim, pela Construtora Guimarães unificamos o terreno e a obra em até 420 meses pela Caixa...",
        intencaoDetectada: "construcao",
        fatosExtraidos: ["Construtora Guimarães", "Financiamento Caixa", "Garantia 5 anos"],
        impactoScore: 30,
      },
    ],
    proximaMelhorAcao: {
      acao: "Apresentação de Projetos Arquitetônicos & Simulação Caixa SBPE",
      descricao:
        "Apresentar projetos 3D e memorial descritivo da Construtora Guimarães com financiamento unificado lote + obra em até 420 meses.",
      motivo: "Cliente qualificado para lote e construção com crédito Caixa aprovado.",
      prioridade: "alta",
      canalSugerido: "visita_presencial",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
  {
    telefone: "+5565990000048",
    nome: "Cliente Homologado 48",
    cpf: "***.000.000-**",
    scoreMaturidade: 75,
    temperatura: "quente",
    perfil: {
      tipoInteresse: "locacao",
      imoveisCitados: ["CA2655"],
      bairrosDesejados: ["Vila Alta"],
      faixaOrcamento: {
        aluguelMax: 3650,
        rendaDeclaradaOuEstimada: 12775.0,
      },
      garantiaLocaticia: "seguro_fianca",
      documentosRecebidos: ["rg_cnh"],
      documentosPendentes: [],
      statusAnaliseCredito: "em_analise",
      tipologiaDesejada: "Casa ou Apartamento Residencial",
      dormitoriosMinimos: 3,
    },
    fatosAprendidos: [
      {
        id: "fato_real_47_1",
        dataHora: "2026-11-16T23:55:00.000Z",
        categoria: "garantia_locaticia",
        chave: "seguro_fianca_preferido",
        fato: "Cliente optou por Seguro Fiança Locatícia Too/Porto Seguro (8% a 10%/mês no boleto) para não imobilizar caução de 3 meses.",
        evidenciaPergunta: "Prefiro pagar o seguro fiança parcelado no aluguel.",
        grauCerteza: 0.99,
      },
    ],
    linhaDoTempo: [
      {
        id: "evt_real_47",
        dataHora: "2026-11-16T23:55:00.000Z",
        origem: "whatsapp",
        perguntaCliente: "Gostaria de opções para alugar no Vila Alta com 3 quartos até R$ 3650.",
        respostaGuimaraes:
          "Perfeito, Cliente Homologado 48! Temos excelentes opções no Vila Alta e aprovamos sua locação com Seguro Fiança em 15 minutos...",
        intencaoDetectada: "locacao",
        fatosExtraidos: ["Vila Alta", "R$ 3650", "seguro_fianca"],
        impactoScore: 25,
      },
    ],
    proximaMelhorAcao: {
      acao: "Emissão de Proposta de Seguro Fiança e Coleta de Documentos",
      descricao:
        "Enviar simulação formal da apólice Too/Porto Seguros e agendar visita presencial ao imóvel no Vila Alta.",
      motivo: "Cliente super-quente com adesão confirmada ao Seguro Fiança.",
      prioridade: "alta",
      canalSugerido: "whatsapp",
    },
    criadoEm: "2026-11-16T23:55:00.000Z",
    atualizadoEm: "2026-11-16T23:55:00.000Z",
  },
];
