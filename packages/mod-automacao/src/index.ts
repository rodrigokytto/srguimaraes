import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { ComercialHarvey, evidenciasHarvey, loteHarvey } from "./harvey.ts";
import { type ContextoExecucao, type FerramentaOperacional, type FluxoOperacional, MotorAutomacao } from "./motor.ts";

export * from "./motor.ts";

export interface PrioridadeOperacional {
  area: string;
  titulo: string;
  estado: "urgente" | "atencao" | "acompanhar" | "ausente" | "indisponivel";
  ordem: number;
  motivos: string[];
}
interface Config {
  consultarPrioridades?: (ctx: ContextoExecucao) => Promise<PrioridadeOperacional[]>;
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
  const comercial = new ComercialHarvey(config.repositorio);
  const entrada = z.object({ site: z.string().min(2).max(120) });
  const registro = entrada.extend({ id: z.string().regex(/^[a-f0-9]{64}$/), versao: z.number().int().positive() });
  const automacaoRouter = router({
    harvey: router({
      listar: procedimentoComPermissao("automacao.ler")
        .input(entrada)
        .query(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return {
            modo: config.repositorio.modo,
            itens: await comercial.listar(ctx.tenantId, e.id),
            podeExecutar: ctx.permissoes.has("*") || ctx.permissoes.has("automacao.executar"),
            podeAprovar: ctx.permissoes.has("*") || ctx.permissoes.has("automacao.aprovar"),
          };
        }),
      importar: procedimentoComPermissao("automacao.executar")
        .input(entrada.extend({ itens: loteHarvey }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return comercial.importar(ctx.tenantId, e.id, input.itens, ctx.usuarioId ?? "equipe");
        }),
      revisar: procedimentoComPermissao("automacao.executar")
        .input(registro.extend({ evidencias: evidenciasHarvey, texto: z.string().trim().min(10).max(2000) }))
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return comercial.revisar(
            ctx.tenantId,
            e.id,
            input.id,
            input.versao,
            input.evidencias,
            input.texto,
            ctx.usuarioId ?? "equipe",
          );
        }),
      aprovar: procedimentoComPermissao("automacao.aprovar")
        .input(registro)
        .mutation(async ({ ctx, input }) => {
          const e = await empresa(ctx.tenantId, input.site);
          return comercial.aprovar(ctx.tenantId, e.id, input.id, input.versao, ctx.usuarioId ?? "equipe");
        }),
    }),
    prioridades: procedimentoComPermissao("automacao.ler")
      .input(entrada)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const areas = config.consultarPrioridades
          ? await config.consultarPrioridades({
              tenantId: ctx.tenantId,
              empresaId: e.id,
              site: input.site,
              ator: ctx.usuarioId ?? "equipe",
              permissoes: [...ctx.permissoes],
            })
          : [];
        return {
          consultadoEm: new Date().toISOString(),
          areas,
          criterio: "Regras sobre registros autorizados; não é uma decisão do modelo. Nenhuma ação é executada.",
        };
      }),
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
          execucoes: (await motor.listar(ctx.tenantId, e.id)).filter((j) => {
            if (ctx.permissoes.has("*")) return true;
            const fluxo = motor.catalogo().find((f) => f.id === j.fluxoId);
            return !!fluxo && fluxo.passos.every((p) => ctx.permissoes.has(p.permissao));
          }),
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
        const trabalho = await motor.processarUma(ctx.tenantId, e.id);
        return trabalho ? { id: trabalho.id, estado: trabalho.estado } : null;
      }),
    aprovar: procedimentoComPermissao("automacao.aprovar")
      .input(entrada.extend({ id: z.string().max(100) }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const trabalho = await motor.aprovar(ctx.tenantId, e.id, input.id, ctx.usuarioId ?? "equipe");
        return { id: trabalho.id, estado: trabalho.estado };
      }),
    cancelar: procedimentoComPermissao("automacao.executar")
      .input(entrada.extend({ id: z.string().max(100) }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const trabalho = await motor.cancelar(ctx.tenantId, e.id, input.id, ctx.usuarioId ?? "equipe");
        return { id: trabalho.id, estado: trabalho.estado };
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
