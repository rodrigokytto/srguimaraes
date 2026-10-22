import { type Banco, comTenant } from "@plataforma/db";
import { definirModulo, procedimentoComPermissao, procedimentoTenant, router } from "@plataforma/modulo-sdk";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import {
  baseLegalAceita,
  type Finalidade,
  NOME_SERVICO_CONSENTIMENTOS,
  possuiBaseVigente,
  type ServicoConsentimentos,
} from "./consentimentos.ts";
import { auditoria, consentimentos, empresas } from "./schema.ts";

export * from "./consentimentos.ts";
export * from "./consolidacao.ts";
export * as schemaCore from "./schema.ts";

const finalidades = z.enum([
  "atendimento",
  "marketing_proprio",
  "compartilhamento_grupo",
  "analise_credito",
  "open_finance",
  "lembrete_saude_visual",
]);
const basesLegais = z.enum([
  "consentimento",
  "execucao_contrato",
  "legitimo_interesse",
  "obrigacao_legal",
  "protecao_credito",
]);

const coreRouter = router({
  empresas: router({
    listar: procedimentoTenant.query(({ ctx }) =>
      comTenant(ctx.db as Banco, ctx.tenantId, (tx) => tx.select().from(empresas)),
    ),
    criar: procedimentoComPermissao("core.empresa.gerenciar")
      .input(
        z.object({
          tipo: z.enum([
            "imobiliaria",
            "otica",
            "empreiteira",
            "construtora",
            "loteadora",
            "varejo",
            "servicos",
            "agro",
            "holding",
            "outra",
          ]),
          razaoSocial: z.string().min(2),
          nomeFantasia: z.string().optional(),
          cnpj: z.string().regex(/^\d{14}$/, "CNPJ com 14 dígitos, sem pontuação"),
        }),
      )
      .mutation(({ ctx, input }) =>
        comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
          tx
            .insert(empresas)
            .values({ ...input, tenantId: ctx.tenantId })
            .returning(),
        ),
      ),
  }),
  consentimentos: router({
    registrar: procedimentoComPermissao("core.consentimento.registrar")
      .input(
        z.object({
          pessoaId: z.string().uuid(),
          finalidade: finalidades,
          baseLegal: basesLegais,
          canal: z.string().min(2),
          textoApresentado: z.string().min(10),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        if (!baseLegalAceita(input.finalidade, input.baseLegal)) {
          throw new Error(`A finalidade "${input.finalidade}" exige consentimento explícito.`);
        }
        const [registro] = await comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
          tx
            .insert(consentimentos)
            .values({ ...input, tenantId: ctx.tenantId })
            .returning(),
        );
        await ctx.eventos.publicar("core.consentimento.registrado", ctx.tenantId, {
          pessoaId: input.pessoaId,
          finalidade: input.finalidade,
        });
        return registro;
      }),
    revogar: procedimentoComPermissao("core.consentimento.registrar")
      .input(z.object({ pessoaId: z.string().uuid(), finalidade: finalidades }))
      .mutation(async ({ ctx, input }) => {
        await comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
          tx
            .update(consentimentos)
            .set({ revogadoEm: new Date() })
            .where(
              and(
                eq(consentimentos.pessoaId, input.pessoaId),
                eq(consentimentos.finalidade, input.finalidade),
                isNull(consentimentos.revogadoEm),
              ),
            ),
        );
        await ctx.eventos.publicar("core.consentimento.revogado", ctx.tenantId, input);
        return { ok: true };
      }),
  }),
});

export const moduloCore = definirModulo({
  nome: "core",
  versao: "0.1.0",
  descricao: "Tenants, empresas do grupo, consentimentos LGPD e auditoria",
  dependeDe: [],
  permissoes: ["core.empresa.gerenciar", "core.consentimento.registrar", "core.auditoria.ler"],
  eventosPublicados: ["core.consentimento.registrado", "core.consentimento.revogado"],
  router: coreRouter,
  iniciar({ db, servicos, eventos }) {
    const servico: ServicoConsentimentos = {
      async possuiBase(tenantId: string, pessoaId: string, finalidade: Finalidade) {
        const registros = await comTenant(db as Banco, tenantId, (tx) =>
          tx.select().from(consentimentos).where(eq(consentimentos.pessoaId, pessoaId)),
        );
        return possuiBaseVigente(registros, pessoaId, finalidade);
      },
    };
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, servico);

    // Toda ação de agente publicada como evento vira linha de auditoria.
    eventos.assinar<{ ator: string; acao: string; alvo?: string; detalhes?: unknown }>(
      "agente.acao.executada",
      async (evento) => {
        await comTenant(db as Banco, evento.tenantId, (tx) =>
          tx.insert(auditoria).values({
            tenantId: evento.tenantId,
            ator: evento.dados.ator,
            tipoAtor: "agente",
            acao: evento.dados.acao,
            alvo: evento.dados.alvo ?? null,
            detalhes: evento.dados.detalhes ?? null,
          }),
        );
      },
    );
  },
});
