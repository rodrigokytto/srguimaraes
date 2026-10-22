import type { RepositorioRegistros } from "@plataforma/db";
import { definirModulo, type FerramentaAgente, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { CerebroDados, type Entidade, identidadeEntidade, ligacaoEntrada } from "./grafo.ts";
import { exportarJsonLd } from "./jsonld.ts";

export * from "./grafo.ts";
export * from "./jsonld.ts";

export interface EmpresaAutorizada {
  id: string;
  nome: string;
}
export type ResolverEmpresa = (tenantId: string, site: string) => Promise<EmpresaAutorizada | null>;
export interface FonteImobiliaria {
  listar(
    tenant: string,
    empresa: string,
  ): Promise<
    Array<{
      id: string;
      titulo: string;
      codigo: string;
      status: string;
      atualizadoEm: Date;
      precoVenda?: number | null;
    }>
  >;
}
export function criarModuloDados(config: {
  repositorio: RepositorioRegistros;
  resolverEmpresa: ResolverEmpresa;
  fonteImobiliaria: FonteImobiliaria;
}) {
  const cerebro = new CerebroDados(config.repositorio);
  const empresa = async (tenant: string, site: string) => {
    const e = await config.resolverEmpresa(tenant, site);
    if (!e) throw new TRPCError({ code: "NOT_FOUND", message: "Empresa não disponível para esta sessão." });
    return e;
  };
  const entradaSite = z.object({ site: z.string().min(2).max(120) });
  const dadosRouter = router({
    exportar: procedimentoComPermissao("dados.ler")
      .input(entradaSite.extend({ raiz: z.string().max(100).optional() }))
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const g = await cerebro.consultar(ctx.tenantId, e.id, input.raiz, 1);
        if (g.truncado)
          throw new TRPCError({
            code: "PRECONDITION_FAILED",
            message:
              "Grafo maior que o limite de exportação. Selecione uma entidade para exportar um recorte completo.",
          });
        return exportarJsonLd(g.nos, g.arestas);
      }),
    grafo: procedimentoComPermissao("dados.ler")
      .input(
        entradaSite.extend({
          raiz: z.string().max(100).optional(),
          profundidade: z.number().int().min(0).max(3).default(1),
        }),
      )
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return cerebro.consultar(ctx.tenantId, e.id, input.raiz, input.profundidade);
      }),
    importar: procedimentoComPermissao("dados.importar")
      .input(
        entradaSite.extend({
          chave: z.string().regex(/^[a-zA-Z0-9_-]{8,100}$/),
          entidades: z.array(z.unknown()).max(1000),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return cerebro.importar(ctx.tenantId, e.id, input.chave, input.entidades);
      }),
    ligar: procedimentoComPermissao("dados.importar")
      .input(entradaSite.extend({ relacao: ligacaoEntrada }))
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        return cerebro.ligar(ctx.tenantId, e.id, input.relacao);
      }),
    situacaoImobiliaria: procedimentoComPermissao("dados.ler")
      .input(entradaSite)
      .query(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const [fonte, nos] = await Promise.all([
          config.fonteImobiliaria.listar(ctx.tenantId, e.id),
          config.repositorio.transacao(ctx.tenantId, (tx) => tx.listar<Entidade>("entidade", e.id)),
        ]);
        const projetados = nos.filter((n) => n.tipo === "imovel" && n.fonte.sistema === "imobiliaria");
        const porOrigem = new Map(projetados.map((n) => [n.fonte.registroId, n]));
        const ids = new Set(fonte.map((i) => i.id));
        return {
          acervo: fonte.length,
          projetados: projetados.length,
          novos: fonte.filter((i) => !porOrigem.has(i.id)).length,
          alterados: fonte.filter(
            (i) => porOrigem.has(i.id) && porOrigem.get(i.id)!.fonte.versao !== i.atualizadoEm.toISOString(),
          ).length,
          semRegistroNaFonte: projetados.filter((n) => !ids.has(n.fonte.registroId)).length,
          ultimaObservacao:
            projetados
              .map((n) => n.fonte.observadoEm)
              .sort()
              .at(-1) ?? null,
          consultadoEm: new Date().toISOString(),
        };
      }),
    sincronizarImobiliaria: procedimentoComPermissao("dados.importar")
      .input(entradaSite)
      .mutation(async ({ ctx, input }) => {
        const e = await empresa(ctx.tenantId, input.site);
        const imoveis = await config.fonteImobiliaria.listar(ctx.tenantId, e.id);
        const agora = new Date().toISOString();
        const empresaNo = identidadeEntidade(ctx.tenantId, e.id, "empresa", "imobiliaria", e.id);
        const entidadeEmpresa = {
          tipo: "empresa",
          rotulo: e.nome,
          fonte: { sistema: "imobiliaria", registroId: e.id, observadoEm: agora, confianca: 1 },
          propriedades: {},
        };
        const entradas = imoveis.map((i) => ({
          tipo: "imovel",
          rotulo: i.titulo,
          fonte: {
            sistema: "imobiliaria",
            registroId: i.id,
            observadoEm: agora,
            versao: i.atualizadoEm.toISOString(),
            confianca: 1,
          },
          propriedades: {
            codigo: i.codigo,
            situacao: i.status,
            ...(i.precoVenda != null ? { valorCentavos: Math.round(i.precoVenda * 100) } : {}),
          },
        }));
        // Projeção de dados mínimos; não copia endereço privado, contatos ou documentos.
        for (let inicio = 0; inicio < entradas.length + 1; inicio += 999) {
          await cerebro.importar(ctx.tenantId, e.id, `imobiliaria-${Date.now()}-${inicio}`, [
            entidadeEmpresa,
            ...entradas.slice(inicio, inicio + 999),
          ]);
        }
        for (const i of imoveis)
          await cerebro.ligar(ctx.tenantId, e.id, {
            de: identidadeEntidade(ctx.tenantId, e.id, "imovel", "imobiliaria", i.id),
            para: empresaNo,
            tipo: "PERTENCE_A",
            fonte: "imobiliaria",
            observadoEm: agora,
          });
        return cerebro.consultar(ctx.tenantId, e.id);
      }),
  });
  const ferramenta: FerramentaAgente = {
    nome: "dados_consultar_grafo_grupo",
    descricao:
      "Consulta o grafo da empresa autorizada, com origem e qualidade. Nunca invente relações, confiança ou dados ausentes.",
    entrada: entradaSite.extend({
      raiz: z.string().max(100).optional(),
      profundidade: z.number().int().min(0).max(3).default(1),
    }),
    permissao: "dados.ler",
    efeitoColateral: false,
    executar: async (ctx, bruto) => {
      const entrada = entradaSite
        .extend({ raiz: z.string().optional(), profundidade: z.number().int().min(0).max(3).default(1) })
        .parse(bruto);
      const e = await empresa(ctx.tenantId, entrada.site);
      return cerebro.consultar(ctx.tenantId, e.id, entrada.raiz, entrada.profundidade);
    },
  };
  const modulo = definirModulo({
    nome: "dados",
    versao: "0.1.0",
    descricao: "Grafo canônico, proveniência e qualidade dos dados do grupo",
    dependeDe: ["core", "imobiliaria"],
    permissoes: ["dados.ler", "dados.importar"],
    eventosPublicados: [],
    router: dadosRouter,
    ferramentas: [ferramenta],
  });
  return { modulo, router: dadosRouter, cerebro };
}
