import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";

/** Identidade operacional estável, distinta da imobiliária e da ótica. Cadastro legal é separado. */
export function empresaConstrutoraPadrao(tenant: string): string {
  const h = createHash("sha256").update(`construtora:${tenant}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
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
        const obra = await config.repositorio.transacao(ctx.tenantId, async (tx) =>
          (await tx.listar<Obra>("obra", e.id)).find((x) => x.id === input.obraId),
        );
        if (!obra) throw new TRPCError({ code: "NOT_FOUND", message: "Obra não encontrada." });
        if (!["pronta_venda", "em_obra"].includes(obra.status))
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message: "Só obras em execução ou prontas podem ser publicadas.",
          });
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
        const obra = await config.repositorio.transacao(ctx.tenantId, async (tx) =>
          (await tx.listar<Obra>("obra", e.id)).find((x) => x.id === input.obraId),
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
        const obra = await config.repositorio.transacao(ctx.tenantId, async (tx) =>
          (await tx.listar<Obra>("obra", e.id)).find((x) => x.id === input.obraId),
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
          obra: await (await tx.listar<Obra>("obra", e.id)).find((x) => x.id === input.obraId),
          etapa: await (await tx.listar<EtapaObra>("etapa", e.id)).find((x) => x.id === input.etapaId),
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
          const medicao = await (await tx.listar<MedicaoObra>("medicao", e.id)).find((x) => x.id === input.medicaoId);
          if (!medicao) throw new TRPCError({ code: "NOT_FOUND", message: "Medição não encontrada." });
          if (medicao.status === "aprovada") return { medicao, nova: false };
          if (medicao.status !== "enviada")
            throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Só medições enviadas podem ser aprovadas." });
          const etapa = await (await tx.listar<EtapaObra>("etapa", e.id)).find((x) => x.id === medicao.etapaId);
          const obra = await (await tx.listar<Obra>("obra", e.id)).find((x) => x.id === medicao.obraId);
          if (!etapa || !obra) throw new TRPCError({ code: "NOT_FOUND", message: "Etapa ou obra não encontrada." });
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
            realizado: Math.round((etapa.realizado + medicao.valor) * 100) / 100,
            status: medicao.percentual >= 100 ? "concluida" : "em_execucao",
          });
          await tx.salvar("obra", obra.id, e.id, {
            ...obra,
            custoRealizado: Math.round((obra.custoRealizado + medicao.valor) * 100) / 100,
            status: obra.status === "planejamento" || obra.status === "orcamento" ? "em_obra" : obra.status,
          });
          return { medicao: aprovada, nova: true };
        });
        const aprovada = resultado.medicao;
        if (resultado.nova)
          await ctx.eventos.publicar("construtora.medicao.aprovada", ctx.tenantId, {
            empresaId: e.id,
            medicaoId: aprovada.id,
            obraId: aprovada.obraId,
            etapaId: aprovada.etapaId,
            valor: aprovada.valor,
            aprovadoPor: aprovada.aprovadaPor,
            ocorridoEm: aprovada.aprovadaEm ?? agora().toISOString(),
          });
        return aprovada;
      }),
  });
  const construtoraRouter = router({
    obras: obrasRouter,
    etapas: etapasRouter,
    compras: comprasRouter,
    medicoes: medicoesRouter,
  });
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
  });
  return { modulo, router: construtoraRouter };
}
