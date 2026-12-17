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
  /** Sem medição de exemplo: as medições reais ficam no motor (construtora.medicoes), por obra. */
  private static medicoesDb: BoletimMedicao[] = [];

  /**
   * Audita a regularidade de CNDs de um fornecedor ou empreiteiro
   */
  public static auditarCnds(_cnpj: string): {
    regular: boolean;
    certidoes: CndFiscal[];
    parecer: string;
  } {
    // Nenhuma certidão é presumida: a situação vem só das certidões anexadas em Suprimentos > CND,
    // emitidas nos portais oficiais (Receita/PGFN, SEFAZ-MT, Caixa/FGTS, TST).
    return {
      regular: false,
      certidoes: [],
      parecer: "Nenhuma certidão registrada para este CNPJ. Anexe as certidões emitidas nos portais oficiais.",
    };
  }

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
    medicao.comprovanteLiquidacaoPix = `PIX-${Date.now()}-TGA-NOSSA_GUIMARAES`;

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

    // Só o que vem das medições registradas; compras, economia, CND e SLA vêm dos painéis próprios (sem número fixo).
    return {
      totalComprasCentavos: 0,
      economiaTcoCentavos: 0,
      totalRetencoesCustodiaCentavos,
      totalMedicoesPagasCentavos,
      fornecedoresRegularesCnd: 0,
      fornecedoresTotal: 0,
      indiceSlaTangara: 0,
      dataCalculo: new Date().toISOString(),
    };
  }
}
