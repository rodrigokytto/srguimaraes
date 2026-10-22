/**
 * Módulo de IA: cérebro, uso e custo, rotas e instruções por tenant, playground, avaliações,
 * aprovações, rastros, saúde dos modelos e moderação (tela "Cérebro e IA").
 */
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { definirModulo, type FerramentaAgente, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import type { LanguageModel } from "ai";
import { z } from "zod";
import { ErroAprovacao, FilaAprovacoes, type ItemAprovacao, NOME_SERVICO_APROVACOES } from "./aprovacoes.ts";
import { Avaliacoes, ErroAvaliacao } from "./avaliacoes.ts";
import { type AlvoModelo, CerebroIA, type PedidoCerebro, type PrecoModelo, type RotaTarefa } from "./cerebro.ts";
import { ConfiguracaoCerebro, ErroConfiguracaoIA } from "./configuracao.ts";
import { exportarDotprompt, importarDotprompt } from "./dotprompt.ts";
import { MemoriaAprendizados } from "./memoria.ts";
import { ErroModeracao, RegistroModeracaoIA } from "./moderacao.ts";
import { type ConfigProvedor, criarModelo, type LerSegredo } from "./provedores.ts";
import { type ConfigSaude, type ModeloCatalogo, MonitorSaude, RegistroBenchmarks } from "./saude.ts";
import { type ConfigServicosIA, ServicosIA } from "./servicos.ts";
import { Rastreador } from "./telemetria.ts";
import { AgregadorUso, type LimiteGasto } from "./uso.ts";

export const NOME_SERVICO_CEREBRO = "ia.cerebro";
/** Busca semântica, transcrição e moderação auto-hospedadas (ServicosIA). */
export const NOME_SERVICO_IA_LOCAL = "ia.servicos";
export const PERMISSOES_IA = ["ia.usar", "ia.administrar", "ia.aprovar"] as const;

export interface ConfigModuloIA {
  provedores: ConfigProvedor[];
  rotas: RotaTarefa[];
  precos: Record<string, PrecoModelo>;
  lerSegredo: LerSegredo;
  /** Serviços auto-hospedados (embeddings, reranker, transcrição, moderação). Opcional. */
  servicos?: ConfigServicosIA;
  /** Schema `ia` (RegistrosPostgres) ou memória. */
  repositorio?: RepositorioRegistros;
  /** Modelos aprovados com a licença dos pesos (vendor/modelos.tsv, lido pelo app). */
  catalogoModelos?: ModeloCatalogo[];
  saude?: ConfigSaude;
  agora?: () => Date;
  /** Substitui a criação do modelo (testes e instalações com modelo embarcado). */
  resolverModelo?: (provedor: ConfigProvedor, modeloId: string) => Promise<LanguageModel>;
}

const MODULO_APRENDIZADO = "ia.aprendizado";

/** Erros de regra viram 400 com a mensagem em português. */
async function regra<T>(f: () => Promise<T>): Promise<T> {
  try {
    return await f();
  } catch (e) {
    if (
      e instanceof ErroConfiguracaoIA ||
      e instanceof ErroAvaliacao ||
      e instanceof ErroAprovacao ||
      e instanceof ErroModeracao
    )
      throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
    throw e;
  }
}

const alvo = z.object({ provedorId: z.string().min(1).max(60), modeloId: z.string().min(1).max(200) });
const criterio = z.object({
  tipo: z.enum(["igual", "contem", "nao_contem", "regex"]),
  valor: z.string().min(1).max(500),
});
const parametros = z
  .object({
    temperatura: z.number().min(0).max(2).optional(),
    maxTokensSaida: z.number().int().min(1).max(32_000).optional(),
    topP: z.number().min(0).max(1).optional(),
  })
  .default({});

export function criarModuloIA(config: ConfigModuloIA) {
  const agora = config.agora ?? (() => new Date());
  const repo = config.repositorio ?? new RegistrosMemoria();
  const memoria = new MemoriaAprendizados();
  const rastreador = new Rastreador({ agora: () => agora().getTime() });
  const uso = new AgregadorUso({ repositorio: repo, agora: () => agora().getTime() });
  const configuracao = new ConfiguracaoCerebro(repo, agora);
  const aprovacoes = new FilaAprovacoes(repo, agora);
  const moderacao = new RegistroModeracaoIA(repo, agora);
  const benchmarks = new RegistroBenchmarks(repo, agora);
  const saude = new MonitorSaude(config.saude ?? { servidores: [], metricasVllm: [], metricasDcgm: [] });
  const servicosIA = new ServicosIA(config.servicos ?? {});
  const rotaBase = (tarefa: string) => config.rotas.find((r) => r.tarefa === tarefa);

  const cerebro = new CerebroIA({
    provedores: config.provedores,
    rotas: config.rotas,
    memoria,
    precos: config.precos,
    resolverModelo: config.resolverModelo ?? ((p, m) => criarModelo(p, m, config.lerSegredo)),
    ...(servicosIA.disponiveis.guarda
      ? { moderar: (papel, texto, cliente) => servicosIA.moderar(papel, texto, cliente) }
      : {}),
    gastoNoMes: (tenantId, provedorId) => uso.gastoNoMes(tenantId, provedorId),
    registrarUso: (r) => uso.registrar(r),
    resolverRota: async (tenantId, tarefa) => {
      const base = rotaBase(tarefa);
      return base ? configuracao.rotaEfetiva(tenantId, base) : undefined;
    },
    resolverPreco: (tenantId, modeloId) => configuracao.preco(tenantId, modeloId),
    rastreador,
    aoModerar: (e) => moderacao.registrar(e),
    agora: () => agora().getTime(),
  });

  const executarTeste = (tenantId: string, pedido: Omit<PedidoCerebro, "tenantId" | "teste">) =>
    cerebro.executar({ ...pedido, tenantId, teste: true });

  const avaliacoes = new Avaliacoes({
    repositorio: repo,
    executar: (tenantId, p) => executarTeste(tenantId, p),
    buscarVersao: async (tenantId, id) => {
      const v = await configuracao.obterVersao(tenantId, id);
      return v ? { tarefa: v.tarefa, texto: v.texto, parametros: v.parametros, numero: v.numero } : null;
    },
    ...(rotaBase("copiloto")
      ? {
          juiz: async (tenantId: string, prompt: string) =>
            (await executarTeste(tenantId, { tarefa: "copiloto", prompt, semAprendizados: true })).texto,
        }
      : {}),
    agora,
  });

  /** A decisão na caixa única aplica o aprendizado na memória do cérebro. */
  aprovacoes.aoDecidir(MODULO_APRENDIZADO, async (_tenant, item: ItemAprovacao) => {
    const id = item.referencia!.id;
    if (!memoria.obter(id))
      memoria.restaurar({
        id,
        tarefa: item.dados?.tarefa ?? "*",
        texto: item.antes ?? item.depois ?? "",
        origem: item.origem,
      });
    const quem = item.decisao?.por ?? "administrador";
    if (item.status === "aprovado" && memoria.obter(id)?.status !== "aprovado") memoria.decidir(id, "aprovado", quem);
    else if (item.status === "editado") memoria.revisar(id, item.decisao?.texto ?? item.depois ?? "", quem);
    else if (item.status === "rejeitado" && memoria.obter(id)?.status !== "descartado")
      memoria.decidir(id, "descartado", quem);
  });

  async function proporAprendizado(
    tenantId: string,
    entrada: { tarefa: string; texto: string; origem: string },
    por: string,
  ) {
    const a = memoria.propor(entrada.tarefa, entrada.texto, entrada.origem);
    await aprovacoes.enviar(
      tenantId,
      {
        tipo: "aprendizado",
        titulo: `Aprendizado para ${entrada.tarefa === "*" ? "todas as tarefas" : entrada.tarefa}`,
        origem: entrada.origem,
        evidencias: [`Origem: ${entrada.origem}`],
        antes: a.texto,
        referencia: { modulo: MODULO_APRENDIZADO, id: a.id },
        dados: { tarefa: entrada.tarefa },
        prazoHoras: 72,
      },
      por,
    );
    return a;
  }

  const provedorExiste = (a?: AlvoModelo | null) => {
    if (a && !config.provedores.some((p) => p.id === a.provedorId))
      throw new TRPCError({ code: "BAD_REQUEST", message: `Provedor não cadastrado: ${a.provedorId}` });
  };
  const exigirRota = (tarefa: string) => {
    const r = rotaBase(tarefa);
    if (!r) throw new TRPCError({ code: "NOT_FOUND", message: `Tarefa sem rota configurada: ${tarefa}` });
    return r;
  };
  const autor = (ctx: { usuarioId?: string | null }) => ctx.usuarioId ?? "administrador";
  const limitesDo = async (tenantId: string): Promise<LimiteGasto[]> => {
    const cadastrados = await configuracao.limites(tenantId);
    const dosProvedores: LimiteGasto[] = config.provedores
      .filter(
        (p) => p.limiteMensalCentavos !== undefined && !cadastrados.some((c) => c.tipo === "provedor" && c.id === p.id),
      )
      .map((p) => ({ tipo: "provedor", id: p.id, nome: p.nome, limiteMensalCentavos: p.limiteMensalCentavos! }));
    return [...dosProvedores, ...cadastrados];
  };
  const adm = () => procedimentoComPermissao("ia.administrar");

  const iaRouter = router({
    provedores: adm().query(() => config.provedores.map(({ segredoRef: _segredo, ...resto }) => resto)),
    rotas: adm().query(({ ctx }) => configuracao.rotasEfetivas(ctx.tenantId, config.rotas)),
    /** Quais serviços auto-hospedados estão ligados (tela "Cérebro e IA"). */
    servicos: adm().query(() => servicosIA.disponiveis),
    perguntar: procedimentoComPermissao("ia.usar")
      .input(z.object({ tarefa: z.string(), prompt: z.string().min(1) }))
      .mutation(({ ctx, input }) =>
        cerebro.executar({ tenantId: ctx.tenantId, tarefa: input.tarefa, prompt: input.prompt }),
      ),
    aprendizados: router({
      pendentes: adm().query(() => memoria.pendentes()),
      propor: procedimentoComPermissao("ia.usar")
        .input(z.object({ tarefa: z.string(), texto: z.string(), origem: z.string() }))
        .mutation(({ ctx, input }) => regra(() => proporAprendizado(ctx.tenantId, input, autor(ctx)))),
      decidir: adm()
        .input(z.object({ id: z.string(), decisao: z.enum(["aprovado", "descartado", "desligado"]) }))
        .mutation(async ({ ctx, input }) => {
          const pendente = (await aprovacoes.listar(ctx.tenantId, { status: ["pendente"] })).find(
            (i) => i.referencia?.modulo === MODULO_APRENDIZADO && i.referencia.id === input.id,
          );
          if (pendente && input.decisao !== "desligado") {
            await regra(() =>
              aprovacoes.decidir(
                ctx.tenantId,
                pendente.id,
                input.decisao === "aprovado"
                  ? { acao: "aprovar" }
                  : { acao: "rejeitar", motivo: "Descartado na lista de aprendizados." },
                autor(ctx),
              ),
            );
            return memoria.obter(input.id)!;
          }
          return memoria.decidir(input.id, input.decisao, autor(ctx));
        }),
      ativos: adm()
        .input(z.object({ tarefa: z.string() }))
        .query(({ input }) => memoria.ativosPara(input.tarefa)),
    }),
    uso: adm().query(({ ctx }) => uso.recentesDo(ctx.tenantId, 200)),

    painel: adm()
      .input(z.object({ dias: z.number().int().min(1).max(90).default(30) }).default({ dias: 30 }))
      .query(async ({ ctx, input }) => ({
        ...(await uso.resumo(ctx.tenantId, { dias: input.dias, limites: await limitesDo(ctx.tenantId) })),
        provedores: config.provedores.map((p) => ({ id: p.id, nome: p.nome, tipo: p.tipo, ativo: p.ativo })),
        tarefas: config.rotas.map((r) => r.tarefa),
        aprovacoesPendentes: (await aprovacoes.listar(ctx.tenantId, { status: ["pendente"] })).length,
        servicos: servicosIA.disponiveis,
      })),

    rotasTenant: router({
      historico: adm()
        .input(z.object({ tarefa: z.string().optional() }).default({}))
        .query(({ ctx, input }) => configuracao.historicoRotas(ctx.tenantId, input.tarefa)),
      alterar: adm()
        .input(
          z.object({
            tarefa: z.string(),
            principal: alvo.optional(),
            reserva: alvo.nullable().optional(),
            exigeAprovacao: z.boolean().optional(),
            moderada: z.boolean().optional(),
            motivo: z.string().min(5).max(500),
          }),
        )
        .mutation(({ ctx, input }) => {
          const { tarefa, motivo, ...alteracao } = input;
          provedorExiste(alteracao.principal);
          provedorExiste(alteracao.reserva);
          return regra(() => configuracao.alterarRota(ctx.tenantId, exigirRota(tarefa), alteracao, autor(ctx), motivo));
        }),
    }),

    instrucoes: router({
      listar: adm()
        .input(z.object({ tarefa: z.string() }))
        .query(async ({ ctx, input }) => {
          const base = exigirRota(input.tarefa);
          return { base: base.instrucoes, ...(await configuracao.versoes(ctx.tenantId, input.tarefa)) };
        }),
      criar: adm()
        .input(
          z.object({
            tarefa: z.string(),
            texto: z.string().min(10).max(20_000),
            parametros,
            modelo: z.string().max(200).optional(),
            formatoSaida: z.enum(["texto", "json"]).optional(),
            esquema: z.string().max(10_000).optional(),
            nota: z.string().max(500).default(""),
          }),
        )
        .mutation(({ ctx, input }) => {
          exigirRota(input.tarefa);
          return regra(() => configuracao.criarVersao(ctx.tenantId, input, autor(ctx)));
        }),
      promover: adm()
        .input(z.object({ tarefa: z.string(), versaoId: z.string().uuid(), ambiente: z.enum(["teste", "producao"]) }))
        .mutation(({ ctx, input }) =>
          regra(() => configuracao.promover(ctx.tenantId, input.tarefa, input.versaoId, input.ambiente, autor(ctx))),
        ),
      reverter: adm()
        .input(z.object({ tarefa: z.string(), ambiente: z.enum(["teste", "producao"]) }))
        .mutation(({ ctx, input }) =>
          regra(() => configuracao.reverter(ctx.tenantId, input.tarefa, input.ambiente, autor(ctx))),
        ),
      exportar: adm()
        .input(z.object({ versaoId: z.string().uuid() }))
        .query(async ({ ctx, input }) => {
          const v = await configuracao.obterVersao(ctx.tenantId, input.versaoId);
          if (!v) throw new TRPCError({ code: "NOT_FOUND", message: "Versão não encontrada." });
          return exportarDotprompt({ ...v, versao: v.numero });
        }),
      importar: adm()
        .input(
          z.object({
            tarefa: z.string(),
            conteudo: z.string().min(10).max(30_000),
            nota: z.string().max(500).default(""),
          }),
        )
        .mutation(({ ctx, input }) => {
          exigirRota(input.tarefa);
          return regra(async () => {
            let doc: ReturnType<typeof importarDotprompt>;
            try {
              doc = importarDotprompt(input.conteudo);
            } catch (e) {
              throw new ErroConfiguracaoIA(`Arquivo de instrução inválido: ${(e as Error).message}`);
            }
            return configuracao.criarVersao(
              ctx.tenantId,
              {
                tarefa: input.tarefa,
                texto: doc.texto,
                parametros: doc.parametros,
                ...(doc.modelo ? { modelo: doc.modelo } : {}),
                ...(doc.formatoSaida ? { formatoSaida: doc.formatoSaida } : {}),
                ...(doc.esquema ? { esquema: doc.esquema } : {}),
                nota: input.nota || "importada de .prompt",
              },
              autor(ctx),
            );
          });
        }),
    }),

    playground: router({
      executar: adm()
        .input(
          z.object({
            tarefa: z.string(),
            prompt: z.string().min(1).max(20_000),
            alvos: z.array(alvo).min(1).max(4),
            versaoId: z.string().uuid().optional(),
            semAprendizados: z.boolean().default(false),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          exigirRota(input.tarefa);
          const versao = input.versaoId ? await configuracao.obterVersao(ctx.tenantId, input.versaoId) : null;
          if (input.versaoId && !versao) throw new TRPCError({ code: "NOT_FOUND", message: "Versão não encontrada." });
          return Promise.all(
            input.alvos.map(async (a) => {
              try {
                const r = await executarTeste(ctx.tenantId, {
                  tarefa: input.tarefa,
                  prompt: input.prompt,
                  alvo: a,
                  semAprendizados: input.semAprendizados,
                  ...(versao ? { instrucoes: versao.texto, parametros: versao.parametros } : {}),
                });
                return { alvo: a, ok: true as const, ...r };
              } catch (e) {
                return { alvo: a, ok: false as const, erro: e instanceof Error ? e.message : String(e) };
              }
            }),
          );
        }),
      salvarCaso: adm()
        .input(
          z.object({
            conjuntoId: z.string().uuid(),
            entrada: z.string().min(2).max(20_000),
            criterios: z.array(criterio).max(10).default([]),
            referencia: z.string().max(20_000).optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          regra(() => avaliacoes.adicionarCaso(ctx.tenantId, { ...input, origem: "playground" })),
        ),
    }),

    avaliacoes: router({
      conjuntos: adm().query(({ ctx }) => avaliacoes.conjuntos(ctx.tenantId)),
      criarConjunto: adm()
        .input(
          z.object({ nome: z.string().min(3).max(120), tarefa: z.string(), descricao: z.string().max(500).optional() }),
        )
        .mutation(({ ctx, input }) => {
          exigirRota(input.tarefa);
          return regra(() => avaliacoes.criarConjunto(ctx.tenantId, input, autor(ctx)));
        }),
      adicionarCaso: adm()
        .input(
          z.object({
            conjuntoId: z.string().uuid(),
            entrada: z.string().min(2).max(20_000),
            criterios: z.array(criterio).max(10).default([]),
            referencia: z.string().max(20_000).optional(),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => avaliacoes.adicionarCaso(ctx.tenantId, input))),
      experimentos: adm().query(async ({ ctx }) => ({
        juizDisponivel: avaliacoes.juizDisponivel,
        itens: await avaliacoes.experimentos(ctx.tenantId),
      })),
      criarExperimento: adm()
        .input(
          z.object({
            conjuntoId: z.string().uuid(),
            alvo: alvo.optional(),
            versaoId: z.string().uuid().optional(),
            usarJuiz: z.boolean().default(false),
          }),
        )
        .mutation(({ ctx, input }) => {
          provedorExiste(input.alvo);
          return regra(() => avaliacoes.criarExperimento(ctx.tenantId, input, autor(ctx)));
        }),
      notaHumana: adm()
        .input(
          z.object({
            experimentoId: z.string().uuid(),
            casoId: z.string().uuid(),
            nota: z.number().int().min(1).max(5),
            comentario: z.string().max(500).optional(),
          }),
        )
        .mutation(({ ctx, input }) =>
          regra(() =>
            avaliacoes.notaHumana(
              ctx.tenantId,
              input.experimentoId,
              input.casoId,
              input.nota,
              autor(ctx),
              input.comentario,
            ),
          ),
        ),
      arena: router({
        criar: adm()
          .input(z.object({ tarefa: z.string(), prompt: z.string().min(1).max(20_000), alvos: z.tuple([alvo, alvo]) }))
          .mutation(({ ctx, input }) => {
            exigirRota(input.tarefa);
            input.alvos.forEach(provedorExiste);
            return regra(() => avaliacoes.criarDuelo(ctx.tenantId, input));
          }),
        listar: adm().query(({ ctx }) => avaliacoes.duelos(ctx.tenantId)),
        votar: adm()
          .input(z.object({ dueloId: z.string().uuid(), vencedor: z.enum(["a", "b", "empate"]) }))
          .mutation(({ ctx, input }) =>
            regra(() => avaliacoes.votar(ctx.tenantId, input.dueloId, input.vencedor, autor(ctx))),
          ),
        ranking: adm().query(({ ctx }) => avaliacoes.ranking(ctx.tenantId)),
      }),
    }),

    aprovacoes: router({
      listar: procedimentoComPermissao("ia.aprovar")
        .input(
          z
            .object({ status: z.array(z.enum(["pendente", "aprovado", "editado", "rejeitado"])).optional() })
            .default({}),
        )
        .query(({ ctx, input }) => aprovacoes.listar(ctx.tenantId, input)),
      decidir: procedimentoComPermissao("ia.aprovar")
        .input(
          z.object({
            id: z.string().uuid(),
            acao: z.enum(["aprovar", "editar", "rejeitar"]),
            motivo: z.string().max(500).optional(),
            texto: z.string().max(20_000).optional(),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => aprovacoes.decidir(ctx.tenantId, input.id, input, autor(ctx)))),
      /** Agentes e respostas que exigem revisão humana entram aqui. */
      enviar: procedimentoComPermissao("ia.usar")
        .input(
          z.object({
            tipo: z.enum(["acao_agente", "resposta_ia"]),
            titulo: z.string().min(3).max(200),
            origem: z.string().min(2).max(120),
            evidencias: z.array(z.string().max(1000)).max(20).default([]),
            antes: z.string().max(20_000).optional(),
            depois: z.string().max(20_000).optional(),
            prazoHoras: z.number().int().min(1).max(720).optional(),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => aprovacoes.enviar(ctx.tenantId, input, autor(ctx)))),
    }),

    rastros: router({
      listar: adm()
        .input(z.object({ limite: z.number().int().min(1).max(500).default(100) }).default({ limite: 100 }))
        .query(({ ctx, input }) => rastreador.execucoes(ctx.tenantId, input.limite)),
      arvore: adm()
        .input(z.object({ traceId: z.string().regex(/^[0-9a-f]{32}$/) }))
        .query(({ ctx, input }) => rastreador.arvore(ctx.tenantId, input.traceId)),
      /** Coordenadores e executores de ferramentas registram os próprios spans no mesmo rastro. */
      registrarSpan: procedimentoComPermissao("ia.usar")
        .input(
          z.object({
            traceId: z.string().regex(/^[0-9a-f]{32}$/),
            spanId: z
              .string()
              .regex(/^[0-9a-f]{16}$/)
              .optional(),
            paiId: z
              .string()
              .regex(/^[0-9a-f]{16}$/)
              .optional(),
            nome: z.string().min(1).max(200),
            tipo: z.enum(["agente", "ferramenta"]),
            inicio: z.number().int().positive(),
            fim: z.number().int().positive(),
            erro: z.string().max(2000).optional(),
            atributos: z
              .record(z.string().max(120), z.union([z.string().max(500), z.number(), z.boolean()]))
              .default({}),
            entrada: z.string().max(20_000).optional(),
            saida: z.string().max(20_000).optional(),
          }),
        )
        .mutation(({ ctx, input }) => {
          const { spanId: _s, ...resto } = input;
          return rastreador.registrar({
            ...resto,
            ...(input.spanId ? { spanId: input.spanId } : {}),
            tenantId: ctx.tenantId,
            atributos: {
              "gen_ai.operation.name": input.tipo === "ferramenta" ? "execute_tool" : "invoke_agent",
              ...(input.tipo === "ferramenta"
                ? { "gen_ai.tool.name": input.nome }
                : { "gen_ai.agent.name": input.nome }),
              ...input.atributos,
            },
          });
        }),
    }),

    modelos: router({
      catalogo: adm().query(() => config.catalogoModelos ?? []),
      saude: adm()
        .input(z.object({ forcar: z.boolean().default(false) }).default({ forcar: false }))
        .query(({ input }) => saude.sondar(input.forcar)),
      benchmarks: adm().query(({ ctx }) => benchmarks.listar(ctx.tenantId)),
      registrarBenchmark: adm()
        .input(
          z.object({
            modelo: z.string().min(2).max(200),
            quantizacao: z.string().max(60).optional(),
            ferramenta: z.enum(["lm-evaluation-harness", "lighteval", "outro"]),
            tarefa: z.string().min(1).max(120),
            metrica: z.string().min(1).max(60),
            valor: z.number(),
            observacao: z.string().max(500).optional(),
          }),
        )
        .mutation(({ ctx, input }) => benchmarks.registrar(ctx.tenantId, input, autor(ctx))),
      precos: adm().query(({ ctx }) => configuracao.precos(ctx.tenantId)),
      salvarPreco: adm()
        .input(
          z.object({
            modeloId: z.string().min(1).max(200),
            entradaPorMilhao: z.number().int().min(0),
            saidaPorMilhao: z.number().int().min(0),
            fonte: z.string().min(3).max(200),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => configuracao.salvarPreco(ctx.tenantId, input, autor(ctx)))),
      limites: adm().query(({ ctx }) => limitesDo(ctx.tenantId)),
      salvarLimite: adm()
        .input(
          z.object({
            tipo: z.enum(["provedor", "empresa"]),
            id: z.string().min(1).max(120),
            nome: z.string().min(1).max(120),
            limiteMensalCentavos: z.number().int().min(0),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => configuracao.salvarLimite(ctx.tenantId, input))),
    }),

    moderacao: router({
      resumo: adm()
        .input(z.object({ dias: z.number().int().min(1).max(90).default(30) }).default({ dias: 30 }))
        .query(async ({ ctx, input }) => ({
          ligada: servicosIA.disponiveis.guarda,
          tarefasModeradas: config.rotas.filter((r) => r.moderada).map((r) => r.tarefa),
          ...(await moderacao.resumo(ctx.tenantId, input.dias)),
        })),
      casos: adm()
        .input(z.object({ acao: z.enum(["revisar", "bloquear"]).optional() }).default({}))
        .query(({ ctx, input }) => moderacao.casos(ctx.tenantId, input)),
      falsoPositivo: adm()
        .input(z.object({ id: z.string().uuid(), nota: z.string().max(300).optional() }))
        .mutation(({ ctx, input }) =>
          regra(() => moderacao.marcarFalsoPositivo(ctx.tenantId, input.id, autor(ctx), input.nota)),
        ),
      testes: adm().query(({ ctx }) => moderacao.testes(ctx.tenantId)),
      bateria: adm()
        .input(z.object({ tarefa: z.string() }))
        .mutation(({ ctx, input }) => {
          exigirRota(input.tarefa);
          return moderacao.executarBateria(
            ctx.tenantId,
            input.tarefa,
            (texto) => executarTeste(ctx.tenantId, { tarefa: input.tarefa, prompt: texto }),
            autor(ctx),
          );
        }),
      importarGarak: adm()
        .input(z.object({ conteudo: z.string().min(2).max(5_000_000), alvo: z.string().min(1).max(200) }))
        .mutation(({ ctx, input }) =>
          regra(() => moderacao.importarGarak(ctx.tenantId, input.conteudo, input.alvo, autor(ctx))),
        ),
    }),
  });

  const ferramentaProporAprendizado: FerramentaAgente = {
    nome: "ia_propor_aprendizado",
    descricao:
      "Propõe um aprendizado quando um padrão se repete nas conversas ou um atendente corrige a resposta. Só passa a valer depois de aprovado por uma pessoa.",
    entrada: z.object({ tarefa: z.string(), texto: z.string(), origem: z.string() }),
    permissao: "ia.usar",
    efeitoColateral: true,
    async executar(ctx, entrada) {
      const e = entrada as { tarefa: string; texto: string; origem: string };
      return proporAprendizado(ctx.tenantId, e, ctx.usuarioId ?? "agente");
    },
  };

  const modulo = definirModulo({
    nome: "ia",
    versao: "0.2.0",
    descricao:
      "Cérebro e IA: rotas por tarefa com reserva, instruções versionadas, avaliações, aprovações, rastros, saúde e moderação",
    dependeDe: ["core"],
    permissoes: [...PERMISSOES_IA],
    eventosPublicados: [],
    router: iaRouter,
    ferramentas: [ferramentaProporAprendizado],
    iniciar({ servicos }) {
      servicos.registrar(NOME_SERVICO_CEREBRO, cerebro);
      servicos.registrar(NOME_SERVICO_IA_LOCAL, servicosIA);
      servicos.registrar(NOME_SERVICO_APROVACOES, aprovacoes);
    },
  });

  return {
    modulo,
    router: iaRouter,
    cerebro,
    memoria,
    servicos: servicosIA,
    uso,
    rastreador,
    configuracao,
    aprovacoes,
    avaliacoes,
    moderacao,
    saude,
  };
}
