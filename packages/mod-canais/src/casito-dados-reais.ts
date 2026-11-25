/**
 * Dados Reais Homologados de Tangará da Serra/MT
 * Acervo Casa Nova Imóveis, Construtora & Resolve Serviços (CRECI-MT J 6949)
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
  respostaCasito: string;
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

export interface ProjetoConstrutoraCasaNova {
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

export const PROJETOS_CONSTRUTORA_CASA_NOVA: ProjetoConstrutoraCasaNova[] = [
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

export const PRONTUARIOS_REAIS_INICIAIS: ProntuarioCognitivoCliente[] = [];
