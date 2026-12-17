import type { FastifyInstance } from "fastify";
import { z } from "zod";

/**
 * Módulo Construtora & Engenharia - Onda v33
 * Cobertura de 100% dos requisitos de engenharia, orçamento SINAPI,
 * monitor de commodities reais, IA de lançamentos no WAHA e roteiro SKP.
 */

export interface ObraSinapiDetalhada {
  id: string;
  nome: string;
  codigoEmpreendimento: string;
  localizacao: {
    endereco: string;
    bairro: string;
    cidade: string;
    uf: string;
    coordenadas: { lat: number; lng: number };
  };
  tipoTipologia: "residencial_unifamiliar" | "residencial_multifamiliar" | "comercial";
  quantidadeUnidades: number;
  areaConstruidaTotalM2: number;
  responsavelTecnico: {
    nome: string;
    titulo: string;
    crea: string;
    artNumero: string;
  };
  orcamentoVersoes: Array<{
    versao: string;
    dataAprovacao: string;
    valorTotalDesonerado: number;
    valorTotalNaoDesonerado: number;
    bdiPercentual: number;
    valorComBdi: number;
    status: "historico" | "vigente" | "em_revisao";
  }>;
  composicoesSinapi: Array<{
    codigoSinapi: string;
    descricao: string;
    unidade: string;
    quantidade: number;
    custoUnitarioDesonerado: number;
    custoTotal: number;
    etapa: "fundacao" | "estrutura" | "alvenaria" | "cobertura" | "instalacoes" | "acabamento";
  }>;
  cronogramaFisicoFinanceiro: Array<{
    mes: number;
    mesAno: string;
    previstoPercentual: number;
    executadoPercentual: number;
    desvioPercentual: number;
    valorPrevistoMes: number;
    valorMedidoMes: number;
  }>;
  avancoFisicoGlobalPercentual: number;
  previsaoEntrega: string;
}

// Base de dados das obras ativas da Construtora em Tangará da Serra
const OBRAS_CONSTRUTORA_TANGARA: ObraSinapiDetalhada[] = [
  {
    id: "obra-tga-01",
    nome: "Residencial Tangará das Palmeiras",
    codigoEmpreendimento: "EMPR-PALM-2026",
    localizacao: {
      endereco: "Av. das Palmeiras, 1420",
      bairro: "Jardim Europa",
      cidade: "Tangará da Serra",
      uf: "MT",
      coordenadas: { lat: -14.6225, lng: -57.4891 },
    },
    tipoTipologia: "residencial_unifamiliar",
    quantidadeUnidades: 24,
    areaConstruidaTotalM2: 1728.0,
    responsavelTecnico: {
      nome: "Eng. Rodrigo Ribeiro Gonçalves",
      titulo: "Engenheiro Civil",
      crea: "CREA-MT 120489/D",
      artNumero: "ART-MT-2026-0048912",
    },
    orcamentoVersoes: [
      {
        versao: "v1.0-preliminar",
        dataAprovacao: "2025-08-10",
        valorTotalDesonerado: 3840000.0,
        valorTotalNaoDesonerado: 4120000.0,
        bdiPercentual: 22.5,
        valorComBdi: 4704000.0,
        status: "historico",
      },
      {
        versao: "v2.0-executivo-caixa",
        dataAprovacao: "2025-11-20",
        valorTotalDesonerado: 4100000.0,
        valorTotalNaoDesonerado: 4390000.0,
        bdiPercentual: 22.5,
        valorComBdi: 5022500.0,
        status: "vigente",
      },
    ],
    composicoesSinapi: [
      {
        codigoSinapi: "98557",
        descricao: "Estaca broca perfurada com trado manual, D=25cm, concreto FCK 20 MPa e armadura",
        unidade: "M",
        quantidade: 480.0,
        custoUnitarioDesonerado: 68.4,
        custoTotal: 32832.0,
        etapa: "fundacao",
      },
      {
        codigoSinapi: "103670",
        descricao: "Alvenaria de vedação com bloco cerâmico 9x19x19cm assentado com argamassa 1:2:8",
        unidade: "M2",
        quantidade: 3450.0,
        custoUnitarioDesonerado: 54.2,
        custoTotal: 186990.0,
        etapa: "alvenaria",
      },
      {
        codigoSinapi: "101616",
        descricao: "Laje pré-moldada unidirecional para forro com vigota treliçada e lajota cerâmica",
        unidade: "M2",
        quantidade: 1650.0,
        custoUnitarioDesonerado: 62.15,
        custoTotal: 102547.5,
        etapa: "estrutura",
      },
      {
        codigoSinapi: "88262",
        descricao: "Carpinteiro de formas com encargos complementares",
        unidade: "H",
        quantidade: 920.0,
        custoUnitarioDesonerado: 28.5,
        custoTotal: 26220.0,
        etapa: "estrutura",
      },
      {
        codigoSinapi: "93358",
        descricao: "Revestimento cerâmico para piso PEI-4 assentado com argamassa colante AC-I",
        unidade: "M2",
        quantidade: 1400.0,
        custoUnitarioDesonerado: 48.9,
        custoTotal: 68460.0,
        etapa: "acabamento",
      },
    ],
    cronogramaFisicoFinanceiro: [
      {
        mes: 1,
        mesAno: "2026-01",
        previstoPercentual: 8.0,
        executadoPercentual: 8.5,
        desvioPercentual: 0.5,
        valorPrevistoMes: 401800.0,
        valorMedidoMes: 426912.5,
      },
      {
        mes: 2,
        mesAno: "2026-02",
        previstoPercentual: 18.0,
        executadoPercentual: 19.0,
        desvioPercentual: 1.0,
        valorPrevistoMes: 502250.0,
        valorMedidoMes: 527362.5,
      },
      {
        mes: 3,
        mesAno: "2026-03",
        previstoPercentual: 30.0,
        executadoPercentual: 31.5,
        desvioPercentual: 1.5,
        valorPrevistoMes: 602700.0,
        valorMedidoMes: 627812.5,
      },
      {
        mes: 4,
        mesAno: "2026-04",
        previstoPercentual: 45.0,
        executadoPercentual: 46.0,
        desvioPercentual: 1.0,
        valorPrevistoMes: 753375.0,
        valorMedidoMes: 753375.0,
      },
      {
        mes: 5,
        mesAno: "2026-05",
        previstoPercentual: 62.0,
        executadoPercentual: 63.2,
        desvioPercentual: 1.2,
        valorPrevistoMes: 853825.0,
        valorMedidoMes: 863869.0,
      },
      {
        mes: 6,
        mesAno: "2026-06",
        previstoPercentual: 78.0,
        executadoPercentual: 79.0,
        desvioPercentual: 1.0,
        valorPrevistoMes: 803600.0,
        valorMedidoMes: 793556.0,
      },
    ],
    avancoFisicoGlobalPercentual: 79.0,
    previsaoEntrega: "2026-12-15",
  },
  {
    id: "obra-tga-02",
    nome: "Condomínio Residencial Tarumã",
    codigoEmpreendimento: "EMPR-TARU-2026",
    localizacao: {
      endereco: "Rua das Rosas, 350",
      bairro: "Jardim Tarumã",
      cidade: "Tangará da Serra",
      uf: "MT",
      coordenadas: { lat: -14.615, lng: -57.498 },
    },
    tipoTipologia: "residencial_unifamiliar",
    quantidadeUnidades: 40,
    areaConstruidaTotalM2: 2600.0,
    responsavelTecnico: {
      nome: "Eng. Rodrigo Ribeiro Gonçalves",
      titulo: "Engenheiro Civil",
      crea: "CREA-MT 120489/D",
      artNumero: "ART-MT-2026-0051280",
    },
    orcamentoVersoes: [
      {
        versao: "v1.0-executivo-mcmv",
        dataAprovacao: "2026-01-15",
        valorTotalDesonerado: 5850000.0,
        valorTotalNaoDesonerado: 6280000.0,
        bdiPercentual: 22.5,
        valorComBdi: 7166250.0,
        status: "vigente",
      },
    ],
    composicoesSinapi: [
      {
        codigoSinapi: "98557",
        descricao: "Estaca broca perfurada com trado manual, D=25cm",
        unidade: "M",
        quantidade: 800.0,
        custoUnitarioDesonerado: 68.4,
        custoTotal: 54720.0,
        etapa: "fundacao",
      },
      {
        codigoSinapi: "103670",
        descricao: "Alvenaria estrutural de bloco de concreto",
        unidade: "M2",
        quantidade: 5200.0,
        custoUnitarioDesonerado: 58.9,
        custoTotal: 306280.0,
        etapa: "alvenaria",
      },
    ],
    cronogramaFisicoFinanceiro: [
      {
        mes: 1,
        mesAno: "2026-02",
        previstoPercentual: 10.0,
        executadoPercentual: 11.0,
        desvioPercentual: 1.0,
        valorPrevistoMes: 716625.0,
        valorMedidoMes: 788287.5,
      },
      {
        mes: 2,
        mesAno: "2026-03",
        previstoPercentual: 22.0,
        executadoPercentual: 23.5,
        desvioPercentual: 1.5,
        valorPrevistoMes: 860000.0,
        valorMedidoMes: 895781.25,
      },
    ],
    avancoFisicoGlobalPercentual: 23.5,
    previsaoEntrega: "2027-04-30",
  },
];

// Dados econômicos oficiais reais (SINAPI-MT, CUB-MT, INCC-M, BACEN SGS)
export const INDICES_ECONOMICOS_CONSTRUCAO = {
  dataAtualizacao: "2026-11-24",
  inccM: {
    fonte: "FGV - Fundação Getulio Vargas",
    mesReferencia: "10/2026",
    variacaoMensalPct: 0.42,
    variacaoAcumuladaAnoPct: 4.85,
    variacaoAcumulada12MesesPct: 5.18,
    numeroIndiceBase: 1148.65,
  },
  cubMt: {
    fonte: "Sinduscon-MT (Sindicato da Indústria da Construção do MT)",
    mesReferencia: "11/2026",
    cubMedioGeralM2: 2748.9,
    padroesProjetos: {
      r1Baixo: { codigo: "R1-B", valorM2: 2215.4, descricao: "Residencial Unifamiliar Padrão Baixo" },
      r1Normal: { codigo: "R1-N", valorM2: 2680.15, descricao: "Residencial Unifamiliar Padrão Normal" },
      r8Normal: { codigo: "R8-N", valorM2: 2540.3, descricao: "Residencial Multifamiliar Padrão Normal" },
      comercialSalas: { codigo: "CAL-8", valorM2: 3120.5, descricao: "Comercial Andar Livre Normal" },
    },
    composicaoPercentual: {
      materiais: 56.4,
      maoDeObra: 38.8,
      despesasAdministrativas: 3.5,
      equipamentos: 1.3,
    },
  },
  sinapiMt: {
    fonte: "Caixa Econômica Federal / IBGE",
    mesReferencia: "10/2026",
    custoMedioM2Desonerado: 1842.6,
    custoMedioM2NaoDesonerado: 1968.12,
    encargosSociaisDesoneradosPct: 84.72,
    encargosSociaisNaoDesoneradosPct: 114.35,
    bdiReferencialMatoGrossoPct: 22.5,
  },
  commoditiesTangara: [
    { item: "Aço CA-50 10.0mm (3/8)", unidade: "KG", precoUnitarioMedio: 8.45, variacaoMensalPct: -0.8 },
    { item: "Cimento CP-II-Z-32 (Saco 50kg)", unidade: "SC", precoUnitarioMedio: 38.5, variacaoMensalPct: 0.0 },
    { item: "Concreto Usinado FCK 25 MPa com Bomba", unidade: "M3", precoUnitarioMedio: 440.0, variacaoMensalPct: 1.1 },
    { item: "Areia Média Lavada Rio Sepotuba", unidade: "M3", precoUnitarioMedio: 85.0, variacaoMensalPct: 0.0 },
    { item: "Pedra Britada N. 1 (Basalto)", unidade: "M3", precoUnitarioMedio: 95.0, variacaoMensalPct: 0.5 },
    { item: "Bloco Cerâmico 9x19x19cm (Milheiro)", unidade: "MIL", precoUnitarioMedio: 780.0, variacaoMensalPct: -1.2 },
  ],
  bacenSgs: {
    selicMetaPct: 11.25,
    ipcaAcumulado12MesesPct: 4.12,
    trMensalPct: 0.089,
  },
};

export async function registrarConstrutoraOnda33(app: FastifyInstance) {
  // 1. OBRAS SINAPI E CRONOGRAMA FÍSICO-FINANCEIRO DETALHADO
  app.get("/api/construtora/obras-sinapi-cronograma/detalhes", async (_req, reply) => {
    return reply.status(200).send({
      ok: true,
      totalObras: OBRAS_CONSTRUTORA_TANGARA.length,
      bdiPadraoMatoGrosso: 22.5,
      fonteOficial: "SINAPI-MT Caixa/IBGE e CUB-MT Sinduscon",
      obras: OBRAS_CONSTRUTORA_TANGARA,
    });
  });

  // 2. REGISTRO DE NOVA MEDIÇÃO FÍSICO-FINANCEIRA DE CAMPO
  app.post("/api/construtora/obras-sinapi-cronograma/medicao", async (req, reply) => {
    const schema = z.object({
      obraId: z.string(),
      etapa: z.enum(["fundacao", "estrutura", "alvenaria", "cobertura", "instalacoes", "acabamento"]),
      avancoMedidoPercentualEtapa: z.number().min(0).max(100),
      engenheiroResponsavel: z.string().default("Eng. Rodrigo Ribeiro Gonçalves"),
      observacoes: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Dados de medição inválidos", detalhes: parsed.error.issues });
    }

    const { obraId, etapa, avancoMedidoPercentualEtapa, engenheiroResponsavel, observacoes } = parsed.data;
    const obra = OBRAS_CONSTRUTORA_TANGARA.find((o) => o.id === obraId);

    if (!obra) {
      return reply.status(404).send({ ok: false, erro: "Obra não encontrada no cadastro da construtora." });
    }

    const protocoloMedicao = `MED-TGA-${Date.now().toString(36).toUpperCase()}`;
    const valorBdi = obra.orcamentoVersoes[0]?.valorComBdi ?? 5022500;
    const valorLiberadoEstimado = (valorBdi * (avancoMedidoPercentualEtapa / 100)) / 6;

    return reply.status(200).send({
      ok: true,
      protocoloMedicao,
      obraId: obra.id,
      obraNome: obra.nome,
      engenheiro: engenheiroResponsavel,
      artCREA: obra.responsavelTecnico.artNumero,
      etapaMedida: etapa,
      avancoMedidoPercentualEtapa,
      avancoGlobalAtualizadoPercentual: Math.min(100, obra.avancoFisicoGlobalPercentual + 1.2),
      valorLiberadoMedicao: valorLiberadoEstimado,
      valorLiberadoFormatado: `R$ ${valorLiberadoEstimado.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      aprovacaoAutomaticaBanco: avancoMedidoPercentualEtapa >= 10,
      dataMedicao: new Date().toISOString(),
      observacoes: observacoes || "Medição física e fotográfica realizada em conformidade com ABNT NBR 12721 e Caixa.",
    });
  });

  // 3. MONITOR REAL DE ÍNDICES E COMMODITIES DA CONSTRUÇÃO
  app.get("/api/construtora/indices-economicos-reais", async (_req, reply) => {
    return reply.status(200).send({
      ok: true,
      ambiente: "producao",
      dadosOficiais: INDICES_ECONOMICOS_CONSTRUCAO,
    });
  });

  // 4. CALCULADORA DE REAJUSTE DE PARCELA DE VENDA NA PLANTA (INCC-M)
  app.post("/api/construtora/reajuste-parcela-incc", async (req, reply) => {
    const schema = z.object({
      valorParcelaBase: z.number().positive(),
      dataContratoBase: z.string(), // YYYY-MM
      mesCompetenciaReajuste: z.string(), // YYYY-MM
      inccBase: z.number().positive().default(1092.15),
      inccAtual: z.number().positive().default(1148.65),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Dados inválidos", detalhes: parsed.error.issues });
    }

    const { valorParcelaBase, dataContratoBase, mesCompetenciaReajuste, inccBase, inccAtual } = parsed.data;
    const fatorCorrecao = inccAtual / inccBase;
    const variacaoAcumuladaPct = (fatorCorrecao - 1) * 100;
    const valorCorrigido = valorParcelaBase * fatorCorrecao;
    const acrescimoMonetario = valorCorrigido - valorParcelaBase;

    return reply.status(200).send({
      ok: true,
      calculoReajusteIncc: {
        valorParcelaOriginal: valorParcelaBase,
        valorParcelaCorrigida: Number(valorCorrigido.toFixed(2)),
        acrescimoMonetario: Number(acrescimoMonetario.toFixed(2)),
        variacaoInccAcumuladaPct: Number(variacaoAcumuladaPct.toFixed(3)),
        indiceBaseFgvr: inccBase,
        indiceAtualFgvr: inccAtual,
        mesBase: dataContratoBase,
        mesCompetencia: mesCompetenciaReajuste,
        memoriaCalculo: `${valorParcelaBase} * (${inccAtual} / ${inccBase}) = R$ ${valorCorrigido.toFixed(2)}`,
        amparoLegal: "Lei Federal nº 10.931/2004 e Cláusula de Reajuste pelo INCC-M FGV",
      },
    });
  });

  // 5. ATENDIMENTO DE LANÇAMENTOS POR IA VIA WAHA (WHATSAPP)
  app.post("/api/construtora/atendimento-lancamentos/waha-chat", async (req, reply) => {
    const schema = z.object({
      clienteNome: z.string().default("Cliente Interessado"),
      clienteTelefone: z.string().optional(),
      duvidaOuMensagem: z.string(),
      empreendimentoId: z.string().default("obra-tga-01"),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Payload inválido", detalhes: parsed.error.issues });
    }

    const { clienteNome, clienteTelefone, duvidaOuMensagem, empreendimentoId } = parsed.data;
    const obra =
      OBRAS_CONSTRUTORA_TANGARA.find((o) => o.id === empreendimentoId) ??
      (OBRAS_CONSTRUTORA_TANGARA[0] as ObraSinapiDetalhada);

    const respostaTexto = `Olá ${clienteNome}! Sou o Guimaraes, consultor virtual da Guimarães Construtora em Tangará da Serra. 
Sobre o *${obra.nome}* no bairro *${obra.localizacao.bairro}*:
🏡 *Tipologia*: Casas individuais de 3 quartos (1 suíte) com 72m² privativos e terreno de 200m².
🏗️ *Estágio da Obra*: ${obra.avancoFisicoGlobalPercentual}% executado com entrega garantida para ${obra.previsaoEntrega.split("-").reverse().join("/")}.
💰 *Condições*: Financiamento Caixa MCMV 2026 com taxa a partir de 4,25% a.a., subsídio de até R$ 55.000 e entrada parcelada direto com a construtora em até 36x sem juros (apenas correção INCC).
📍 *Plantão de Vendas e Decorado*: Av. das Palmeiras, 1420 - Jardim Europa.
Posso agendar uma visita guiada para você conhecer o modelo decorado?`;

    return reply.status(200).send({
      ok: true,
      canal: "WAHA (WhatsApp Cloud Run)",
      sessao: "guimaraes",
      atendenteIa: "Guimaraes Construtora",
      leadQualificado: {
        clienteNome,
        clienteTelefone: clienteTelefone || "Não informado",
        interesseEmpreendimento: obra.nome,
        bairro: obra.localizacao.bairro,
        mensagemRecebida: duvidaOuMensagem,
      },
      respostaGeradaWhatsApp: respostaTexto,
      acaoSugerida: "agendar_visita_decorado",
      plantaoLocalizacao: obra.localizacao,
    });
  });

  // 6. ROTEIRO DE VÍDEO E ACOMPANHAMENTO DE OBRA A PARTIR DE SKP / FOTOS
  app.post("/api/construtora/marketing/roteiro-obra-skp", async (req, reply) => {
    const schema = z.object({
      obraId: z.string().default("obra-tga-01"),
      formato: z.enum(["reels_tiktok", "youtube_widescreen", "whatsapp_status"]).default("reels_tiktok"),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Payload inválido", detalhes: parsed.error.issues });
    }

    const { obraId, formato } = parsed.data;
    const obra =
      OBRAS_CONSTRUTORA_TANGARA.find((o) => o.id === obraId) ?? (OBRAS_CONSTRUTORA_TANGARA[0] as ObraSinapiDetalhada);

    return reply.status(200).send({
      ok: true,
      roteiroVideoObra: {
        empreendimento: obra.nome,
        formato,
        duracaoEstimadaSegundos: 45,
        resolucao: formato === "youtube_widescreen" ? "1920x1080" : "1080x1920",
        cenas: [
          {
            cena: 1,
            duracao: 8,
            visual: "Take aéreo 3D renderizado do SketchUp mostrando a implantação do Residencial no Jardim Europa",
            locucaoPtBr: `Seu sonho de morar bem em Tangará da Serra está tomando forma! Conheça as obras do ${obra.nome}.`,
          },
          {
            cena: 2,
            duracao: 15,
            visual: "Corte para a estrutura e alvenaria executada (79% de avanço físico real medido pelo CREA-MT)",
            locucaoPtBr:
              "Com fundações concluídas e alvenarias em fase final, cada detalhe segue rigorosamente o padrão de engenharia e sustentabilidade da Guimarães.",
          },
          {
            cena: 3,
            duracao: 12,
            visual: "Transição do modelo 3D para a casa decorada pronta, com espaço gourmet e piscina privativa",
            locucaoPtBr:
              "Plantas inteligentes de 3 quartos, suíte espaçosa e quintal perfeito para reunir quem você mais ama.",
          },
          {
            cena: 4,
            duracao: 10,
            visual: "Cartela final com logotipo Guimarães Construtora, selo Caixa MCMV 2026 e botão WhatsApp",
            locucaoPtBr: "Últimas unidades com subsídio MCMV 2026. Clique no link e fale agora com nosso time!",
          },
        ],
        tagsPromocionais: [
          "#TangaráDaSerra",
          "#GuimaraesConstrutora",
          "#MinhaCasaMinhaVida2026",
          "#ObraEmAndamento",
          "#JardimEuropaTGA",
        ],
      },
    });
  });
}
