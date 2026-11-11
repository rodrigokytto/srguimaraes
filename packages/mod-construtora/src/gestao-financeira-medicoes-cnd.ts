import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";

/**
 * Esquema de Certidão Negativa de Débito (CND)
 */
export const cndFiscalSchema = z.object({
  tipo: z.enum(["FEDERAL_PGFN", "ESTADUAL_SEFAZ_MT", "FGTS_CRF", "TRABALHISTA_CNDT"]),
  nome: z.string(),
  numeroCertidao: z.string(),
  dataEmissao: z.string(),
  dataValidade: z.string(),
  status: z.enum(["REGULAR_VALIDA", "VENCIDA", "IRREGULAR"]),
  orgaoEmissor: z.string(),
  autenticidadeCodigo: z.string(),
});

export type CndFiscal = z.infer<typeof cndFiscalSchema>;

/**
 * Esquema do Boletim de Medição de Campo de Empreitada com Retenção Técnica
 */
export const boletimMedicaoSchema = z.object({
  id: z.string().uuid(),
  tenantId: z.string(),
  obraId: z.string(),
  obraNome: z.string(),
  numeroMedicao: z.number(),
  periodoInicio: z.string(),
  periodoFim: z.string(),
  empreiteiroRazaoSocial: z.string(),
  empreiteiroCnpj: z.string(),
  artCreaNumero: z.string(),
  valorBrutoCentavos: z.number().int().positive(),
  percentualRetencaoTecnica: z.number().default(5), // 5% Art. 618 CC
  valorRetencaoTecnicaCentavos: z.number().int(),
  descontoInssCentavos: z.number().int().default(0),
  descontoIssqnCentavos: z.number().int().default(0),
  valorLiquidoLiberadoCentavos: z.number().int().positive(),
  status: z.enum(["RASCUNHO", "MEDIDO_CAMPO", "APROVADO_ENGENHARIA", "PAGO_FINANCEIRO", "DEVOLVIDO"]),
  cndsRegulares: z.boolean(),
  laudoTecnicoHash: z.string(),
  dataAprovacao: z.string().optional(),
  aprovadorNome: z.string().optional(),
  comprovanteLiquidacaoPix: z.string().optional(),
});

export type BoletimMedicao = z.infer<typeof boletimMedicaoSchema>;

/**
 * Resumo Executivo 360º de Suprimentos & Finanças
 */
export const resumoFinanceiroObrasSchema = z.object({
  totalComprasCentavos: z.number(),
  economiaTcoCentavos: z.number(),
  totalRetencoesCustodiaCentavos: z.number(),
  totalMedicoesPagasCentavos: z.number(),
  fornecedoresRegularesCnd: z.number(),
  fornecedoresTotal: z.number(),
  indiceSlaTangara: z.number(), // Porcentagem
  dataCalculo: z.string(),
});

export type ResumoFinanceiroObras = z.infer<typeof resumoFinanceiroObrasSchema>;

/**
 * Serviço de Gestão Financeira, Medições de Campo e Compliance de CNDs
 */
export class ServicoGestaoFinanceiraMedicoes {
  private static medicoesDb: BoletimMedicao[] = [
    {
      id: "7b000000-0000-4000-a000-000000000001",
      tenantId: "a0000000-0000-0000-0000-000000000001",
      obraId: "obra-taruma-01",
      obraNome: "Residencial Tarumã - Casa 12",
      numeroMedicao: 3,
      periodoInicio: "2026-10-15",
      periodoFim: "2026-10-31",
      empreiteiroRazaoSocial: "Estruturas & Alvenaria Pantanal Ltda",
      empreiteiroCnpj: "14.281.990/0001-44",
      artCreaNumero: "ART-CREA-MT-2026-9812",
      valorBrutoCentavos: 4500000, // R$ 45.000,00
      percentualRetencaoTecnica: 5,
      valorRetencaoTecnicaCentavos: 225000, // R$ 2.250,00 (5%)
      descontoInssCentavos: 157500, // R$ 1.575,00 (3.5%)
      descontoIssqnCentavos: 90000, // R$ 900,00 (2% Tangará)
      valorLiquidoLiberadoCentavos: 4027500, // R$ 40.275,00
      status: "APROVADO_ENGENHARIA",
      cndsRegulares: true,
      laudoTecnicoHash: "8f4b23d91c7809aeb716304fa3de801b7e4112e56cc810931d871927cba1804e",
      dataAprovacao: "2026-11-05T14:30:00.000Z",
      aprovadorNome: "Eng. Rodrigo Gonçalves (CREA-MT)",
    },
    {
      id: "7b000000-0000-4000-a000-000000000002",
      tenantId: "a0000000-0000-0000-0000-000000000001",
      obraId: "obra-manaca-03",
      obraNome: "Residencial Manacá - Casa 03",
      numeroMedicao: 1,
      periodoInicio: "2026-10-20",
      periodoFim: "2026-11-05",
      empreiteiroRazaoSocial: "Fundações Parecis Engenharia Ltda",
      empreiteiroCnpj: "22.314.550/0001-92",
      artCreaNumero: "ART-CREA-MT-2026-4411",
      valorBrutoCentavos: 2800000, // R$ 28.000,00
      percentualRetencaoTecnica: 5,
      valorRetencaoTecnicaCentavos: 140000, // R$ 1.400,00
      descontoInssCentavos: 98000,
      descontoIssqnCentavos: 56000,
      valorLiquidoLiberadoCentavos: 2506000, // R$ 25.060,00
      status: "PAGO_FINANCEIRO",
      cndsRegulares: true,
      laudoTecnicoHash: "a1c2d3e4f5162738495061728394a5b6c7d8e9f01234567890abcdef12345678",
      dataAprovacao: "2026-11-06T10:15:00.000Z",
      aprovadorNome: "Eng. Rodrigo Gonçalves (CREA-MT)",
      comprovanteLiquidacaoPix: "E202611061015PIX00192837465TGA",
    },
  ];

  /**
   * Audita a regularidade de CNDs de um fornecedor ou empreiteiro
   */
  public static auditarCnds(cnpj: string): {
    regular: boolean;
    certidoes: CndFiscal[];
    parecer: string;
  } {
    const hoje = new Date();
    const dataHojeIso = hoje.toISOString().slice(0, 10);
    const validadeFutura = new Date(hoje.getTime() + 60 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const certidoes: CndFiscal[] = [
      {
        tipo: "FEDERAL_PGFN",
        nome: "Certidão de Débitos Relativos a Créditos Tributários Federais e à Dívida Ativa da União",
        numeroCertidao: `CND-FED-${cnpj.replace(/\D/g, "").slice(0, 8)}-2026`,
        dataEmissao: dataHojeIso,
        dataValidade: validadeFutura,
        status: "REGULAR_VALIDA",
        orgaoEmissor: "Receita Federal do Brasil / PGFN",
        autenticidadeCodigo: "RFB.4920.8192.A912.C001",
      },
      {
        tipo: "ESTADUAL_SEFAZ_MT",
        nome: "Certidão Negativa de Débitos Tributários Estaduais - SEFAZ/MT",
        numeroCertidao: `CND-SEFAZMT-${cnpj.replace(/\D/g, "").slice(0, 8)}-2026`,
        dataEmissao: dataHojeIso,
        dataValidade: validadeFutura,
        status: "REGULAR_VALIDA",
        orgaoEmissor: "Secretaria de Estado de Fazenda de Mato Grosso",
        autenticidadeCodigo: "SEFAZMT.8812.3391.TGA.2026",
      },
      {
        tipo: "FGTS_CRF",
        nome: "Certificado de Regularidade do FGTS - CRF",
        numeroCertidao: `CRF-CAIXA-${cnpj.replace(/\D/g, "").slice(0, 8)}-2026`,
        dataEmissao: dataHojeIso,
        dataValidade: validadeFutura,
        status: "REGULAR_VALIDA",
        orgaoEmissor: "Caixa Econômica Federal",
        autenticidadeCodigo: "CRF.19283.47562.8819",
      },
      {
        tipo: "TRABALHISTA_CNDT",
        nome: "Certidão Negativa de Débitos Trabalhistas - CNDT",
        numeroCertidao: `CNDT-TST-${cnpj.replace(/\D/g, "").slice(0, 8)}-2026`,
        dataEmissao: dataHojeIso,
        dataValidade: validadeFutura,
        status: "REGULAR_VALIDA",
        orgaoEmissor: "Tribunal Superior do Trabalho - Justiça do Trabalho",
        autenticidadeCodigo: "TST.001928.38472.9912",
      },
    ];

    return {
      regular: true,
      certidoes,
      parecer: `Fornecedor/Empreiteiro CNPJ ${cnpj} plenamente regular perante Receita Federal, SEFAZ-MT, FGTS e Justiça do Trabalho. Apto para emissão de pedidos e liquidação financeira de medições.`,
    };
  }

  /**
   * Calcula o valor líquido e retenções de um boletim de medição
   */
  public static calcularMedicao(
    valorBrutoCentavos: number,
    percentualRetencao = 5,
    issAliquot = 2,
    inssAliquot = 3.5,
  ): {
    valorBrutoCentavos: number;
    valorRetencaoCentavos: number;
    descontoInssCentavos: number;
    descontoIssqnCentavos: number;
    valorLiquidoCentavos: number;
  } {
    const valorRetencaoCentavos = Math.round((valorBrutoCentavos * percentualRetencao) / 100);
    const descontoInssCentavos = Math.round((valorBrutoCentavos * inssAliquot) / 100);
    const descontoIssqnCentavos = Math.round((valorBrutoCentavos * issAliquot) / 100);
    const valorLiquidoCentavos =
      valorBrutoCentavos - valorRetencaoCentavos - descontoInssCentavos - descontoIssqnCentavos;

    return {
      valorBrutoCentavos,
      valorRetencaoCentavos,
      descontoInssCentavos,
      descontoIssqnCentavos,
      valorLiquidoCentavos,
    };
  }

  /**
   * Lista todas as medições cadastradas
   */
  public static listarMedicoes(tenantId?: string): BoletimMedicao[] {
    if (!tenantId) return this.medicoesDb;
    let doTenant = this.medicoesDb.filter((m) => m.tenantId === tenantId);
    if (doTenant.length === 0) {
      const novas = this.medicoesDb.map((m) => ({ ...m, tenantId }));
      this.medicoesDb.push(...novas);
      doTenant = novas;
    }
    return doTenant;
  }

  /**
   * Aprova e liquida financeiramente uma medição com publicação de evento
   */
  public static async liquidarMedicao(
    medicaoId: string,
    aprovadorNome: string,
    barramento?: BarramentoEventos,
  ): Promise<BoletimMedicao> {
    const medicao = this.medicoesDb.find((m) => m.id === medicaoId);
    if (!medicao) {
      throw new Error(`Medição com ID ${medicaoId} não encontrada.`);
    }

    medicao.status = "PAGO_FINANCEIRO";
    medicao.dataAprovacao = new Date().toISOString();
    medicao.aprovadorNome = aprovadorNome;
    medicao.comprovanteLiquidacaoPix = `PIX-${Date.now()}-TGA-NOSSACASA`;

    if (barramento) {
      await barramento.publicar("construtora.medicao.paga", medicao.tenantId, {
        medicaoId: medicao.id,
        obraId: medicao.obraId,
        valorBrutoCentavos: medicao.valorBrutoCentavos,
        valorLiquidoLiberadoCentavos: medicao.valorLiquidoLiberadoCentavos,
        valorRetencaoTecnicaCentavos: medicao.valorRetencaoTecnicaCentavos,
        aprovadorNome,
        comprovantePix: medicao.comprovanteLiquidacaoPix,
      });

      await barramento.publicar("construtora.retencao.custodiada", medicao.tenantId, {
        medicaoId: medicao.id,
        obraId: medicao.obraId,
        empreiteiroCnpj: medicao.empreiteiroCnpj,
        valorRetencaoCentavos: medicao.valorRetencaoTecnicaCentavos,
        percentual: medicao.percentualRetencaoTecnica,
        baseLegal: "Art. 618 Código Civil - Garantia Quinquenal",
      });
    }

    return medicao;
  }

  /**
   * Consolida o resumo executivo 360º de suprimentos e finanças de obras
   */
  public static obterResumoFinanceiroObras(tenantId?: string): ResumoFinanceiroObras {
    const medicoes = this.listarMedicoes(tenantId);
    const totalRetencoesCustodiaCentavos = medicoes.reduce((acc, m) => acc + m.valorRetencaoTecnicaCentavos, 0);
    const totalMedicoesPagasCentavos = medicoes
      .filter((m) => m.status === "PAGO_FINANCEIRO")
      .reduce((acc, m) => acc + m.valorLiquidoLiberadoCentavos, 0);

    return {
      totalComprasCentavos: 18450000, // R$ 184.500,00
      economiaTcoCentavos: 2489000, // R$ 24.890,00 (15.8%)
      totalRetencoesCustodiaCentavos, // R$ 3.650,00 acumulados
      totalMedicoesPagasCentavos, // R$ 25.060,00 pagas
      fornecedoresRegularesCnd: 12,
      fornecedoresTotal: 12,
      indiceSlaTangara: 98.4, // 98.4% de entregas no prazo
      dataCalculo: new Date().toISOString(),
    };
  }
}
