import type { RepositorioRegistros } from "@plataforma/db";
import { type ContextoPlataforma, podeVerAgendaEquipe, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { AgendaOperacional, entradaCompromisso } from "./agenda-operacional.ts";

type Ctx = ContextoPlataforma & { tenantId: string };
export function criarRotasAgenda(config: {
  repo?: RepositorioRegistros;
  producao?: boolean;
  empresas: (ctx: Ctx) => Promise<{ id: string; nome: string }[]>;
  responsaveis?: (tenant: string, empresa: string) => Promise<{ id: string; nome: string }[]>;
  imovelValido?: (ctx: Ctx, empresa: string, id: string) => Promise<boolean>;
  pedidoValido?: (ctx: Ctx, empresa: string, id: string) => Promise<boolean>;
  pessoaValida: (ctx: Ctx, empresa: string, pessoa: string) => Promise<boolean>;
}) {
  const base = z.object({ empresaId: z.string().uuid() });
  async function acesso(ctx: Ctx, empresa: string) {
    if (!(await config.empresas(ctx)).some((e) => e.id === empresa))
      throw new TRPCError({ code: "FORBIDDEN", message: "Empresa não disponível para este perfil." });
    if (!config.repo || (config.producao && config.repo.modo !== "postgres"))
      throw new TRPCError({
        code: "PRECONDITION_FAILED",
        message: "Agenda persistente indisponível. Nenhum dado foi salvo.",
      });
    return new AgendaOperacional(config.repo);
  }
  return router({
    empresas: procedimentoComPermissao("crm.ler").query(({ ctx }) => config.empresas(ctx)),
    responsaveis: procedimentoComPermissao("crm.ler")
      .input(base)
      .query(async ({ ctx, input }) => {
        await acesso(ctx, input.empresaId);
        const lista = (await config.responsaveis?.(ctx.tenantId, input.empresaId)) ?? [];
        return podeVerAgendaEquipe(ctx.permissoes) ? lista : lista.filter((u) => u.id === ctx.usuarioId);
      }),
    listar: procedimentoComPermissao("crm.ler")
      .input(base)
      .query(async ({ ctx, input }) => {
        const agenda = await acesso(ctx, input.empresaId);
        return (await agenda.listar(ctx.tenantId, input.empresaId)).filter(
          (i) => podeVerAgendaEquipe(ctx.permissoes) || i.responsavelId === ctx.usuarioId,
        );
      }),
    salvar: procedimentoComPermissao("crm.oportunidade.gravar")
      .input(base.extend({ compromisso: entradaCompromisso }))
      .mutation(async ({ ctx, input }) => {
        const agenda = await acesso(ctx, input.empresaId),
          i = input.compromisso;
        if (!ctx.usuarioId) throw new TRPCError({ code: "UNAUTHORIZED" });
        const anterior = (await agenda.listar(ctx.tenantId, input.empresaId)).find((a) => a.id === i.id);
        if (
          !podeVerAgendaEquipe(ctx.permissoes) &&
          (i.responsavelId !== ctx.usuarioId || (anterior && anterior.responsavelId !== ctx.usuarioId))
        )
          throw new TRPCError({
            code: "FORBIDDEN",
            message: "Somente compromissos atribuídos a você podem ser alterados.",
          });
        const equipe = (await config.responsaveis?.(ctx.tenantId, input.empresaId)) ?? [];
        if (!equipe.some((u) => u.id === i.responsavelId))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Selecione um responsável ativo desta empresa." });
        if (i.pessoaId && !(await config.pessoaValida(ctx, input.empresaId, i.pessoaId)))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Cliente não disponível nesta empresa." });
        if (i.imovelId && !(await config.imovelValido?.(ctx, input.empresaId, i.imovelId)))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Imóvel não disponível nesta empresa." });
        if (i.pedidoId && !(await config.pedidoValido?.(ctx, input.empresaId, i.pedidoId)))
          throw new TRPCError({ code: "BAD_REQUEST", message: "Atendimento não disponível nesta empresa." });
        return agenda.salvar(ctx.tenantId, input.empresaId, ctx.usuarioId, i);
      }),
  });
}
