import {
  type ContextoPlataforma,
  definirModulo,
  type FerramentaAgente,
  procedimentoComPermissao,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { CANAIS, ErroC360, FINALIDADES, TIPOS_RELACIONAMENTO } from "./dominio.ts";
import { carregarExemploC360 } from "./exemplo.ts";
import type { RepositorioC360 } from "./repositorio.ts";
import type { EmpresaGrupo } from "./scores.ts";
import { consentimentoEntrada, eventoEntrada, registroEntrada, ServicoC360 } from "./servico.ts";

export * from "./dominio.ts";
export * from "./normalizacao.ts";
export { C360Memoria, type RepositorioC360 } from "./repositorio.ts";
export { C360Postgres } from "./repositorio-pg.ts";
export type { EmpresaGrupo } from "./scores.ts";
export { ServicoC360 } from "./servico.ts";

export const PERMISSOES_C360 = [
  "c360.ler",
  "c360.identidade.ver",
  "c360.importar",
  "c360.unificar",
  "c360.revisar",
  "c360.consentimento.gravar",
  "c360.segmento.gravar",
] as const;

/** Eventos levam só ids e contagens: nunca nome, documento, telefone ou e-mail. */
export const EVENTOS_C360 = [
  "c360.registros.importados",
  "c360.unificacao.executada",
  "c360.par.julgado",
  "c360.unificacao.desfeita",
  "c360.consentimento.alterado",
] as const;

export interface ConfigC360 {
  repositorio: RepositorioC360;
  /** Empresas do grupo visíveis no tenant (nome e tipo para a tela e para as próximas ações). */
  empresas: (tenantId: string) => Promise<EmpresaGrupo[]>;
  /** Carrega dados de exemplo identificados no primeiro acesso (só no modo em memória). */
  exemplo?: boolean;
  agora?: () => Date;
}

const tem = (ctx: ContextoPlataforma, p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");

async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (e instanceof ErroC360) throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
    throw e;
  }
}

export function criarModuloC360(config: ConfigC360) {
  const servico = new ServicoC360({ repositorio: config.repositorio, empresas: config.empresas, agora: config.agora });
  const exemplo = !!config.exemplo && config.repositorio.modo === "memoria";
  const carregando = new Map<string, Promise<void>>();
  const preparar = async (tenant: string) => {
    if (!exemplo) return;
    let p = carregando.get(tenant);
    if (!p) {
      p = (async () => {
        const vazio = await servico.repo.transacao(tenant, async (tx) => (await tx.listarRegistros()).length === 0);
        if (vazio)
          await carregarExemploC360(
            servico,
            tenant,
            await config.empresas(tenant),
            (config.agora ?? (() => new Date()))(),
          );
      })();
      carregando.set(tenant, p);
    }
    await p;
  };
  const autor = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "equipe";
  const motivo = z.string().trim().min(5).max(500);

  const c360Router = router({
    resumo: procedimentoComPermissao("c360.ler").query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      return {
        modo: config.repositorio.modo,
        exemplo,
        empresas: await config.empresas(ctx.tenantId),
        permissoes: {
          identidade: tem(ctx, "c360.identidade.ver"),
          importar: tem(ctx, "c360.importar"),
          unificar: tem(ctx, "c360.unificar"),
          revisar: tem(ctx, "c360.revisar"),
          consentimento: tem(ctx, "c360.consentimento.gravar"),
          segmento: tem(ctx, "c360.segmento.gravar"),
        },
      };
    }),
    buscar: procedimentoComPermissao("c360.ler")
      .input(z.object({ termo: z.string().max(120).default("") }))
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return servico.buscar(ctx.tenantId, input.termo, tem(ctx, "c360.identidade.ver"));
      }),
    perfil: procedimentoComPermissao("c360.ler")
      .input(
        z.object({
          pessoaId: z.string().uuid(),
          antesDe: z.string().datetime({ offset: true }).nullish(),
          limite: z.number().int().min(5).max(100).default(30),
        }),
      )
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        const p = await servico.perfil(ctx.tenantId, input.pessoaId, {
          podeVer: tem(ctx, "c360.identidade.ver"),
          antesDe: input.antesDe,
          limite: input.limite,
        });
        if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Pessoa não encontrada." });
        return p;
      }),
    fontes: router({
      importar: procedimentoComPermissao("c360.importar")
        .input(z.object({ registros: z.array(registroEntrada).min(1).max(500) }))
        .mutation(async ({ ctx, input }) => {
          const r = await regra(() => servico.importar(ctx.tenantId, autor(ctx), input.registros));
          await ctx.eventos.publicar("c360.registros.importados", ctx.tenantId, {
            novos: r.novos,
            atualizados: r.atualizados,
          });
          return r;
        }),
    }),
    eventos: router({
      registrar: procedimentoComPermissao("c360.importar")
        .input(eventoEntrada)
        .mutation(({ ctx, input }) => regra(() => servico.registrarEvento(ctx.tenantId, autor(ctx), input))),
    }),
    unificacao: router({
      executar: procedimentoComPermissao("c360.unificar").mutation(async ({ ctx }) => {
        await preparar(ctx.tenantId);
        const r = await servico.unificar(ctx.tenantId, autor(ctx), "Rodada manual");
        await ctx.eventos.publicar("c360.unificacao.executada", ctx.tenantId, {
          unioes: r.unioes,
          separacoes: r.separacoes,
          conflitos: r.conflitos.length,
        });
        return r;
      }),
      importarSplink: procedimentoComPermissao("c360.unificar")
        .input(
          z.object({
            pares: z
              .array(
                z.object({
                  registroA: z.string().uuid(),
                  registroB: z.string().uuid(),
                  probabilidade: z.number().min(0).max(1),
                }),
              )
              .min(1)
              .max(5000),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => servico.importarSplink(ctx.tenantId, autor(ctx), input.pares))),
      desfazer: procedimentoComPermissao("c360.revisar")
        .input(z.object({ eventoId: z.string().uuid(), motivo }))
        .mutation(async ({ ctx, input }) => {
          const r = await regra(() => servico.desfazer(ctx.tenantId, autor(ctx), input.eventoId, input.motivo));
          await ctx.eventos.publicar("c360.unificacao.desfeita", ctx.tenantId, { eventoId: input.eventoId });
          return r;
        }),
    }),
    revisao: router({
      fila: procedimentoComPermissao("c360.revisar")
        .input(z.object({ limite: z.number().int().min(1).max(50).default(20) }).optional())
        .query(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return servico.filaRevisao(ctx.tenantId, tem(ctx, "c360.identidade.ver"), input?.limite ?? 20);
        }),
      julgar: procedimentoComPermissao("c360.revisar")
        .input(
          z.object({
            registroA: z.string().uuid(),
            registroB: z.string().uuid(),
            decisao: z.enum(["mesma", "nao_e", "pular"]),
            motivo,
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const r = await regra(() => servico.julgar(ctx.tenantId, autor(ctx), input));
          await ctx.eventos.publicar("c360.par.julgado", ctx.tenantId, { decisao: input.decisao });
          return r;
        }),
    }),
    consentimentos: router({
      registrar: procedimentoComPermissao("c360.consentimento.gravar")
        .input(consentimentoEntrada.extend({ registroId: z.string().uuid() }))
        .mutation(async ({ ctx, input }) => {
          const { registroId, ...c } = input;
          const r = await regra(() => servico.registrarConsentimento(ctx.tenantId, autor(ctx), registroId, c));
          await ctx.eventos.publicar("c360.consentimento.alterado", ctx.tenantId, {
            registroId,
            finalidade: r.finalidade,
            canal: r.canal,
            status: r.status,
          });
          return { id: r.id, status: r.status };
        }),
      revogar: procedimentoComPermissao("c360.consentimento.gravar")
        .input(
          z.object({
            pessoaId: z.string().uuid(),
            empresaId: z.string().uuid(),
            finalidade: z.enum(FINALIDADES),
            canal: z.enum(CANAIS),
            origem: z.string().trim().min(3).max(120).default("tela do Cliente 360"),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const r = await regra(() => servico.revogarConsentimento(ctx.tenantId, autor(ctx), input));
          await ctx.eventos.publicar("c360.consentimento.alterado", ctx.tenantId, {
            pessoaId: input.pessoaId,
            finalidade: input.finalidade,
            canal: input.canal,
            status: "revogado",
          });
          return r;
        }),
    }),
    relacionamentos: router({
      registrar: procedimentoComPermissao("c360.importar")
        .input(
          z.object({
            registroOrigem: z.string().uuid(),
            registroDestino: z.string().uuid(),
            tipo: z.enum(TIPOS_RELACIONAMENTO),
            fonte: z.string().trim().min(3).max(200),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => servico.registrarRelacionamento(ctx.tenantId, input))),
    }),
    segmentos: router({
      listar: procedimentoComPermissao("c360.ler").query(async ({ ctx }) => {
        await preparar(ctx.tenantId);
        return servico.listarSegmentos(ctx.tenantId);
      }),
      salvar: procedimentoComPermissao("c360.segmento.gravar")
        .input(
          z.object({
            id: z.string().uuid().optional(),
            nome: z.string().trim().min(3).max(80),
            descricao: z.string().trim().max(300).default(""),
            regra: z.record(z.string(), z.unknown()),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => servico.salvarSegmento(ctx.tenantId, autor(ctx), input))),
    }),
    scores: router({
      recalcular: procedimentoComPermissao("c360.unificar")
        .input(z.object({ pessoaId: z.string().uuid().optional() }).optional())
        .mutation(({ ctx, input }) => servico.recalcularScores(ctx.tenantId, input?.pessoaId)),
    }),
  });

  const ferramentaResumo: FerramentaAgente = {
    nome: "c360_resumo_cliente",
    descricao:
      "Resumo do cliente no grupo pelo id da pessoa: empresas, papéis, segmentos, qualidade do cadastro, RFM, próximas ações com motivos e situação dos consentimentos. Somente leitura; não devolve nome, documento, telefone, e-mail, endereço nem dados de saúde. Antes de qualquer oferta entre empresas, confira o consentimento compartilhamento_grupo e o limite de contatos do grupo.",
    entrada: z.object({ pessoaId: z.string().uuid() }),
    permissao: "c360.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      if (!tem(ctx, "c360.ler")) throw new TRPCError({ code: "FORBIDDEN", message: "Permissão necessária: c360.ler" });
      const { pessoaId } = entrada as { pessoaId: string };
      return servico.resumoParaAgente(ctx.tenantId, pessoaId);
    },
  };

  return {
    servico,
    router: c360Router,
    modulo: definirModulo({
      nome: "c360",
      versao: "0.1.0",
      descricao:
        "Cliente 360 do grupo: unificação reversível de cadastros, linha do tempo, consentimentos por empresa, segmentos e próximas ações",
      dependeDe: ["core", "pessoas"],
      permissoes: [...PERMISSOES_C360],
      eventosPublicados: [...EVENTOS_C360],
      router: c360Router,
      ferramentas: [ferramentaResumo],
    }),
  };
}
