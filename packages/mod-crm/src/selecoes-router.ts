import type { ContextoPlataforma } from "@plataforma/modulo-sdk";
import { procedimentoComPermissao, procedimentoPublico, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { SelecoesPrivadas } from "./selecoes.ts";

export interface ItemSelecaoPublico {
  id: string;
  codigo: string;
  slug: string;
  titulo: string;
  bairro: string;
  tipo: string;
  precoVenda?: number;
  precoAluguel?: number;
  foto?: string;
  status?: "publicado" | "reservado";
  cidade?: string;
  finalidades?: string[];
  areaConstruida?: number | null;
  areaTerreno?: number | null;
  valorCondominio?: number | null;
  iptuAnual?: number | null;
  atualizadoEm?: Date | string;
}
export interface ConfigSelecoes {
  resolverSite: (site: string) => Promise<{ tenantId: string; empresaId: string } | null>;
  validarPedido: (tenant: string, empresa: string, pedido: string) => Promise<boolean>;
  itens: (tenant: string, empresa: string, ids: string[]) => Promise<ItemSelecaoPublico[]>;
}
const site = z.object({ site: z.string().min(2).max(120) }),
  referencia = site.extend({ id: z.string().uuid(), segredo: z.string().regex(/^[a-f0-9]{64}$/) });
export function criarRotasSelecoes(
  servico: SelecoesPrivadas,
  config: ConfigSelecoes | undefined,
  autorizar: (ctx: ContextoPlataforma & { tenantId: string }, empresa: string) => Promise<void>,
) {
  const resolver = async (chave: string) => {
    if (!config) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Seleções não configuradas." });
    const s = await config.resolverSite(chave);
    if (!s) throw new TRPCError({ code: "NOT_FOUND", message: "Seleção indisponível." });
    return s;
  };
  const equipe = async (ctx: ContextoPlataforma & { tenantId: string }, chave: string) => {
    const s = await resolver(chave);
    if (s.tenantId !== ctx.tenantId || !(ctx.permissoes.has("*") || ctx.permissoes.has("imobiliaria.lead.ler")))
      throw new TRPCError({ code: "FORBIDDEN", message: "Sem acesso aos pedidos desta empresa." });
    await autorizar(ctx, s.empresaId);
    return s;
  };
  const erro = (e: unknown): never => {
    throw new TRPCError({ code: "BAD_REQUEST", message: e instanceof Error ? e.message : "Seleção indisponível." });
  };
  return router({
    criar: procedimentoComPermissao("crm.comercial.gravar")
      .input(
        site.extend({
          id: z.string().uuid(),
          pedidoId: z.string().uuid(),
          imovelIds: z.array(z.string().uuid()).min(1).max(20),
          segredo: z.string().regex(/^[a-f0-9]{64}$/),
          dias: z.number().int().min(1).max(30).default(7),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const s = await equipe(ctx, input.site);
        if (!(await config!.validarPedido(ctx.tenantId, s.empresaId, input.pedidoId)))
          throw new TRPCError({ code: "NOT_FOUND", message: "Pedido indisponível nesta empresa." });
        const itens = await config!.itens(ctx.tenantId, s.empresaId, input.imovelIds);
        if (new Set(itens.map((i) => i.id)).size !== new Set(input.imovelIds).size)
          throw new TRPCError({ code: "BAD_REQUEST", message: "Há imóvel indisponível na seleção; confira o acervo." });
        try {
          return await servico.criar(ctx.tenantId, s.empresaId, ctx.usuarioId ?? "equipe", input);
        } catch (e) {
          return erro(e);
        }
      }),
    listar: procedimentoComPermissao("crm.comercial.ler")
      .input(site.extend({ pedidoId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        const s = await equipe(ctx, input.site);
        if (!(await config!.validarPedido(ctx.tenantId, s.empresaId, input.pedidoId)))
          throw new TRPCError({ code: "NOT_FOUND" });
        return servico.listar(ctx.tenantId, s.empresaId, input.pedidoId);
      }),
    revogar: procedimentoComPermissao("crm.comercial.gravar")
      .input(site.extend({ id: z.string().uuid() }))
      .mutation(async ({ ctx, input }) => {
        const s = await equipe(ctx, input.site);
        try {
          return await servico.revogar(ctx.tenantId, s.empresaId, input.id, ctx.usuarioId ?? "equipe");
        } catch (e) {
          return erro(e);
        }
      }),
    // POST: o segredo não entra na URL da API ou em cache de consultas públicas.
    abrir: procedimentoPublico.input(referencia).mutation(async ({ input }) => {
      const s = await resolver(input.site);
      try {
        const r = await servico.abrir(s.tenantId, s.empresaId, input.id, input.segredo);
        const disponiveis = new Map(
          (await config!.itens(s.tenantId, s.empresaId, r.imovelIds)).map((item) => [item.id, item]),
        );
        // O catálogo pode ordenar por atualização; a seleção conserva a ordem escolhida pela equipe.
        const itens = r.imovelIds.flatMap((id) => {
          const item = disponiveis.get(id);
          return item ? [item] : [];
        });
        return { ...r, itens };
      } catch (e) {
        return erro(e);
      }
    }),
    preferenciaAlerta: procedimentoPublico
      .input(referencia.extend({ ativo: z.boolean() }))
      .mutation(async ({ input }) => {
        const s = await resolver(input.site);
        try {
          return await servico.preferenciaAlerta(s.tenantId, s.empresaId, input.id, input.segredo, input.ativo);
        } catch (e) {
          return erro(e);
        }
      }),
    responder: procedimentoPublico
      .input(
        referencia.extend({
          imovelId: z.string().uuid(),
          resposta: z.enum(["favorito", "recusado", "pedir_visita", "sem_decisao"]),
          versao: z.number().int().positive(),
          motivo: z.string().trim().max(500).optional(),
        }),
      )
      .mutation(async ({ input }) => {
        const s = await resolver(input.site);
        try {
          const atuais = await config!.itens(s.tenantId, s.empresaId, [input.imovelId]);
          if (!atuais.length) throw Error("Imóvel indisponível; atualize sua seleção.");
          return await servico.responder(
            s.tenantId,
            s.empresaId,
            input.id,
            input.segredo,
            input.imovelId,
            input.resposta,
            input.versao,
            input.motivo,
          );
        } catch (e) {
          return erro(e);
        }
      }),
  });
}
