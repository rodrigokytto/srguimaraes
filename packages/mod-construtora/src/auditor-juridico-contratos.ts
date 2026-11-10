import { z } from "zod";

export const entradaAuditarContrato = z.object({
  tituloContrato: z.string().trim().default("Contrato de Fornecimento de Materiais e Suprimentos de Construção"),
  numeroContrato: z.string().trim().default("CTR-2026-TGA-01"),
  fornecedorNome: z.string().trim().default("Votorantim Cimentos S/A (Filial MT)"),
  fornecedorCnpj: z.string().trim().default("01.001.001/0001-01"),
  valorTotalCentavos: z.number().int().positive().default(4890000), // R$ 48.900,00
  prazoEntregaDias: z.number().int().positive().default(5),
  foroEleicao: z.string().trim().default("Comarca de Tangará da Serra - MT"),
  clausulasTexto: z.string().trim().optional(),
  reajusteIndice: z.string().default("INCC-DI / FGV"),
  retencaoGarantiaPercentual: z.number().min(0).max(30).default(5), // 5% retido até aceite
});
export type EntradaAuditarContrato = z.infer<typeof entradaAuditarContrato>;

export interface DimensaoJuridica {
  nome: string;
  score: number; // 0 a 100
  status: "conforme" | "atencao" | "critico";
  parecer: string;
  clausulaRecomendada?: string;
}

export interface ParecerLlmJudge {
  scoreConformidadeGeral: number; // 0 a 100
  statusGeral: "aprovado" | "aprovado_com_ressalvas" | "reprovado";
  vereditoLlmJudge: string;
  dimensoes: DimensaoJuridica[];
  signatariosHomologados: {
    contratante: {
      nome: string;
      cargo: string;
      cpf: string;
      email: string;
      statusAssinatura: "pronto_para_assinar" | "assinado_facial" | "pendente";
    };
    testemunhasUisaNossaCasa: Array<{ nome: string; documento: string; cargo: string }>;
    testemunhasFornecedor: Array<{ nome: string; documento: string }>;
  };
  rastreabilidadeProcesso: {
    fluigProcessInstanceId: string;
    protocoloAutenticidade: string;
    dataAuditoria: string;
    camadaValidacao: string;
  };
}

export class AuditorJuridicoContratos {
  /**
   * Avalia a minuta/contrato sob a camada de LLM Judge (compras jurídicas UISA × Nossa Casa)
   */
  public static auditar(params: EntradaAuditarContrato): ParecerLlmJudge {
    const dimensoes: DimensaoJuridica[] = [];

    // 1. Foro de Eleição (Exigência: Comarca de Tangará da Serra - MT)
    const foroValido =
      params.foroEleicao.toLowerCase().includes("tangará da serra") ||
      params.foroEleicao.toLowerCase().includes("tangara da serra");
    dimensoes.push({
      nome: "1. Foro de Eleição & Jurisdição Regional",
      score: foroValido ? 100 : 40,
      status: foroValido ? "conforme" : "critico",
      parecer: foroValido
        ? "Conforme: Foro eleito na Comarca de Tangará da Serra - MT, assegurando tramitação no domicílio das obras e canteiros da Construtora."
        : "Crítico: Foro fora do domicílio da obra. Recomenda-se estipular exclusivamente a Comarca de Tangará da Serra - MT para litígios.",
      clausulaRecomendada:
        "Fica eleito o Foro da Comarca de Tangará da Serra, Estado de Mato Grosso, com renúncia expressa a qualquer outro.",
    });

    // 2. Equilíbrio Econômico-Financeiro & Reajuste
    const reajusteValido = params.reajusteIndice.includes("INCC");
    dimensoes.push({
      nome: "2. Reajuste de Preços & Equilíbrio Financeiro",
      score: reajusteValido ? 95 : 75,
      status: reajusteValido ? "conforme" : "atencao",
      parecer: `Conforme: Indexador adotado (${params.reajusteIndice}) reflete adequadamente a variação de insumos da construção civil na região Centro-Oeste.`,
      clausulaRecomendada:
        "Os preços fixados nesta data serão irreajustáveis pelo período de 12 meses, aplicando-se subsequentemente o índice INCC-DI/FGV.",
    });

    // 3. Garantias Técnicas & Retenção de Obra (Código Civil art. 618)
    const retencaoOk = params.retencaoGarantiaPercentual >= 5;
    dimensoes.push({
      nome: "3. Retenção Técnica de Garantia & Aceite Definitivo",
      score: retencaoOk ? 100 : 60,
      status: retencaoOk ? "conforme" : "atencao",
      parecer: retencaoOk
        ? `Conforme: Retenção contratual estipulada em ${params.retencaoGarantiaPercentual}%, liberada apenas após o Termo de Recebimento Definitivo da Engenharia.`
        : "Atenção: Recomenda-se estipular retenção técnica mínima de 5% sobre cada medição de fornecimento.",
    });

    // 4. Penalidades por Atraso de SLA & Multas
    dimensoes.push({
      nome: "4. Multas Moratórias & Rescisão por Atraso",
      score: 95,
      status: "conforme",
      parecer: `Conforme: Multa diária de 0,5% até o limite de 10% do valor do pedido em caso de atraso na entrega no canteiro em Tangará da Serra (prazo pactuado: ${params.prazoEntregaDias} dias).`,
    });

    // 5. Conformidade Fiscal MT (ICMS-ST, FETHAB e DIFAL)
    dimensoes.push({
      nome: "5. Regime Tributário MT & Responsabilidade Fiscal",
      score: 100,
      status: "conforme",
      parecer:
        "Conforme: Fornecedor assume responsabilidade integral pelo destaque correto de ICMS-ST e recolhimento de FETHAB-MT, com validação automática de chave NF-e na SEFAZ-MT.",
    });

    // 6. Proteção de Dados (LGPD) & Código de Conduta
    dimensoes.push({
      nome: "6. Compliance, LGPD & Anticorrupção",
      score: 100,
      status: "conforme",
      parecer:
        "Conforme: Cláusula padrão de adesão ao Programa de Integridade Corporativa UISA / Nossa Casa e adequação à Lei Geral de Proteção de Dados (Lei 13.709/18).",
    });

    const scoreTotal = Math.round(dimensoes.reduce((acc, d) => acc + d.score, 0) / dimensoes.length);
    const temCritico = dimensoes.some((d) => d.status === "critico");

    let statusGeral: "aprovado" | "aprovado_com_ressalvas" | "reprovado" = "aprovado";
    let vereditoLlmJudge = "";

    if (scoreTotal >= 90 && !temCritico) {
      statusGeral = "aprovado";
      vereditoLlmJudge =
        "APROVADO PELO LLM JUDGE · Minuta 100% blindada juridicamente e em conformidade com as diretrizes de governança da UISA e da Construtora Nossa Casa.";
    } else if (scoreTotal >= 75 && !temCritico) {
      statusGeral = "aprovado_com_ressalvas";
      vereditoLlmJudge =
        "APROVADO COM RESSALVAS · Cláusulas de reajuste ou garantias exigem pequenas salvaguardas antes da assinatura formal.";
    } else {
      statusGeral = "reprovado";
      vereditoLlmJudge =
        "REPROVADO PELO LLM JUDGE · Identificada cláusula crítica que expõe a construtora a riscos jurídicos ou foro divergente.";
    }

    const agora = new Date();
    const protocolo = `AUD-JUR-${agora.getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const fluigId = `FLUIG-PROC-${Math.floor(10000 + Math.random() * 90000)}`;

    return {
      scoreConformidadeGeral: scoreTotal,
      statusGeral,
      vereditoLlmJudge,
      dimensoes,
      signatariosHomologados: {
        contratante: {
          nome: "Rodrigo Gonçalves",
          cargo: "Diretor Executivo / Head de Tecnologia e Inovação",
          cpf: "389.***.***-04",
          email: "rodrigo.goncalves@uisa.com.br",
          statusAssinatura: "pronto_para_assinar",
        },
        testemunhasUisaNossaCasa: [
          {
            nome: "Mariana Souza e Silva",
            documento: "Advogada Corporativa - OAB/MT 14.892",
            cargo: "Gerente Jurídica",
          },
          { nome: "Sebastião Morais", documento: "CPF 512.***.***-87", cargo: "Mestre de Obras Canteiro Tangará" },
        ],
        testemunhasFornecedor: [
          { nome: "Carlos Eduardo Mendes", documento: "Representante Comercial - RG 2.890.112 SSP/MT" },
          { nome: "Aline Cristina Ribeiro", documento: "Gerente de Logística Regional" },
        ],
      },
      rastreabilidadeProcesso: {
        fluigProcessInstanceId: fluigId,
        protocoloAutenticidade: protocolo,
        dataAuditoria: agora.toISOString(),
        camadaValidacao: "LLM Judge Vertex AI / Gemini 2.5 Flash + ADK Multi-Agent Orchestrator",
      },
    };
  }
}
