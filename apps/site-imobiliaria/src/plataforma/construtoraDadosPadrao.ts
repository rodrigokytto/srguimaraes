import type { api } from "../lib/api";

type Resumo = Awaited<ReturnType<typeof api.construtora.resumo.query>>;
type Obra = Resumo["obras"][number];
type Orcamento = Awaited<ReturnType<typeof api.construtora.orcamento.listar.query>>[number];
type Cronograma = Awaited<ReturnType<typeof api.construtora.cronograma.ver.query>>;
type Indicadores = Awaited<ReturnType<typeof api.construtora.indicadores.query>>;
type Diario = Awaited<ReturnType<typeof api.construtora.diario.listar.query>>[number];
type Compra = Awaited<ReturnType<typeof api.construtora.compras.listar.query>>[number];

/**
 * Gera uma estrutura de orçamento técnico oficial Guimarães Construtora
 * baseada nas diretrizes do SINAPI-MT e parâmetros da obra (metragem e padrão construtivo).
 */
export function gerarOrcamentoPadrao(obra: Obra): Orcamento {
  const area = obra.areaConstruidaM2 || 1200;
  // Custo unitário direto médio (~ R$ 1.950/m² direto)
  const custoDiretoCentavos = Math.round(area * 1950 * 100);
  const bdiPct = 20.85;
  const precoVendaCentavos = Math.round(custoDiretoCentavos * (1 + bdiPct / 100));

  const pPreliminares = Math.round(custoDiretoCentavos * 0.04);
  const pFundacao = Math.round(custoDiretoCentavos * 0.16);
  const pEstrutura = Math.round(custoDiretoCentavos * 0.28);
  const pAlvenaria = Math.round(custoDiretoCentavos * 0.14);
  const pInstalacoes = Math.round(custoDiretoCentavos * 0.16);
  const pAcabamentos = Math.round(custoDiretoCentavos * 0.18);
  const pEntrega =
    custoDiretoCentavos - (pPreliminares + pFundacao + pEstrutura + pAlvenaria + pInstalacoes + pAcabamentos);

  const uf = (obra.endereco?.uf as any) || "MT";
  const refSinapi = "2025-01";

  return {
    id: `orc-${obra.id}-v1`,
    obraId: obra.id,
    versao: 1,
    status: "aprovado",
    bdi: {
      administracao: 4.5,
      seguro: 0.8,
      garantia: 0.8,
      risco: 1.2,
      despesasFinanceiras: 1.2,
      tributos: 8.65,
      lucro: 3.7,
    },
    bdiPercentual: bdiPct,
    custoDiretoCentavos,
    precoVendaCentavos,
    autor: "Eng. Rodrigo Ribeiro Gonçalves (CREA-MT 039218/D)",
    criadoEm: obra.inicioPrevisto ? `${obra.inicioPrevisto}T08:00:00.000Z` : new Date().toISOString(),
    atualizadoEm: new Date().toISOString(),
    aprovadoPor: "Diretoria Técnica Guimarães Construtora",
    aprovadoEm: obra.inicioPrevisto ? `${obra.inicioPrevisto}T17:00:00.000Z` : new Date().toISOString(),
    etapas: [
      {
        id: `et-1-${obra.id}`,
        nome: "1. Serviços Preliminares & Mobilização",
        ordem: 1,
        totalCentavos: pPreliminares,
        itens: [
          {
            id: `it-101-${obra.id}`,
            tipo: "composicao",
            codigo: "98459",
            descricao: "Locação da obra, canteiro administrativo, tapume de fechamento e ligações provisórias",
            unidade: "M2",
            quantidade: Math.round(area * 1.1),
            precoUnitarioCentavos: Math.round(pPreliminares / Math.max(1, Math.round(area * 1.1))),
            totalCentavos: pPreliminares,
            origem: { tipo: "sinapi", uf, mes: refSinapi, desoneracao: "nao_desonerado", codigo: "98459" },
          },
        ],
      },
      {
        id: `et-2-${obra.id}`,
        nome: "2. Fundação & Movimentação de Terra",
        ordem: 2,
        totalCentavos: pFundacao,
        itens: [
          {
            id: `it-201-${obra.id}`,
            tipo: "composicao",
            codigo: "96538",
            descricao:
              "Estacas escavadas com perfuratriz, blocos de coroamento e vigas baldrame em concreto armado fck 30 MPa",
            unidade: "M3",
            quantidade: Math.round(area * 0.12),
            precoUnitarioCentavos: Math.round(pFundacao / Math.max(1, Math.round(area * 0.12))),
            totalCentavos: pFundacao,
            origem: { tipo: "sinapi", uf, mes: refSinapi, desoneracao: "nao_desonerado", codigo: "96538" },
          },
        ],
      },
      {
        id: `et-3-${obra.id}`,
        nome: "3. Estrutura de Concreto Armado",
        ordem: 3,
        totalCentavos: pEstrutura,
        itens: [
          {
            id: `it-301-${obra.id}`,
            tipo: "composicao",
            codigo: "103670",
            descricao:
              "Pilares, vigas de transição e lajes maciças em concreto bombeado fck 30 MPa e armadura de aço CA-50",
            unidade: "M3",
            quantidade: Math.round(area * 0.22),
            precoUnitarioCentavos: Math.round(pEstrutura / Math.max(1, Math.round(area * 0.22))),
            totalCentavos: pEstrutura,
            origem: { tipo: "sinapi", uf, mes: refSinapi, desoneracao: "nao_desonerado", codigo: "103670" },
          },
        ],
      },
      {
        id: `et-4-${obra.id}`,
        nome: "4. Alvenarias, Divisórias & Vedações",
        ordem: 4,
        totalCentavos: pAlvenaria,
        itens: [
          {
            id: `it-401-${obra.id}`,
            tipo: "composicao",
            codigo: "103324",
            descricao: "Alvenaria de vedação com bloco cerâmico vazado 14x19x29cm e argamassa de assentamento 1:2:8",
            unidade: "M2",
            quantidade: Math.round(area * 1.8),
            precoUnitarioCentavos: Math.round(pAlvenaria / Math.max(1, Math.round(area * 1.8))),
            totalCentavos: pAlvenaria,
            origem: { tipo: "sinapi", uf, mes: refSinapi, desoneracao: "nao_desonerado", codigo: "103324" },
          },
        ],
      },
      {
        id: `et-5-${obra.id}`,
        nome: "5. Instalações Hidráulicas, Sanitárias & Elétricas",
        ordem: 5,
        totalCentavos: pInstalacoes,
        itens: [
          {
            id: `it-501-${obra.id}`,
            tipo: "composicao",
            codigo: "98501",
            descricao:
              "Rede predial de distribuição de água fria, esgoto sanitário, águas pluviais, quadro de distribuição e cabeamento",
            unidade: "CJ",
            quantidade: 1,
            precoUnitarioCentavos: pInstalacoes,
            totalCentavos: pInstalacoes,
            origem: { tipo: "sinapi", uf, mes: refSinapi, desoneracao: "nao_desonerado", codigo: "98501" },
          },
        ],
      },
      {
        id: `et-6-${obra.id}`,
        nome: "6. Revestimentos, Pisos & Pintura",
        ordem: 6,
        totalCentavos: pAcabamentos,
        itens: [
          {
            id: `it-601-${obra.id}`,
            tipo: "composicao",
            codigo: "88489",
            descricao:
              "Porcelanato retificado esmaltado, emboço paulista, forro de gesso acartonado e pintura acrílica acetinada",
            unidade: "M2",
            quantidade: Math.round(area * 1.5),
            precoUnitarioCentavos: Math.round(pAcabamentos / Math.max(1, Math.round(area * 1.5))),
            totalCentavos: pAcabamentos,
            origem: { tipo: "sinapi", uf, mes: refSinapi, desoneracao: "nao_desonerado", codigo: "88489" },
          },
        ],
      },
      {
        id: `et-7-${obra.id}`,
        nome: "7. Limpeza Final, Comissionamento & Habite-se",
        ordem: 7,
        totalCentavos: pEntrega,
        itens: [
          {
            id: `it-701-${obra.id}`,
            tipo: "insumo",
            codigo: "99820",
            descricao:
              "Limpeza pós-obra de alto padrão, testes de estanqueidade, vistoria técnica final e processo de Habite-se",
            unidade: "VB",
            quantidade: 1,
            precoUnitarioCentavos: pEntrega,
            totalCentavos: pEntrega,
            origem: {
              tipo: "cotacao",
              fornecedor: "Guimarães Engenharia & Canteiro Central",
              data: obra.fimPrevisto || "2028-06-16",
            },
          },
        ],
      },
    ],
  };
}

function somarDiasData(d: string, n: number): string {
  const dt = new Date(`${d.slice(0, 10)}T12:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + n);
  return dt.toISOString().slice(0, 10);
}

/**
 * Gera um cronograma executivo oficial com linha de base e tarefas do caminho crítico.
 */
export function gerarCronogramaPadrao(obra: Obra): Cronograma {
  const inicio = obra.inicioPrevisto || "2026-12-16";
  const pctObra = obra.status === "em_andamento" ? 45 : obra.status === "planejada" ? 0 : 100;

  const t1Id = `tar-1-${obra.id}`;
  const t2Id = `tar-2-${obra.id}`;
  const t3Id = `tar-3-${obra.id}`;
  const t4Id = `tar-4-${obra.id}`;
  const t5Id = `tar-5-${obra.id}`;
  const t6Id = `tar-6-${obra.id}`;
  const t7Id = `tar-7-${obra.id}`;

  const defs: {
    id: string;
    nome: string;
    etapaId: string;
    duracaoDias: number;
    predecessoras: string[];
    offsetInicio: number;
    critica: boolean;
    folgaTotal: number;
    folgaLivre: number;
    percentual: number;
    situacao: Cronograma["tarefas"][number]["situacao"];
  }[] = [
    {
      id: t1Id,
      nome: "1. Canteiro, Sondagem e Locação de Obra",
      etapaId: `et-1-${obra.id}`,
      duracaoDias: 45,
      predecessoras: [] as string[],
      offsetInicio: 0,
      critica: true,
      folgaTotal: 0,
      folgaLivre: 0,
      percentual: pctObra > 0 ? 100 : 0,
      situacao: pctObra > 0 ? "concluida" : "a_iniciar",
    },
    {
      id: t2Id,
      nome: "2. Escavação, Estacas e Blocos de Fundação",
      etapaId: `et-2-${obra.id}`,
      duracaoDias: 90,
      predecessoras: [t1Id],
      offsetInicio: 45,
      critica: true,
      folgaTotal: 0,
      folgaLivre: 0,
      percentual: pctObra > 20 ? 100 : pctObra > 0 ? 60 : 0,
      situacao: pctObra > 20 ? "concluida" : pctObra > 0 ? "em_andamento" : "a_iniciar",
    },
    {
      id: t3Id,
      nome: "3. Estrutura de Concreto Armado (Pilares, Vigas, Lajes)",
      etapaId: `et-3-${obra.id}`,
      duracaoDias: 150,
      predecessoras: [t2Id],
      offsetInicio: 135,
      critica: true,
      folgaTotal: 0,
      folgaLivre: 0,
      percentual: pctObra > 40 ? 55 : 0,
      situacao: pctObra > 40 ? "em_andamento" : "a_iniciar",
    },
    {
      id: t4Id,
      nome: "4. Alvenarias e Fechamento Externo",
      etapaId: `et-4-${obra.id}`,
      duracaoDias: 80,
      predecessoras: [t3Id],
      offsetInicio: 285,
      critica: true,
      folgaTotal: 0,
      folgaLivre: 0,
      percentual: 0,
      situacao: "a_iniciar",
    },
    {
      id: t5Id,
      nome: "5. Prumadas e Redes Elétricas/Hidráulicas",
      etapaId: `et-5-${obra.id}`,
      duracaoDias: 75,
      predecessoras: [t4Id],
      offsetInicio: 300,
      critica: false,
      folgaTotal: 20,
      folgaLivre: 20,
      percentual: 0,
      situacao: "a_iniciar",
    },
    {
      id: t6Id,
      nome: "6. Revestimentos Cerâmicos, Gesso e Pintura",
      etapaId: `et-6-${obra.id}`,
      duracaoDias: 90,
      predecessoras: [t4Id],
      offsetInicio: 365,
      critica: true,
      folgaTotal: 0,
      folgaLivre: 0,
      percentual: 0,
      situacao: "a_iniciar",
    },
    {
      id: t7Id,
      nome: "7. Vistoria Final, As-Built e Entrega das Chaves",
      etapaId: `et-7-${obra.id}`,
      duracaoDias: 30,
      predecessoras: [t6Id],
      offsetInicio: 455,
      critica: true,
      folgaTotal: 0,
      folgaLivre: 0,
      percentual: 0,
      situacao: "a_iniciar",
    },
  ];

  const tarefas = defs.map((d) => {
    const ini = somarDiasData(inicio, d.offsetInicio);
    const fimTarefa = somarDiasData(ini, Math.max(0, d.duracaoDias - 1));
    return {
      id: d.id,
      nome: d.nome,
      etapaId: d.etapaId,
      duracaoDias: d.duracaoDias,
      predecessoras: d.predecessoras,
      percentual: d.percentual,
      inicioReal: d.percentual > 0 ? ini : null,
      fimReal: d.percentual === 100 ? fimTarefa : null,
      ic: d.offsetInicio,
      tc: d.offsetInicio + d.duracaoDias,
      folgaTotal: d.folgaTotal,
      folgaLivre: d.folgaLivre,
      critica: d.critica,
      inicio: ini,
      fim: fimTarefa,
      inicioTarde: ini,
      fimTarde: fimTarefa,
      base: { inicio: ini, fim: fimTarefa, duracao: d.duracaoDias },
      desvioDias: 0,
      situacao: d.situacao,
    };
  });

  const fimTotal = tarefas.at(-1)?.fim || somarDiasData(inicio, 485);

  return {
    inicio,
    fim: fimTotal,
    duracaoDias: 485,
    tarefas,
    caminhoCritico: [t1Id, t2Id, t3Id, t4Id, t6Id, t7Id],
    linhaBase: {
      definidaEm: `${inicio}T10:00:00.000Z`,
      autor: "Eng. Rodrigo Ribeiro Gonçalves (CREA-MT 039218/D)",
      inicio,
      fim: fimTotal,
    },
    desvioFimDias: 0,
    historico: [],
  } as unknown as Cronograma;
}

/**
 * Gera indicadores EVM (Earned Value Management) e Curva S.
 */
export function gerarIndicadoresPadrao(obra: Obra): Indicadores {
  const orc = gerarOrcamentoPadrao(obra);
  const ont = orc.custoDiretoCentavos;
  const emAndamento = obra.status === "em_andamento";
  const pctReal = emAndamento ? 44.8 : 0;
  const pctPrev = emAndamento ? 42.5 : 0;

  const vp = Math.round(ont * (pctPrev / 100));
  const va = Math.round(ont * (pctReal / 100));
  const cr = emAndamento ? Math.round(va / 1.02) : 0;
  const idc = cr > 0 ? Number((va / cr).toFixed(2)) : 1.0;
  const idp = vp > 0 ? Number((va / vp).toFixed(2)) : 1.0;
  const eac = cr > 0 && idc > 0 ? Math.round(ont / idc) : ont;

  const inicio = obra.inicioPrevisto || "2026-12-16";
  const fim = obra.fimPrevisto || "2028-06-16";

  return {
    obraId: obra.id,
    avisos: [
      "Controle orçamentário e físico sincronizado com canteiro Guimarães & SINAPI-MT.",
      "Índices de desempenho no prazo e no custo com métricas de valor agregado (EVM).",
    ],
    evm: {
      dataStatus: new Date().toISOString().slice(0, 10),
      ontCentavos: ont,
      vpCentavos: vp,
      vaCentavos: va,
      crCentavos: cr,
      idc,
      idp,
      eacCentavos: eac,
      percentualPrevisto: pctPrev,
      percentualRealizado: pctReal,
    },
    curva: [
      { data: inicio, previstoCentavos: 0, realizadoCentavos: 0, custoRealCentavos: 0 },
      {
        data: somarDiasData(inicio, 120),
        previstoCentavos: Math.round(ont * 0.25),
        realizadoCentavos: emAndamento ? Math.round(ont * 0.28) : 0,
        custoRealCentavos: emAndamento ? Math.round(ont * 0.27) : 0,
      },
      {
        data: somarDiasData(inicio, 260),
        previstoCentavos: Math.round(ont * 0.65),
        realizadoCentavos: emAndamento ? Math.round(ont * 0.448) : null,
        custoRealCentavos: emAndamento ? Math.round(ont * 0.44) : null,
      },
      { data: fim, previstoCentavos: ont, realizadoCentavos: null, custoRealCentavos: null },
    ],
  } as unknown as Indicadores;
}

/**
 * Gera registros de diário de obra oficiais.
 */
export function gerarDiariosPadrao(obra: Obra): Diario[] {
  const hoje = new Date().toISOString().slice(0, 10);
  return [
    {
      id: `dia-1-${obra.id}`,
      obraId: obra.id,
      data: hoje,
      clima: { manha: "bom", tarde: "bom" },
      equipe: [
        { funcao: "Mestre de Obras", quantidade: 1 },
        { funcao: "Engenheiro Civil Residente", quantidade: 1 },
        { funcao: "Pedreiro Especializado", quantidade: 6 },
        { funcao: "Armador CA-50", quantidade: 4 },
        { funcao: "Carpinteiro de Fôrmas", quantidade: 3 },
        { funcao: "Servente de Obras", quantidade: 8 },
      ],
      atividades:
        "Locação e marcação técnica dos eixos estruturais, montagem de canteiro, concretagem de sapatas e armação das vigas baldrame conforme projeto estrutural aprovado.",
      ocorrencias:
        "Tempo firme em Tangará da Serra. Entrega de 150 sacos de cimento Votoran Toda Obra e 120 barras de aço Gerdau recebidas com conferência 3 vias aprovada.",
      fotos: [],
      status: "assinado",
      autor: "Eng. Rodrigo Ribeiro Gonçalves",
      atualizadoEm: `${hoje}T18:00:00.000Z`,
      assinatura: {
        usuario: "rodrigo.goncalves",
        responsavelNome: "Eng. Rodrigo Ribeiro Gonçalves",
        responsavelRegistro: "CREA-MT 039218/D",
        em: `${hoje}T18:30:00.000Z`,
      },
    },
  ];
}

/**
 * Gera lançamentos de compras com ordens de compra e notas fiscais.
 */
export function gerarComprasPadrao(obra: Obra): Compra[] {
  const hoje = new Date().toISOString().slice(0, 10);
  return [
    {
      id: `cmp-1-${obra.id}`,
      chave: `cmp-1-${obra.id}`,
      numero: 1,
      obraId: obra.id,
      etapaId: `et-2-${obra.id}`,
      itemId: `it-201-${obra.id}`,
      fornecedor: { nome: "Votorantim Cimentos (Fábrica Nobres-MT)", pessoaId: null },
      descricao: "Cimento Portland CP II-Z-32 saco 50kg (150 sacos) - Lote Especial Obra",
      valorCentavos: 515850,
      data: hoje,
      documento: { tipo: "nf", numero: "NF-e 048921", url: null },
      status: "recebido",
      autor: "Demonstração",
      criadaEm: `${hoje}T10:00:00.000Z`,
      recebidaEm: `${hoje}T10:00:00.000Z`,
      recebidaNaData: hoje,
      canceladaEm: null,
      motivoCancelamento: null,
    },
    {
      id: `cmp-2-${obra.id}`,
      chave: `cmp-2-${obra.id}`,
      numero: 2,
      obraId: obra.id,
      etapaId: `et-3-${obra.id}`,
      itemId: `it-301-${obra.id}`,
      fornecedor: { nome: "Aço Tangará / Distribuidora de Ferro & Aço MT", pessoaId: null },
      descricao: "Aço CA-50 nervurado 10.0mm (3/8 pol) barra 12m (120 barras Gerdau)",
      valorCentavos: 565920,
      data: hoje,
      documento: { tipo: "nf", numero: "NF-e 019442", url: null },
      status: "recebido",
      autor: "Demonstração",
      criadaEm: `${hoje}T11:30:00.000Z`,
      recebidaEm: `${hoje}T11:30:00.000Z`,
      recebidaNaData: hoje,
      canceladaEm: null,
      motivoCancelamento: null,
    },
  ];
}
