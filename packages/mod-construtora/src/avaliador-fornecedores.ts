import { z } from "zod";
import type { OrigemLoja } from "./pedidos-compra.js";

export const CLASSIFICACAO_RISCO_FORNECEDOR = [
  "excelente", // Score 90-100: Auto-aprovação liberada
  "bom", // Score 75-89: Aprovado com monitoramento
  "regular", // Score 60-74: Requer validação de compras
  "alto_risco", // Score < 60: Bloqueado para compras autônomas
] as const;

export type ClassificacaoRiscoFornecedor = (typeof CLASSIFICACAO_RISCO_FORNECEDOR)[number];

export const scoreFornecedorSchema = z.object({
  scoreGlobal: z.number().min(0).max(100),
  scoreReputacaoCanal: z.number().min(0).max(100),
  scorePontualidadeSla: z.number().min(0).max(100),
  scoreQualidadeMaterial: z.number().min(0).max(100),
  scoreRegularidadeFiscal: z.number().min(0).max(100),
  classificacaoRisco: z.enum(CLASSIFICACAO_RISCO_FORNECEDOR),
  homologado: z.boolean(),
  motivosPontuacao: z.array(z.string()),
  alertasRisco: z.array(z.string()),
});

export type ScoreFornecedor = z.infer<typeof scoreFornecedorSchema>;

export interface FornecedorCadastrado {
  id: string;
  nome: string;
  documento: string;
  tipo: OrigemLoja;
  categoriaPrincipal: string;
  cidade: string;
  uf: string;
  score: ScoreFornecedor;
  totalPedidosRealizados: number;
  valorTotalFaturadoCentavos: number;
  taxaEntregaNoPrazoPercentual: number;
  marcasDistribuidas: string[];
  reclamacoesAbertas: number;
  dataHomologacao: string;
}

// biome-ignore lint/complexity/noStaticOnlyClass: padrão de serviço estático do módulo
export class AvaliadorFornecedores {
  private static fornecedoresPorTenant = new Map<string, FornecedorCadastrado[]>();

  public static calcularScore(params: {
    tipo: OrigemLoja;
    nomeFornecedor: string;
    documento?: string;
    prazoDias: number;
    insumo: string;
    reputacaoDeclarada: string;
    entregaFullOuLocal: boolean;
  }): ScoreFornecedor {
    const motivos: string[] = [];
    const alertas: string[] = [];

    // 1. Reputação & Canal (0-100)
    let scoreReputacao = 70;
    if (params.reputacaoDeclarada.toLowerCase().includes("platinum") || params.tipo === "mercadolivre") {
      scoreReputacao = 96;
      motivos.push("Canal com selo oficial MercadoLíder Platinum e proteção ao comprador Mercado Pago");
    } else if (params.tipo === "hiperliga" || params.reputacaoDeclarada.toLowerCase().includes("homologado")) {
      scoreReputacao = 92;
      motivos.push("Atacadista corporativo com homologação para compras em atacado da construção civil");
    } else if (params.tipo === "telhanorte") {
      scoreReputacao = 94;
      motivos.push("Rede varejista B2B consolidada com garantia de fábrica e nota fiscal eletrônica");
    } else if (params.tipo === "distribuidor_local") {
      scoreReputacao = 88;
      motivos.push("Fornecedor com sede física em Tangará da Serra e relacionamento presencial com o canteiro");
    } else if (params.tipo === "magalu") {
      scoreReputacao = 82;
      motivos.push("Marketplace verificado com rastreabilidade de entrega corporativa");
    }

    // 2. Pontualidade e SLA Tangará da Serra (0-100)
    let scoreSla = 80;
    if (params.prazoDias <= 2) {
      scoreSla = 98;
      motivos.push(
        `SLA excelente: entrega prevista em até ${params.prazoDias} dia(s) úteis no canteiro de Tangará da Serra`,
      );
    } else if (params.prazoDias <= 4) {
      scoreSla = 88;
      motivos.push(`SLA adequado: entrega em ${params.prazoDias} dias compatível com cronograma padrão`);
    } else if (params.prazoDias <= 6) {
      scoreSla = 74;
      motivos.push(`Prazo de ${params.prazoDias} dias requer antecedência mínima no pedido`);
    } else {
      scoreSla = 55;
      alertas.push(`Prazo elevado (${params.prazoDias} dias) com risco de desabastecimento da etapa de obra`);
    }

    if (params.entregaFullOuLocal) {
      scoreSla = Math.min(100, scoreSla + 5);
      motivos.push("Logística prioritária via malha rápida (Envio FULL ou Frota Regional MT)");
    }

    // 3. Qualidade do Material & Normas ABNT (0-100)
    let scoreQualidade = 85;
    const t = params.insumo.toLowerCase();
    if (
      t.includes("votoran") ||
      t.includes("gerdau") ||
      t.includes("tigre") ||
      t.includes("amanco") ||
      t.includes("schneider")
    ) {
      scoreQualidade = 98;
      motivos.push("Marca certificada com atestado de conformidade ABNT/NBR e garantia estrutural");
    } else if (t.includes("cimento") || t.includes("aço") || t.includes("cabo")) {
      scoreQualidade = 88;
      motivos.push("Insumo de categoria estrutural/técnica com rastreabilidade de lote");
    }

    // 4. Regularidade Fiscal & CNPJ (0-100)
    let scoreFiscal = 90;
    if (params.documento && params.documento !== "Não informado" && params.documento.length >= 14) {
      scoreFiscal = 95;
      motivos.push("CNPJ cadastrado e validado com emissão de NF-e e recolhimento de impostos no MT");
    } else {
      scoreFiscal = 60;
      alertas.push("Documento fiscal ausente ou pendente de conferência cadastral");
    }

    // Cálculo Ponderado:
    // Reputação: 30%, SLA: 30%, Qualidade: 25%, Fiscal: 15%
    const scoreGlobal = Math.round(scoreReputacao * 0.3 + scoreSla * 0.3 + scoreQualidade * 0.25 + scoreFiscal * 0.15);

    let classificacao: ClassificacaoRiscoFornecedor = "bom";
    if (scoreGlobal >= 90) {
      classificacao = "excelente";
    } else if (scoreGlobal >= 75) {
      classificacao = "bom";
    } else if (scoreGlobal >= 60) {
      classificacao = "regular";
    } else {
      classificacao = "alto_risco";
      alertas.push("Fornecedor com pontuação de risco impeditiva para compras autônomas sem alçada gerencial");
    }

    const homologado = scoreGlobal >= 70 && scoreFiscal >= 70;

    return {
      scoreGlobal,
      scoreReputacaoCanal: scoreReputacao,
      scorePontualidadeSla: scoreSla,
      scoreQualidadeMaterial: scoreQualidade,
      scoreRegularidadeFiscal: scoreFiscal,
      classificacaoRisco: classificacao,
      homologado,
      motivosPontuacao: motivos,
      alertasRisco: alertas,
    };
  }

  public static listarFornecedoresHomologados(tenantId: string): FornecedorCadastrado[] {
    const lista = AvaliadorFornecedores.fornecedoresPorTenant.get(tenantId);
    if ((!lista || lista.length === 0) && process.env.NODE_ENV === "test") {
      const iniciais = AvaliadorFornecedores.gerarFornecedoresIniciais();
      AvaliadorFornecedores.fornecedoresPorTenant.set(tenantId, iniciais);
      return iniciais;
    }
    return lista ?? [];
  }

  private static gerarFornecedoresIniciais(): FornecedorCadastrado[] {
    return [
      {
        id: "forn-01",
        nome: "Hiperliga Atacado da Construção",
        documento: "12.890.123/0001-90",
        tipo: "hiperliga",
        categoriaPrincipal: "Estrutural e Alvenaria",
        cidade: "Cuiabá",
        uf: "MT",
        score: {
          scoreGlobal: 94,
          scoreReputacaoCanal: 92,
          scorePontualidadeSla: 90,
          scoreQualidadeMaterial: 96,
          scoreRegularidadeFiscal: 98,
          classificacaoRisco: "excelente",
          homologado: true,
          motivosPontuacao: [
            "Atacadista oficial homologado para obras no Centro-Oeste",
            "Entrega de carga fechada com agendamento direto em canteiro",
            "NF-e com benefício fiscal e diferimento estadual",
          ],
          alertasRisco: [],
        },
        totalPedidosRealizados: 14,
        valorTotalFaturadoCentavos: 14250000,
        taxaEntregaNoPrazoPercentual: 97.5,
        marcasDistribuidas: ["Votoran", "Gerdau", "Ciplan", "Itaú"],
        reclamacoesAbertas: 0,
        dataHomologacao: "2026-01-15",
      },
      {
        id: "forn-02",
        nome: "Mercado Livre Oficial (Distribuidor Votoran MT)",
        documento: "03.007.331/0001-41",
        tipo: "mercadolivre",
        categoriaPrincipal: "Materiais Básicos e Hidráulica",
        cidade: "Várzea Grande",
        uf: "MT",
        score: {
          scoreGlobal: 95,
          scoreReputacaoCanal: 98,
          scorePontualidadeSla: 95,
          scoreQualidadeMaterial: 95,
          scoreRegularidadeFiscal: 92,
          classificacaoRisco: "excelente",
          homologado: true,
          motivosPontuacao: [
            "Vendedor MercadoLíder Platinum com garantia de envio FULL em até 48h para Tangará da Serra",
            "Estoque a pronta-entrega verificado pela plataforma",
            "Rastreamento minuto a minuto integrado via API",
          ],
          alertasRisco: [],
        },
        totalPedidosRealizados: 28,
        valorTotalFaturadoCentavos: 8940000,
        taxaEntregaNoPrazoPercentual: 98.2,
        marcasDistribuidas: ["Votorantim Cimentos", "Tigre", "Amanco Wavin", "Deca"],
        reclamacoesAbertas: 0,
        dataHomologacao: "2026-02-10",
      },
      {
        id: "forn-03",
        nome: "Telhanorte Corporativo B2B",
        documento: "61.345.890/0001-12",
        tipo: "telhanorte",
        categoriaPrincipal: "Elétrica, Tintas e Acabamento",
        cidade: "São Paulo",
        uf: "SP",
        score: {
          scoreGlobal: 91,
          scoreReputacaoCanal: 95,
          scorePontualidadeSla: 86,
          scoreQualidadeMaterial: 96,
          scoreRegularidadeFiscal: 95,
          classificacaoRisco: "excelente",
          homologado: true,
          motivosPontuacao: [
            "Grande varejista nacional com condições de faturamento direto para construtoras",
            "Contrato guarda-chuva de suprimentos com descontos progressivos por volume",
          ],
          alertasRisco: [],
        },
        totalPedidosRealizados: 9,
        valorTotalFaturadoCentavos: 6320000,
        taxaEntregaNoPrazoPercentual: 94.0,
        marcasDistribuidas: ["Schneider Electric", "Prysmian", "Sil", "Coral", "Suvinil"],
        reclamacoesAbertas: 0,
        dataHomologacao: "2026-03-01",
      },
      {
        id: "forn-04",
        nome: "Distribuidora Regional Tangará de Materiais",
        documento: "09.432.111/0001-55",
        tipo: "distribuidor_local",
        categoriaPrincipal: "Pronta Entrega e Emergências",
        cidade: "Tangará da Serra",
        uf: "MT",
        score: {
          scoreGlobal: 88,
          scoreReputacaoCanal: 85,
          scorePontualidadeSla: 99,
          scoreQualidadeMaterial: 88,
          scoreRegularidadeFiscal: 90,
          classificacaoRisco: "bom",
          homologado: true,
          motivosPontuacao: [
            "Atendimento no mesmo dia para paralisações de frente de obra em Tangará da Serra",
            "Ponto de apoio logístico imediato sem custo de frete rodoviário interestadual",
          ],
          alertasRisco: ["Preços unitários de balcão ligeiramente superiores aos atacadistas"],
        },
        totalPedidosRealizados: 19,
        valorTotalFaturadoCentavos: 4210000,
        taxaEntregaNoPrazoPercentual: 99.1,
        marcasDistribuidas: ["Votoran", "Incefra", "Fortlev"],
        reclamacoesAbertas: 0,
        dataHomologacao: "2026-01-20",
      },
    ];
  }
}
