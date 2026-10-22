import { createHash } from "node:crypto";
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
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { z } from "zod";
import { exigeConsentimentoGrupo, respeitaLimiteContato } from "./regras.ts";
import { atividades, funis, oportunidades } from "./schema.ts";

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

/** Contatos ativos da pessoa no grupo inteiro nos últimos 30 dias. */
async function contatosRecentes(ctx: Ctx, pessoaId: string, agora: Date) {
  const inicio = new Date(agora.getTime() - 30 * 86_400_000);
  return comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
    tx
      .select({ pessoaId: atividades.pessoaId, empresaId: atividades.empresaId, ocorridaEm: atividades.ocorridaEm })
      .from(atividades)
      .where(and(eq(atividades.pessoaId, pessoaId), eq(atividades.ativa, true), gte(atividades.ocorridaEm, inicio))),
  );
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
  const [registro] = await comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
    tx
      .insert(oportunidades)
      .values({
        ...input,
        tenantId: ctx.tenantId,
        valorEstimado: input.valorEstimado?.toFixed(2) ?? null,
        itemRef: input.itemRef ?? null,
      })
      .returning(),
  );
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
        const [registro] = await comTenant(ctx.db as Banco, ctx.tenantId, (tx) =>
          tx
            .update(oportunidades)
            .set({ etapa: input.etapa, atualizadoEm: new Date() })
            .where(eq(oportunidades.id, input.oportunidadeId))
            .returning(),
        );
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
        const agora = new Date();
        return respeitaLimiteContato(await contatosRecentes(ctx, input.pessoaId, agora), input.pessoaId, agora);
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
    const agora = new Date();
    return respeitaLimiteContato(await contatosRecentes(ctx, pessoaId, agora), pessoaId, agora);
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
  const identidade = (valor: string) => {
    const h = createHash("sha256").update(valor).digest("hex");
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
  };
  return definirModulo({
    nome: "crm",
    versao: "0.1.0",
    descricao: "Funis, oportunidades e histórico de contatos do grupo, com limite de contato e regra de oferta cruzada",
    dependeDe: ["core", "pessoas"],
    permissoes: ["crm.ler", "crm.configurar", "crm.oportunidade.gravar"],
    eventosPublicados: ["crm.oportunidade.criada", "crm.oportunidade.movida"],
    router: crmRouter,
    ferramentas: [ferramentaPodeContatar, ferramentaRegistrarInteresse],
    iniciar(d) {
      deps = d;
    },
    eventosConsumidos: {
      "pessoas.lead.vinculado": async (evento) => {
        if (!deps) throw Error("CRM não inicializado.");
        const d = z
          .object({
            leadId: z.string().uuid(),
            pessoaId: z.string().uuid(),
            empresaId: z.string().uuid(),
            tipo: z.string().max(40),
            imovelId: z.string().uuid().nullable(),
            origem: z.string().max(40),
          })
          .parse(evento.dados);
        const funilId = identidade(`${evento.tenantId}:${d.empresaId}:imobiliaria:entrada`),
          oportunidadeId = identidade(`${evento.tenantId}:${d.empresaId}:lead:${d.leadId}`);
        await comTenant(deps.db as Banco, evento.tenantId, async (tx) => {
          await tx
            .insert(funis)
            .values({
              id: funilId,
              tenantId: evento.tenantId,
              empresaId: d.empresaId,
              nome: "Atendimento imobiliário",
              etapas: [
                { chave: "novo", nome: "Novo interesse", tipo: "aberta" },
                { chave: "atendimento", nome: "Em atendimento", tipo: "aberta" },
                { chave: "ganho", nome: "Concluído", tipo: "ganha" },
                { chave: "perdido", nome: "Encerrado", tipo: "perdida" },
              ],
            })
            .onConflictDoNothing();
          await tx
            .insert(oportunidades)
            .values({
              id: oportunidadeId,
              tenantId: evento.tenantId,
              empresaId: d.empresaId,
              funilId,
              pessoaId: d.pessoaId,
              etapa: "novo",
              titulo: `Pedido de ${d.tipo}`,
              origem: d.origem === "site" ? "site" : "carteira",
              itemRef: d.imovelId ?? `lead:${d.leadId}`,
              proximaAcao: "Responder ao pedido recebido",
              proximaAcaoEm: new Date(),
            })
            .onConflictDoNothing();
        });
        await deps.eventos.publicar("crm.oportunidade.criada", evento.tenantId, {
          oportunidadeId,
          pessoaId: d.pessoaId,
          empresaId: d.empresaId,
          origem: d.origem,
        });
      },
    },
  });
}
export const moduloCrm = criarModuloCrm();
