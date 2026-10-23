import { type Banco, comTenant } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import {
  type ContextoPlataforma,
  type DependenciasModulo,
  definirModulo,
  type FerramentaAgente,
  procedimentoComPermissao,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { and, asc, eq, lte } from "drizzle-orm";
import { z } from "zod";
import { criarServicoContatos, entradaContato, NOME_SERVICO_CONTATOS, type ServicoContatos } from "./contatos.ts";
import { fechamentoRouter } from "./fechamento.ts";
import { receberPedido } from "./operacao.ts";

export * from "./fechamento.ts";

import { exigeConsentimentoGrupo } from "./regras.ts";
import { funis, oportunidades } from "./schema.ts";

export * from "./contatos.ts";

export * from "./regras.ts";
export * as schemaCrm from "./schema.ts";

/** Nome do serviço de vínculos do módulo pessoas (evita dependência de pacote só pelo nome). */
const SERVICO_VINCULOS = "pessoas.vinculos";
interface ServicoVinculos {
  empresasDaPessoa(tenantId: string, pessoaId: string): Promise<string[]>;
}

type Ctx = ContextoPlataforma & { tenantId: string };

/** Verifica consentimento para oferta cruzada entre empresas do grupo. */
async function validarOfertaCruzada(ctx: Ctx, pessoaId: string, empresaId: string): Promise<void> {
  const vinculos = ctx.servicos.obter<ServicoVinculos>(SERVICO_VINCULOS);
  const empresas = await vinculos.empresasDaPessoa(ctx.tenantId, pessoaId);
  if (!exigeConsentimentoGrupo(empresaId, empresas)) return;
  const consentimentos = ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS);
  const ok = await consentimentos.possuiBase(ctx.tenantId, pessoaId, "compartilhamento_grupo");
  if (!ok) {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message:
        "Oferta cruzada bloqueada: a pessoa não consentiu com o compartilhamento de dados entre as empresas do grupo.",
    });
  }
}

const entradaOportunidade = z.object({
  empresaId: z.string().uuid(),
  funilId: z.string().uuid(),
  etapa: z.string().min(1),
  pessoaId: z.string().uuid(),
  titulo: z.string().min(3),
  origem: z.enum(["whatsapp", "portal", "site", "indicacao", "loja", "cross_sell", "agente", "carteira"]),
  itemRef: z.string().optional(),
  valorEstimado: z.number().nonnegative().optional(),
});

async function criarOportunidade(ctx: Ctx, input: z.infer<typeof entradaOportunidade>) {
  await validarOfertaCruzada(ctx, input.pessoaId, input.empresaId);
  const [registro] = await comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
    const [funil] = await tx
      .select()
      .from(funis)
      .where(and(eq(funis.id, input.funilId), eq(funis.empresaId, input.empresaId)));
    if (
      !funil ||
      !z
        .array(z.object({ chave: z.string() }))
        .parse(funil.etapas)
        .some((e) => e.chave === input.etapa)
    )
      throw new TRPCError({ code: "BAD_REQUEST", message: "Etapa ou funil inválido para a empresa." });
    return tx
      .insert(oportunidades)
      .values({
        ...input,
        tenantId: ctx.tenantId,
        valorEstimado: input.valorEstimado?.toFixed(2) ?? null,
        itemRef: input.itemRef ?? null,
      })
      .returning();
  });
  if (!registro) throw new Error("Falha ao gravar oportunidade.");
  await ctx.eventos.publicar("crm.oportunidade.criada", ctx.tenantId, {
    oportunidadeId: registro.id,
    pessoaId: registro.pessoaId,
    empresaId: registro.empresaId,
    origem: registro.origem,
  });
  return registro;
}

const crmRouter = router({
  fechamento: fechamentoRouter,
  funis: router({
    listar: procedimentoComPermissao("crm.ler").query(({ ctx }) =>
      comTenant(ctx.db as Banco, ctx.tenantId, (tx) => tx.select().from(funis)),
    ),
    criar: procedimentoComPermissao("crm.configurar")
      .input(
        z.object({
          empresaId: z.string().uuid(),
          nome: z.string().min(2),
          etapas: z
            .array(z.object({ chave: z.string(), nome: z.string(), tipo: z.enum(["aberta", "ganha", "perdida"]) }))
            .min(2),
        }),
      )
      .mutation(({ ctx, input }) =>
        comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
          tx
            .insert(funis)
            .values({ ...input, tenantId: ctx.tenantId })
            .returning(),
        ),
      ),
  }),

  oportunidades: router({
    criar: procedimentoComPermissao("crm.oportunidade.gravar")
      .input(entradaOportunidade)
      .mutation(({ ctx, input }) => criarOportunidade(ctx, input)),

    mover: procedimentoComPermissao("crm.oportunidade.gravar")
      .input(z.object({ oportunidadeId: z.string().uuid(), etapa: z.string().min(1) }))
      .mutation(async ({ ctx, input }) => {
        const [registro] = await comTenant(ctx.db as Banco, ctx.tenantId, async (tx) => {
          const [atual] = await tx.select().from(oportunidades).where(eq(oportunidades.id, input.oportunidadeId));
          if (!atual) return [];
          const [funil] = await tx
            .select()
            .from(funis)
            .where(and(eq(funis.id, atual.funilId), eq(funis.empresaId, atual.empresaId)));
          if (
            !funil ||
            !z
              .array(z.object({ chave: z.string() }))
              .parse(funil.etapas)
              .some((e) => e.chave === input.etapa)
          )
            throw new TRPCError({ code: "BAD_REQUEST", message: "Etapa inválida para o funil." });
          return tx
            .update(oportunidades)
            .set({ etapa: input.etapa, atualizadoEm: new Date() })
            .where(eq(oportunidades.id, input.oportunidadeId))
            .returning();
        });
        if (registro) {
          await ctx.eventos.publicar("crm.oportunidade.movida", ctx.tenantId, {
            oportunidadeId: registro.id,
            etapa: registro.etapa,
          });
        }
        return registro ?? null;
      }),

    /** Fila do dia: oportunidades cuja próxima ação venceu, ordenadas pelo motor de próxima melhor ação. */
    agenda: procedimentoComPermissao("crm.ler")
      .input(z.object({ ate: z.string().datetime().optional() }))
      .query(({ ctx, input }) =>
        comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
          tx
            .select()
            .from(oportunidades)
            .where(lte(oportunidades.proximaAcaoEm, input.ate ? new Date(input.ate) : new Date()))
            .orderBy(asc(oportunidades.proximaAcaoEm))
            .limit(200),
        ),
      ),
  }),

  contato: router({
    podeContatar: procedimentoComPermissao("crm.ler")
      .input(z.object({ pessoaId: z.string().uuid() }))
      .query(async ({ ctx, input }) => {
        return ctx.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS).consultar(ctx.tenantId, input.pessoaId);
      }),
    reservar: procedimentoComPermissao("crm.contato.gravar")
      .input(entradaContato)
      .mutation(async ({ ctx, input }) => {
        const empresas = await ctx.servicos
          .obter<ServicoVinculos>(SERVICO_VINCULOS)
          .empresasDaPessoa(ctx.tenantId, input.pessoaId);
        const finalidade = empresas.includes(input.empresaId) ? "marketing_proprio" : "compartilhamento_grupo";
        if (
          !(await ctx.servicos
            .obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
            .possuiBase(ctx.tenantId, input.pessoaId, finalidade, input.empresaId))
        )
          throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Contato ativo sem consentimento vigente." });
        return ctx.servicos
          .obter<ServicoContatos>(NOME_SERVICO_CONTATOS)
          .reservar(ctx.tenantId, { ...input, chave: `manual:${input.chave}` });
      }),
    confirmar: procedimentoComPermissao("crm.contato.gravar")
      .input(z.object({ chave: z.string().min(8).max(180) }))
      .mutation(async ({ ctx, input }) => {
        await ctx.servicos
          .obter<ServicoContatos>(NOME_SERVICO_CONTATOS)
          .confirmar(ctx.tenantId, `manual:${input.chave}`);
        return { ok: true };
      }),
    cancelar: procedimentoComPermissao("crm.contato.gravar")
      .input(z.object({ chave: z.string().min(8).max(180) }))
      .mutation(async ({ ctx, input }) => {
        await ctx.servicos
          .obter<ServicoContatos>(NOME_SERVICO_CONTATOS)
          .cancelar(ctx.tenantId, `manual:${input.chave}`);
        return { ok: true };
      }),
  }),
});

const ferramentaPodeContatar: FerramentaAgente = {
  nome: "crm_pode_contatar",
  descricao:
    "Antes de iniciar qualquer contato ativo (mensagem que o cliente não pediu), verifica se o limite de contatos do grupo permite e quando fica liberado.",
  entrada: z.object({ pessoaId: z.string().uuid() }),
  permissao: "crm.ler",
  efeitoColateral: false,
  async executar(ctx, entrada) {
    const { pessoaId } = entrada as { pessoaId: string };
    return ctx.servicos.obter<ServicoContatos>(NOME_SERVICO_CONTATOS).consultar(ctx.tenantId, pessoaId);
  },
};

const ferramentaRegistrarInteresse: FerramentaAgente = {
  nome: "crm_registrar_interesse",
  descricao:
    "Cria uma oportunidade quando o cliente demonstra interesse num imóvel, unidade, obra ou produto. Ofertas para empresa do grupo com a qual o cliente não tem vínculo exigem consentimento e podem ser recusadas.",
  entrada: entradaOportunidade,
  permissao: "crm.oportunidade.gravar",
  efeitoColateral: true,
  async executar(ctx, entrada) {
    const registro = await criarOportunidade(ctx, entrada as z.infer<typeof entradaOportunidade>);
    await ctx.eventos.publicar("agente.acao.executada", ctx.tenantId, {
      ator: ctx.usuarioId ?? "agente",
      acao: "crm_registrar_interesse",
      alvo: registro.id,
    });
    return { oportunidadeId: registro.id };
  },
};

export function criarModuloCrm() {
  let deps: DependenciasModulo | undefined;
  return definirModulo({
    nome: "crm",
    versao: "0.1.0",
    descricao: "Funis, oportunidades e histórico de contatos do grupo, com limite de contato e regra de oferta cruzada",
    dependeDe: ["core", "pessoas"],
    permissoes: ["crm.ler", "crm.configurar", "crm.oportunidade.gravar", "crm.contato.gravar"],
    eventosPublicados: ["crm.oportunidade.criada", "crm.oportunidade.movida"],
    router: crmRouter,
    ferramentas: [ferramentaPodeContatar, ferramentaRegistrarInteresse],
    iniciar(d) {
      deps = d;
      d.servicos.registrar(NOME_SERVICO_CONTATOS, criarServicoContatos(d.db as Banco, d.servicos));
    },
    eventosConsumidos: {
      "pessoas.pedido.identificado": async (evento) => {
        if (!deps) throw new Error("CRM não inicializado.");
        await receberPedido(deps, evento);
      },
    },
  });
}
export const moduloCrm = criarModuloCrm();
export { crmRouter };
