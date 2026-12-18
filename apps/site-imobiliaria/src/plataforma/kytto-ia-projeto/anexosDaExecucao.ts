const escopoAnexos = [
  [
    "EF-01",
    "ARQUITETURA",
    "Planta baixa cotada",
    "Cotas, níveis, paredes, vãos e quadro de áreas",
    "Base em escala e conferência das medidas e dos níveis",
  ],
  [
    "EF-02",
    "ARQUITETURA",
    "Planta de layout",
    "Ambientes, mobiliário, circulação e acessos",
    "Layout e medidas aprovados",
  ],
  [
    "EF-03",
    "ARQUITETURA",
    "Detalhes e ampliações",
    "Ampliações, encontros e elementos especiais aplicáveis",
    "Detalhes construtivos definidos e aplicabilidade de elementos como pérgolas",
  ],
  [
    "EF-04",
    "ARQUITETURA",
    "Planta de cobertura",
    "Limites, caimentos, níveis e drenagem de cobertura",
    "Geometria, níveis e sistema de cobertura definidos",
  ],
  [
    "EF-05",
    "ARQUITETURA",
    "Cortes e fachadas",
    "Cortes, elevações, alturas e materiais externos",
    "Altimetria, vistas e níveis confirmados",
  ],
  [
    "ARQ-102",
    "ARQUITETURA",
    "Caixilhos e esquadrias",
    "Quadro por código, dimensões, peitoril, material e quantidade",
    "Medidas dos vãos, tipo e acabamento das esquadrias",
  ],
  [
    "ARQ-103",
    "ESPECIFICACOES",
    "Ar-condicionado",
    "Posição de unidades, pontos, drenos e interferências",
    "Cargas térmicas, equipamentos e rotas compatibilizadas",
  ],
  [
    "ARQ-104",
    "ELETRICO",
    "Tomadas e pontos de força",
    "Pontos por ambiente, identificação, alturas e equipamentos",
    "Layout, requisitos dos equipamentos e pontos aprovados",
  ],
  [
    "ARQ-105",
    "ELETRICO",
    "Interruptores e comandos",
    "Locação, alturas e vínculo com grupos de iluminação",
    "Vínculo entre comandos e luminárias e alturas aprovadas",
  ],
  [
    "ARQ-108",
    "ACABAMENTOS",
    "Paginação de parede",
    "Vistas, alturas, modulação, juntas e arremates",
    "Medidas de parede e especificação dos revestimentos",
  ],
  [
    "LUM-01",
    "LUMINOTECNICO",
    "Planta de iluminação",
    "Locação, simbologia e grupos de acendimento",
    "Forro, layout e distribuição de luz aprovados",
  ],
  [
    "LUM-02",
    "LUMINOTECNICO",
    "Caderno de luminárias",
    "Ficha por código, características e aplicação",
    "Luminárias e características técnicas aprovadas",
  ],
  [
    "ELE-01",
    "ELETRICO",
    "Projeto elétrico",
    "Circuitos, quadro de cargas, diagrama e proteções",
    "Cargas, alimentação, dimensionamento e revisão do responsável técnico",
  ],
] as const;

export const anexosPreliminares = escopoAnexos.map(
  ([codigo, disciplina, titulo, escopo, dependencia]) =>
    [
      codigo,
      disciplina,
      titulo,
      [
        "Situação: prancha executiva pendente de projeto e conferência técnica.",
        `Conteúdo previsto: ${escopo}.`,
        `Dados a confirmar: ${dependencia}.`,
        "A fonte identificada no cabeçalho pertence a esta execução. Use-a para verificar as informações disponíveis antes do detalhamento.",
      ].join("\n\n"),
    ] as const,
);
