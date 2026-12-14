/**
 * Rede de Fabricantes e Fornecedores Nacionais Homologados da Construção Civil
 * Cobertura de grandes indústrias, normas técnicas ABNT, condições comerciais B2B para construtoras.
 * Guimarães Construtora & Engenharia
 */

export interface FornecedorNacional {
  id: string;
  nomeFabricante: string;
  segmento: string;
  sedeFabril: string;
  marcasComerciais: string[];
  linhasPrincipais: string[];
  normasAbntCertificadas: string[];
  regioesAtendidas: ("Norte" | "Nordeste" | "Centro-Oeste" | "Sudeste" | "Sul")[];
  modalidadeLogisticaPadrao: "FOB_FABRICA" | "CIF_CANTEIRO" | "MISTA";
  pedidoMinimoCargaFechada: string;
  prazoMedioEntregaDias: {
    sudeste: number;
    sul: number;
    centroOeste: number;
    nordeste: number;
    norte: number;
  };
  condicoesPagamentoTipicas: string[];
  contatoGrandesContas: {
    departamento: string;
    email: string;
    telefone: string;
    portalB2bUrl?: string;
  };
}

export const FABRICANTES_NACIONAIS_HOMOLOGADOS: FornecedorNacional[] = [
  // 1. SIDERURGIA & AÇO
  {
    id: "FAB-ACO-001",
    nomeFabricante: "Gerdau Aços Longos S.A.",
    segmento: "Aço Estrutural, Armaduras Prontas e Protensão",
    sedeFabril: "São Paulo / SP & Ouro Branco / MG",
    marcasComerciais: ["Gerdau GG 50", "Gerdau CA-60", "Gerdau Armada", "Cordoalhas Gerdau"],
    linhasPrincipais: [
      "Vergalhões CA-50 soldados e dobrados",
      "Fios de aço CA-60",
      "Telas soldadas nervuradas para lajes e pisos",
      "Treliças eletrosoldadas",
      "Cordoalhas engraxadas para protensão pós-tensionada",
    ],
    normasAbntCertificadas: ["ABNT NBR 7480:2022", "ABNT NBR 7481:2020", "ABNT NBR 7483:2021"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "Carreta 27 a 32 toneladas (Corte & Dobra: 15 ton)",
    prazoMedioEntregaDias: {
      sudeste: 5,
      sul: 7,
      centroOeste: 8,
      nordeste: 10,
      norte: 15,
    },
    condicoesPagamentoTipicas: ["Boleto 30/60/90 dias", "Carta de Crédito", "Financiamento BNDES Finame"],
    contatoGrandesContas: {
      departamento: "Diretoria de Atendimento a Grandes Construtoras e Infraestrutura",
      email: "grandesobras@gerdau.com.br",
      telefone: "0800 011 7038",
      portalB2bUrl: "https://www.gerdau.com.br/pt-br/atendimento/b2b",
    },
  },
  {
    id: "FAB-ACO-002",
    nomeFabricante: "ArcelorMittal Brasil",
    segmento: "Aço para Construção Civil e Perfis Laminados",
    sedeFabril: "Belo Horizonte / MG & Tubarão / ES",
    marcasComerciais: ["ArcelorMittal CA-50", "ArcelorMittal 50 S Soldável", "Perfis Estruturais W"],
    linhasPrincipais: [
      "Barras de aço CA-50 de alta ductilidade",
      "Perfis estruturais soldados e laminados tipo I e H (W)",
      "Armaduras industriais prontas para pilares e vigas",
    ],
    normasAbntCertificadas: ["ABNT NBR 7480", "ABNT NBR 15980"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "25 toneladas",
    prazoMedioEntregaDias: {
      sudeste: 5,
      sul: 8,
      centroOeste: 9,
      nordeste: 11,
      norte: 16,
    },
    condicoesPagamentoTipicas: ["Boleto 30/60 dias", "LC Garantida"],
    contatoGrandesContas: {
      departamento: "Vendas Corporativas Brasil Engenharia",
      email: "vendas.construcao@arcelormittal.com.br",
      telefone: "0800 015 1221",
    },
  },

  // 2. CIMENTOS & CONCRETO
  {
    id: "FAB-CIM-001",
    nomeFabricante: "Votorantim Cimentos S.A.",
    segmento: "Cimentos, Concreto Usinado, Agregados e Argamassas",
    sedeFabril: "São Paulo / SP & Fábricas em Nobres/MT, Itaú de Minas/MG, Rio Branco do Sul/PR",
    marcasComerciais: ["Votoran", "Itaú", "Tocantins", "Engemix (Concreto Usinado)", "Votomassa"],
    linhasPrincipais: [
      "Cimento CP-II-Z-32 e CP-II-F-32 ensacado (50kg) e granel",
      "Cimento CP-IV-32 Pozolânico (resistente a sulfatos e ambientes agressivos)",
      "Cimento CP-V ARI (Alta Resistência Inicial para protensão e pré-moldados)",
      "Concreto Usinado Bombeável de alta resistência fck 30 a 60 MPa (Engemix)",
      "Argamassas colantes AC-I, AC-II, AC-III e Piso Sobre Piso",
    ],
    normasAbntCertificadas: ["ABNT NBR 16697:2018", "ABNT NBR 7212", "ABNT NBR 14081"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "Cimento: Carreta 560 sacos (28 ton) | Concreto: Balão 8 m³",
    prazoMedioEntregaDias: {
      sudeste: 3,
      sul: 4,
      centroOeste: 3, // Planta em Nobres/MT entrega em 24-48h em Cuiabá e Tangará da Serra
      nordeste: 6,
      norte: 8,
    },
    condicoesPagamentoTipicas: ["Boleto Faturado 28/42 dias", "Desconto à Vista Pontual"],
    contatoGrandesContas: {
      departamento: "Divisão de Contratos Construtoras e Grandes Empreendimentos",
      email: "atendimento.obras@votorantim.com",
      telefone: "0800 701 9894",
    },
  },
  {
    id: "FAB-CIM-002",
    nomeFabricante: "InterCement Brasil S.A.",
    segmento: "Cimentos Ensacados e a Granel",
    sedeFabril: "São Paulo / SP & Fábricas em Goiás, MG e Nordeste",
    marcasComerciais: ["Cauê", "Gogó", "Cimpor"],
    linhasPrincipais: ["Cimento Portland CP II e CP V ARI", "Cimento estrutural para obras verticais"],
    normasAbntCertificadas: ["ABNT NBR 16697:2018"],
    regioesAtendidas: ["Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "28 toneladas (560 sacos)",
    prazoMedioEntregaDias: { sudeste: 4, sul: 6, centroOeste: 5, nordeste: 5, norte: 12 },
    condicoesPagamentoTipicas: ["Boleto 30/60 dias"],
    contatoGrandesContas: {
      departamento: "Vendas Industriais e Grandes Clientes",
      email: "grandescontas@intercement.com",
      telefone: "0800 707 2283",
    },
  },

  // 3. TUBOS, CONEXÕES & HIDRÁULICA
  {
    id: "FAB-HID-001",
    nomeFabricante: "Grupo Tigre",
    segmento: "Sistemas Hidrossanitários, Drenagem, Elétrica e Soluções Prediais",
    sedeFabril: "Joinville / SC & Plantas em Rio Claro/SP, Camaçari/BA, Marechal Deodoro/AL",
    marcasComerciais: ["Tigre Água Fria", "Tigre Termofusão PPR", "Tigre Esgoto Série Reforçada", "TigreFire (CPVC)"],
    linhasPrincipais: [
      "Tubos e conexões de PVC soldável marrom e roscável para água fria",
      "Sistemas de água quente em PPR Termofusão (PN 20 e PN 25)",
      "Sistemas em CPVC FlowGuard e TigreFire para combate a incêndio",
      "Tubos de esgoto série normal e série reforçada para edifícios verticais",
      "Caixas d'água de polietileno antibacteriano e caixas de gordura",
    ],
    normasAbntCertificadas: [
      "ABNT NBR 5648",
      "ABNT NBR 5626",
      "ABNT NBR 15884",
      "ABNT NBR 5688",
      "ABNT NBR 10844",
      "ABNT NBR 15647",
    ],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "R$ 35.000,00 faturado direto de fábrica",
    prazoMedioEntregaDias: {
      sudeste: 5,
      sul: 4,
      centroOeste: 7,
      nordeste: 8,
      norte: 14,
    },
    condicoesPagamentoTipicas: ["Boleto 30/60/90 dias", "Crédito Rotativo Construtora"],
    contatoGrandesContas: {
      departamento: "Tigre Grandes Obras e Especificação Técnica",
      email: "engenharia.obras@tigre.com",
      telefone: "0800 707 4700",
    },
  },
  {
    id: "FAB-HID-002",
    nomeFabricante: "Amanco Wavin",
    segmento: "Tubulações Plásticas, Infraestrutura e Aquecimento Predial",
    sedeFabril: "Sumaré / SP & Joinville / SC & Ribeirão das Neves / MG",
    marcasComerciais: ["Amanco Wavin", "Amanco Super CPVC", "Amanco Silentium (Esgoto Silencioso)"],
    linhasPrincipais: [
      "Tubulação Silentium com absorção acústica para shafts prediais verticais",
      "Tubos PPR termofusão e conexões de transição em latão",
      "Tubos corrugados PEAD para drenagem profunda e infraestrutura urbana",
    ],
    normasAbntCertificadas: ["ABNT NBR 5648", "ABNT NBR 5688", "ABNT NBR 15575-3 (Acústica)"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "R$ 30.000,00",
    prazoMedioEntregaDias: { sudeste: 5, sul: 5, centroOeste: 7, nordeste: 9, norte: 15 },
    condicoesPagamentoTipicas: ["Boleto 30/60 dias"],
    contatoGrandesContas: {
      departamento: "Vendas Corporativas Engenharia Predial",
      email: "vendas.predial@wavin.com",
      telefone: "0800 701 8770",
    },
  },

  // 4. LOUÇAS & METAIS SANITÁRIOS
  {
    id: "FAB-SAN-001",
    nomeFabricante: "Dexco S.A. (Divisão Deca & Hydra)",
    segmento: "Louças Sanitárias de Luxo, Metais de Banheiro/Cozinha e Válvulas",
    sedeFabril: "São Paulo / SP & Fábricas em Jundiaí/SP, Queimados/RJ, João Pessoa/PB",
    marcasComerciais: ["Deca", "Hydra", "Ceusa", "Portinari"],
    linhasPrincipais: [
      "Bacias sanitárias com caixa acoplada Duo 3/6L com tecnologia rimless",
      "Cubas de sobrepor, embutir e semi-encaixe em cerâmica nobre esmaltada",
      "Misturadores monocomando e torneiras com arejador econômico",
      "Chuveiros pressurizados e duchas higiênicas em latão cromado e preto fosco",
      "Válvulas de descarga Hydra Plus e Hydra Eco",
    ],
    normasAbntCertificadas: ["ABNT NBR 16727:2019", "ABNT NBR 10281:2015", "ABNT NBR 15097"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "R$ 40.000,00 ou pallet fechado por modelo",
    prazoMedioEntregaDias: {
      sudeste: 6,
      sul: 7,
      centroOeste: 9,
      nordeste: 8,
      norte: 16,
    },
    condicoesPagamentoTipicas: ["Boleto 30/60/90 dias"],
    contatoGrandesContas: {
      departamento: "Gerência Nacional de Construtoras Deca",
      email: "construtoras.deca@dex.co",
      telefone: "0800 011 7073",
    },
  },
  {
    id: "FAB-SAN-002",
    nomeFabricante: "Docol Metais Sanitários",
    segmento: "Metais Sanitários com Garantia Toda Vida e Tecnologias Antibactéria",
    sedeFabril: "Joinville / SC",
    marcasComerciais: ["Docol", "DocolChroma", "DocolVitalis", "DocolSense"],
    linhasPrincipais: [
      "Linha de torneiras e misturadores com acabamento DocolChroma (Graphite, Cobre, Ouro)",
      "Torneiras sensorizadas e acionamento por toque para áreas comuns de prédios",
      "Bacias sanitárias monobloco de alto padrão",
    ],
    normasAbntCertificadas: ["ABNT NBR 10281", "ABNT NBR 15206"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "R$ 25.000,00",
    prazoMedioEntregaDias: { sudeste: 5, sul: 4, centroOeste: 7, nordeste: 9, norte: 14 },
    condicoesPagamentoTipicas: ["Boleto 30/60 dias"],
    contatoGrandesContas: {
      departamento: "Atendimento a Projetos e Construtoras",
      email: "obras@docol.com.br",
      telefone: "0800 474 900",
    },
  },

  // 5. PORCELANATOS & REVESTIMENTOS CERÂMICOS
  {
    id: "FAB-REV-001",
    nomeFabricante: "Portobello Grupo",
    segmento: "Porcelanatos Técnicos, Esmaltados, Lastras e Revestimentos Nobres",
    sedeFabril: "Tijucas / SC & Marechal Deodoro / AL",
    marcasComerciais: ["Portobello", "Portobello Shop", "Pointer"],
    linhasPrincipais: [
      "Lastras em porcelanato 120x240 cm e 160x320 cm para fachadas e pisos nobres",
      "Porcelanatos retificados 90x90 cm, 120x120 cm polidos e acetinados",
      "Revestimentos técnicos de alta resistência química e abrasão para garagens",
      "Revestimentos de piscinas com resistência ao cloro e proteção UV",
    ],
    normasAbntCertificadas: ["ABNT NBR 15463:2013", "ABNT NBR 13818"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "Carreta fechada (aprox. 1.800 a 2.200 m²)",
    prazoMedioEntregaDias: {
      sudeste: 6,
      sul: 4,
      centroOeste: 8,
      nordeste: 6,
      norte: 15,
    },
    condicoesPagamentoTipicas: ["Boleto 30/60/90 dias faturado"],
    contatoGrandesContas: {
      departamento: "Canal Engenharia e Grandes Projetos Portobello",
      email: "engenharia@portobello.com.br",
      telefone: "0800 648 2002",
    },
  },
  {
    id: "FAB-REV-002",
    nomeFabricante: "Eliane Revestimentos Cerâmicos (Grupo Mohawk)",
    segmento: "Porcelanatos, Cerâmicas e Fachadas Ventiladas",
    sedeFabril: "Cocal do Sul / SC & Camaçari / BA",
    marcasComerciais: ["Eliane", "Decortiles"],
    linhasPrincipais: [
      "Porcelanatos esmaltados acetinados 80x80 cm e 100x100 cm",
      "Sistemas de fachada ventilada com fixação mecânica e alta eficiência térmica",
      "Pisos de altíssimo tráfego para halls e áreas sociais de edifícios",
    ],
    normasAbntCertificadas: ["ABNT NBR 15463", "ABNT NBR 15575-3"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "2.000 m² (Lotação)",
    prazoMedioEntregaDias: { sudeste: 6, sul: 4, centroOeste: 8, nordeste: 6, norte: 15 },
    condicoesPagamentoTipicas: ["Boleto 30/60 dias"],
    contatoGrandesContas: {
      departamento: "Divisão de Contratos e Construtoras",
      email: "obras@eliane.com",
      telefone: "0800 701 4100",
    },
  },

  // 6. TINTAS, VERNIZES & IMPERMEABILIZAÇÃO
  {
    id: "FAB-TIN-001",
    nomeFabricante: "BASF S.A. (Divisão Suvinil)",
    segmento: "Tintas Imobiliárias Premium, Texturas Hidrorrepelentes e Vernizes",
    sedeFabril: "São Bernardo do Campo / SP & Jaboatão dos Guararapes / PE",
    marcasComerciais: ["Suvinil", "Suvinil Toque de Seda", "Suvinil Fachadas Protegidas", "Suvinil Rende Muito"],
    linhasPrincipais: [
      "Tinta látex acrílica premium acabamento fosco, acetinado e semibrilho",
      "Tinta elastomérica para fachadas com proteção contra fissuras e raios UV",
      "Massa acrílica e massa corrida PVA para preparação de alvenarias e drywall",
      "Texturas rústicas e grafiato com hidro-repelência ativa",
      "Esmaltes sintéticos base água e base solvente para portas e esquadrias",
    ],
    normasAbntCertificadas: ["ABNT NBR 11702:2021", "ABNT NBR 15079", "ABNT NBR 13245"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "R$ 20.000,00 ou carga fracionada programada",
    prazoMedioEntregaDias: {
      sudeste: 4,
      sul: 6,
      centroOeste: 6,
      nordeste: 5,
      norte: 12,
    },
    condicoesPagamentoTipicas: ["Boleto 28/56 dias faturado"],
    contatoGrandesContas: {
      departamento: "Suvinil Construtoras & Soluções para Grandes Obras",
      email: "construtoras.suvinil@basf.com",
      telefone: "0800 011 7588",
    },
  },
  {
    id: "FAB-IMP-001",
    nomeFabricante: "Viapol Ltda. (Euclid Chemical)",
    segmento: "Impermeabilizantes, Mantas Asfálticas e Químicos para Construção",
    sedeFabril: "Caçapava / SP & Candeias / BA",
    marcasComerciais: ["Viapol", "Premium Viapol", "Viaflex", "Viabit", "Viaplus 1000/7000"],
    linhasPrincipais: [
      "Mantas asfálticas Tipo III e Tipo IV estruturadas com poliéster de 3 a 5 mm",
      "Membranas de poliuretano e poliuréia para lajes de cobertura e helipontos",
      "Argamassas poliméricas para reservatórios e subsolos com lençol freático",
      "Aditivos plastificantes e hidrófugos para concreto impermeável de fundações",
    ],
    normasAbntCertificadas: ["ABNT NBR 9952", "ABNT NBR 9575", "ABNT NBR 11905"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "R$ 25.000,00",
    prazoMedioEntregaDias: { sudeste: 4, sul: 6, centroOeste: 7, nordeste: 6, norte: 14 },
    condicoesPagamentoTipicas: ["Boleto 30/60 dias"],
    contatoGrandesContas: {
      departamento: "Departamento de Engenharia e Especificações Técnicas",
      email: "viapol@viapol.com.br",
      telefone: "0800 494 0777",
    },
  },

  // 7. ELÉTRICA, MOTORES & ENERGIA SOLAR
  {
    id: "FAB-ELE-001",
    nomeFabricante: "WEG S.A.",
    segmento: "Quadros de Distribuição, Disjuntores, Automação Predial e Inversores Solares",
    sedeFabril: "Jaraguá do Sul / SC & Fábricas em SP, RS e AM",
    marcasComerciais: ["WEG", "WEG Solar", "WEG Automação"],
    linhasPrincipais: [
      "Disjuntores em caixa moldada e mini-disjuntores termomagnéticos padrão DIN",
      "Interruptores diferenciais residuais (DR) e dispositivos de proteção contra surtos (DPS)",
      "Quadros gerais de baixa tensão (QGBT) e barramentos blindados",
      "Inversores solares trifásicos de 15 kW a 100 kW para edifícios e condomínios",
      "Grupos geradores a diesel e sistemas de no-break para elevadores e áreas de emergência",
    ],
    normasAbntCertificadas: ["ABNT NBR 5410:2004", "ABNT NBR IEC 60947", "ABNT NBR IEC 60898", "ABNT NBR 16690"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "R$ 30.000,00",
    prazoMedioEntregaDias: {
      sudeste: 5,
      sul: 3,
      centroOeste: 6,
      nordeste: 8,
      norte: 12,
    },
    condicoesPagamentoTipicas: ["Boleto 30/60/90 dias", "Financiamento Finame Solar"],
    contatoGrandesContas: {
      departamento: "Divisão de Infraestrutura e Prédios Verticais WEG",
      email: "predial@weg.net",
      telefone: "0800 701 0701",
    },
  },
  {
    id: "FAB-ELE-002",
    nomeFabricante: "Prysmian Group Brasil",
    segmento: "Cabos Elétricos de Cobre e Alumínio, Cabos Antichama e Telecomunicações",
    sedeFabril: "Sorocaba / SP & Santo André / SP & Poços de Caldas / MG",
    marcasComerciais: ["Prysmian", "Afumex", "Superastic BWF"],
    linhasPrincipais: [
      "Cabos de cobre flexíveis Afumex (livres de halogênios e não emitem fumaça tóxica)",
      "Cabos de potência de 1 kV até 35 kV para alimentação de transformadores e QGBT",
      "Cabos para sistemas de alarme de incêndio resistentes ao fogo",
    ],
    normasAbntCertificadas: ["ABNT NBR 13248", "ABNT NBR NM 247-3", "ABNT NBR 7288"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "Bobinas fechadas (1.000 m ou R$ 25.000,00)",
    prazoMedioEntregaDias: { sudeste: 4, sul: 5, centroOeste: 6, nordeste: 7, norte: 13 },
    condicoesPagamentoTipicas: ["Boleto 30/60 dias"],
    contatoGrandesContas: {
      departamento: "Vendas Construtoras e Infraestrutura Brasil",
      email: "cabos.obras@prysmiangroup.com",
      telefone: "0800 727 7976",
    },
  },

  // 8. CONSTRUÇÃO A SECO & DRYWALL
  {
    id: "FAB-DRY-001",
    nomeFabricante: "Saint-Gobain Placo do Brasil",
    segmento: "Sistemas Drywall, Placas de Gesso Acartonado e Perfis Metálicos",
    sedeFabril: "Mogi das Cruzes / SP & Petrolina / PE",
    marcasComerciais: ["Placo ST", "Placo RU (Verde)", "Placo RF (Rosa)", "Glasroc X (Fachadas)"],
    linhasPrincipais: [
      "Placas standard ST 12.5 mm e 15 mm para forros e paredes internas",
      "Placas RU resistentes à umidade para banheiros, cozinhas e áreas molhadas",
      "Placas RF resistentes ao fogo com tempo de resistência de 60 a 120 minutos",
      "Placas de alta dureza Habito e Glasroc X para fechamento de fachadas externas",
      "Perfis estruturais galvanizados com certificação ABNT (montantes, guias, canaletas)",
    ],
    normasAbntCertificadas: ["ABNT NBR 14715:2021", "ABNT NBR 15217", "ABNT NBR 15758"],
    regioesAtendidas: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"],
    modalidadeLogisticaPadrao: "CIF_CANTEIRO",
    pedidoMinimoCargaFechada: "Carreta 28 toneladas (aprox. 3.200 m² de placas)",
    prazoMedioEntregaDias: {
      sudeste: 4,
      sul: 6,
      centroOeste: 7,
      nordeste: 5,
      norte: 13,
    },
    condicoesPagamentoTipicas: ["Boleto 30/60/90 dias"],
    contatoGrandesContas: {
      departamento: "Atendimento Grandes Empreiteiras e Construtoras",
      email: "placo.obras@saint-gobain.com",
      telefone: "0800 019 2540",
    },
  },
];
