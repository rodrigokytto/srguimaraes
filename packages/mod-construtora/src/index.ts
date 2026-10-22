import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, type FerramentaAgente, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

export type StatusObra =
  | "planejamento"
  | "orcamento"
  | "em_obra"
  | "pronta_venda"
  | "vendida"
  | "entregue"
  | "garantia";
export type TipoObra = "casa_venda" | "encomenda" | "reforma";
export type StatusMedicao = "rascunho" | "enviada" | "aprovada" | "rejeitada";
export interface Obra {
  id: string;
  nome: string;
  tipo: TipoObra;
  bairro?: string;
  lote?: string;
  areaM2?: number;
  valorContrato?: number;
  custoPrevisto: number;
  custoRealizado: number;
  status: StatusObra;
  previsaoEntrega?: string;
  publicadaEm?: string;
  criadaEm: string;
}
export interface EtapaObra {
  id: string;
  obraId: string;
  nome: string;
  ordem: number;
  previsto: number;
  realizado: number;
  status: "aberta" | "em_execucao" | "concluida";
}
export interface CompraObra {
  id: string;
  obraId: string;
  fornecedor: string;
  descricao: string;
  valor: number;
  documentoRef?: string;
  status: "solicitada" | "aprovada" | "recebida" | "cancelada";
  criadaEm: string;
}
export interface MedicaoObra {
  id: string;
  obraId: string;
  etapaId: string;
  percentual: number;
  valor: number;
  documentoRef?: string;
  status: StatusMedicao;
  criadaEm: string;
  aprovadaEm?: string;
  aprovadaPor?: string;
}
interface Config {
  repositorio: RepositorioRegistros;
  resolverEmpresa: (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
  agora?: () => Date;
}
const siteEntrada = z.object({ site: z.string().min(2).max(120) });
const permissao = (p: string) => procedimentoComPermissao(p);
export function criarModuloConstrutora(config: Config) {
  const agora = config.agora ?? (() => new Date());
  const empresa = async (tenant: string, site: string) => {
    const e = await config.resolverEmpresa(tenant, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível para esta sessão." });
    return e;
  };
  const resumo = async (tenant: string, empresaId: string) =>
    config.repositorio.transacao(tenant, async (tx) => ({
      obras: await tx.listar<Obra>("obra", empresaId),
      etapas: await tx.listar<EtapaObra>("etapa", empresaId),
      compras: await tx.listar<CompraObra>("compra", empresaId),
      medicoes: await tx.listar<MedicaoObra>("medicao", empresaId),
    }));
  const obrasRouter = router({
    resumo: permissao("construtora.ler")
      .input(siteEntrada)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const dados = await resumo(ctx.tenantId, e.id);
        const emObra = dados.obras.filter((o) => o.status === "em_obra").length;
        const pendentes = dados.medicoes.filter((m) => m.status === "enviada").length;
        return {
          empresa: e,
          modo: config.repositorio.modo,
          ...dados,
          emObra,
          medicoesPendentes: pendentes,
          custoPrevisto: dados.obras.reduce((s, o) => s + o.custoPrevisto, 0),
          custoRealizado: dados.obras.reduce((s, o) => s + o.custoRealizado, 0),
        };
      }),
    criar: permissao("construtora.obra.gravar")
      .input(
        siteEntrada.extend({
          nome: z.string().min(2).max(160),
          tipo: z.enum(["casa_venda", "encomenda", "reforma"]),
          bairro: z.string().max(120).optional(),
          lote: z.string().max(80).optional(),
          areaM2: z.number().positive().max(1_000_000).optional(),
          valorContrato: z.number().nonnegative().optional(),
          custoPrevisto: z.number().nonnegative(),
          previsaoEntrega: z.string().date().optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const obra: Obra = {
          id: randomUUID(),
          nome: input.nome,
          tipo: input.tipo,
          bairro: input.bairro,
          lote: input.lote,
          areaM2: input.areaM2,
          valorContrato: input.valorContrato,
          custoPrevisto: input.custoPrevisto,
          custoRealizado: 0,
          status: "planejamento",
          previsaoEntrega: input.previsaoEntrega,
          criadaEm: agora().toISOString(),
        };
        await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("obra", obra.id, e.id, obra));
        await ctx.eventos.publicar("construtora.obra.criada", ctx.tenantId, {
          empresaId: e.id,
          obraId: obra.id,
          nome: obra.nome,
          tipo: obra.tipo,
          bairro: obra.bairro,
          valorContrato: obra.valorContrato,
          ocorridoEm: obra.criadaEm,
        });
        return obra;
      }),
    publicarUnidade: permissao("construtora.unidade.publicar")
      .input(
        siteEntrada.extend({
          obraId: z.string().min(1),
          precoVenda: z.number().positive(),
          codigoImovel: z.string().min(2).max(80),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const obra = await config.repositorio.transacao(ctx.tenantId, (tx) =>
          tx.obter<Obra>("obra", input.obraId, e.id),
        );
        if (!obra) throw new TRPCError({ code: "NOT_FOUND", message: "Obra não encontrada." });
        if (!["pronta_venda", "em_obra"].includes(obra.status))
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Só obras em execução ou prontas podem ser publicadas.",
          });
        if (obra.publicadaEm) return obra;
        const em = agora().toISOString();
        const atual = { ...obra, publicadaEm: em };
        await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("obra", obra.id, e.id, atual));
        await ctx.eventos.publicar("construtora.unidade.publicada", ctx.tenantId, {
          empresaId: e.id,
          obraId: obra.id,
          codigoImovel: input.codigoImovel,
          nome: obra.nome,
          bairro: obra.bairro,
          precoVenda: input.precoVenda,
          ocorridoEm: em,
        });
        return atual;
      }),
  });
  const etapasRouter = router({
    criar: permissao("construtora.etapa.gravar")
      .input(
        siteEntrada.extend({
          obraId: z.string().min(1),
          nome: z.string().min(2).max(160),
          ordem: z.number().int().nonnegative(),
          previsto: z.number().nonnegative(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const obra = await config.repositorio.transacao(ctx.tenantId, (tx) =>
          tx.obter<Obra>("obra", input.obraId, e.id),
        );
        if (!obra) throw new TRPCError({ code: "NOT_FOUND", message: "Obra não encontrada." });
        const etapa: EtapaObra = {
          id: randomUUID(),
          obraId: obra.id,
          nome: input.nome,
          ordem: input.ordem,
          previsto: input.previsto,
          realizado: 0,
          status: "aberta",
        };
        await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("etapa", etapa.id, e.id, etapa));
        await ctx.eventos.publicar("construtora.etapa.criada", ctx.tenantId, {
          empresaId: e.id,
          obraId: etapa.obraId,
          etapaId: etapa.id,
          nome: etapa.nome,
          previsto: etapa.previsto,
          ocorridoEm: agora().toISOString(),
        });
        return etapa;
      }),
  });
  const comprasRouter = router({
    registrar: permissao("construtora.compra.gravar")
      .input(
        siteEntrada.extend({
          obraId: z.string().min(1),
          fornecedor: z.string().min(2).max(160),
          descricao: z.string().min(2).max(300),
          valor: z.number().nonnegative(),
          documentoRef: z.string().max(160).optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const obra = await config.repositorio.transacao(ctx.tenantId, (tx) =>
          tx.obter<Obra>("obra", input.obraId, e.id),
        );
        if (!obra) throw new TRPCError({ code: "NOT_FOUND", message: "Obra não encontrada." });
        const compra: CompraObra = {
          id: randomUUID(),
          obraId: obra.id,
          fornecedor: input.fornecedor,
          descricao: input.descricao,
          valor: input.valor,
          documentoRef: input.documentoRef,
          status: "solicitada",
          criadaEm: agora().toISOString(),
        };
        await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("compra", compra.id, e.id, compra));
        await ctx.eventos.publicar("construtora.compra.registrada", ctx.tenantId, {
          empresaId: e.id,
          obraId: compra.obraId,
          compraId: compra.id,
          fornecedor: compra.fornecedor,
          valor: compra.valor,
          documentoRef: compra.documentoRef,
          ocorridoEm: compra.criadaEm,
        });
        return compra;
      }),
  });
  const medicoesRouter = router({
    enviar: permissao("construtora.medicao.gravar")
      .input(
        siteEntrada.extend({
          obraId: z.string().min(1),
          etapaId: z.string().min(1),
          percentual: z.number().min(0).max(100),
          valor: z.number().nonnegative(),
          documentoRef: z.string().max(160).optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const valida = await config.repositorio.transacao(ctx.tenantId, async (tx) => ({
          obra: await tx.obter<Obra>("obra", input.obraId, e.id),
          etapa: await tx.obter<EtapaObra>("etapa", input.etapaId, e.id),
        }));
        if (!valida.obra || !valida.etapa || valida.etapa.obraId !== valida.obra.id)
          throw new TRPCError({ code: "NOT_FOUND", message: "Obra ou etapa não encontrada." });
        const medicao: MedicaoObra = {
          id: randomUUID(),
          obraId: input.obraId,
          etapaId: input.etapaId,
          percentual: input.percentual,
          valor: input.valor,
          documentoRef: input.documentoRef,
          status: "enviada",
          criadaEm: agora().toISOString(),
        };
        await config.repositorio.transacao(ctx.tenantId, (tx) => tx.salvar("medicao", medicao.id, e.id, medicao));
        await ctx.eventos.publicar("construtora.medicao.enviada", ctx.tenantId, {
          empresaId: e.id,
          obraId: medicao.obraId,
          etapaId: medicao.etapaId,
          medicaoId: medicao.id,
          valor: medicao.valor,
          ocorridoEm: medicao.criadaEm,
        });
        return medicao;
      }),
    aprovar: permissao("construtora.medicao.aprovar")
      .input(siteEntrada.extend({ medicaoId: z.string().min(1) }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const resultado = await config.repositorio.transacao(ctx.tenantId, async (tx) => {
          const medicao = await tx.obter<MedicaoObra>("medicao", input.medicaoId, e.id);
          if (!medicao) throw new TRPCError({ code: "NOT_FOUND", message: "Medição não encontrada." });
          if (medicao.status === "aprovada") return { medicao, aprovou: false };
          if (medicao.status !== "enviada")
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Só medições enviadas podem ser aprovadas." });
          const etapa = await tx.obter<EtapaObra>("etapa", medicao.etapaId, e.id);
          const obra = await tx.obter<Obra>("obra", medicao.obraId, e.id);
          if (!etapa || !obra || etapa.obraId !== obra.id)
            throw new TRPCError({ code: "NOT_FOUND", message: "Etapa ou obra não encontrada." });
          if (medicao.valor < etapa.realizado)
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "Medição acumulada não pode ser menor que o realizado da etapa.",
            });
          if (medicao.valor > etapa.previsto)
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Medição acima do previsto da etapa." });
          const valorIncremental = medicao.valor - etapa.realizado;
          if (obra.custoRealizado + valorIncremental > obra.custoPrevisto)
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Medição acima do custo previsto da obra." });
          const em = agora().toISOString();
          const aprovada: MedicaoObra = {
            ...medicao,
            status: "aprovada",
            aprovadaEm: em,
            aprovadaPor: ctx.usuarioId ?? "equipe",
          };
          await tx.salvar("medicao", medicao.id, e.id, aprovada);
          await tx.salvar("etapa", etapa.id, e.id, {
            ...etapa,
            realizado: Math.max(etapa.realizado, medicao.valor),
            status: medicao.percentual >= 100 ? "concluida" : "em_execucao",
          });
          await tx.salvar("obra", obra.id, e.id, {
            ...obra,
            custoRealizado: obra.custoRealizado + valorIncremental,
            status: obra.status === "planejamento" || obra.status === "orcamento" ? "em_obra" : obra.status,
          });
          return { medicao: aprovada, aprovou: true, valorIncremental };
        });
        if (!resultado.aprovou) return resultado.medicao;
        await ctx.eventos.publicar(
          "construtora.medicao.aprovada",
          ctx.tenantId,
          {
            empresaId: e.id,
            medicaoId: resultado.medicao.id,
            obraId: resultado.medicao.obraId,
            etapaId: resultado.medicao.etapaId,
            valor: resultado.medicao.valor,
            valorIncremental: resultado.valorIncremental,
            aprovadoPor: resultado.medicao.aprovadaPor,
            ocorridoEm: resultado.medicao.aprovadaEm ?? agora().toISOString(),
          },
          { id: `construtora:medicao:aprovada:${resultado.medicao.id}`, aggregateId: resultado.medicao.id },
        );
        return resultado.medicao;
      }),
  });
  const construtoraRouter = router({
    obras: obrasRouter,
    etapas: etapasRouter,
    compras: comprasRouter,
    medicoes: medicoesRouter,
  });

  const ferramentaStatusObraEntrada = z.object({
    site: z.string().min(2).max(120),
    obraId: z.string().min(1).max(160),
  });
  const ferramentaStatusObra: FerramentaAgente<typeof ferramentaStatusObraEntrada> = {
    nome: "construtora_status_obra",
    descricao:
      "Consulta obra, etapas, custo realizado versus previsto e medições pendentes da própria construtora, com origem explícita.",
    entrada: ferramentaStatusObraEntrada,
    permissao: "construtora.ler",
    efeitoColateral: false,
    executar: async (ctx, entrada) => {
      const e = await empresa(ctx.tenantId, entrada.site);
      const dados = await resumo(ctx.tenantId, e.id);
      const obra = dados.obras.find((item) => item.id === entrada.obraId);
      if (!obra) throw new TRPCError({ code: "NOT_FOUND", message: "Obra não encontrada." });
      return {
        obra: {
          id: obra.id,
          nome: obra.nome,
          tipo: obra.tipo,
          bairro: obra.bairro ?? null,
          status: obra.status,
          previsaoEntrega: obra.previsaoEntrega ?? null,
          custoPrevisto: obra.custoPrevisto,
          custoRealizado: obra.custoRealizado,
        },
        etapas: dados.etapas.filter((item) => item.obraId === obra.id),
        medicoesPendentes: dados.medicoes.filter((item) => item.obraId === obra.id && item.status === "enviada").length,
      };
    },
  };

  const ferramentaUnidadesVendaEntrada = z.object({
    site: z.string().min(2).max(120),
    bairro: z.string().max(120).optional(),
  });
  const ferramentaUnidadesVenda: FerramentaAgente<typeof ferramentaUnidadesVendaEntrada> = {
    nome: "construtora_listar_unidades_venda",
    descricao:
      "Lista unidades/obras da construtora marcadas como prontas para venda, com bairro, preço contratual quando informado e previsão de entrega.",
    entrada: ferramentaUnidadesVendaEntrada,
    permissao: "construtora.ler",
    efeitoColateral: false,
    executar: async (ctx, entrada) => {
      const e = await empresa(ctx.tenantId, entrada.site);
      const dados = await resumo(ctx.tenantId, e.id);
      const bairro = entrada.bairro?.toLocaleLowerCase("pt-BR");
      return dados.obras
        .filter((obra) => obra.status === "pronta_venda")
        .filter((obra) => !bairro || obra.bairro?.toLocaleLowerCase("pt-BR") === bairro)
        .map((obra) => ({
          id: obra.id,
          nome: obra.nome,
          tipo: obra.tipo,
          bairro: obra.bairro ?? null,
          valorContrato: obra.valorContrato ?? null,
          previsaoEntrega: obra.previsaoEntrega ?? null,
          status: obra.status,
        }));
    },
  };

  const modulo = definirModulo({
    nome: "construtora",
    versao: "0.1.0",
    descricao: "Obras, etapas, compras, medições aprovadas e publicação de unidades para a imobiliária",
    dependeDe: ["core"],
    permissoes: [
      "construtora.ler",
      "construtora.obra.gravar",
      "construtora.unidade.publicar",
      "construtora.etapa.gravar",
      "construtora.compra.gravar",
      "construtora.medicao.gravar",
      "construtora.medicao.aprovar",
    ],
    eventosPublicados: [
      "construtora.obra.criada",
      "construtora.etapa.criada",
      "construtora.compra.registrada",
      "construtora.medicao.enviada",
      "construtora.medicao.aprovada",
      "construtora.unidade.publicada",
    ],
    router: construtoraRouter,
    ferramentas: [ferramentaStatusObra, ferramentaUnidadesVenda],
  });
  return { modulo, router: construtoraRouter };
}
