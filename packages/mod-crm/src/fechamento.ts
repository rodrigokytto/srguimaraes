import { type Banco, comTenant } from "@plataforma/db";
import { NOME_SERVICO_IDENTIDADE, type ServicoIdentidade } from "@plataforma/mod-core";
import { procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { oportunidades } from "./schema.ts";

export interface ContratoComercial {
  contratoId: string;
  clienteId: string;
  pessoaId: string | null;
  confirmado: boolean;
  receitaLiquidaCentavos: number;
}
export interface FonteFechamento {
  obter(tenant: string, empresa: string, contrato: string): Promise<ContratoComercial | null>;
}
export const NOME_FONTE_FECHAMENTO = "portal.fechamento";
const entrada = z.object({ oportunidadeId: z.string().uuid() });

export const fechamentoRouter = router({
  listar: procedimentoComPermissao("crm.ler")
    .input(z.object({ empresaId: z.string().uuid() }))
    .query(({ ctx, input }) =>
      comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
        const r = await tx.execute(sql`select o.id,o.titulo,o.etapa,o.pessoa_id,o.criado_em,f.contrato_id
        from crm.oportunidade o left join crm.fechamento f
        on f.oportunidade_id=o.id and f.tenant_id=o.tenant_id and f.empresa_id=o.empresa_id
        where o.empresa_id=${input.empresaId} order by o.atualizado_em desc,o.id limit 200`);
        return r.rows.map((o) => ({
          id: String(o.id),
          titulo: String(o.titulo),
          criadoEm: new Date(o.criado_em as string | Date).toISOString(),
          etapa: String(o.etapa),
          pessoaId: String(o.pessoa_id),
          contratoId: o.contrato_id ? String(o.contrato_id) : null,
        }));
      }),
    ),
  vincular: procedimentoComPermissao("crm.oportunidade.gravar")
    .input(entrada.extend({ contratoId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const [o] = await comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
        tx.select().from(oportunidades).where(eq(oportunidades.id, input.oportunidadeId)),
      );
      if (!o) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
      const c = await ctx.servicos
        .obter<FonteFechamento>(NOME_FONTE_FECHAMENTO)
        .obter(ctx.tenantId, o.empresaId, input.contratoId);
      const identidade = ctx.servicos.obter<ServicoIdentidade>(NOME_SERVICO_IDENTIDADE);
      const [pessoa, cliente] = await Promise.all([
        identidade.resolver(ctx.tenantId, o.pessoaId),
        c?.pessoaId ? identidade.resolver(ctx.tenantId, c.pessoaId) : null,
      ]);
      if (!c || !pessoa || !cliente || pessoa.pessoaId !== cliente.pessoaId)
        throw new TRPCError({
          code: "PRECONDITION_FAILED",
          message: "Contrato deve pertencer à mesma empresa e pessoa identificada.",
        });
      await comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
        await tx.execute(sql`insert into crm.fechamento(tenant_id,oportunidade_id,empresa_id,contrato_id,autor)
          values(${ctx.tenantId},${o.id},${o.empresaId},${c.contratoId},${ctx.usuarioId ?? "operador"}) on conflict do nothing`);
        const r = await tx.execute(sql`select contrato_id from crm.fechamento where oportunidade_id=${o.id}`);
        if (r.rows[0]?.contrato_id !== c.contratoId)
          throw new TRPCError({ code: "CONFLICT", message: "Contrato ou oportunidade já vinculado." });
      });
      // Valores ficam no resumo, sob permissão financeira; o vínculo devolve só a situação do contrato.
      return { oportunidadeId: o.id, contratoId: c.contratoId, confirmado: c.confirmado };
    }),
  /** Receita liquidada do contrato: dado financeiro, exige a mesma permissão do financeiro do portal. */
  resumo: procedimentoComPermissao("portal.financeiro")
    .input(entrada)
    .query(async ({ ctx, input }) => {
      const r = await comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
        tx.execute(
          sql`select empresa_id,contrato_id from crm.fechamento where oportunidade_id=${input.oportunidadeId}`,
        ),
      );
      const vinculo = r.rows[0];
      if (!vinculo) return null;
      return ctx.servicos
        .obter<FonteFechamento>(NOME_FONTE_FECHAMENTO)
        .obter(ctx.tenantId, String(vinculo.empresa_id), String(vinculo.contrato_id));
    }),
});
