import { randomUUID } from "node:crypto";
import { definirModulo, type FerramentaAgente, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { z } from "zod";

import { parseOFX } from "./conciliacao/ofx.ts";
import { sugerirConciliacao } from "./conciliacao/servico.ts";
import {
  calcularDRE,
  calcularFluxoCaixa,
  calcularResumo,
  dividirEmParcelas,
  type LancamentoRegistro,
  validarRateio,
} from "./razao/servico.ts";
import { calcularTaxaMdr, type ModalidadePagamentoTef } from "./tef/servico.ts";
import { validarMalote } from "./tesouraria/servico.ts";

export * from "./conciliacao/ofx.ts";
export * from "./conciliacao/servico.ts";
export * from "./erp-financeiro-construcao.ts";
export * from "./razao/servico.ts";
export * as schemaFinanceiro from "./schema.ts";
export * from "./tef/servico.ts";
export * from "./tesouraria/servico.ts";

export interface ExtratoLinhaMemoria {
  id: string;
  tenantId: string;
  empresaId: string;
  contaId: string;
  fitid: string;
  data: string;
  valor: number;
  tipo: "DEBIT" | "CREDIT";
  descricao: string;
  documento?: string;
  status: "pendente" | "conciliado" | "ignorado";
  lancamentoId?: string;
}

export interface MaloteMemoria {
  id: string;
  tenantId: string;
  empresaId: string;
  lojaId?: string | null;
  numeroLacre: string;
  transportadora?: string;
  valorCedulas: number;
  valorMoedas: number;
  valorTotal: number;
  responsavel: string;
  status: "aberto" | "em_custodia" | "depositado" | "conferido";
  criadoEm: string;
}

export class RepositorioFinanceiroMemoria {
  lancamentos: LancamentoRegistro[] = [];
  extratoLinhasMemoria: ExtratoLinhaMemoria[] = [];
  malotesMemoria: MaloteMemoria[] = [];
  fechamentosMemoria: Record<string, unknown>[] = [];

  limpar() {
    this.lancamentos = [];
    this.extratoLinhasMemoria = [];
    this.malotesMemoria = [];
    this.fechamentosMemoria = [];
  }
}

export const repositorioMemoriaFinanceiro = new RepositorioFinanceiroMemoria();

export const roteadorFinanceiro = router({
  resumo: procedimentoComPermissao("financeiro.ler")
    .input(z.object({ empresaId: z.string().uuid(), dataReferencia: z.string().optional() }))
    .query(async ({ input, ctx }) => {
      const hoje = input.dataReferencia || new Date().toISOString().slice(0, 10);
      const lancs = repositorioMemoriaFinanceiro.lancamentos.filter(
        (l) => l.tenantId === ctx.tenantId && l.empresaId === input.empresaId,
      );
      return calcularResumo(lancs, hoje);
    }),

  fluxo: procedimentoComPermissao("financeiro.ler")
    .input(z.object({ empresaId: z.string().uuid(), meses: z.number().min(1).max(24).default(6) }))
    .query(async ({ input, ctx }) => {
      const lancs = repositorioMemoriaFinanceiro.lancamentos.filter(
        (l) => l.tenantId === ctx.tenantId && l.empresaId === input.empresaId,
      );
      return calcularFluxoCaixa(lancs, input.meses);
    }),

  dre: procedimentoComPermissao("financeiro.ler")
    .input(
      z.object({
        empresaId: z.string().uuid(),
        inicio: z.string(),
        fim: z.string(),
        regime: z.enum(["competencia", "caixa"]).default("competencia"),
      }),
    )
    .query(async ({ input, ctx }) => {
      const lancs = repositorioMemoriaFinanceiro.lancamentos.filter(
        (l) => l.tenantId === ctx.tenantId && l.empresaId === input.empresaId,
      );
      return calcularDRE(lancs, input.inicio, input.fim, input.regime);
    }),

  listarLancamentos: procedimentoComPermissao("financeiro.ler")
    .input(
      z.object({
        empresaId: z.string().uuid(),
        tipo: z.enum(["receita", "despesa"]).optional(),
        status: z.enum(["pendente", "pago", "cancelado"]).optional(),
        inicio: z.string().optional(),
        fim: z.string().optional(),
      }),
    )
    .query(async ({ input, ctx }) => {
      return repositorioMemoriaFinanceiro.lancamentos.filter((l) => {
        if (l.tenantId !== ctx.tenantId || l.empresaId !== input.empresaId) return false;
        if (input.tipo && l.tipo !== input.tipo) return false;
        if (input.status && l.status !== input.status) return false;
        if (input.inicio && l.vencimento < input.inicio) return false;
        if (input.fim && l.vencimento > input.fim) return false;
        return true;
      });
    }),

  criarLancamento: procedimentoComPermissao("financeiro.operar")
    .input(
      z.object({
        empresaId: z.string().uuid(),
        tipo: z.enum(["receita", "despesa"]),
        categoria: z.string().min(2),
        descricao: z.string().min(3),
        valor: z.number().positive(),
        dataCompetencia: z.string(),
        vencimento: z.string(),
        status: z.enum(["pendente", "pago"]).default("pendente"),
        pagoEm: z.string().optional(),
        meioPagamento: z.string().optional(),
        natureza: z.enum(["avulso", "pagar", "receber"]).default("avulso"),
        contraparteTipo: z.enum(["cliente", "fornecedor", "funcionario", "outro"]).optional(),
        contraparteNome: z.string().optional(),
        lojaId: z.string().uuid().optional(),
        centroCustoId: z.string().uuid().optional(),
        meses: z.number().min(1).max(120).default(1),
        parcelarTotal: z.boolean().default(false),
        rateio: z
          .array(
            z.object({
              centroCustoId: z.string(),
              percentual: z.number(),
            }),
          )
          .optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      if (input.rateio && !validarRateio(input.rateio)) {
        throw new Error("A soma dos percentuais do rateio deve ser exatamente 100%.");
      }

      const parcelas = dividirEmParcelas(input.valor, input.meses, input.vencimento, input.parcelarTotal);
      const serieId = parcelas.length > 1 ? randomUUID() : undefined;
      const criados: LancamentoRegistro[] = [];

      for (const p of parcelas) {
        const id = randomUUID();
        const chave = `${ctx.tenantId}:${input.empresaId}:${id}`;
        const agora = new Date().toISOString();

        const registro: LancamentoRegistro = {
          id,
          tenantId: ctx.tenantId,
          empresaId: input.empresaId,
          lojaId: input.lojaId,
          tipo: input.tipo,
          categoria: input.categoria,
          centroCustoId: input.centroCustoId,
          descricao: parcelas.length > 1 ? `${input.descricao} (${p.parcela}/${parcelas.length})` : input.descricao,
          valor: p.valor,
          dataCompetencia: input.dataCompetencia,
          vencimento: p.vencimento,
          status: input.status,
          pagoEm: input.status === "pago" ? input.pagoEm || agora : null,
          meioPagamento: input.meioPagamento,
          natureza: input.natureza,
          contraparteTipo: input.contraparteTipo,
          contraparteNome: input.contraparteNome,
          origem: "manual",
          chave,
          automatico: false,
          serieId,
          parcela: p.parcela,
          parcelas: parcelas.length,
          rateio: input.rateio,
          criadoPor: ctx.usuarioId || "sistema",
          criadoEm: agora,
          atualizadoEm: agora,
        };

        repositorioMemoriaFinanceiro.lancamentos.push(registro);
        criados.push(registro);
      }

      return { sucesso: true, quantidade: criados.length, lancamentos: criados };
    }),

  baixarLancamento: procedimentoComPermissao("financeiro.operar")
    .input(
      z.object({
        id: z.string().uuid(),
        empresaId: z.string().uuid(),
        meioPagamento: z.string(),
        pagoEm: z.string().optional(),
        contaBancariaId: z.string().uuid().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const item = repositorioMemoriaFinanceiro.lancamentos.find(
        (l) => l.id === input.id && l.tenantId === ctx.tenantId && l.empresaId === input.empresaId,
      );
      if (!item) throw new Error("Lançamento não encontrado.");
      if (item.status === "pago") throw new Error("Lançamento já se encontra quitado/pago.");

      const agora = new Date().toISOString();
      item.status = "pago";
      item.pagoEm = input.pagoEm || agora;
      item.meioPagamento = input.meioPagamento;
      item.contaBancariaId = input.contaBancariaId;
      item.atualizadoEm = agora;

      return { sucesso: true, lancamento: item };
    }),

  cancelarLancamento: procedimentoComPermissao("financeiro.operar")
    .input(
      z.object({
        id: z.string().uuid(),
        empresaId: z.string().uuid(),
        motivo: z.string().min(5),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const item = repositorioMemoriaFinanceiro.lancamentos.find(
        (l) => l.id === input.id && l.tenantId === ctx.tenantId && l.empresaId === input.empresaId,
      );
      if (!item) throw new Error("Lançamento não encontrado.");
      if (item.status === "pago") {
        throw new Error("Lançamento pago não pode ser cancelado diretamente: utilize estorno contábil.");
      }

      const agora = new Date().toISOString();
      item.status = "cancelado";
      item.canceladoEm = agora;
      item.canceladoPor = ctx.usuarioId || "sistema";
      item.motivoCancelamento = input.motivo;
      item.atualizadoEm = agora;

      return { sucesso: true, lancamento: item };
    }),

  estornarLancamento: procedimentoComPermissao("financeiro.operar")
    .input(
      z.object({
        id: z.string().uuid(),
        empresaId: z.string().uuid(),
        motivo: z.string().min(5),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const original = repositorioMemoriaFinanceiro.lancamentos.find(
        (l) => l.id === input.id && l.tenantId === ctx.tenantId && l.empresaId === input.empresaId,
      );
      if (!original) throw new Error("Lançamento original não encontrado.");
      if (original.status !== "pago") throw new Error("Apenas lançamentos pagos podem ser estornados.");

      const agora = new Date().toISOString();
      const idEstorno = randomUUID();
      const tipoOposto = original.tipo === "receita" ? "despesa" : "receita";

      const estorno: LancamentoRegistro = {
        id: idEstorno,
        tenantId: ctx.tenantId,
        empresaId: input.empresaId,
        lojaId: original.lojaId,
        tipo: tipoOposto,
        categoria: "Devoluções de Vendas e Estornos",
        centroCustoId: original.centroCustoId,
        descricao: `Estorno contábil ref: ${original.descricao} - Motivo: ${input.motivo}`,
        valor: original.valor,
        dataCompetencia: agora.slice(0, 10),
        vencimento: agora.slice(0, 10),
        status: "pago",
        pagoEm: agora,
        meioPagamento: original.meioPagamento,
        natureza: "avulso",
        origem: "estorno",
        origemId: original.id,
        estornoDe: original.id,
        chave: `${ctx.tenantId}:${input.empresaId}:${idEstorno}`,
        automatico: true,
        criadoPor: ctx.usuarioId || "sistema",
        criadoEm: agora,
        atualizadoEm: agora,
      };

      repositorioMemoriaFinanceiro.lancamentos.push(estorno);
      return { sucesso: true, estorno };
    }),

  conciliacao: router({
    importarOfx: procedimentoComPermissao("financeiro.conciliar")
      .input(
        z.object({
          empresaId: z.string().uuid(),
          contaId: z.string().uuid(),
          conteudoOfx: z.string(),
        }),
      )
      .mutation(async ({ input, ctx }) => {
        const resultado = parseOFX(input.conteudoOfx);
        for (const t of resultado.transacoes) {
          repositorioMemoriaFinanceiro.extratoLinhasMemoria.push({
            id: randomUUID(),
            tenantId: ctx.tenantId,
            empresaId: input.empresaId,
            contaId: input.contaId,
            fitid: t.fitid,
            data: t.data,
            valor: t.valor,
            tipo: t.tipo,
            descricao: t.descricao,
            documento: t.documento,
            status: "pendente",
          });
        }
        return {
          sucesso: true,
          sha256: resultado.sha256,
          totalTransacoes: resultado.transacoes.length,
          saldoFinal: resultado.saldoFinal,
          inicio: resultado.inicio,
          fim: resultado.fim,
        };
      }),

    sugerir: procedimentoComPermissao("financeiro.conciliar")
      .input(z.object({ empresaId: z.string().uuid(), contaId: z.string().uuid() }))
      .query(async ({ input, ctx }) => {
        const linhas = repositorioMemoriaFinanceiro.extratoLinhasMemoria.filter(
          (l) =>
            l.tenantId === ctx.tenantId &&
            l.empresaId === input.empresaId &&
            l.contaId === input.contaId &&
            l.status === "pendente",
        );
        const pendentes = repositorioMemoriaFinanceiro.lancamentos.filter(
          (l) => l.tenantId === ctx.tenantId && l.empresaId === input.empresaId && l.status === "pendente",
        );
        return sugerirConciliacao(linhas, pendentes);
      }),
  }),

  tef: router({
    calcularMdr: procedimentoComPermissao("financeiro.ler")
      .input(
        z.object({
          adquirenteId: z.string().default("infinitepay"),
          modalidade: z.enum(["debito", "credito_avista", "credito_parcelado", "pix"]),
          valorBruto: z.number().positive(),
          parcelas: z.number().min(1).max(12).default(1),
        }),
      )
      .query(async ({ input }) => {
        return calcularTaxaMdr(
          input.adquirenteId,
          input.modalidade as ModalidadePagamentoTef,
          input.valorBruto,
          input.parcelas,
        );
      }),
  }),

  tesouraria: router({
    criarMalote: procedimentoComPermissao("financeiro.operar")
      .input(
        z.object({
          empresaId: z.string().uuid(),
          numeroLacre: z.string(),
          transportadora: z.string().default("BRINKS"),
          valorCedulas: z.number().min(0),
          valorMoedas: z.number().min(0),
          responsavel: z.string(),
        }),
      )
      .mutation(async ({ input, ctx }) => {
        const val = validarMalote(input);
        if (!val.valido) throw new Error(val.erro);

        const malote: MaloteMemoria = {
          id: randomUUID(),
          tenantId: ctx.tenantId,
          ...input,
          valorTotal: val.total,
          status: "aberto",
          criadoEm: new Date().toISOString(),
        };

        repositorioMemoriaFinanceiro.malotesMemoria.push(malote);
        return { sucesso: true, malote };
      }),
  }),
});

const entradaResumo = z.object({
  empresaId: z.string().uuid().describe("ID da empresa do grupo para apuração dos indicadores"),
});

export const ferramentaResumoFinanceiro: FerramentaAgente<typeof entradaResumo> = {
  nome: "consultar_resumo_financeiro",
  descricao:
    "Consulta o resumo financeiro atualizado da empresa: liquidez em caixa/contas, títulos a pagar (hoje e vencidos), títulos a receber e EBITDA consolidado.",
  permissao: "financeiro.ler",
  efeitoColateral: false,
  entrada: entradaResumo,
  async executar(ctx, entrada: z.infer<typeof entradaResumo>) {
    const lancs = repositorioMemoriaFinanceiro.lancamentos.filter(
      (l) => l.tenantId === ctx.tenantId && l.empresaId === entrada.empresaId,
    );
    const hoje = new Date().toISOString().slice(0, 10);
    return calcularResumo(lancs, hoje);
  },
};

const entradaDre = z.object({
  empresaId: z.string().uuid().describe("ID da empresa"),
  inicio: z.string().describe("Data inicial (YYYY-MM-DD)"),
  fim: z.string().describe("Data final (YYYY-MM-DD)"),
  regime: z.enum(["competencia", "caixa"]).default("competencia"),
});

export const ferramentaDreEmpresa: FerramentaAgente<typeof entradaDre> = {
  nome: "consultar_dre_empresa",
  descricao:
    "Calcula e retorna a Demonstração do Resultado do Exercício (DRE) detalhada por categoria contábil e margem EBITDA para qualquer empresa ou obra.",
  permissao: "financeiro.ler",
  efeitoColateral: false,
  entrada: entradaDre,
  async executar(ctx, entrada: z.infer<typeof entradaDre>) {
    const lancs = repositorioMemoriaFinanceiro.lancamentos.filter(
      (l) => l.tenantId === ctx.tenantId && l.empresaId === entrada.empresaId,
    );
    return calcularDRE(lancs, entrada.inicio, entrada.fim, entrada.regime);
  },
};

export const moduloFinanceiro = definirModulo({
  nome: "financeiro",
  versao: "0.1.0",
  descricao: "Módulo ERP Financeiro, Razão Contábil Único, Conciliação Bancária OFX e TEF da CasaNossa",
  dependeDe: ["core"],
  permissoes: ["financeiro.ler", "financeiro.operar", "financeiro.fechar", "financeiro.conciliar", "financeiro.admin"],
  eventosPublicados: [
    "financeiro.lancamento.criado",
    "financeiro.lancamento.baixado",
    "financeiro.lancamento.cancelado",
    "financeiro.fechamento.concluido",
    "financeiro.conciliacao.efetuada",
  ],
  router: roteadorFinanceiro,
  ferramentas: [ferramentaResumoFinanceiro, ferramentaDreEmpresa],
});

export type {
  AgingDuplicatas,
  BalanceteVerificacaoLinha,
  BoletoHibridoFebraban,
  ClassificacaoFiscalIa,
  DreCorporativaGrupo,
  HoleriteFuncionario,
  IndicadoresBiExecutivo,
  ItemEstoqueAbc,
  ItemExtratoOfx,
} from "./erp-avancado.ts";
export {
  apurarDreEbitdaCorporativa,
  calcularAgingTitulos,
  calcularCurvaAbcEstoque,
  calcularFolhaPagamento,
  calcularIndicadoresBi,
  classificarFiscalmentePorIa,
  conciliarExtratoOfx,
  emitirBoletoHibrido,
  gerarPacoteFechamentoContabil,
} from "./erp-avancado.ts";
export * from "./erp-financeiro-construcao.ts";
