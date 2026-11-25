export * from "./boletos-febraban.ts";
export * from "./cinco-cs-credito.ts";
export * from "./conectores-oficiais-corban.ts";
export * from "./corban-esteira.ts";
export * from "./dossie-bancario-cliente.ts";
export * from "./motor-aprovacao-autonoma.ts";

import {
  calcularSimulacaoMultiBancos,
  entradaSimulacaoMultiBancosSchema,
  gerarDossieProbatorioFinSignature,
  TABELA_BANCOS_FINANCIAMENTO,
} from "./fintech-mensageria.ts";

export {
  type CodigoBancoFinanciamento,
  calcularSimulacaoMultiBancos,
  type DossieProbatorioFinSignature,
  type EntradaSimulacaoMultiBancos,
  entradaSimulacaoMultiBancosSchema,
  gerarDossieProbatorioFinSignature,
  gerarNotificacaoMensageriaCliente,
  INSTITUICOES_FINANCIAMENTO,
  type ItemSimulacaoBanco,
  type PerfilBancoFinanciamento,
  TABELA_BANCOS_FINANCIAMENTO,
} from "./fintech-mensageria.ts";

import { EntradaCreditoPortal } from "./entrada-portal.ts";

export * from "./analise-imobiliaria.ts";
export * from "./catalogo-fontes.ts";
export * from "./entrada-portal.ts";
export * from "./extrato-ofx.ts";
export * from "./ficha-credito-360.ts";
export * from "./fontes-diligencia.ts";
export * from "./fontes-listas-documento.ts";
export * from "./historico-locacao.ts";
export * from "./open-finance.ts";
export * from "./open-finance-convite.ts";
export * from "./patrimonio.ts";
export * from "./pep-sancoes.ts";
export * from "./protestos.ts";
export * from "./scr-registrato.ts";
export * from "./serpro.ts";
export * from "./vinculo.ts";

import type { RepositorioRegistros } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS, type ServicoConsentimentos } from "@plataforma/mod-core";
import { NOME_SERVICO_DOCUMENTOS, type ServicoSituacaoDocumentos } from "@plataforma/mod-documentos";
import {
  type ContextoPlataforma,
  definirModulo,
  type FerramentaAgente,
  procedimentoComPermissao,
  procedimentoPublico,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { type AdaptadorBanco, bancosPadrao, type FonteConsulta, type SituacaoBanco, TIPOS_CONSULTA } from "./bancos.ts";
import { calcularIndicadores, OPERACOES, ROTULO_OPERACAO } from "./calculos.ts";
import { CATALOGO_FONTES } from "./catalogo-fontes.ts";
import { avaliarCincoCsCredito, type EntradaCincoCs } from "./cinco-cs-credito.ts";
import {
  aprovarCreditoCasaNovaCorban,
  BANCOS_CORBAN,
  criarPropostasPadraoTangara,
  enquadrarMcmv,
  FAIXAS_MCMV,
  gerarDossieProbatorioCorban,
  registrarSegundoVotoColegiadoCorban,
  simularFinanciamentoCorban,
} from "./corban-esteira.ts";
import { carregarExemploCredito } from "./exemplo.ts";
import { resumirExtratoOfx } from "./extrato-ofx.ts";
import { montarFichaCredito360 } from "./ficha-credito-360.ts";
import { ErroOpenFinance, type ServicoConexoesOpenFinance } from "./open-finance.ts";
import type { ServicoConvitesOpenFinance } from "./open-finance-convite.ts";
import type { ServicoPatrimonio } from "./patrimonio.ts";
import { regrasSchema } from "./regras.ts";
import { entradaScrRegistrato, resumoScrRegistrato } from "./scr-registrato.ts";
import {
  AVISO_CLIENTE,
  type DocumentosDaPessoa,
  type Dossie,
  ErroCredito,
  ETAPAS,
  MENSAGEM_CLIENTE,
  ServicoCredito,
} from "./servico.ts";

export * from "./bancos.ts";
export * from "./calculos.ts";
export * from "./checklist.ts";
export * from "./regras.ts";
export * from "./servico.ts";

export const PERMISSOES_CREDITO = ["credito.ler", "credito.analisar", "credito.decidir", "credito.configurar"] as const;
/** Eventos só com ids e estados — sem valores, renda ou dados pessoais. */
export const EVENTOS_CREDITO = [
  "credito.dossie.criado",
  "credito.dossie.decidido",
  "credito.pedido_banco.atualizado",
] as const;

export interface ConfigCredito {
  repositorio: RepositorioRegistros;
  pessoaNaEmpresa?: (tenant: string, pessoa: string, empresa: string) => Promise<boolean>;
  /** Adaptadores de banco; padrão: todos desconectados. */
  bancos?: AdaptadorBanco[];
  /** Fontes de consulta (birô, SCR via IF, Open Finance via receptora). Padrão: nenhuma. */
  fontes?: FonteConsulta[];
  /** Parecer preliminar pelo CerebroIA (rota `parecer_credito`). Sem isso, a tela mostra "IA não configurada". */
  redigirParecer?: (tenantId: string, prompt: string) => Promise<string>;
  /** Pesquisa Nacional de Bens (ONR) registrada pela equipe (fonte `patrimonio_registro`). */
  patrimonio?: ServicoPatrimonio;
  /** Conexões de Open Finance por pessoa e o link de autorização da receptora. */
  openFinance?: {
    conexoes: ServicoConexoesOpenFinance;
    /** Token de curta duração para a pessoa autorizar no app do banco (widget da receptora). Sem receptora: ausente. */
    tokenConexao?: (tenantId: string, pessoaId: string) => Promise<{ token: string; expiraEm: string | null }>;
    /** Link que a pessoa abre no celular; sem ele, só o token para a tela de atendimento. */
    convites?: ServicoConvitesOpenFinance;
  };
  exemplo?: boolean;
  agora?: () => Date;
}

const tem = (ctx: ContextoPlataforma, p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");
const autor = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "equipe";
async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (e instanceof ErroOpenFinance || e instanceof z.ZodError)
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: e instanceof z.ZodError ? (e.issues[0]?.message ?? "Dados inválidos.") : e.message,
      });
    if (e instanceof ErroCredito) {
      const code =
        e.codigo === "negado"
          ? "FORBIDDEN"
          : e.codigo === "nao_encontrado"
            ? "NOT_FOUND"
            : e.codigo === "conflito"
              ? "CONFLICT"
              : "BAD_REQUEST";
      throw new TRPCError({ code, message: e.message });
    }
    throw e;
  }
}

const uuid = z.string().uuid();
const codigoConvite = z.string().trim().min(40).max(300);
/** OFX em base64: até ~3 MB de arquivo. */
const arquivoOfx = z.string().min(40).max(4_200_000);
const centavos = z.number().int().nonnegative().max(10_000_000_000);
const valoresSchema = z
  .object({
    valorBemCentavos: centavos,
    entradaCentavos: centavos.default(0),
    prazoMeses: z.number().int().min(1).max(420),
    taxaAnualPercent: z.number().min(0).max(100).default(0),
    sistema: z.enum(["SAC", "PRICE"]).default("PRICE"),
    aluguelCentavos: centavos.default(0),
    compromissosMensaisCentavos: centavos.default(0),
  })
  .strict()
  .refine((v) => v.entradaCentavos <= v.valorBemCentavos, "Entrada maior que o valor do bem.");
const participanteSchema = z
  .object({
    pessoaId: uuid,
    papel: z.enum(["titular", "conjuge", "coobrigado", "fiador"]),
    rendaMensalCentavos: centavos,
    tipoRenda: z.enum(["formal", "autonomo", "aposentadoria", "informal"]),
  })
  .strict();
const numeroDossie = z.string().regex(/^CR-\d{4}-\d{6}$/);

export function criarModuloCredito(config: ConfigCredito) {
  const agora = config.agora ?? (() => new Date());
  const servico = new ServicoCredito(config.repositorio, agora);
  const entradaPortal = new EntradaCreditoPortal(config.repositorio);
  const bancos = config.bancos ?? bancosPadrao();
  const situacaoBancos = (): SituacaoBanco[] =>
    bancos.map((b) => ({
      codigo: b.codigo,
      nome: b.nome,
      ...b.situacao(),
      credencialReferenciada: !!b.credencialRef,
    }));
  const fontes = config.fontes ?? [];
  const conviteObrigatorio = () => {
    const c = config.openFinance?.convites;
    if (!c) throw new ErroOpenFinance("Open Finance não está disponível nesta imobiliária.");
    return c;
  };
  const catalogo = () =>
    CATALOGO_FONTES.map((c) => {
      const f = fontes.find((x) => x.tipo === c.tipo);
      return { ...c, ligada: !!f, nomeNoServidor: f?.nome ?? null };
    });
  const exemplo = !!config.exemplo && config.repositorio.modo === "memoria";
  const carregados = new Map<string, Promise<void>>();
  const preparar = async (tenant: string) => {
    if (!exemplo) return;
    let p = carregados.get(tenant);
    if (!p) {
      p = servico.listar(tenant).then((l) => (l.length ? undefined : carregarExemploCredito(servico, tenant)));
      carregados.set(tenant, p);
    }
    await p;
  };
  /** Situação dos documentos pela central de documentos (serviço declarado); sem ela, checklist fica pendente. */
  const documentos = (ctx: ContextoPlataforma & { tenantId: string }): DocumentosDaPessoa => {
    if (!ctx.servicos.existe(NOME_SERVICO_DOCUMENTOS)) return null;
    const s = ctx.servicos.obter<ServicoSituacaoDocumentos>(NOME_SERVICO_DOCUMENTOS);
    return (pessoaId) => s.daPessoa(ctx.tenantId, pessoaId);
  };
  const banco = (codigo: string) => {
    const b = bancos.find((x) => x.codigo === codigo);
    if (!b) throw new TRPCError({ code: "NOT_FOUND", message: "Banco não cadastrado." });
    return b;
  };
  const detalhe = async (ctx: ContextoPlataforma & { tenantId: string }, d: Dossie) => ({
    dossie: d,
    analise: await servico.analise(ctx.tenantId, d, documentos(ctx)),
  });

  const creditoRouter = router({
    portal: router({
      entradas: procedimentoComPermissao("credito.ler")
        .input(z.object({ empresaId: uuid }))
        .query(({ ctx, input }) => entradaPortal.listar(ctx.tenantId, input.empresaId)),
      vincular: procedimentoComPermissao("credito.analisar")
        .input(
          z.object({
            empresaId: uuid,
            entradaId: uuid,
            pessoaId: uuid,
            versaoOrigem: z.number().int().positive(),
            operacao: z.enum(OPERACOES),
            prazoMeses: z.number().int().min(1).max(420),
            taxaAnualPercent: z.number().min(0).max(100),
            sistema: z.enum(["SAC", "PRICE"]),
            confirmado: z.literal(true),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const origem = (await entradaPortal.listar(ctx.tenantId, input.empresaId)).find(
            (d) => d.id === input.entradaId,
          );
          if (!origem || origem.versao !== input.versaoOrigem)
            throw new TRPCError({ code: "CONFLICT", message: "Entrada alterada ou indisponível. Recarregue." });
          if (!(await config.pessoaNaEmpresa?.(ctx.tenantId, input.pessoaId, input.empresaId)))
            throw new TRPCError({ code: "BAD_REQUEST", message: "Titular não vinculado à empresa no Cliente 360." });
          const operacaoEsperada =
            origem.produto === "imobiliario" || origem.produto === "home_equity"
              ? "financiamento_imobiliario"
              : origem.produto === "construcao"
                ? "venda_planta"
                : null;
          if (!operacaoEsperada || input.operacao !== operacaoEsperada)
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Modalidade continua na mesa do portal; não converter automaticamente para outra operação.",
            });
          if (!origem.rendaCentavos)
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Complete renda e identificação na mesa do portal antes de abrir a análise.",
            });
          const d = await servico.criar(
            ctx.tenantId,
            autor(ctx),
            {
              empresaId: input.empresaId,
              operacao: input.operacao,
              participantes: [
                {
                  pessoaId: input.pessoaId,
                  papel: "titular",
                  rendaMensalCentavos: origem.rendaCentavos,
                  tipoRenda: "informal",
                },
              ],
              valores: {
                valorBemCentavos: origem.valorBemCentavos,
                entradaCentavos: origem.entradaCentavos,
                compromissosMensaisCentavos: origem.compromissosCentavos,
                aluguelCentavos: 0,
                prazoMeses: input.prazoMeses,
                taxaAnualPercent: input.taxaAnualPercent,
                sistema: input.sistema,
              },
            },
            false,
            `portal:${origem.id}`,
          );
          await entradaPortal.vincular(ctx.tenantId, input.empresaId, origem.id, d.id);
          await ctx.eventos.publicar("credito.dossie.criado", ctx.tenantId, { dossieId: d.id });
          return { dossieId: d.id, aprovacaoAutomatica: false };
        }),
    }),
    resumo: procedimentoComPermissao("credito.ler").query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      return {
        modo: config.repositorio.modo,
        exemplo,
        etapas: ETAPAS,
        operacoes: OPERACOES.map((o) => ({ operacao: o, rotulo: ROTULO_OPERACAO[o] })),
        iaParecer: !!config.redigirParecer,
        documentosDisponiveis: ctx.servicos.existe(NOME_SERVICO_DOCUMENTOS),
        bancos: situacaoBancos(),
        fontes: TIPOS_CONSULTA.map((t) => ({ tipo: t, nome: fontes.find((f) => f.tipo === t)?.nome ?? null })),
        permissoes: {
          analisar: tem(ctx, "credito.analisar"),
          decidir: tem(ctx, "credito.decidir"),
          configurar: tem(ctx, "credito.configurar"),
        },
      };
    }),
    dossies: router({
      listar: procedimentoComPermissao("credito.ler")
        .input(z.object({ etapa: z.enum(ETAPAS).optional(), pessoaId: uuid.optional() }).optional())
        .query(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return servico.listar(ctx.tenantId, input ?? {});
        }),
      detalhar: procedimentoComPermissao("credito.ler")
        .input(z.object({ id: uuid }))
        .query(async ({ ctx, input }) => detalhe(ctx, await regra(() => servico.obter(ctx.tenantId, input.id)))),
      simular: procedimentoComPermissao("credito.ler")
        .input(
          z.object({
            operacao: z.enum(OPERACOES),
            valores: valoresSchema,
            participantes: z.array(participanteSchema).max(6),
          }),
        )
        .query(({ input }) => calcularIndicadores(input.operacao, input.valores, input.participantes)),
      criar: procedimentoComPermissao("credito.analisar")
        .input(
          z
            .object({
              operacao: z.enum(OPERACOES),
              empresaId: uuid.nullable().optional(),
              participantes: z.array(participanteSchema).min(1).max(6),
              valores: valoresSchema,
            })
            .strict(),
        )
        .mutation(async ({ ctx, input }) => {
          const d = await regra(() => servico.criar(ctx.tenantId, autor(ctx), input));
          await ctx.eventos.publicar("credito.dossie.criado", ctx.tenantId, { dossieId: d.id });
          return d;
        }),
      atualizar: procedimentoComPermissao("credito.analisar")
        .input(
          z
            .object({
              id: uuid,
              versaoRegistro: z.number().int().nonnegative(),
              valores: valoresSchema.optional(),
              participantes: z.array(participanteSchema).min(1).max(6).optional(),
            })
            .strict(),
        )
        .mutation(({ ctx, input }) => regra(() => servico.atualizar(ctx.tenantId, autor(ctx), input))),
      enviarParaAnalise: procedimentoComPermissao("credito.analisar")
        .input(z.object({ id: uuid }))
        .mutation(({ ctx, input }) =>
          regra(() => servico.enviarParaAnalise(ctx.tenantId, autor(ctx), input.id, documentos(ctx))),
        ),
      consultar: procedimentoComPermissao("credito.analisar")
        .input(z.object({ id: uuid, tipo: z.enum(TIPOS_CONSULTA), pessoaId: uuid }).strict())
        .mutation(({ ctx, input }) => {
          const consentimentos = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
            ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
            : null;
          return regra(() =>
            servico.consultar(
              ctx.tenantId,
              autor(ctx),
              input,
              consentimentos
                ? (pessoaId, finalidade) => consentimentos.possuiBase(ctx.tenantId, pessoaId, finalidade)
                : null,
              fontes.find((f) => f.tipo === input.tipo) ?? null,
            ),
          );
        }),
      parecer: procedimentoComPermissao("credito.analisar")
        .input(z.object({ id: uuid }))
        .mutation(({ ctx, input }) =>
          regra(() =>
            servico.gerarParecer(ctx.tenantId, autor(ctx), input.id, config.redigirParecer ?? null, documentos(ctx)),
          ),
        ),
      decidir: procedimentoComPermissao("credito.decidir")
        .input(
          z
            .object({
              id: uuid,
              versaoRegistro: z.number().int().nonnegative(),
              resultado: z.enum(["aprovar", "recusar", "devolver"]),
              motivo: z.string().trim().min(10).max(1000),
            })
            .strict(),
        )
        .mutation(async ({ ctx, input }) => {
          // Decisão é sempre de uma pessoa identificada (nunca de agente ou chamada anônima).
          if (!ctx.usuarioId)
            throw new TRPCError({ code: "FORBIDDEN", message: "Decisão de crédito exige usuário identificado." });
          const d = await regra(() => servico.decidir(ctx.tenantId, ctx.usuarioId as string, input, documentos(ctx)));
          if (d.decisao && d.votos.length === 0)
            await ctx.eventos.publicar("credito.dossie.decidido", ctx.tenantId, {
              dossieId: d.id,
              resultado: d.decisao.resultado,
            });
          return d;
        }),
      enviarAoBanco: procedimentoComPermissao("credito.decidir")
        .input(z.object({ id: uuid, banco: z.string().min(2).max(30) }))
        .mutation(async ({ ctx, input }) => {
          const b = banco(input.banco);
          const atual = await regra(() => servico.obter(ctx.tenantId, input.id));
          const renda = calcularIndicadores(atual.operacao, atual.valores, atual.participantes).rendaCompostaCentavos;
          const d = await regra(() => servico.enviarAoBanco(ctx.tenantId, autor(ctx), input.id, b, renda));
          const p = d.pedidosBanco[d.pedidosBanco.length - 1];
          if (p)
            await ctx.eventos.publicar("credito.pedido_banco.atualizado", ctx.tenantId, {
              dossieId: d.id,
              pedidoId: p.id,
              banco: p.banco,
              estado: p.estado,
            });
          return d;
        }),
      atualizarPedido: procedimentoComPermissao("credito.analisar")
        .input(z.object({ id: uuid, pedidoId: uuid }))
        .mutation(async ({ ctx, input }) => {
          const atual = await regra(() => servico.obter(ctx.tenantId, input.id));
          const p = atual.pedidosBanco.find((x) => x.id === input.pedidoId);
          if (!p) throw new TRPCError({ code: "NOT_FOUND", message: "Pedido não encontrado." });
          const d = await regra(() => servico.atualizarPedido(ctx.tenantId, input.id, input.pedidoId, banco(p.banco)));
          const novo = d.pedidosBanco.find((x) => x.id === input.pedidoId);
          if (novo && novo.estado !== p.estado)
            await ctx.eventos.publicar("credito.pedido_banco.atualizado", ctx.tenantId, {
              dossieId: d.id,
              pedidoId: novo.id,
              banco: novo.banco,
              estado: novo.estado,
            });
          return d;
        }),
      cancelar: procedimentoComPermissao("credito.analisar")
        .input(z.object({ id: uuid, motivo: z.string().trim().min(5).max(500) }))
        .mutation(({ ctx, input }) => regra(() => servico.cancelar(ctx.tenantId, autor(ctx), input.id, input.motivo))),
    }),
    /**
     * Consulta CPF: a porta de entrada da equipe. Não consulta nada fora de um dossiê: reaproveita o dossiê aberto da
     * pessoa (ou abre um, só para consulta) e roda as fontes ligadas, cada uma com consentimento e trilha.
     */
    consultaCpf: router({
      situacao: procedimentoComPermissao("credito.ler")
        .input(z.object({ pessoaId: uuid }).strict())
        .query(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          const consentimentos = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
            ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
            : null;
          let consentimento: boolean | null = null;
          if (consentimentos)
            consentimento = await consentimentos
              .possuiBase(ctx.tenantId, input.pessoaId, "analise_credito")
              .catch(() => false);
          const dossies = (await servico.dossiesDaPessoa(ctx.tenantId, input.pessoaId))
            .filter((d) => d.etapa !== "encerrado")
            .map((d) => ({ id: d.id, numero: d.numero, etapa: d.etapa, operacao: d.operacao, criadoEm: d.criadoEm }));
          return { consentimentoAnaliseCredito: consentimento, dossies, fontes: catalogo() };
        }),
      abrir: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid, operacao: z.enum(OPERACOES) }).strict())
        .mutation(async ({ ctx, input }) => {
          const aberto = (await servico.dossiesDaPessoa(ctx.tenantId, input.pessoaId)).find(
            (d) =>
              d.etapa !== "encerrado" &&
              d.operacao === input.operacao &&
              d.participantes.some((p) => p.pessoaId === input.pessoaId && p.papel === "titular"),
          );
          if (aberto) return { dossieId: aberto.id, numero: aberto.numero, novo: false };
          // Dossiê só para consulta: valores e renda ficam zerados até a equipe preencher na Análise de Crédito.
          const d = await regra(() =>
            servico.criar(ctx.tenantId, autor(ctx), {
              operacao: input.operacao,
              participantes: [
                { pessoaId: input.pessoaId, papel: "titular", rendaMensalCentavos: 0, tipoRenda: "formal" },
              ],
              valores: {
                valorBemCentavos: 0,
                entradaCentavos: 0,
                prazoMeses: 1,
                taxaAnualPercent: 0,
                sistema: "PRICE",
                aluguelCentavos: 0,
                compromissosMensaisCentavos: 0,
              },
            }),
          );
          await ctx.eventos.publicar("credito.dossie.criado", ctx.tenantId, { dossieId: d.id });
          return { dossieId: d.id, numero: d.numero, novo: true };
        }),
      consultarTodas: procedimentoComPermissao("credito.analisar")
        .input(
          z
            .object({ id: uuid, pessoaId: uuid, tipos: z.array(z.enum(TIPOS_CONSULTA)).min(1).max(30).optional() })
            .strict(),
        )
        .mutation(async ({ ctx, input }) => {
          const consentimentos = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
            ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
            : null;
          const possuiBase = consentimentos
            ? (pessoaId: string, finalidade: "analise_credito" | "open_finance") =>
                consentimentos.possuiBase(ctx.tenantId, pessoaId, finalidade)
            : null;
          const manuais = new Set(CATALOGO_FONTES.filter((c) => c.manual).map((c) => c.tipo));
          const tipos = input.tipos ?? fontes.map((f) => f.tipo).filter((t) => !manuais.has(t));
          const resultado = [];
          // Uma por vez: respeita o limite dos fornecedores e mantém a trilha em ordem.
          for (const tipo of [...new Set(tipos)])
            resultado.push(
              await regra(() =>
                servico.consultar(
                  ctx.tenantId,
                  autor(ctx),
                  { id: input.id, tipo, pessoaId: input.pessoaId },
                  possuiBase,
                  fontes.find((f) => f.tipo === tipo) ?? null,
                ),
              ),
            );
          return resultado;
        }),
      /** Extrato OFX entregue ao analista: lido pelo motor próprio e descartado; fica só o resumo. */
      registrarExtrato: procedimentoComPermissao("credito.analisar")
        .input(z.object({ id: uuid, pessoaId: uuid, arquivoBase64: arquivoOfx }).strict())
        .mutation(async ({ ctx, input }) => {
          const consentimentos = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
            ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
            : null;
          return regra(async () =>
            servico.registrarEntregue(
              ctx.tenantId,
              autor(ctx),
              {
                id: input.id,
                tipo: "extrato_bancario",
                pessoaId: input.pessoaId,
                fonte: "Extrato OFX entregue ao analista · motor próprio",
                resumo: resumirExtratoOfx(input.arquivoBase64),
              },
              consentimentos
                ? (pessoaId, finalidade) => consentimentos.possuiBase(ctx.tenantId, pessoaId, finalidade)
                : null,
            ),
          );
        }),
      /** SCR pelo Registrato: a pessoa baixa o relatório no gov.br e entrega; aqui ficam só os totais. */
      registrarScr: procedimentoComPermissao("credito.analisar")
        .input(entradaScrRegistrato)
        .mutation(async ({ ctx, input }) => {
          const consentimentos = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
            ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
            : null;
          return regra(() =>
            servico.registrarEntregue(
              ctx.tenantId,
              autor(ctx),
              {
                id: input.id,
                tipo: "scr",
                pessoaId: input.pessoaId,
                fonte: "Registrato do Banco Central (relatório entregue pela pessoa)",
                resumo: resumoScrRegistrato(input),
              },
              consentimentos
                ? (pessoaId, finalidade) => consentimentos.possuiBase(ctx.tenantId, pessoaId, finalidade)
                : null,
            ),
          );
        }),
    }),
    fontes: router({
      /** Catálogo das fontes: ligada ou não neste servidor, custo de referência, cache e uso no mês. */
      catalogo: procedimentoComPermissao("credito.ler").query(async ({ ctx }) => {
        const mes = agora().toISOString().slice(0, 7);
        const uso = new Map<string, { realizadas: number; erros: number; ultima: string | null }>();
        for (const c of await servico.consultasDoMes(ctx.tenantId, mes)) {
          const u = uso.get(c.tipo) ?? { realizadas: 0, erros: 0, ultima: null };
          if (c.situacao === "realizada") u.realizadas++;
          if (c.situacao === "erro") u.erros++;
          if (!u.ultima || c.em > u.ultima) u.ultima = c.em;
          uso.set(c.tipo, u);
        }
        return catalogo().map((f) => ({
          ...f,
          usoNoMes: uso.get(f.tipo) ?? { realizadas: 0, erros: 0, ultima: null },
        }));
      }),
    }),
    ficha: router({
      /** Ficha de crédito 360: o que já foi consultado nos dossiês da pessoa, por assunto, com fonte e data. */
      obter: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid }).strict())
        .query(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          const dossies = await servico.dossiesDaPessoa(ctx.tenantId, input.pessoaId);
          return montarFichaCredito360({
            pessoaId: input.pessoaId,
            dossies: dossies.map((d) => ({ id: d.id, numero: d.numero, consultas: d.consultas })),
            fontesLigadas: new Set(fontes.map((f) => f.tipo)),
            agora: agora(),
          });
        }),
    }),
    patrimonio: router({
      obter: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid }).strict())
        .query(({ ctx, input }) => config.patrimonio?.daPessoa(ctx.tenantId, input.pessoaId) ?? null),
      registrar: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid }).passthrough())
        .mutation(({ ctx, input }) => {
          const p = config.patrimonio;
          if (!p) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Registro de patrimônio desligado." });
          return regra(() => p.registrar(ctx.tenantId, autor(ctx), input));
        }),
    }),
    openFinance: router({
      situacao: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid }).strict())
        .query(async ({ ctx, input }) => ({
          ligado: !!config.openFinance && fontes.some((f) => f.tipo === "open_finance"),
          /** Link da pessoa disponível (extrato OFX sempre; banco só com receptora). */
          link: !!config.openFinance?.convites,
          conexoes: config.openFinance
            ? (await config.openFinance.conexoes.ativos(ctx.tenantId, input.pessoaId)).length
            : 0,
        })),
      tokenConexao: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid }).strict())
        .mutation(({ ctx, input }) => {
          const token = config.openFinance?.tokenConexao;
          if (!token) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Open Finance não contratado." });
          return token(ctx.tenantId, input.pessoaId);
        }),
      /** Link para a pessoa abrir no celular: envia o extrato OFX ou conecta o banco (exige `analise_credito`). */
      criarLink: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid, dossieId: uuid.optional() }).strict())
        .mutation(async ({ ctx, input }) => {
          const convites = config.openFinance?.convites;
          if (!convites) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Open Finance não contratado." });
          const consent = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
            ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
            : null;
          const ok = consent
            ? await consent.possuiBase(ctx.tenantId, input.pessoaId, "analise_credito").catch(() => false)
            : false;
          if (!ok)
            throw new TRPCError({
              code: "PRECONDITION_FAILED",
              message: "Registre antes o consentimento de análise de crédito da pessoa no Cliente 360.",
            });
          return convites.criar(ctx.tenantId, autor(ctx), input);
        }),
      /** Página pública do link: sem login; o código assinado é a credencial. */
      publico: router({
        situacao: procedimentoPublico
          .input(z.object({ codigo: codigoConvite }).strict())
          .query(({ input }) => regra(() => conviteObrigatorio().situacao(input.codigo))),
        token: procedimentoPublico.input(z.object({ codigo: codigoConvite }).strict()).mutation(({ ctx, input }) =>
          regra(async () => {
            const convites = conviteObrigatorio();
            const p = await convites.pessoaDoConvite(input.codigo);
            const consent = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
              ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
              : null;
            const ok = consent
              ? await consent.possuiBase(p.tenant, p.pessoaId, "open_finance").catch(() => false)
              : false;
            if (!ok)
              throw new ErroOpenFinance(
                "A imobiliária ainda não registrou sua autorização de Open Finance. Envie o extrato em OFX ou fale com ela.",
              );
            return convites.token(input.codigo);
          }),
        ),
        /** Caminho sem banco conectado: a pessoa envia o extrato OFX pelo próprio link. */
        enviarExtrato: procedimentoPublico
          .input(z.object({ codigo: codigoConvite, arquivoBase64: arquivoOfx }).strict())
          .mutation(({ ctx, input }) =>
            regra(async () => {
              const d = await conviteObrigatorio().destinoDoExtrato(input.codigo);
              const resumo = resumirExtratoOfx(input.arquivoBase64);
              const consent = ctx.servicos.existe(NOME_SERVICO_CONSENTIMENTOS)
                ? ctx.servicos.obter<ServicoConsentimentos>(NOME_SERVICO_CONSENTIMENTOS)
                : null;
              await servico.registrarEntregue(
                d.tenant,
                `pessoa:convite:${d.conviteId}`,
                {
                  id: d.dossieId,
                  tipo: "extrato_bancario",
                  pessoaId: d.pessoaId,
                  fonte: "Extrato OFX enviado pela pessoa · motor próprio",
                  resumo,
                },
                consent ? (pessoaId, finalidade) => consent.possuiBase(d.tenant, pessoaId, finalidade) : null,
              );
              return { recebido: true, meses: Number(resumo.mesesAnalisados) };
            }),
          ),
        concluir: procedimentoPublico
          .input(z.object({ codigo: codigoConvite, itemId: z.string().trim().min(8).max(80) }).strict())
          .mutation(({ input }) => regra(() => conviteObrigatorio().concluir(input.codigo, input.itemId))),
      }),
      vincular: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid, itemId: z.string().trim().min(8).max(80) }).strict())
        .mutation(({ ctx, input }) => {
          const of = config.openFinance;
          if (!of) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Open Finance não contratado." });
          return regra(() => of.conexoes.vincular(ctx.tenantId, autor(ctx), input));
        }),
      revogar: procedimentoComPermissao("credito.analisar")
        .input(z.object({ pessoaId: uuid, itemId: z.string().trim().min(8).max(80) }).strict())
        .mutation(({ ctx, input }) => {
          const of = config.openFinance;
          if (!of) throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Open Finance não contratado." });
          return regra(() => of.conexoes.revogar(ctx.tenantId, input.pessoaId, input.itemId));
        }),
    }),
    regras: router({
      obter: procedimentoComPermissao("credito.ler").query(({ ctx }) => servico.regras(ctx.tenantId)),
      salvar: procedimentoComPermissao("credito.configurar")
        .input(z.object({ regras: regrasSchema.nullable() }))
        .mutation(({ ctx, input }) => servico.salvarRegras(ctx.tenantId, autor(ctx), input.regras)),
    }),
    mensageria: router({
      bancos: procedimentoComPermissao("credito.ler").query(() => TABELA_BANCOS_FINANCIAMENTO),
      simularMultiBancos: procedimentoComPermissao("credito.ler")
        .input(entradaSimulacaoMultiBancosSchema)
        .query(({ input }) => calcularSimulacaoMultiBancos(input)),
      gerarDossieFinSignature: procedimentoComPermissao("credito.analisar")
        .input(
          z.object({
            dossieId: uuid,
            nome: z.string().min(2),
            cpf: z.string().min(11),
            rendaCentavos: z.number().int().positive(),
            valorImovelCentavos: z.number().int().positive(),
            financiadoCentavos: z.number().int().positive(),
            bancoDestino: z.string().min(2),
            sistema: z.string().min(2),
          }),
        )
        .mutation(({ input }) => gerarDossieProbatorioFinSignature(input)),
      transmitirLote: procedimentoComPermissao("credito.decidir")
        .input(z.object({ id: uuid, bancos: z.array(z.string().min(2).max(30)).min(1) }))
        .mutation(async ({ ctx, input }) => {
          const atual = await regra(() => servico.obter(ctx.tenantId, input.id));
          const renda = calcularIndicadores(atual.operacao, atual.valores, atual.participantes).rendaCompostaCentavos;
          let ultimoDossie = atual;
          for (const codBanco of input.bancos) {
            try {
              const b = banco(codBanco);
              ultimoDossie = await regra(() => servico.enviarAoBanco(ctx.tenantId, autor(ctx), input.id, b, renda));
              const p = ultimoDossie.pedidosBanco[ultimoDossie.pedidosBanco.length - 1];
              if (p) {
                await ctx.eventos.publicar("credito.pedido_banco.atualizado", ctx.tenantId, {
                  dossieId: ultimoDossie.id,
                  pedidoId: p.id,
                  banco: p.banco,
                  estado: p.estado,
                });
              }
            } catch {
              // Prossegue se já houver pedido no banco
            }
          }
          return ultimoDossie;
        }),
    }),
    segundoVoto: router({
      obterAtaColegiada: procedimentoComPermissao("credito.ler")
        .input(z.object({ propostaId: z.string().optional() }))
        .query(({ input }) => {
          const propostas = criarPropostasPadraoTangara();
          const p = propostas.find((x) => x.id === input.propostaId) ?? propostas[0]!;
          return {
            propostaId: p.id,
            clienteNome: p.nomeProponente,
            cpfProponente: p.cpfProponente,
            banco: p.bancoEscolhido,
            valorFinanciamentoCentavos: p.valorFinanciadoCentavos,
            etapaAtual: p.etapaAtual,
            votoColegiado: p.aprovacaoCredito?.segundoVoto,
            alcadasDisponiveis: [
              {
                nivel: "OPERADOR_CORBAN",
                limiteCentavos: 25000000,
                descricao: "Alçada 1 - Operador Corban (Até R$ 250.000)",
              },
              {
                nivel: "GERENTE_RISCO",
                limiteCentavos: 50000000,
                descricao: "Alçada 2 - Gerente de Risco (Até R$ 500.000)",
              },
              {
                nivel: "COMITE_DIRETORIA",
                limiteCentavos: 200000000,
                descricao: "Alçada 3 - Comitê de Crédito & Diretoria (Acima de R$ 500.000)",
              },
            ],
          };
        }),
      registrarVotoColegiado: procedimentoComPermissao("credito.decidir")
        .input(
          z.object({
            propostaId: z.string(),
            segundoVotanteNome: z.string().min(2),
            segundoVotanteCargo: z.string().min(2),
            decisao: z.enum(["favoravel", "desfavoravel", "ressalvas"]),
            parecerFundamentado: z.string().min(10),
            condicionantes: z.array(z.string()).optional(),
          }),
        )
        .mutation(({ input }) => {
          const propostas = criarPropostasPadraoTangara();
          const p = propostas.find((x) => x.id === input.propostaId) ?? propostas[0]!;
          if (!p.aprovacaoCredito) {
            aprovarCreditoCasaNovaCorban({
              proposta: p,
              analistaResponsavel: "Analista Sênior Mesa Casa Nova",
              parecerTecnico: "Aprovado em análise técnica com base em margem DTI e documentação cadastral.",
            });
          }
          const resultado = registrarSegundoVotoColegiadoCorban({
            proposta: p,
            gestorResponsavel: `${input.segundoVotanteNome} (${input.segundoVotanteCargo})`,
            decisao: input.decisao,
            parecerColegiado: input.parecerFundamentado,
          });
          return {
            sucesso: true,
            propostaId: p.id,
            aprovadoDefinitivo: resultado.aprovadoDefinitivo,
            hashSegundoVotoSha256: resultado.hashSegundoVotoSha256,
            votoColegiado: p.aprovacaoCredito?.segundoVoto,
            mensagem: "2º Voto Colegiado registrado com sucesso na esteira Corban Casa Nova.",
          };
        }),
    }),
    cincoCs: router({
      avaliar: procedimentoComPermissao("credito.analisar")
        .input(
          z.object({
            cpf: z.string().min(11),
            nome: z.string().min(2),
            rendaBrutaMensalCentavos: z.number().int().positive(),
            valorImovelCentavos: z.number().int().positive(),
            valorFinanciamentoCentavos: z.number().int().positive(),
            prazoMeses: z.number().int().positive().default(360),
            scoreBureau: z.number().int().min(0).max(1000).default(850),
            possuiRestricaoBacen: z.boolean().default(false),
            protestosCartorioQtd: z.number().int().default(0),
            tempoEmpregoMeses: z.number().int().positive().default(48),
            regimeTrabalho: z.enum(["clt", "estatutario", "empresario", "autonomo", "aposentado"]).default("clt"),
            saldoFgtsCentavos: z.number().int().default(0),
            valorEntradaRecursosPropriosCentavos: z.number().int().default(0),
            laudoEngenhariaConforme: z.boolean().default(true),
            matriculaSemGravamesOuOnus: z.boolean().default(true),
          }),
        )
        .mutation(({ input }) => {
          const entrada: EntradaCincoCs = {
            nomeProponente: input.nome,
            cpfProponente: input.cpf,
            rendaBrutaMensalCentavos: input.rendaBrutaMensalCentavos,
            valorImovelCentavos: input.valorImovelCentavos,
            valorFinanciamentoCentavos: input.valorFinanciamentoCentavos,
            prazoMeses: input.prazoMeses,
            scoreBureau: input.scoreBureau,
            possuiRestricaoBacen: input.possuiRestricaoBacen,
            protestosCartorioQtd: input.protestosCartorioQtd,
            tempoEmpregoMeses: input.tempoEmpregoMeses,
            regimeTrabalho: input.regimeTrabalho,
            saldoFgtsCentavos: input.saldoFgtsCentavos,
            garantiaRegularizadaCartorio: input.matriculaSemGravamesOuOnus,
            laudoEngenhariaAprovado: input.laudoEngenhariaConforme,
            modalidade: "sbpe",
          };
          return avaliarCincoCsCredito(entrada);
        }),
      obterExemploTangara: procedimentoComPermissao("credito.ler").query(() => {
        const entrada: EntradaCincoCs = {
          nomeProponente: "Lucas Dias da Silva - Produtor MT",
          cpfProponente: "000.000.002-72",
          rendaBrutaMensalCentavos: 31_000_00,
          valorImovelCentavos: 85_000_000,
          valorFinanciamentoCentavos: 68_000_000,
          prazoMeses: 360,
          scoreBureau: 895,
          possuiRestricaoBacen: false,
          protestosCartorioQtd: 0,
          tempoEmpregoMeses: 72,
          regimeTrabalho: "empresario",
          saldoFgtsCentavos: 8_500_000,
          garantiaRegularizadaCartorio: true,
          laudoEngenhariaAprovado: true,
          modalidade: "sbpe",
        };
        return avaliarCincoCsCredito(entrada);
      }),
    }),
    mcmvCaixa: router({
      enquadrar: procedimentoComPermissao("credito.ler")
        .input(
          z.object({
            rendaFamiliarCentavos: z.number().int().positive(),
            valorImovelCentavos: z.number().int().positive().optional(),
          }),
        )
        .query(({ input }) => {
          const valorImovel = input.valorImovelCentavos ?? 25000000;
          const faixa = enquadrarMcmv(input.rendaFamiliarCentavos, valorImovel, true);
          const subsidioEstimadoCentavos = faixa === "MCMV_FAIXA1" ? 5500000 : faixa === "MCMV_FAIXA2" ? 3500000 : 0;
          const taxa =
            faixa === "MCMV_FAIXA1" ? 4.5 : faixa === "MCMV_FAIXA2" ? 5.5 : faixa === "MCMV_FAIXA3" ? 7.66 : 8.16;
          return {
            faixa,
            subsidioMaximoCentavos: subsidioEstimadoCentavos,
            taxaJurosNominalPct: taxa,
            taxaJurosEfetivaPct: Number((taxa * 1.03).toFixed(2)),
            descricao: `Programa Minha Casa Minha Vida - Enquadramento ${faixa}`,
          };
        }),
      simular: procedimentoComPermissao("credito.ler")
        .input(
          z.object({
            valorImovelCentavos: z.number().int().positive(),
            rendaFamiliarCentavos: z.number().int().positive(),
            valorEntradaCentavos: z.number().int().optional(),
            prazoMeses: z.number().int().positive().default(360),
            sistema: z.enum(["SAC", "PRICE"]).default("SAC"),
            cotistaFgts: z.boolean().default(true),
          }),
        )
        .query(({ input }) =>
          simularFinanciamentoCorban({
            valorImovelCentavos: input.valorImovelCentavos,
            valorEntradaCentavos: input.valorEntradaCentavos ?? Math.round(input.valorImovelCentavos * 0.2),
            prazoMeses: input.prazoMeses,
            rendaBrutaMensalCentavos: input.rendaFamiliarCentavos,
            banco: "caixa",
            sistema: input.sistema,
            fgtsCentavos: input.cotistaFgts ? 1000000 : 0,
            taxaAnualPercent: 7.16,
          }),
        ),
      bancosCorban: procedimentoComPermissao("credito.ler").query(() => BANCOS_CORBAN),
      faixasOficiaisMcmv: procedimentoComPermissao("credito.ler").query(() => FAIXAS_MCMV),
    }),
    dossieCorban: router({
      gerarDossieCompleto: procedimentoComPermissao("credito.analisar")
        .input(z.object({ propostaId: z.string().optional() }))
        .mutation(({ input }) => {
          const propostas = criarPropostasPadraoTangara();
          const p = propostas.find((x) => x.id === input.propostaId) ?? propostas[0]!;
          return gerarDossieProbatorioCorban(p);
        }),
    }),
  });

  /** Situação para o cliente: só etapa em linguagem neutra; nunca score, regra, valor interno ou promessa. */
  const statusCliente = async (ctx: ContextoPlataforma & { tenantId: string }, numero: string, pessoaId: string) => {
    await preparar(ctx.tenantId);
    const d = await servico.porNumero(ctx.tenantId, numero);
    if (!d || d.titularId !== pessoaId) return null;
    return d;
  };
  const entradaFerramenta = z.object({ numero: numeroDossie, pessoaId: uuid });
  const ferramentaStatus: FerramentaAgente = {
    nome: "credito_status_dossie",
    descricao:
      "Informa ao cliente, em linguagem neutra, em que etapa está o dossiê de crédito dele (número CR-AAAA-NNNNNN e o id da pessoa titular da conversa). Não revela indicadores, regras, consultas, parecer nem decisão interna, e nunca promete aprovação.",
    entrada: entradaFerramenta,
    permissao: "credito.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      if (!tem(ctx, "credito.ler"))
        throw new TRPCError({ code: "FORBIDDEN", message: "Permissão necessária: credito.ler" });
      const { numero, pessoaId } = entradaFerramenta.parse(entrada);
      const d = await statusCliente(ctx, numero, pessoaId);
      if (!d) return { encontrado: false };
      const a = await servico.analise(ctx.tenantId, d, documentos(ctx));
      return {
        encontrado: true,
        numero: d.numero,
        operacao: ROTULO_OPERACAO[d.operacao],
        mensagem: MENSAGEM_CLIENTE[d.etapa],
        documentosPendentes: a.checklist.filter((i) => i.obrigatorio && i.situacao === "pendente").length,
        aviso: AVISO_CLIENTE,
      };
    },
  };
  const ferramentaPendentes: FerramentaAgente = {
    nome: "credito_documentos_pendentes",
    descricao:
      "Lista os documentos que o cliente ainda precisa enviar (ou que estão em conferência) no dossiê de crédito dele. Só a descrição do documento — sem conteúdo, valores ou análise.",
    entrada: entradaFerramenta,
    permissao: "credito.ler",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      if (!tem(ctx, "credito.ler"))
        throw new TRPCError({ code: "FORBIDDEN", message: "Permissão necessária: credito.ler" });
      const { numero, pessoaId } = entradaFerramenta.parse(entrada);
      const d = await statusCliente(ctx, numero, pessoaId);
      if (!d) return { encontrado: false };
      const a = await servico.analise(ctx.tenantId, d, documentos(ctx));
      return {
        encontrado: true,
        pendentes: a.checklist
          .filter((i) => i.situacao === "pendente")
          .map((i) => ({ descricao: i.descricao, obrigatorio: i.obrigatorio })),
        emConferencia: a.checklist.filter((i) => i.situacao === "recebido").map((i) => i.descricao),
      };
    },
  };

  // Ferramentas da equipe (copiloto e servidor MCP interno). Não consultam fonte paga: dizem o que já foi consultado,
  // as restrições e alertas da análise, e o que falta consultar, para uma pessoa decidir e clicar na Consulta CPF.
  const entradaEquipe = z.object({ numero: numeroDossie });
  const ferramentaDiligencia: FerramentaAgente = {
    nome: "credito_diligencia_dossie",
    descricao:
      "Para a equipe de crédito: mostra, num dossiê (número CR-AAAA-NNNNNN), a situação de cada fonte consultada por participante (sem dado pessoal), as restrições e alertas da análise e as fontes ligadas ainda não consultadas, com custo de referência. Não consulta nada nem decide.",
    entrada: entradaEquipe,
    permissao: "credito.analisar",
    efeitoColateral: false,
    async executar(ctx, entrada) {
      if (!tem(ctx, "credito.analisar"))
        throw new TRPCError({ code: "FORBIDDEN", message: "Permissão necessária: credito.analisar" });
      const { numero } = entradaEquipe.parse(entrada);
      await preparar(ctx.tenantId);
      const d = await servico.porNumero(ctx.tenantId, numero);
      if (!d) return { encontrado: false };
      const a = await servico.analise(ctx.tenantId, d, documentos(ctx));
      const cat = catalogo();
      const participantes = d.participantes.map((p, i) => {
        const consultas = d.consultas.filter((c) => c.pessoaId === p.pessoaId);
        const ultimaDe = (tipo: string) =>
          consultas.filter((c) => c.tipo === tipo).sort((x, y) => y.em.localeCompare(x.em))[0];
        return {
          participante: `${p.papel} ${i + 1}`,
          fontes: cat
            .filter((f) => f.ligada || consultas.some((c) => c.tipo === f.tipo))
            .map((f) => {
              const c = ultimaDe(f.tipo);
              return { fonte: f.titulo, situacao: c?.situacao ?? "nao_consultada", em: c?.em ?? null };
            }),
          faltam: cat
            .filter(
              (f) => f.ligada && !f.manual && !consultas.some((c) => c.tipo === f.tipo && c.situacao === "realizada"),
            )
            .map((f) => ({ fonte: f.titulo, custoReferencia: f.custoReferencia })),
        };
      });
      return {
        encontrado: true,
        numero: d.numero,
        etapa: d.etapa,
        operacao: ROTULO_OPERACAO[d.operacao],
        restricoes: a.imobiliaria?.restricoes ?? [],
        alertas: a.imobiliaria?.alertas ?? [],
        participantes,
        ondeConsultar: "Plataforma › Consulta CPF (uma pessoa confirma antes de gastar consulta paga).",
      };
    },
  };

  return {
    entradaPortal,
    situacaoBancos,
    servico,
    router: creditoRouter,
    modulo: definirModulo({
      nome: "credito",
      versao: "0.1.0",
      descricao:
        "Mesa de crédito: dossiês, checklist de documentos, consentimentos, indicadores, alçadas, parecer preliminar por IA, decisão humana e pedidos aos bancos",
      dependeDe: ["core", "documentos"],
      permissoes: [...PERMISSOES_CREDITO],
      eventosPublicados: [...EVENTOS_CREDITO],
      router: creditoRouter,
      ferramentas: [ferramentaStatus, ferramentaPendentes, ferramentaDiligencia],
    }),
  };
}
