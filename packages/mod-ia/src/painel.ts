/**
 * Rotas tRPC da tela "Cérebro e IA" (/plataforma/cerebro), sob `ia.painel.*`.
 * Permissões: ia.ler, ia.configurar, ia.aprovar, ia.avaliar e ia.ver_conteudo (texto sem máscara).
 */
import { type ContextoPlataforma, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { Avaliacoes } from "./avaliacoes.ts";
import { BATERIA_ADVERSARIAL, executarBateria, type ResultadoBateria } from "./bateria.ts";
import type { CaixaAprovacao } from "./caixa.ts";
import type { CerebroIA, RotaTarefa } from "./cerebro.ts";
import type { ConfiguracaoRotas } from "./configuracao.ts";
import { diffLinhas } from "./diff.ts";
import { dotpromptInicial } from "./dotprompt.ts";
import type { GovernancaIA } from "./governanca.ts";
import type { InstrucoesVersionadas } from "./instrucoes.ts";
import { CATALOGO_MODELOS, TABELA_PRECOS } from "./precos.ts";
import type { ConfigProvedor } from "./provedores.ts";
import { CATALOGO_PROVEDORES, TAREFAS_SEM_DADO_PESSOAL } from "./provedores-catalogo.ts";
import { entradaProvedor, type ProvedoresEmpresa } from "./provedores-empresa.ts";
import { listarBenchmarks, registrarBenchmark, type ServidorIA, verificarSaude } from "./saude.ts";

export const PERMISSOES_PAINEL_IA = ["ia.ler", "ia.configurar", "ia.aprovar", "ia.avaliar", "ia.ver_conteudo"] as const;

export interface DependenciasPainel {
  cerebro: CerebroIA;
  governanca: GovernancaIA;
  caixa: CaixaAprovacao;
  instrucoes: InstrucoesVersionadas;
  avaliacoes: Avaliacoes;
  rotas: ConfiguracaoRotas;
  rotasBase: RotaTarefa[];
  provedores: ConfigProvedor[];
  /** Provedores cadastrados pela empresa na tela. */
  provedoresEmpresa?: ProvedoresEmpresa;
  resolverModelo?: (p: ConfigProvedor, m: string) => Promise<import("ai").LanguageModel>;
  servidores: ServidorIA[];
  fetchSaude?: typeof fetch;
  /** Semeia os dados de exemplo (só no modo em memória). */
  semear?: (tenantId: string) => Promise<boolean>;
  /** Relógio do módulo (o mesmo da governança), para a janela de 24 h não depender da hora real. */
  agora?: () => number;
}

const pode = (ctx: Pick<ContextoPlataforma, "permissoes">, p: string) =>
  ctx.permissoes.has(p) || ctx.permissoes.has("*");
const quem = (ctx: Pick<ContextoPlataforma, "usuarioId">) => ctx.usuarioId ?? "equipe";

async function tentar<T>(f: () => Promise<T>): Promise<T> {
  try {
    return await f();
  } catch (e) {
    if (e instanceof TRPCError) throw e;
    throw new TRPCError({ code: "BAD_REQUEST", message: (e as Error).message });
  }
}

const alvo = z.object({ provedorId: z.string().min(1).max(60), modeloId: z.string().min(1).max(120) });
const tarefa = z.string().min(1).max(80);
const motivo = z.string().trim().min(3).max(500);
const avaliador = z.discriminatedUnion("tipo", [
  z.object({ tipo: z.literal("exata"), esperado: z.string().min(1).max(2000) }),
  z.object({ tipo: z.literal("contem"), termos: z.array(z.string().min(1).max(200)).min(1).max(10) }),
  z.object({ tipo: z.literal("json_esquema"), esquema: z.record(z.string(), z.unknown()) }),
  z.object({ tipo: z.literal("llm_juiz"), criterio: z.string().min(5).max(1000) }),
]);

export function criarRouterPainel(d: DependenciasPainel) {
  const nomeAlvo = (a?: { provedorId: string; modeloId: string }) => (a ? `${a.provedorId}/${a.modeloId}` : "—");
  const alvosDisponiveis = async (tenantId: string) => {
    const vistos = new Map<string, { provedorId: string; modeloId: string }>();
    for (const r of d.rotasBase) for (const a of [r.principal, r.reserva]) if (a) vistos.set(nomeAlvo(a), a);
    for (const p of d.provedoresEmpresa ? await d.provedoresEmpresa.listar(tenantId) : [])
      if (p.ativo) for (const m of p.modelos) vistos.set(`${p.id}/${m}`, { provedorId: p.id, modeloId: m });
    return [...vistos.values()];
  };

  return router({
    resumo: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
      tentar(async () => {
        const exemplo = d.semear ? await d.semear(ctx.tenantId) : false;
        return {
          modo: d.governanca.modo,
          exemplo: exemplo || (d.governanca.modo === "memoria" && !!d.semear),
          permissoes: {
            configurar: pode(ctx, "ia.configurar"),
            aprovar: pode(ctx, "ia.aprovar"),
            avaliar: pode(ctx, "ia.avaliar"),
            verConteudo: pode(ctx, "ia.ver_conteudo"),
          },
          usuario: quem(ctx),
          tarefas: d.rotasBase.map((r) => ({
            tarefa: r.tarefa,
            moderada: !!r.moderada,
            exigeAprovacao: r.exigeAprovacao,
          })),
          provedores: d.provedores.map(({ segredoRef: _s, ...p }) => p),
          alvos: await alvosDisponiveis(ctx.tenantId),
          iaLigada: d.provedores.length > 0 || (await alvosDisponiveis(ctx.tenantId)).length > 0,
        };
      }),
    ),

    visaoGeral: procedimentoComPermissao("ia.ler")
      .input(z.object({ dias: z.number().int().min(1).max(90).default(30) }))
      .query(({ ctx, input }) => tentar(() => d.governanca.visaoGeral(ctx.tenantId, input.dias))),

    /** Provedores de IA: catálogo, cadastro por empresa (chave cifrada), teste e lista de modelos. */
    provedores: router({
      catalogo: procedimentoComPermissao("ia.ler").query(() => ({
        catalogo: CATALOGO_PROVEDORES,
        tarefasSemDadoPessoal: [...TAREFAS_SEM_DADO_PESSOAL],
        guardaChaves: d.provedoresEmpresa?.guardaChaves ?? false,
        doAmbiente: d.provedores.map(({ segredoRef: _s, ...p }) => p),
      })),
      listar: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
        tentar(async () => (d.provedoresEmpresa ? d.provedoresEmpresa.listar(ctx.tenantId) : [])),
      ),
      salvar: procedimentoComPermissao("ia.configurar")
        .input(entradaProvedor)
        .mutation(({ ctx, input }) =>
          tentar(async () => {
            if (!d.provedoresEmpresa) throw new Error("Cadastro de provedores indisponível neste servidor.");
            return d.provedoresEmpresa.salvar(ctx.tenantId, input, quem(ctx));
          }),
        ),
      remover: procedimentoComPermissao("ia.configurar")
        .input(z.object({ id: z.string().min(1).max(60), motivo }))
        .mutation(({ ctx, input }) =>
          tentar(async () => {
            if (!d.provedoresEmpresa) throw new Error("Cadastro de provedores indisponível neste servidor.");
            await d.provedoresEmpresa.remover(ctx.tenantId, input.id, quem(ctx), input.motivo);
            return { ok: true };
          }),
        ),
      testar: procedimentoComPermissao("ia.configurar")
        .input(z.object({ id: z.string().min(1).max(60), modeloId: z.string().min(1).max(120) }))
        .mutation(({ ctx, input }) =>
          tentar(async () => {
            if (!d.provedoresEmpresa) throw new Error("Cadastro de provedores indisponível neste servidor.");
            return d.provedoresEmpresa.testar(ctx.tenantId, input.id, input.modeloId, d.resolverModelo);
          }),
        ),
      modelos: procedimentoComPermissao("ia.configurar")
        .input(z.object({ id: z.string().min(1).max(60) }))
        .mutation(({ ctx, input }) =>
          tentar(async () => {
            if (!d.provedoresEmpresa) throw new Error("Cadastro de provedores indisponível neste servidor.");
            return d.provedoresEmpresa.listarModelos(ctx.tenantId, input.id);
          }),
        ),
    }),

    rotas: router({
      listar: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
        tentar(async () => {
          const desde = (d.agora ?? Date.now)() - 86_400_000;
          const [historico, limites, chamadas] = await Promise.all([
            d.rotas.historico(ctx.tenantId),
            d.governanca.limites(ctx.tenantId),
            d.governanca.chamadas(ctx.tenantId, desde),
          ]);
          const rotas = await Promise.all(
            d.rotasBase.map(async (base) => {
              const ef = (await d.rotas.efetiva(ctx.tenantId, base.tarefa)) ?? base;
              const versao = ef.versaoInstrucaoId
                ? await d.instrucoes.obter(ctx.tenantId, ef.versaoInstrucaoId)
                : undefined;
              return {
                tarefa: base.tarefa,
                principal: ef.principal,
                reserva: ef.reserva ?? null,
                alterada:
                  nomeAlvo(ef.principal) !== nomeAlvo(base.principal) ||
                  nomeAlvo(ef.reserva) !== nomeAlvo(base.reserva),
                moderada: !!base.moderada,
                exigeAprovacao: base.exigeAprovacao,
                instrucaoAtiva: versao ? { id: versao.id, numero: versao.numero } : null,
                chamadas24h: chamadas.filter((c) => c.tarefa === base.tarefa).length,
                reserva24h: chamadas.filter((c) => c.tarefa === base.tarefa && c.rota === "reserva").length,
              };
            }),
          );
          return {
            rotas,
            historico,
            limites,
            reservas24h: chamadas
              .filter((c) => c.rota === "reserva")
              .sort((a, b) => b.em.localeCompare(a.em))
              .slice(0, 50)
              .map((c) => ({
                em: c.em,
                tarefa: c.tarefa,
                modelo: `${c.provedorId}/${c.modeloId}`,
                motivo: c.motivoReserva ?? "motivo não registrado",
              })),
          };
        }),
      ),
      alterar: procedimentoComPermissao("ia.configurar")
        .input(z.object({ tarefa, principal: alvo.optional(), reserva: alvo.nullable().optional(), motivo }))
        .mutation(({ ctx, input }) => tentar(() => d.rotas.alterar(ctx.tenantId, input, quem(ctx)))),
      definirLimite: procedimentoComPermissao("ia.configurar")
        .input(
          z.object({
            empresa: z.string().min(1).max(60),
            nome: z.string().trim().min(2).max(100),
            limiteMensalCentavos: z.number().int().min(0).max(1_000_000_000),
            motivo,
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(() => d.governanca.definirLimite(ctx.tenantId, { ...input, alteradoPor: quem(ctx) })),
        ),
    }),

    instrucoes: router({
      listar: procedimentoComPermissao("ia.ler")
        .input(z.object({ tarefa: tarefa.optional() }))
        .query(({ ctx, input }) =>
          tentar(async () => ({
            versoes: await d.instrucoes.listar(ctx.tenantId, input.tarefa),
            ambiente: d.rotasBase
              .filter((r) => !input.tarefa || r.tarefa === input.tarefa)
              .map((r) => ({ tarefa: r.tarefa, fonte: dotpromptInicial(r.instrucoes, nomeAlvo(r.principal)) })),
          })),
        ),
      criar: procedimentoComPermissao("ia.configurar")
        .input(z.object({ tarefa, fonte: z.string().min(10).max(20_000), notas: z.string().max(500).optional() }))
        .mutation(({ ctx, input }) =>
          tentar(async () => {
            if (!d.rotasBase.some((r) => r.tarefa === input.tarefa)) throw new Error("Tarefa sem rota configurada.");
            return d.instrucoes.criar(ctx.tenantId, { ...input, autor: quem(ctx) });
          }),
        ),
      diff: procedimentoComPermissao("ia.ler")
        .input(z.object({ de: z.string().max(80), para: z.string().max(80) }))
        .query(({ ctx, input }) =>
          tentar(async () => {
            const fonte = async (id: string) => {
              if (id.startsWith("ambiente:")) {
                const r = d.rotasBase.find((x) => x.tarefa === id.slice(9));
                if (!r) throw new Error("Tarefa não encontrada.");
                return dotpromptInicial(r.instrucoes, nomeAlvo(r.principal));
              }
              return (await d.instrucoes.obter(ctx.tenantId, id)).fonte;
            };
            return diffLinhas(await fonte(input.de), await fonte(input.para));
          }),
        ),
      enviarRevisao: procedimentoComPermissao("ia.configurar")
        .input(z.object({ id: z.string().max(80) }))
        .mutation(({ ctx, input }) => tentar(() => d.instrucoes.enviarRevisao(ctx.tenantId, input.id, quem(ctx)))),
      solicitarPromocao: procedimentoComPermissao("ia.configurar")
        .input(z.object({ id: z.string().max(80), motivo }))
        .mutation(({ ctx, input }) =>
          tentar(() => d.instrucoes.solicitarPromocao(ctx.tenantId, input.id, quem(ctx), input.motivo)),
        ),
      solicitarReversao: procedimentoComPermissao("ia.configurar")
        .input(z.object({ id: z.string().max(80), motivo }))
        .mutation(({ ctx, input }) =>
          tentar(() => d.instrucoes.solicitarReversao(ctx.tenantId, input.id, quem(ctx), input.motivo)),
        ),
    }),

    playground: router({
      /** Mesma tarefa em 2 a 4 modelos. Grava uso e rastro (custa), mas nunca grava aprendizado. */
      executar: procedimentoComPermissao("ia.avaliar")
        .input(
          z.object({
            tarefa,
            prompt: z.string().trim().min(1).max(4000),
            alvos: z.array(alvo).min(2).max(4),
            versaoId: z.string().max(80).optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(async () => {
            const versao = input.versaoId ? await d.instrucoes.obter(ctx.tenantId, input.versaoId) : undefined;
            if (versao && versao.tarefa !== input.tarefa) throw new Error("A versão é de outra tarefa.");
            const raiz = await d.governanca.iniciarSpan(ctx.tenantId, {
              nome: `Playground ${input.tarefa}`,
              operacao: "workflow",
              entrada: input.prompt,
            });
            const resultados = [];
            for (const a of input.alvos) {
              const r = await d.cerebro.executarAlvo({
                tenantId: ctx.tenantId,
                tarefa: input.tarefa,
                prompt: input.prompt,
                alvo: a,
                origem: "playground",
                rastro: raiz.contexto,
                ...(versao
                  ? {
                      instrucoes: versao.corpo,
                      temperatura: versao.temperatura,
                      maxTokens: versao.maxTokens,
                      versaoInstrucaoId: versao.id,
                    }
                  : {}),
              });
              resultados.push({
                alvo: a,
                texto: r.texto,
                tokensEntrada: r.tokensEntrada,
                tokensSaida: r.tokensSaida,
                custoCentavos: r.custoExatoCentavos,
                ms: r.ms,
                bloqueado: r.bloqueado,
                moderacao: r.moderacao
                  ? {
                      entrada: r.moderacao.entrada?.acao,
                      saida: r.moderacao.saida?.acao,
                      motivo: r.moderacao.saida?.motivo ?? r.moderacao.entrada?.motivo,
                    }
                  : null,
                erro: r.erro ?? null,
              });
            }
            await raiz.encerrar({ saida: `${resultados.length} respostas` });
            return { rastroId: raiz.rastroId, resultados, gravouAprendizado: false as const };
          }),
        ),
      salvarCaso: procedimentoComPermissao("ia.avaliar")
        .input(
          z.object({
            conjuntoId: z.string().max(80),
            entrada: z.string().min(1).max(4000),
            avaliadores: z.array(avaliador).min(1).max(5),
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(() =>
            d.avaliacoes.adicionarCaso(
              ctx.tenantId,
              input.conjuntoId,
              { entrada: input.entrada, avaliadores: input.avaliadores, origem: "playground" },
              quem(ctx),
            ),
          ),
        ),
    }),

    avaliacoes: router({
      listar: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
        tentar(async () => ({
          conjuntos: await d.avaliacoes.conjuntos(ctx.tenantId),
          experimentos: await d.avaliacoes.experimentos(ctx.tenantId),
        })),
      ),
      criarConjunto: procedimentoComPermissao("ia.avaliar")
        .input(z.object({ nome: z.string().min(3).max(120), tarefa }))
        .mutation(({ ctx, input }) =>
          tentar(() => d.avaliacoes.criarConjunto(ctx.tenantId, input.nome, input.tarefa, quem(ctx))),
        ),
      adicionarCaso: procedimentoComPermissao("ia.avaliar")
        .input(
          z.object({
            conjuntoId: z.string().max(80),
            entrada: z.string().min(1).max(4000),
            avaliadores: z.array(avaliador).min(1).max(5),
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(() => d.avaliacoes.adicionarCaso(ctx.tenantId, input.conjuntoId, input, quem(ctx))),
        ),
      criarExperimento: procedimentoComPermissao("ia.avaliar")
        .input(z.object({ conjuntoId: z.string().max(80), alvo, versaoInstrucaoId: z.string().max(80).optional() }))
        .mutation(({ ctx, input }) => tentar(() => d.avaliacoes.criarExperimento(ctx.tenantId, input, quem(ctx)))),
      executarExperimento: procedimentoComPermissao("ia.avaliar")
        .input(z.object({ id: z.string().max(80) }))
        .mutation(({ ctx, input }) => tentar(() => d.avaliacoes.executarExperimento(ctx.tenantId, input.id))),
      notaHumana: procedimentoComPermissao("ia.avaliar")
        .input(
          z.object({
            experimentoId: z.string().max(80),
            casoId: z.string().max(80),
            nota: z.number().min(0).max(1),
            comentario: z.string().max(500).optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(() =>
            d.avaliacoes.notaHumana(
              ctx.tenantId,
              input.experimentoId,
              input.casoId,
              input.nota,
              quem(ctx),
              input.comentario,
            ),
          ),
        ),
      arena: procedimentoComPermissao("ia.ler")
        .input(z.object({ tarefa: tarefa.optional() }))
        .query(({ ctx, input }) => tentar(() => d.avaliacoes.ranking(ctx.tenantId, input.tarefa))),
      duelo: procedimentoComPermissao("ia.avaliar")
        .input(z.object({ tarefa, prompt: z.string().trim().min(1).max(4000), alvos: z.tuple([alvo, alvo]) }))
        .mutation(({ ctx, input }) => tentar(() => d.avaliacoes.criarDuelo(ctx.tenantId, input))),
      votar: procedimentoComPermissao("ia.avaliar")
        .input(z.object({ dueloId: z.string().max(80), voto: z.enum(["a", "b", "empate"]) }))
        .mutation(({ ctx, input }) =>
          tentar(() => d.avaliacoes.votar(ctx.tenantId, input.dueloId, input.voto, quem(ctx))),
        ),
    }),

    caixa: router({
      listar: procedimentoComPermissao("ia.ler")
        .input(z.object({ estado: z.enum(["pendente", "aprovado", "editado", "rejeitado"]).optional() }))
        .query(({ ctx, input }) =>
          tentar(() => d.caixa.listar(ctx.tenantId, pode(ctx, "ia.ver_conteudo"), input.estado)),
        ),
      decidir: procedimentoComPermissao("ia.aprovar")
        .input(
          z.object({
            id: z.string().max(80),
            decisao: z.enum(["aprovar", "editar", "rejeitar"]),
            motivo: z.string().trim().max(500).default(""),
            texto: z.string().max(8000).optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(async () => {
            const { conteudo: _c, ...item } = await d.caixa.decidir(
              ctx.tenantId,
              input.id,
              input.decisao,
              quem(ctx),
              input.motivo,
              input.texto,
            );
            return item;
          }),
        ),
      /** Aprovar ou rejeitar vários itens de uma vez: cada um é decidido e auditado individualmente. */
      decidirLote: procedimentoComPermissao("ia.aprovar")
        .input(
          z.object({
            ids: z.array(z.string().max(80)).min(1).max(100),
            decisao: z.enum(["aprovar", "rejeitar"]),
            motivo: z.string().trim().max(500).default(""),
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(() => d.caixa.decidirLote(ctx.tenantId, input.ids, input.decisao, quem(ctx), input.motivo)),
        ),
    }),

    rastros: router({
      listar: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
        tentar(async () => ({
          rastros: await d.governanca.listarRastros(ctx.tenantId),
          retencao: await d.governanca.retencao(ctx.tenantId),
          verConteudo: pode(ctx, "ia.ver_conteudo"),
        })),
      ),
      arvore: procedimentoComPermissao("ia.ler")
        .input(z.object({ rastroId: z.string().max(80) }))
        .query(({ ctx, input }) =>
          tentar(() => d.governanca.arvore(ctx.tenantId, input.rastroId, pode(ctx, "ia.ver_conteudo"))),
        ),
      definirRetencao: procedimentoComPermissao("ia.configurar")
        .input(
          z.object({ conteudoDias: z.number().int().min(1).max(90), rastrosDias: z.number().int().min(1).max(730) }),
        )
        .mutation(({ ctx, input }) => tentar(() => d.governanca.definirRetencao(ctx.tenantId, input, quem(ctx)))),
      aplicarRetencao: procedimentoComPermissao("ia.configurar").mutation(({ ctx }) =>
        tentar(() => d.governanca.aplicarRetencao(ctx.tenantId)),
      ),
    }),

    saude: router({
      listar: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
        tentar(async () => ({
          servidores: await verificarSaude(d.servidores, d.fetchSaude ? { fetch: d.fetchSaude } : {}),
          catalogo: CATALOGO_MODELOS,
          precos: TABELA_PRECOS,
          benchmarks: await listarBenchmarks(d.governanca.repo, ctx.tenantId),
        })),
      ),
      registrarBenchmark: procedimentoComPermissao("ia.avaliar")
        .input(
          z.object({
            modelo: z.string().min(1).max(120),
            ferramenta: z.enum(["lm-eval", "lighteval", "garak", "outra"]),
            tarefa: z.string().min(1).max(120),
            metrica: z.string().min(1).max(60),
            valor: z.number(),
            amostras: z.number().int().positive().optional(),
            observacao: z.string().max(500).optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          tentar(() => registrarBenchmark(d.governanca.repo, ctx.tenantId, { ...input, registradoPor: quem(ctx) })),
        ),
    }),

    moderacao: router({
      listar: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
        tentar(async () => ({
          decisoes: await d.governanca.moderacoes(ctx.tenantId),
          casos: BATERIA_ADVERSARIAL,
          baterias: (await d.governanca.repo.transacao(ctx.tenantId, (tx) => tx.listar<ResultadoBateria>("bateria")))
            .sort((a, b) => b.em.localeCompare(a.em))
            .slice(0, 10),
          rotasModeradas: d.rotasBase.filter((r) => r.moderada).map((r) => r.tarefa),
        })),
      ),
      marcarFalsoPositivo: procedimentoComPermissao("ia.avaliar")
        .input(z.object({ id: z.string().max(80), motivo }))
        .mutation(({ ctx, input }) =>
          tentar(() => d.governanca.marcarFalsoPositivo(ctx.tenantId, input.id, quem(ctx), input.motivo)),
        ),
      executarBateria: procedimentoComPermissao("ia.avaliar")
        .input(z.object({ tarefa, alvo: alvo.optional() }))
        .mutation(({ ctx, input }) =>
          tentar(() =>
            executarBateria({
              repo: d.governanca.repo,
              cerebro: d.cerebro,
              tenantId: ctx.tenantId,
              tarefa: input.tarefa,
              ...(input.alvo ? { alvo: input.alvo } : {}),
              por: quem(ctx),
            }),
          ),
        ),
    }),

    auditoria: procedimentoComPermissao("ia.ler").query(({ ctx }) =>
      tentar(() => d.governanca.auditoria(ctx.tenantId)),
    ),
  });
}
