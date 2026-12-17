import { type FonteConsentimentosPessoas, NOME_SERVICO_CONSENTIMENTOS_PESSOAS } from "@plataforma/mod-core";
/**
 * Módulo pessoas com o Cliente 360 do grupo: as rotas originais (legado.ts) continuam iguais e as novas
 * ficam em `pessoas.clientes.*`. Permissões, auditoria e mascaramento são decididos aqui, no servidor.
 */
import {
  type ContextoPlataforma,
  definirModulo,
  type FerramentaAgente,
  type OpcoesEvento,
  procedimentoComPermissao,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { CATEGORIAS_PREFERENCIA, ErroPreferencia, ORIGENS_PREFERENCIA } from "./apoio-venda.ts";
import type { ArmazemPessoas } from "./armazem.ts";
import {
  chaveRegistro,
  ErroCliente360,
  type EventoDominioPessoas,
  entradaConsentimento,
  entradaEvento,
  entradaRegistro,
  ServicoCliente360,
} from "./cliente360.ts";
import type { FonteMunicipios } from "./complementacao.ts";
import { carregarExemplo } from "./exemplo.ts";
import { ErroRegra } from "./jsonlogic.ts";
import { ferramentaBuscarCliente, pessoasRouterLegado } from "./legado.ts";
import { ErroDadoSaude } from "./lgpd.ts";
import { type AcervoParaPessoas, completude, criteriosBusca, paraAderencia } from "./perfil-busca.ts";
import { CAMPOS_SEGMENTO } from "./scores.ts";
import { FINALIDADES, NOME_SERVICO_VINCULOS, type ServicoVinculos, TIPOS_EMPRESA } from "./tipos.ts";

export const PERMISSOES_PESSOAS = [
  "pessoas.ler",
  "pessoas.gravar",
  /** Ver CPF, telefone, e-mail, nascimento e endereço sem máscara. */
  "pessoas.ver_dados_completos",
  /** Decidir pares da fila, separar e desfazer uniões. */
  "pessoas.revisar",
  "pessoas.consentimento",
  "pessoas.segmentos",
  /** Exportação do titular, anonimização e trilha de acessos. */
  "pessoas.lgpd",
] as const;

export const EVENTOS_PESSOAS = [
  "pessoas.pessoa.criada",
  "pessoas.vinculo.criado",
  "pessoas.pessoa.unificada",
  "pessoas.pessoa.separada",
  "pessoas.pessoa.anonimizada",
  "pessoas.lead.vinculado",
] as const;

export interface ConfigPessoas {
  armazem: ArmazemPessoas;
  /** Carrega dados de exemplo identificados no primeiro acesso do tenant (só em memória). */
  exemplo?: boolean;
  agora?: () => Date;
  municipiosReferencia?: FonteMunicipios;
  /** Referência pública do bairro (IBGE/OSM), sem geocodificar o endereço da pessoa. */
  referenciaBairro?: (nome: string) => ReferenciaBairroPublica | undefined;
  /** Dados públicos de um CNPJ já informado no cadastro da própria pessoa (Receita via BrasilAPI). */
  consultarCnpj?: (cnpj: string) => Promise<EmpresaPublica | null>;
  /** Acervo publicado da imobiliária, para os imóveis compatíveis com o perfil de busca. */
  acervo?: AcervoParaPessoas;
}
export interface ReferenciaBairroPublica {
  nome: string;
  codigoIbge: string | null;
  fonte: string;
  url: string;
}
export interface EmpresaPublica {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  situacao: string | null;
  abertura: string | null;
  atividade: string | null;
  porte: string | null;
  municipio: string | null;
  uf: string | null;
  fonte: string;
  url: string;
}

type Ctx = ContextoPlataforma & { tenantId: string };

const entradaFiltro = z.object({
  termo: z.string().max(120).optional(),
  tipo: z.enum(["PF", "PJ"]).optional(),
  empresas: z
    .array(z.enum(["imobiliaria", "otica", "construtora", "outra"]))
    .max(4)
    .optional(),
  cidade: z.string().trim().max(80).optional(),
  qualidadeMin: z.number().int().min(0).max(100).optional(),
  qualidadeMax: z.number().int().min(0).max(100).optional(),
  score: z
    .object({
      tipo: z.enum(["rfm", "compra_locacao", "recompra_otica", "risco_churn"]),
      minimo: z.number().int().min(0).max(100),
    })
    .optional(),
  segmentoId: z.string().uuid().optional(),
  ordem: z.enum(["nome", "qualidade", "recentes"]).default("nome"),
  desc: z.boolean().default(false),
  pagina: z.number().int().min(0).max(10_000).default(0),
  limite: z.number().int().min(10).max(100).default(50),
});
const tem = (ctx: ContextoPlataforma, p: string) => ctx.permissoes.has(p) || ctx.permissoes.has("*");
const autor = (ctx: ContextoPlataforma) => ctx.usuarioId ?? "agente";
const id = z.string().uuid();

async function regra<T>(executar: () => Promise<T>): Promise<T> {
  try {
    return await executar();
  } catch (e) {
    if (
      e instanceof ErroCliente360 ||
      e instanceof ErroDadoSaude ||
      e instanceof ErroRegra ||
      e instanceof ErroPreferencia
    )
      throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
    if (e instanceof z.ZodError)
      throw new TRPCError({ code: "BAD_REQUEST", message: e.issues[0]?.message ?? "Dados inválidos." });
    throw e;
  }
}

export function criarModuloPessoas(config: ConfigPessoas) {
  let emitir:
    | ((tipo: string, tenant: string, dados: Record<string, unknown>, opcoes?: OpcoesEvento) => Promise<unknown>)
    | undefined;
  const servico = new ServicoCliente360({ armazem: config.armazem, agora: config.agora });
  const exemplos = new Map<string, Promise<void>>();
  const preparar = (tenantId: string) => {
    if (!config.exemplo) return Promise.resolve();
    let p = exemplos.get(tenantId);
    if (!p) {
      p = (async () => {
        try {
          const res = await servico.resumo(tenantId);
          if (res.cadastros === 0) {
            await carregarExemplo(servico, tenantId, (config.agora ?? (() => new Date()))());
          }
        } catch (erro) {
          console.warn("[mod-pessoas] Erro ao carregar exemplo inicial:", erro);
        }
      })();
      exemplos.set(tenantId, p);
    }
    return p;
  };
  const publicar = async (ctx: Ctx, eventos: EventoDominioPessoas[]) => {
    for (const e of eventos) await ctx.eventos.publicar(e.tipo, ctx.tenantId, e.dados);
  };
  const ler = procedimentoComPermissao("pessoas.ler");

  const clientes = router({
    opcoes: ler.input(z.object({ termo: z.string().trim().min(2).max(120) })).mutation(async ({ ctx, input }) => {
      await preparar(ctx.tenantId);
      return servico.opcoesCadastro(ctx.tenantId, input.termo);
    }),
    referencia: ler
      .input(z.object({ pessoaId: id }))
      .query(({ ctx, input }) => servico.referenciaCadastro(ctx.tenantId, input.pessoaId)),
    complementacao: router({
      diagnostico: procedimentoComPermissao("pessoas.ver_dados_completos").query(async ({ ctx }) => {
        if (!tem(ctx, "pessoas.ler")) throw new TRPCError({ code: "FORBIDDEN", message: "Exige pessoas.ler." });
        await preparar(ctx.tenantId);
        return servico.diagnosticoComplementacao(ctx.tenantId);
      }),
      perfil: procedimentoComPermissao("pessoas.ver_dados_completos")
        .input(z.object({ pessoaId: id }))
        .query(async ({ ctx, input }) => {
          if (!tem(ctx, "pessoas.ler")) throw new TRPCError({ code: "FORBIDDEN", message: "Exige pessoas.ler." });
          // Confere tenant e pessoa antes da rede; a leitura termina antes de consultar o catálogo público.
          const resolvida = await servico.resolverPessoa(ctx.tenantId, input.pessoaId);
          if (!resolvida) throw new TRPCError({ code: "NOT_FOUND", message: "Pessoa não encontrada." });
          const catalogo = (await config.municipiosReferencia?.().catch(() => null)) ?? null;
          const r = await regra(() => servico.complementacaoPerfil(ctx.tenantId, resolvida, autor(ctx), catalogo));
          // Fontes públicas depois da transação: bairro já informado e CNPJ da própria pessoa. Nada por nome ou CPF.
          const bairros = r.bairros.flatMap((nome) => {
            const ref = config.referenciaBairro?.(nome);
            return ref ? [{ informado: nome, ...ref }] : [];
          });
          const empresas = config.consultarCnpj
            ? (await Promise.all(r.cnpjs.map((c) => config.consultarCnpj!(c).catch(() => null)))).filter(
                (e): e is EmpresaPublica => !!e,
              )
            : [];
          const { cnpjs, ...resto } = r;
          return {
            ...resto,
            podeGravarPreferencias: tem(ctx, "pessoas.gravar"),
            bairrosReferencia: bairros,
            empresasPublicas: empresas,
            cnpjsConsultados: config.consultarCnpj ? cnpjs.length : 0,
          };
        }),
      preferencia: router({
        registrar: procedimentoComPermissao("pessoas.ver_dados_completos")
          .input(
            z.object({
              pessoaId: id,
              empresaId: id.optional(),
              categoria: z.enum(Object.keys(CATEGORIAS_PREFERENCIA) as [keyof typeof CATEGORIAS_PREFERENCIA]),
              origem: z.enum(Object.keys(ORIGENS_PREFERENCIA) as [keyof typeof ORIGENS_PREFERENCIA]),
              texto: z.string().trim().min(3).max(280),
            }),
          )
          .mutation(({ ctx, input }) => {
            if (!tem(ctx, "pessoas.gravar"))
              throw new TRPCError({ code: "FORBIDDEN", message: "Exige pessoas.gravar." });
            if (!tem(ctx, "pessoas.ler")) throw new TRPCError({ code: "FORBIDDEN", message: "Exige pessoas.ler." });
            const { pessoaId, ...entrada } = input;
            return regra(() => servico.registrarPreferencia(ctx.tenantId, pessoaId, entrada, autor(ctx)));
          }),
        remover: procedimentoComPermissao("pessoas.ver_dados_completos")
          .input(z.object({ pessoaId: id, preferenciaId: id }))
          .mutation(({ ctx, input }) => {
            if (!tem(ctx, "pessoas.gravar"))
              throw new TRPCError({ code: "FORBIDDEN", message: "Exige pessoas.gravar." });
            if (!tem(ctx, "pessoas.ler")) throw new TRPCError({ code: "FORBIDDEN", message: "Exige pessoas.ler." });
            return regra(() =>
              servico.removerPreferencia(ctx.tenantId, input.pessoaId, input.preferenciaId, autor(ctx)),
            );
          }),
      }),
    }),
    resumo: ler.query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      return {
        ...(await servico.resumo(ctx.tenantId)),
        dadosCompletos: tem(ctx, "pessoas.ver_dados_completos"),
        podeCaptar: tem(ctx, "crm.ficha.captar"),
        podeGravar: tem(ctx, "pessoas.gravar"),
        podeConsultarCrm: tem(ctx, "crm.comercial.ler"),
        podeRevisar: tem(ctx, "pessoas.revisar"),
        podeConsentimento: tem(ctx, "pessoas.consentimento"),
        podeSegmentos: tem(ctx, "pessoas.segmentos"),
        podeLgpd: tem(ctx, "pessoas.lgpd"),
      };
    }),
    listar: ler
      .input(z.object({ termo: z.string().max(120).optional(), limite: z.number().int().min(1).max(200).default(50) }))
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return servico.listar(ctx.tenantId, input.termo, input.limite);
      }),
    /** Busca com dados de contato pelo corpo da requisição, sem CPF/telefone/e-mail na URL. */
    pesquisar: ler
      .input(z.object({ termo: z.string().max(120).optional(), limite: z.number().int().min(1).max(200).default(50) }))
      .mutation(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return servico.listar(ctx.tenantId, input.termo, input.limite);
      }),
    /** Lista com filtros, ordem e página. Mutação: o termo (que pode ser CPF ou telefone) vai no corpo. */
    filtrar: ler.input(entradaFiltro).mutation(async ({ ctx, input }) => {
      await preparar(ctx.tenantId);
      return regra(() => servico.pesquisar(ctx.tenantId, input));
    }),
    /** Exporta o recorte da lista (até 2.000), sem documento nem contato, com registro na trilha de acessos. */
    exportarLista: procedimentoComPermissao("pessoas.ver_dados_completos")
      .input(entradaFiltro.omit({ pagina: true, limite: true }))
      .mutation(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return regra(() => servico.exportarLista(ctx.tenantId, input, autor(ctx)));
      }),
    perfilBusca: router({
      obter: ler.input(z.object({ pessoaId: id })).query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        try {
          const p = await regra(() => servico.perfilBusca(ctx.tenantId, input.pessoaId, autor(ctx)));
          const compativeis =
            p.atual && config.acervo
              ? await config.acervo.compativeis(ctx.tenantId, paraAderencia(p.atual.criterios), 12).catch(() => null)
              : [];
          return { ...p, acervoDisponivel: !!config.acervo && compativeis !== null, compativeis: compativeis ?? [] };
        } catch (erro) {
          if (erro instanceof TRPCError) throw erro;
          return {
            pessoaId: input.pessoaId,
            anonimizada: false,
            atual: null,
            versoes: [],
            totalVersoes: 0,
            completude: completude(null),
            empresas: [],
            acervoDisponivel: false,
            compativeis: [],
          };
        }
      }),
      salvar: procedimentoComPermissao("pessoas.gravar")
        .input(z.object({ pessoaId: id, empresaId: id.optional(), criterios: criteriosBusca }))
        .mutation(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return regra(() =>
            servico.salvarPerfilBusca(
              ctx.tenantId,
              input.pessoaId,
              { empresaId: input.empresaId, criterios: input.criterios },
              autor(ctx),
            ),
          );
        }),
      apagar: procedimentoComPermissao("pessoas.gravar")
        .input(z.object({ pessoaId: id, confirmado: z.literal(true) }))
        .mutation(async ({ ctx, input }) =>
          regra(() => servico.apagarPerfisBusca(ctx.tenantId, input.pessoaId, autor(ctx))),
        ),
    }),
    /** Imóveis publicados nos últimos 15 dias com clientes de perfil compatível (aderência 70 ou mais). */
    imoveisNovosCompativeis: ler.query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      if (!config.acervo) return { disponivel: false, itens: [] };
      const perfis = await servico.perfisBuscaAtivos(ctx.tenantId);
      if (!perfis.length) return { disponivel: true, itens: [] };
      const nomes = new Map(perfis.map((p) => [p.pessoaId, p.nome]));
      const r = await config.acervo
        .novosParaPerfis(
          ctx.tenantId,
          15,
          perfis.map((p) => ({ pessoaId: p.pessoaId, criterios: paraAderencia(p.criterios) })),
          70,
        )
        .catch(() => null);
      if (!r) return { disponivel: false, itens: [] };
      return {
        disponivel: true,
        itens: r.slice(0, 10).map((x) => ({
          imovel: x.imovel,
          totalClientes: x.clientes.length,
          clientes: x.clientes.slice(0, 5).map((c) => ({ ...c, nome: nomes.get(c.pessoaId) ?? "Cliente" })),
        })),
      };
    }),
    painel: ler.query(async ({ ctx }) => {
      await preparar(ctx.tenantId);
      return servico.painel(ctx.tenantId);
    }),
    perfil: ler
      .input(z.object({ pessoaId: id, empresaTipo: z.enum(TIPOS_EMPRESA).optional() }))
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return regra(() =>
          servico.perfil(ctx.tenantId, input.pessoaId, {
            completo: tem(ctx, "pessoas.ver_dados_completos"),
            autor: autor(ctx),
            empresaTipo: input.empresaTipo,
          }),
        );
      }),
    conflitos: ler
      .input(z.object({ limite: z.number().int().min(1).max(200).default(50) }).default({ limite: 50 }))
      .query(async ({ ctx, input }) => {
        await preparar(ctx.tenantId);
        return servico.conflitos(ctx.tenantId, {
          completo: tem(ctx, "pessoas.ver_dados_completos"),
          limite: input.limite,
        });
      }),
    julgar: procedimentoComPermissao("pessoas.revisar")
      .input(
        z.object({
          registroA: id,
          registroB: id,
          decisao: z.enum(["mesma", "nao_e"]),
          motivo: z.string().trim().min(3).max(300),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() =>
          servico.julgar(ctx.tenantId, input.registroA, input.registroB, input.decisao, autor(ctx), input.motivo),
        );
        await publicar(ctx, r.eventos);
        return r;
      }),
    separar: procedimentoComPermissao("pessoas.revisar")
      .input(
        z.object({ pessoaId: id, registros: z.array(id).min(1).max(50), motivo: z.string().trim().min(3).max(300) }),
      )
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() =>
          servico.separar(ctx.tenantId, input.pessoaId, input.registros, autor(ctx), input.motivo),
        );
        await publicar(ctx, r.eventos);
        return r;
      }),
    desfazer: procedimentoComPermissao("pessoas.revisar")
      .input(z.object({ eventoId: id, motivo: z.string().trim().min(3).max(300) }))
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() => servico.desfazer(ctx.tenantId, input.eventoId, autor(ctx), input.motivo));
        await publicar(ctx, r.eventos);
        return r;
      }),
    identificar: procedimentoComPermissao("pessoas.gravar")
      .input(entradaRegistro)
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() => servico.identificar(ctx.tenantId, input, autor(ctx)));
        await publicar(ctx, r.eventos);
        return r;
      }),
    rastrear: procedimentoComPermissao("pessoas.gravar")
      .input(entradaEvento)
      .mutation(({ ctx, input }) => regra(() => servico.rastrear(ctx.tenantId, input))),
    aliar: procedimentoComPermissao("pessoas.gravar")
      .input(z.object({ de: chaveRegistro, para: chaveRegistro }))
      .mutation(async ({ ctx, input }) => {
        const r = await regra(() => servico.aliar(ctx.tenantId, input.de, input.para, autor(ctx)));
        await publicar(ctx, r.eventos);
        return r;
      }),
    consentimentos: router({
      registrar: procedimentoComPermissao("pessoas.consentimento")
        .input(z.object({ registro: chaveRegistro, consentimento: entradaConsentimento }))
        .mutation(({ ctx, input }) =>
          regra(() => servico.registrarConsentimento(ctx.tenantId, input.registro, input.consentimento, autor(ctx))),
        ),
      revogar: procedimentoComPermissao("pessoas.consentimento")
        .input(z.object({ pessoaId: id, empresaId: id, finalidade: z.enum(FINALIDADES) }))
        .mutation(({ ctx, input }) =>
          regra(() =>
            servico.revogarConsentimento(ctx.tenantId, input.pessoaId, input.empresaId, input.finalidade, autor(ctx)),
          ),
        ),
    }),
    segmentos: router({
      campos: ler.query(() => CAMPOS_SEGMENTO),
      listar: ler.query(async ({ ctx }) => {
        await preparar(ctx.tenantId);
        return servico.listarSegmentos(ctx.tenantId);
      }),
      salvar: procedimentoComPermissao("pessoas.segmentos")
        .input(
          z.object({
            id: id.optional(),
            nome: z.string().trim().min(3).max(80),
            descricao: z.string().trim().max(300).optional(),
            regra: z.unknown(),
          }),
        )
        .mutation(({ ctx, input }) => regra(() => servico.salvarSegmento(ctx.tenantId, input, autor(ctx)))),
      remover: procedimentoComPermissao("pessoas.segmentos")
        .input(z.object({ id }))
        .mutation(({ ctx, input }) => regra(() => servico.removerSegmento(ctx.tenantId, input.id, autor(ctx)))),
      testar: ler
        .input(z.object({ regra: z.unknown() }))
        .mutation(({ ctx, input }) => regra(() => servico.testarSegmento(ctx.tenantId, input.regra))),
    }),
    scores: router({
      recalcular: procedimentoComPermissao("pessoas.gravar")
        .input(z.object({ pessoaId: id.optional() }).default({}))
        .mutation(({ ctx, input }) => regra(() => servico.recalcular(ctx.tenantId, input.pessoaId))),
    }),
    prospeccao: router({
      diagnostico: ler
        .input(
          z
            .object({
              empresaTipo: z.enum(TIPOS_EMPRESA).default("imobiliaria"),
              termo: z.string().max(120).optional(),
              filtroGovernanca: z
                .enum([
                  "todos",
                  "elegiveis",
                  "ouro",
                  "sem_consentimento",
                  "limite_contato",
                  "proprios",
                  "oferta_cruzada",
                ])
                .default("todos"),
              limite: z.number().int().min(1).max(200).default(100),
            })
            .default({ empresaTipo: "imobiliaria", filtroGovernanca: "todos", limite: 100 }),
        )
        .query(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return regra(() => servico.diagnosticoProspeccao(ctx.tenantId, input));
        }),
      registrarAbordagem: procedimentoComPermissao("pessoas.gravar")
        .input(
          z.object({
            pessoaId: id,
            empresaTipo: z.enum(TIPOS_EMPRESA).default("imobiliaria"),
            canal: z.string().trim().min(2).max(60).default("whatsapp_guimaraes"),
            resumo: z.string().trim().max(240).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return regra(() => servico.registrarAbordagemProspeccao(ctx.tenantId, input, autor(ctx)));
        }),
      executarCadencia: procedimentoComPermissao("pessoas.gravar")
        .input(
          z
            .object({
              escopo: z.enum(["ouro", "todos_elegiveis"]).default("ouro"),
              tamanhoLote: z.number().int().min(1).max(25).default(25),
              empresaTipo: z.enum(TIPOS_EMPRESA).default("imobiliaria"),
              canal: z.string().trim().min(2).max(60).default("cadencia_guimaraes"),
              modo: z.enum(["simular", "executar"]).default("executar"),
              template: z
                .enum(["qualificacao_ouro", "video_tour_1min", "agendamento_visita", "oferta_cruzada_grupo"])
                .default("qualificacao_ouro"),
            })
            .default({
              escopo: "ouro",
              tamanhoLote: 25,
              empresaTipo: "imobiliaria",
              canal: "cadencia_guimaraes",
              modo: "executar",
              template: "qualificacao_ouro",
            }),
        )
        .mutation(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return regra(() => servico.executarLoteCadencia(ctx.tenantId, input, autor(ctx)));
        }),
      definirConsentimento: procedimentoComPermissao("pessoas.consentimento")
        .input(
          z.object({
            pessoaId: id,
            empresaId: id.optional(),
            finalidade: z.enum(FINALIDADES),
            situacao: z.enum(["concedido", "negado", "revogado"]),
            baseLegal: z.string().trim().min(2).max(60).default("consentimento"),
            canal: z.string().trim().min(2).max(60).default("painel_gestao"),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return regra(() => servico.definirConsentimentoPessoa(ctx.tenantId, input.pessoaId, input, autor(ctx)));
        }),
      registrarAtividade: procedimentoComPermissao("pessoas.gravar")
        .input(
          z.object({
            pessoaId: id,
            tipoAtividade: z.enum(["ligacao", "reuniao_visita", "whatsapp", "proposta", "tarefa"]),
            desfecho: z.string().trim().max(100).optional(),
            canal: z.string().trim().min(2).max(60).optional(),
            resumo: z.string().trim().min(3).max(300),
            dataHora: z.string().datetime().optional(),
            gerarContatoAtivo: z.boolean().default(false),
            empresaTipo: z.enum(TIPOS_EMPRESA).default("imobiliaria"),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return regra(() => servico.registrarAtividadeCrm(ctx.tenantId, input, autor(ctx)));
        }),
      atualizarConsentimentoLote: procedimentoComPermissao("pessoas.consentimento")
        .input(
          z.object({
            pessoaIds: z.array(id).min(1).max(100),
            empresaId: id.optional(),
            finalidade: z.enum(FINALIDADES),
            situacao: z.enum(["concedido", "negado", "revogado"]),
            baseLegal: z.string().max(120).optional(),
            canal: z.string().max(60).optional(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          await preparar(ctx.tenantId);
          return regra(() => servico.atualizarConsentimentoLote(ctx.tenantId, input, autor(ctx)));
        }),
    }),
    lgpd: router({
      exportar: procedimentoComPermissao("pessoas.lgpd")
        .input(z.object({ pessoaId: id }))
        .mutation(({ ctx, input }) => regra(() => servico.exportarTitular(ctx.tenantId, input.pessoaId, autor(ctx)))),
      anonimizar: procedimentoComPermissao("pessoas.lgpd")
        .input(
          z.object({ pessoaId: id, confirmacao: z.literal("ANONIMIZAR"), motivo: z.string().trim().min(5).max(300) }),
        )
        .mutation(async ({ ctx, input }) => {
          const r = await regra(() => servico.anonimizar(ctx.tenantId, input.pessoaId, autor(ctx), input.motivo));
          await ctx.eventos.publicar("pessoas.pessoa.anonimizada", ctx.tenantId, { pessoaId: r.pessoaId });
          return r;
        }),
      acessos: procedimentoComPermissao("pessoas.lgpd")
        .input(z.object({ pessoaId: id }))
        .query(({ ctx, input }) => regra(() => servico.acessos(ctx.tenantId, input.pessoaId))),
    }),
  });

  const pessoaEntrada = z.object({ pessoaId: z.string().uuid() });
  const ferramentas: FerramentaAgente[] = [
    ferramentaBuscarCliente,
    {
      nome: "pessoas_resumo_atendimento",
      descricao:
        "Resumo do cliente para o atendimento: primeiro nome, empresas do grupo e papéis, contatos mascarados, últimos eventos, segmentos, consentimentos e próximas ações permitidas. Nunca traz documento nem dado de saúde.",
      entrada: pessoaEntrada,
      permissao: "pessoas.ler",
      efeitoColateral: false,
      async executar(ctx, entrada) {
        await preparar(ctx.tenantId);
        return regra(() =>
          servico.resumoAtendimento(ctx.tenantId, (entrada as { pessoaId: string }).pessoaId, autor(ctx)),
        );
      },
    },
    {
      nome: "pessoas_segmentos_da_pessoa",
      descricao: "Segmentos (regras JsonLogic do grupo) em que o cliente está hoje.",
      entrada: pessoaEntrada,
      permissao: "pessoas.ler",
      efeitoColateral: false,
      async executar(ctx, entrada) {
        await preparar(ctx.tenantId);
        return regra(() => servico.segmentosDaPessoa(ctx.tenantId, (entrada as { pessoaId: string }).pessoaId));
      },
    },
    {
      nome: "pessoas_proximas_acoes",
      descricao:
        "Próximas ações sugeridas para o cliente com 3 motivos cada, já filtradas por consentimento da empresa e pelo limite de contato do grupo. Só devolve as ações permitidas; a decisão de contatar é humana ou do fluxo aprovado.",
      entrada: pessoaEntrada,
      permissao: "pessoas.ler",
      efeitoColateral: false,
      async executar(ctx, entrada) {
        await preparar(ctx.tenantId);
        const acoes = await regra(() =>
          servico.acoesDaPessoa(ctx.tenantId, (entrada as { pessoaId: string }).pessoaId),
        );
        return acoes
          .filter((a) => a.permitida)
          .map((a) => ({
            titulo: a.titulo,
            empresaNome: a.empresaNome,
            ofertaCruzada: a.ofertaCruzada,
            motivos: a.motivos,
          }));
      },
    },
  ];

  const routerPessoas = router({ ...pessoasRouterLegado._def.record, clientes });

  const modulo = definirModulo({
    nome: "pessoas",
    versao: "0.2.0",
    descricao: "Cadastro único e Cliente 360 do grupo: unificação, linha do tempo, consentimentos, segmentos e scores",
    dependeDe: ["core"],
    permissoes: [...PERMISSOES_PESSOAS],
    eventosPublicados: [...EVENTOS_PESSOAS],
    eventosConsumidos: {
      "core.consentimento.registrado": async (e) => {
        const d = z
          .object({
            pessoaId: z.string().uuid(),
            finalidade: z.string(),
            empresaId: z.string().uuid().nullable().optional(),
            baseLegal: z.string().optional(),
          })
          .parse(e.dados);
        await servico.espelharConsentimentoCore(
          e.tenantId,
          d.pessoaId,
          d.finalidade,
          "concedido",
          d.empresaId,
          d.baseLegal,
          e.ocorridoEm,
        );
      },
      "core.consentimento.revogado": async (e) => {
        const d = z
          .object({
            pessoaId: z.string().uuid(),
            finalidade: z.string(),
            empresaId: z.string().uuid().nullable().optional(),
          })
          .parse(e.dados);
        // Revogação por empresa fica só naquela empresa; o horário é o do fato, não o do processamento.
        await servico.espelharConsentimentoCore(
          e.tenantId,
          d.pessoaId,
          d.finalidade,
          "revogado",
          d.empresaId,
          "consentimento",
          e.ocorridoEm,
        );
      },
      "imobiliaria.lead.recebido": async (evento) => {
        const d = z
          .object({
            leadId: z.string().uuid(),
            empresaId: z.string().uuid(),
            nome: z.string().min(2).max(200),
            telefone: z.string().max(30),
            email: z.string().email().nullable(),
            tipo: z.string().max(40),
            imovelId: z.string().uuid().nullable(),
            origem: z.string().max(40),
            consentimentoGrupo: z.boolean(),
          })
          .parse(evento.dados);
        const recebido = await servico.identificar(
          evento.tenantId,
          {
            empresaId: d.empresaId,
            empresaTipo: "imobiliaria",
            empresaNome: "Imobiliária",
            sistema: "imobiliaria",
            idExterno: d.leadId,
            nome: d.nome,
            telefones: [d.telefone],
            emails: d.email ? [d.email] : [],
            vinculos: ["cliente"],
            consentimentos: [
              { finalidade: "atendimento", situacao: "concedido", baseLegal: "consentimento", canal: "site" },
              ...(d.consentimentoGrupo
                ? [
                    {
                      finalidade: "compartilhamento_grupo" as const,
                      situacao: "concedido" as const,
                      baseLegal: "consentimento",
                      canal: "site",
                    },
                  ]
                : []),
            ],
          },
          "integracao:imobiliaria",
          true,
        );
        // Linha do tempo do Cliente 360: um atendimento por pedido, mesmo em reprocessamento.
        await servico.rastrear(evento.tenantId, {
          registro: { empresaId: d.empresaId, sistema: "imobiliaria", idExterno: d.leadId },
          tipo: "atendimento",
          ocorridoEm: evento.ocorridoEm,
          canal: "site",
          referencia: d.leadId,
          chave: `pedido:${d.leadId}`,
        });
        for (const e of recebido.eventos) await emitir?.(e.tipo, evento.tenantId, e.dados);
        await emitir?.(
          "pessoas.lead.vinculado",
          evento.tenantId,
          {
            leadId: d.leadId,
            pessoaId: recebido.pessoaId,
            empresaId: d.empresaId,
            tipo: d.tipo,
            imovelId: d.imovelId,
            origem: d.origem,
          },
          // Mesmo id em reprocessamento (por pessoa: após unificar cadastros o vínculo muda e não pode travar).
          { id: `lead-vinculado:${d.leadId}:${recebido.pessoaId}`, aggregateId: d.leadId, causationId: evento.id },
        );
      },
      "otica.venda.registrada": async (evento) => {
        const d = evento.dados as { vendaId?: string; pessoaId?: string; totalCentavos?: number };
        if (!d.vendaId || !d.pessoaId || typeof d.totalCentavos !== "number") return;
        try {
          await servico.ingerirVendaOtica(evento.tenantId, {
            vendaId: d.vendaId,
            pessoaId: d.pessoaId,
            totalCentavos: d.totalCentavos,
          });
        } catch {
          /* a venda da ótica nunca falha por causa do Cliente 360 */
        }
      },
    },
    router: routerPessoas,
    ferramentas,
    iniciar({ servicos, eventos }) {
      emitir = (tipo, tenant, dados, opcoes) => eventos.publicar(tipo, tenant, dados, opcoes);
      const vinculos: ServicoVinculos = { empresasDaPessoa: (t, p) => servico.empresasDaPessoa(t, p) };
      servicos.registrar(NOME_SERVICO_VINCULOS, vinculos);
      servicos.registrar("pessoas.referencias", {
        pessoaDaFonte: (t: string, e: string, s: string, id: string) => servico.pessoaDaFonte(t, e, s, id),
      });
      const consentimentos: FonteConsentimentosPessoas = {
        consultar: (t, p, f) => servico.evidenciasConsentimento(t, p, f),
      };
      servicos.registrar(NOME_SERVICO_CONSENTIMENTOS_PESSOAS, consentimentos);
      // Identidade canônica (apelidos após unificação) e decisões de consentimento do C360 para Core e CRM.
      servicos.registrar("pessoas.identidade", {
        resolver: (t: string, p: string) => servico.identidade(t, p),
        decisoes: (t: string, p: string) => servico.decisoesConsentimento(t, p),
      });
    },
  });
  return { modulo, router: routerPessoas, servico };
}
