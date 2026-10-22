import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { type ConfigNfse, nfseEntrada, reciboEntrada, ServicoNfse, ServicoRecibos } from "./documentos.ts";
import { gerarPdfRecibo } from "./pdf.ts";

export * from "./documentos.ts";
export * from "./focus.ts";
export * from "./pdf.ts";

type ResolverEmpresa = (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
export function criarModuloFiscal(config: {
  repositorio: RepositorioRegistros;
  resolverEmpresa: ResolverEmpresa;
  nfse: ConfigNfse;
  producao: boolean;
  validarPedido?: (tenant: string, empresa: string, id: string) => Promise<boolean>;
}) {
  const recibos = new ServicoRecibos(config.repositorio, config.producao);
  const notas = new ServicoNfse(config.repositorio, config.nfse);
  const empresa = async (tenant: string, site: string) => {
    const e = await config.resolverEmpresa(tenant, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível para esta sessão." });
    return e;
  };
  async function conferirOrigem(tenant: string, empresa: string, origem?: { tipo: "pedido"; id: string }) {
    if (origem && !(await config.validarPedido?.(tenant, empresa, origem.id)))
      throw new TRPCError({ code: "NOT_FOUND", message: "Atendimento não encontrado nesta empresa." });
  }
  const entrada = z.object({ site: z.string().min(2).max(120) });
  const fiscalRouter = router({
    resumo: procedimentoComPermissao("fiscal.ler")
      .input(entrada)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return {
          modo: config.repositorio.modo,
          ambienteFiscal: config.nfse.ambiente,
          empresa: e,
          recibos: await recibos.listar(ctx.tenantId, e.id),
          notas: await notas.listar(ctx.tenantId, e.id),
          pendenciasNfse: notas.pendencias(ctx.tenantId, e.id),
          confirmacaoReciboDisponivel: !config.producao || config.repositorio.modo === "postgres",
        };
      }),
    recibos: router({
      criar: procedimentoComPermissao("fiscal.rascunho.gravar")
        .input(entrada.extend({ dados: reciboEntrada }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          await conferirOrigem(ctx.tenantId, e.id, input.dados.origem);
          return recibos.criar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.dados);
        }),
      confirmar: procedimentoComPermissao("fiscal.recibo.confirmar")
        .input(
          entrada.extend({ id: z.string().uuid(), pagoEm: z.string().date(), comprovante: z.string().min(8).max(200) }),
        )
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return recibos.confirmar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id, input);
        }),
      cancelar: procedimentoComPermissao("fiscal.recibo.cancelar")
        .input(entrada.extend({ id: z.string().uuid(), motivo: z.string().min(10).max(500) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return recibos.cancelar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id, input.motivo);
        }),
      pdf: procedimentoComPermissao("fiscal.ler")
        .input(entrada.extend({ id: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          const r = await recibos.obter(ctx.tenantId, e.id, input.id);
          if (!r) throw new TRPCError({ code: "NOT_FOUND" });
          return {
            nome: `recibo-${r.numero ?? r.id}.pdf`,
            base64: Buffer.from(await gerarPdfRecibo(r)).toString("base64"),
          };
        }),
    }),
    nfse: router({
      criar: procedimentoComPermissao("fiscal.rascunho.gravar")
        .input(entrada.extend({ dados: nfseEntrada }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          await conferirOrigem(ctx.tenantId, e.id, input.dados.origem);
          return notas.criar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.dados);
        }),
      enviar: procedimentoComPermissao("fiscal.nfse.homologacao")
        .input(entrada.extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          if (
            config.nfse.ambiente === "producao" &&
            !ctx.permissoes.has("fiscal.nfse.producao") &&
            !ctx.permissoes.has("*")
          )
            throw new TRPCError({ code: "FORBIDDEN", message: "Emissão em produção exige permissão específica." });
          const e = await empresa(ctx.tenantId, input.site);
          return notas.enviar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id);
        }),
      consultar: procedimentoComPermissao("fiscal.ler")
        .input(entrada.extend({ id: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return notas.consultar(ctx.tenantId, e.id, ctx.usuarioId ?? "equipe", input.id);
        }),
    }),
  });
  return {
    modulo: definirModulo({
      nome: "fiscal",
      versao: "0.1.0",
      descricao: "Recibos auditáveis e fluxo de NFS-e com conciliação por referência",
      dependeDe: ["core", "imobiliaria"],
      permissoes: [
        "fiscal.ler",
        "fiscal.rascunho.gravar",
        "fiscal.recibo.confirmar",
        "fiscal.recibo.cancelar",
        "fiscal.nfse.homologacao",
        "fiscal.nfse.producao",
      ],
      eventosPublicados: [],
      router: fiscalRouter,
    }),
    router: fiscalRouter,
    recibos,
    notas,
  };
}
