import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { type FerramentaOperacional, type FluxoOperacional, MotorAutomacao } from "./motor.ts";

export * from "./motor.ts";

interface Config {
  repositorio: RepositorioRegistros;
  resolverEmpresa: (tenant: string, site: string) => Promise<{ id: string; nome: string } | null>;
  fluxos: FluxoOperacional[];
  ferramentas: FerramentaOperacional[];
}
export function criarModuloAutomacao(config: Config) {
  const motor = new MotorAutomacao(config.repositorio, config.fluxos, config.ferramentas);
  const empresa = async (tenant: string, site: string) => {
    const e = await config.resolverEmpresa(tenant, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível." });
    return e;
  };
  const entrada = z.object({ site: z.string().min(2).max(120) });
  const automacaoRouter = router({
    resumo: procedimentoComPermissao("automacao.ler")
      .input(entrada)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return {
          modo: motor.modo,
          podeExecutar: ctx.permissoes.has("automacao.executar") || ctx.permissoes.has("*"),
          podeAprovar: ctx.permissoes.has("automacao.aprovar") || ctx.permissoes.has("*"),
          podeAdministrar: ctx.permissoes.has("automacao.administrar") || ctx.permissoes.has("*"),
          pausada: await motor.pausada(ctx.tenantId, e.id),
          fluxos: motor.catalogo(),
          execucoes: await motor.listar(ctx.tenantId, e.id),
        };
      }),
    enfileirar: procedimentoComPermissao("automacao.executar")
      .input(entrada.extend({ fluxo: z.string().max(100), chave: z.string().min(8).max(180) }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return motor.enfileirar(
          {
            tenantId: ctx.tenantId,
            empresaId: e.id,
            site: input.site,
            ator: ctx.usuarioId ?? "equipe",
            permissoes: [...ctx.permissoes],
          },
          input.fluxo,
          input.chave,
        );
      }),
    processar: procedimentoComPermissao("automacao.executar")
      .input(entrada)
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return motor.processarUma(ctx.tenantId, e.id);
      }),
    aprovar: procedimentoComPermissao("automacao.aprovar")
      .input(entrada.extend({ id: z.string().max(100) }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return motor.aprovar(ctx.tenantId, e.id, input.id, ctx.usuarioId ?? "equipe");
      }),
    cancelar: procedimentoComPermissao("automacao.executar")
      .input(entrada.extend({ id: z.string().max(100) }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return motor.cancelar(ctx.tenantId, e.id, input.id, ctx.usuarioId ?? "equipe");
      }),
    pausar: procedimentoComPermissao("automacao.administrar")
      .input(entrada.extend({ pausada: z.boolean() }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        await motor.pausar(ctx.tenantId, e.id, input.pausada, ctx.usuarioId ?? "equipe");
        return { ok: true };
      }),
  });
  return {
    motor,
    router: automacaoRouter,
    modulo: definirModulo({
      nome: "automacao",
      versao: "0.1.0",
      descricao: "Planos operacionais, checkpoints, reservas e auditoria dos agentes",
      dependeDe: ["dados", "fiscal", "integracoes"],
      permissoes: ["automacao.ler", "automacao.executar", "automacao.aprovar", "automacao.administrar"],
      eventosPublicados: [],
      router: automacaoRouter,
    }),
  };
}
