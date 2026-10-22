import {
  type ContextoPlataforma,
  definirModulo,
  type FerramentaAgente,
  procedimentoComPermissao,
  router,
} from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import type { ServicoReferenciaMercado } from "./analise.ts";
import { fonteCaixa } from "./caixa.ts";
import { atendeCriterio } from "./criterios.ts";
import type { RepositorioOportunidades } from "./repositorio.ts";
import { resumirOportunidade } from "./resumo.ts";
import { type ContextoOportunidades, ErroRegra, ServicoOportunidades } from "./servico.ts";
import { type FonteOportunidade, SITUACOES_CHECKLIST, STATUS_ANALISE } from "./tipos.ts";

export * from "./analise.ts";
export * from "./caixa.ts";
export * from "./criterios.ts";
export * from "./repositorio.ts";
export * from "./repositorio-pg.ts";
export * from "./resumo.ts";
export * from "./servico.ts";
export * from "./tipos.ts";

export const PERMISSOES_OPORTUNIDADES = ["oportunidades.ler", "oportunidades.importar", "oportunidades.analisar"];

/** Arquivo enviado pelo painel em base64. ~750 KB cobre com folga a lista de uma UF (MT ≈ 40 KB). */
const LIMITE_BASE64 = 1_000_000;

export function criarModuloOportunidades(config: {
  repositorio: RepositorioOportunidades;
  resolverEmpresa: (tenantId: string, site: string) => Promise<{ id: string; nome: string } | null>;
  referenciaMercado?: ServicoReferenciaMercado;
  fontes?: FonteOportunidade[];
  agora?: () => Date;
}) {
  const servico = new ServicoOportunidades(
    config.repositorio,
    config.fontes ?? [fonteCaixa],
    config.referenciaMercado,
    config.agora,
  );
  const contexto = async (
    ctx: { tenantId: string; usuarioId: string | null },
    site: string,
  ): Promise<ContextoOportunidades> => {
    const e = await config.resolverEmpresa(ctx.tenantId, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível para esta sessão." });
    return { tenantId: ctx.tenantId, empresaId: e.id, ator: ctx.usuarioId ?? "equipe" };
  };
  const regra = async <T>(f: () => Promise<T>): Promise<T> => {
    try {
      return await f();
    } catch (e) {
      if (e instanceof ErroRegra) throw new TRPCError({ code: "BAD_REQUEST", message: e.message });
      throw e;
    }
  };
  const pode = (ctx: { permissoes: ReadonlySet<string> }, p: string) =>
    ctx.permissoes.has(p) || ctx.permissoes.has("*");

  const entradaSite = z.object({ site: z.string().min(2).max(120) });
  const id = z.string().uuid();
  const texto = (max: number) => z.string().trim().max(max);
  const listaTexto = z.array(z.string().trim().min(1).max(80)).max(50).default([]);
  const filtros = z.object({
    ufs: listaTexto,
    cidades: listaTexto,
    tipos: listaTexto,
    modalidades: listaTexto,
    precoMin: z.number().nonnegative().nullable().default(null),
    precoMax: z.number().nonnegative().nullable().default(null),
    descontoMin: z.number().min(0).max(100).nullable().default(null),
  });
  const ler = procedimentoComPermissao("oportunidades.ler");
  const analisar = procedimentoComPermissao("oportunidades.analisar");

  const oportunidadesRouter = router({
    resumo: ler.input(entradaSite).query(async ({ ctx, input }) => {
      const c = await contexto(ctx, input.site);
      const lotes = await servico.lotes(c);
      return {
        modo: servico.modo,
        fontes: servico.catalogoFontes(),
        podeImportar: pode(ctx, "oportunidades.importar"),
        podeAnalisar: pode(ctx, "oportunidades.analisar"),
        ultimoLote: lotes[0] ?? null,
      };
    }),
    listar: ler
      .input(
        entradaSite.extend(filtros.partial().shape).extend({
          q: texto(120).optional(),
          status: z.array(z.enum(STATUS_ANALISE)).max(5).optional(),
          situacao: z.enum(["na_lista", "saiu_da_lista", "todas"]).default("na_lista"),
          prioridade: z
            .array(z.enum(["alta", "media", "baixa"]))
            .max(3)
            .optional(),
          ordem: z.enum(["nota", "desconto", "preco", "recentes", "preco_m2"]).default("nota"),
          limite: z.number().int().min(1).max(200).default(50),
          deslocamento: z.number().int().min(0).default(0),
        }),
      )
      .query(async ({ ctx, input }) => {
        const { site, ...resto } = input;
        return servico.listar(await contexto(ctx, site), resto);
      }),
    obter: ler.input(entradaSite.extend({ id })).query(async ({ ctx, input }) => {
      const r = await servico.obter(await contexto(ctx, input.site), input.id);
      if (!r) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
      return r;
    }),
    lotes: ler.input(entradaSite).query(async ({ ctx, input }) => servico.lotes(await contexto(ctx, input.site))),
    importar: procedimentoComPermissao("oportunidades.importar")
      .input(
        entradaSite.extend({
          fonte: z.string().min(2).max(40).default("caixa"),
          arquivo: z.string().trim().min(1).max(200),
          conteudoBase64: z
            .string()
            .min(4)
            .max(LIMITE_BASE64, "Arquivo grande demais: importe a lista de uma UF por vez (até ~700 KB)."),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const c = await contexto(ctx, input.site);
        const bytes = new Uint8Array(Buffer.from(input.conteudoBase64, "base64"));
        return regra(() => servico.importar(c, input.fonte, input.arquivo, bytes));
      }),
    alterarStatus: analisar
      .input(entradaSite.extend({ id, status: z.enum(STATUS_ANALISE), motivo: texto(500).optional() }))
      .mutation(async ({ ctx, input }) => {
        const c = await contexto(ctx, input.site);
        return regra(() => servico.alterarStatus(c, input.id, input.status, input.motivo));
      }),
    definirResponsavel: analisar
      .input(entradaSite.extend({ id, responsavel: texto(80).nullable() }))
      .mutation(async ({ ctx, input }) => {
        const c = await contexto(ctx, input.site);
        return regra(() => servico.definirResponsavel(c, input.id, input.responsavel));
      }),
    anotar: analisar.input(entradaSite.extend({ id, texto: texto(2000).min(1) })).mutation(async ({ ctx, input }) => {
      const c = await contexto(ctx, input.site);
      return regra(() => servico.anotar(c, input.id, input.texto));
    }),
    atualizarChecklist: analisar
      .input(
        entradaSite.extend({
          id,
          item: z.string().min(1).max(60),
          situacao: z.enum(SITUACOES_CHECKLIST).optional(),
          responsavel: texto(80).nullable().optional(),
          anotacao: texto(2000).optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const c = await contexto(ctx, input.site);
        const { situacao, responsavel, anotacao } = input;
        return regra(() => servico.atualizarChecklist(c, input.id, input.item, { situacao, responsavel, anotacao }));
      }),
    adicionarItemChecklist: analisar
      .input(entradaSite.extend({ id, rotulo: texto(140).min(3) }))
      .mutation(async ({ ctx, input }) => {
        const c = await contexto(ctx, input.site);
        return regra(() => servico.adicionarItemChecklist(c, input.id, input.rotulo));
      }),
    criterios: router({
      listar: ler
        .input(entradaSite)
        .query(async ({ ctx, input }) => servico.criteriosComAlertas(await contexto(ctx, input.site))),
      salvar: ler
        .input(entradaSite.extend(filtros.shape).extend({ id: id.optional(), nome: texto(80).min(2) }))
        .mutation(async ({ ctx, input }) => {
          const { site, ...dados } = input;
          const c = await contexto(ctx, site);
          return regra(() => servico.salvarCriterio(c, dados));
        }),
      remover: ler.input(entradaSite.extend({ id })).mutation(async ({ ctx, input }) => ({
        removido: await servico.removerCriterio(await contexto(ctx, input.site), input.id),
      })),
      marcarVistos: ler.input(entradaSite.extend({ id })).mutation(async ({ ctx, input }) => {
        const c = await contexto(ctx, input.site);
        return regra(() => servico.marcarAlertasVistos(c, input.id));
      }),
    }),
  });

  // ---------- Ferramentas dos agentes (só leitura, com permissão e tenant) ----------
  const exigir = (ctx: ContextoPlataforma, permissao: string) => {
    if (!pode(ctx, permissao))
      throw new TRPCError({ code: "FORBIDDEN", message: `Permissão necessária: ${permissao}` });
  };
  const entradaNovas = entradaSite.extend(filtros.partial().shape).extend({
    criterioId: id.optional(),
    limite: z.number().int().min(1).max(20).default(10),
  });
  const listarNovas: FerramentaAgente = {
    nome: "oportunidades_listar_novas",
    descricao:
      "Lista oportunidades novas (ainda sem análise humana e presentes na lista da fonte) que atendem a um critério salvo do usuário ou aos filtros informados. Devolve só dados da fonte e cálculos sobre eles; desconto não é promessa de retorno.",
    entrada: entradaNovas,
    permissao: "oportunidades.ler",
    efeitoColateral: false,
    executar: async (ctx, bruto) => {
      exigir(ctx, "oportunidades.ler");
      const entrada = entradaNovas.parse(bruto);
      const c = await contexto(ctx, entrada.site);
      let criterio = {
        ufs: entrada.ufs ?? [],
        cidades: entrada.cidades ?? [],
        tipos: entrada.tipos ?? [],
        modalidades: entrada.modalidades ?? [],
        precoMin: entrada.precoMin ?? null,
        precoMax: entrada.precoMax ?? null,
        descontoMin: entrada.descontoMin ?? null,
      };
      if (entrada.criterioId) {
        const salvo = (await servico.criteriosComAlertas(c)).find((x) => x.criterio.id === entrada.criterioId);
        if (!salvo) throw new TRPCError({ code: "NOT_FOUND", message: "Critério não encontrado para este usuário." });
        criterio = salvo.criterio;
      }
      const r = await servico.listar(c, { status: ["nova"], situacao: "na_lista", ordem: "nota", limite: 500 });
      const itens = r.itens.filter((o) => atendeCriterio(o, criterio)).slice(0, entrada.limite);
      return { total: itens.length, itens: itens.map(resumirOportunidade) };
    },
  };
  const entradaResumo = entradaSite.extend({ id });
  const resumir: FerramentaAgente = {
    nome: "oportunidades_resumir",
    descricao:
      "Resume uma oportunidade do radar com os dados da fonte, os cálculos (desconto, R$/m², comparação com o bairro) e os motivos da nota. Campos ausentes aparecem como 'não informado pela fonte'; não invente nem estime.",
    entrada: entradaResumo,
    permissao: "oportunidades.ler",
    efeitoColateral: false,
    executar: async (ctx, bruto) => {
      exigir(ctx, "oportunidades.ler");
      const entrada = entradaResumo.parse(bruto);
      const r = await servico.obter(await contexto(ctx, entrada.site), entrada.id);
      if (!r) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
      return resumirOportunidade(r.oportunidade);
    },
  };

  return {
    servico,
    router: oportunidadesRouter,
    ferramentas: [listarNovas, resumir],
    modulo: definirModulo({
      nome: "oportunidades",
      versao: "0.1.0",
      descricao: "Radar de oportunidades: lista da Caixa, análise explicada e due diligence humana",
      dependeDe: ["imobiliaria"],
      permissoes: PERMISSOES_OPORTUNIDADES,
      eventosPublicados: [],
      router: oportunidadesRouter,
      ferramentas: [listarNovas, resumir],
    }),
  };
}
