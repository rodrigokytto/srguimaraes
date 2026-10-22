import { randomUUID } from "node:crypto";
import { definirModulo, procedimentoComPermissao, router } from "@plataforma/modulo-sdk";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import {
  agrupar,
  analisar,
  atende,
  buscar,
  CHECKLIST,
  dataPrimeiraCarga,
  type NivelRegional,
  type OportunidadeAnalisada,
  type ReferenciaMercado,
} from "./analise.ts";
import { type JurosImobiliario, lerJurosBcb, URL_JUROS_BCB } from "./bcb.ts";
import { URL_LISTA_CAIXA } from "./caixa.ts";
import { type DetalheCaixa, lerDetalheCaixa, URL_DETALHE_CAIXA } from "./caixa-detalhe.ts";
import { conciliar, type DadosFonte, dadosDaListaCaixa, dadosDaPlanilha } from "./importador.ts";
import { Localidades, normalizarNome } from "./localidades.ts";
import type { RepositorioLeiloes } from "./repositorio.ts";
import {
  type Acompanhamento,
  type BuscaSalva,
  type FiltrosOportunidade,
  filtrosOportunidade,
  fonteLeilao,
  type Importacao,
  modalidade,
  NOME_MODALIDADE,
  NOME_TIPO,
  type Oportunidade,
  parametrosCusto,
  tipoBem,
} from "./tipos.ts";
import { lerImoveisUniao } from "./uniao.ts";

export * from "./analise.ts";
export * from "./bcb.ts";
export * from "./caixa.ts";
export * from "./caixa-detalhe.ts";
export * from "./importador.ts";
export * from "./localidades.ts";
export * from "./repositorio.ts";
export * from "./repositorio-pg.ts";
export * as schemaLeiloes from "./schema.ts";
export * from "./tipos.ts";
export * from "./uniao.ts";

export const EVENTOS_LEILOES = {
  importacaoConcluida: "leiloes.importacao.concluida",
  alertaBusca: "leiloes.busca.alerta",
} as const;

/** Pedido de cliente (encomenda) resumido, sem dado pessoal, para cruzar com as oportunidades. */
export interface EncomendaResumo {
  id: string;
  rotulo: string;
  cidades?: string[];
  tipos?: string[];
  precoMax?: number;
  quartosMin?: number;
}

export interface OpcoesModuloLeiloes {
  repositorio: RepositorioLeiloes;
  agora?: () => Date;
  gerarId?: () => string;
  localidades?: Localidades;
  /** Baixa um arquivo de fonte pública (padrão: fetch). Trocado nos testes. */
  baixar?: (url: string) => Promise<Uint8Array>;
  /** m² de mercado de fora da fonte (ex.: acervo da imobiliária), por tenant. */
  referenciaMercado?: (tenantId: string) => Promise<ReferenciaMercado | null>;
  /** Encomendas de clientes da imobiliária, por tenant (serviço declarado, sem dado pessoal). */
  encomendas?: (tenantId: string) => Promise<EncomendaResumo[]>;
}

async function baixarPadrao(url: string): Promise<Uint8Array> {
  const r = await fetch(url, {
    headers: {
      "user-agent": "Mozilla/5.0 (radar de leilões; download da lista pública)",
      accept: "text/csv,application/json,text/html,*/*",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(120_000),
  });
  if (!r.ok) throw new Error(`A fonte respondeu ${r.status} para ${url}`);
  return new Uint8Array(await r.arrayBuffer());
}

const entradaBusca = filtrosOportunidade.extend({ parametros: parametrosCusto.partial().optional() });
const entradaCadastro = z.object({
  fonte: fonteLeilao,
  codigoFonte: z.string().trim().min(1).max(60).optional(),
  uf: z.string().length(2),
  cidade: z.string().trim().min(2).max(80),
  bairro: z.string().max(80).default(""),
  endereco: z.string().max(200).default(""),
  tipo: tipoBem,
  descricao: z.string().max(4000).default(""),
  preco: z.number().positive(),
  avaliacao: z.number().positive().nullable().default(null),
  modalidade,
  aceitaFinanciamento: z.boolean().nullable().default(null),
  aceitaFgts: z.boolean().nullable().default(null),
  areaPrivativa: z.number().positive().nullable().default(null),
  areaTerreno: z.number().positive().nullable().default(null),
  quartos: z.number().int().min(0).nullable().default(null),
  vagas: z.number().int().min(0).nullable().default(null),
  ocupado: z.boolean().nullable().default(null),
  link: z.string().max(500).default(""),
  dataLeilao: z.coerce.date().nullable().default(null),
});

const NIVEIS = ["regiao", "uf", "regiaoIntermediaria", "mesorregiao", "cidade"] as const;

export function criarModuloLeiloes(opcoes: OpcoesModuloLeiloes) {
  const repo = opcoes.repositorio;
  const agora = opcoes.agora ?? (() => new Date());
  const gerarId = opcoes.gerarId ?? randomUUID;
  const baixar = opcoes.baixar ?? baixarPadrao;
  let localidadesCache = opcoes.localidades ?? null;
  const localidades = () => (localidadesCache ??= Localidades.doArquivo());
  let publicarEvento: ((tipo: string, tenantId: string, dados: Record<string, unknown>) => Promise<void>) | null = null;

  /** As análises de todas as oportunidades ficam em cache por tenant até a próxima gravação. */
  const cache = new Map<
    string,
    Promise<{
      todas: Oportunidade[];
      analisadas: OportunidadeAnalisada[];
      mercado: ReferenciaMercado | undefined;
      porId: Map<string, OportunidadeAnalisada>;
    }>
  >();
  const invalidar = (tenantId: string) => cache.delete(tenantId);

  /** Referência de mercado de fora da fonte; sem ela, a margem é calculada até a avaliação da própria fonte. */
  async function mercadoDo(tenantId: string): Promise<ReferenciaMercado | undefined> {
    return (await opcoes.referenciaMercado?.(tenantId)) ?? undefined;
  }

  function carregar(tenantId: string) {
    let c = cache.get(tenantId);
    if (!c) {
      c = (async () => {
        const todas = await repo.listarOportunidades(tenantId);
        const mercado = await mercadoDo(tenantId);
        const analisadas = todas.map((o) => analisar(o, undefined, mercado));
        return { todas, analisadas, mercado, porId: new Map(analisadas.map((o) => [o.id, o])) };
      })();
      c.catch(() => invalidar(tenantId));
      cache.set(tenantId, c);
    }
    return c;
  }

  async function gravar(tenantId: string, lista: Oportunidade[]) {
    if (!lista.length) return;
    await repo.salvarOportunidades(tenantId, lista);
    invalidar(tenantId);
  }

  /** Concilia, grava e avisa as buscas salvas com novidades. */
  async function aplicarImportacao(
    tenantId: string,
    fonte: z.infer<typeof fonteLeilao>,
    dados: DadosFonte[],
    extra: { completa: boolean; erros: string[]; dataGeracaoFonte: string | null; ufs?: string[] },
  ) {
    const { todas } = await carregar(tenantId);
    const r = conciliar(todas, dados, { tenantId, fonte, agora: agora(), gerarId, ...extra });
    await gravar(tenantId, r.alteradas);
    await repo.salvarImportacao(r.importacao);
    await publicarEvento?.(EVENTOS_LEILOES.importacaoConcluida, tenantId, {
      fonte,
      novos: r.importacao.novos,
      baixaramPreco: r.importacao.baixaramPreco,
      sairam: r.importacao.sairam,
    });
    const al = await alertas(tenantId);
    for (const a of al.filter((x) => x.novidades > 0)) {
      await publicarEvento?.(EVENTOS_LEILOES.alertaBusca, tenantId, {
        buscaId: a.busca.id,
        nome: a.busca.nome,
        novidades: a.novidades,
      });
    }
    return {
      importacao: r.importacao,
      alertas: al.filter((x) => x.novidades > 0).map((a) => ({ busca: a.busca.nome, novidades: a.novidades })),
    };
  }

  async function importarCaixa(tenantId: string, uf?: string) {
    const alvo = uf ? uf.toUpperCase() : "geral";
    const bruto = await baixar(URL_LISTA_CAIXA(alvo));
    const lida = dadosDaListaCaixa(bruto, localidades());
    if (!lida.dados.length) throw new Error("A lista da Caixa veio vazia ou num formato desconhecido.");
    return aplicarImportacao(tenantId, "caixa", lida.dados, {
      completa: true,
      erros: lida.erros,
      dataGeracaoFonte: lida.dataGeracao,
      ufs: uf ? [alvo] : undefined,
    });
  }

  /** Decodifica a resposta: UTF-8, e Latin-1 quando o UTF-8 não fecha (páginas antigas da Caixa). */
  const texto = (b: Uint8Array) => {
    const u = new TextDecoder("utf-8").decode(b);
    return u.includes("\uFFFD") ? new TextDecoder("latin1").decode(b) : u;
  };

  async function importarUniao(tenantId: string) {
    const lida = await lerImoveisUniao(async (url) => texto(await baixar(url)), localidades());
    if (!lida.dados.length && lida.erros.length) throw new Error(lida.erros[0]);
    return aplicarImportacao(tenantId, "uniao", lida.dados, {
      completa: !lida.erros.length,
      erros: lida.erros,
      dataGeracaoFonte: null,
    });
  }

  /** Roda todas as fontes automáticas; a falha de uma não impede as outras. */
  async function atualizarTodas(tenantId: string) {
    const fontes = [
      { fonte: "caixa" as const, rodar: () => importarCaixa(tenantId) },
      { fonte: "uniao" as const, rodar: () => importarUniao(tenantId) },
    ];
    const resultados = [];
    for (const f of fontes) {
      try {
        const r = await f.rodar();
        resultados.push({
          fonte: f.fonte,
          ok: true as const,
          importacao: r.importacao,
          alertas: r.alertas,
          erro: null,
        });
      } catch (e) {
        resultados.push({
          fonte: f.fonte,
          ok: false as const,
          importacao: null,
          alertas: [],
          erro: (e as Error).message,
        });
      }
    }
    return { resultados };
  }

  /** Juros do BCB mudam uma vez por mês: guardamos por 12 horas. */
  let jurosCache: { em: number; valor: JurosImobiliario | null } | null = null;
  async function juros(): Promise<JurosImobiliario | null> {
    if (jurosCache && agora().getTime() - jurosCache.em < 12 * 3_600_000) return jurosCache.valor;
    const bruto = texto(await baixar(URL_JUROS_BCB()));
    const recente = lerJurosBcb(bruto);
    const valor = recente ? (lerJurosBcb(texto(await baixar(URL_JUROS_BCB(recente.anoMes)))) ?? recente) : null;
    jurosCache = { em: agora().getTime(), valor };
    return valor;
  }

  /** Detalhe da Caixa por código, guardado por 6 horas (a página muda pouco e é lenta). */
  const detalhes = new Map<string, { em: number; valor: DetalheCaixa }>();
  async function detalheCaixa(codigo: string): Promise<DetalheCaixa> {
    const c = detalhes.get(codigo);
    if (c && agora().getTime() - c.em < 6 * 3_600_000) return c.valor;
    const valor = lerDetalheCaixa(texto(await baixar(URL_DETALHE_CAIXA(codigo))));
    if (detalhes.size > 2000) detalhes.clear();
    detalhes.set(codigo, { em: agora().getTime(), valor });
    return valor;
  }

  /** Novidades de cada busca salva desde a última vez que a equipe olhou. */
  async function alertas(tenantId: string) {
    const [{ analisadas }, buscas] = await Promise.all([carregar(tenantId), repo.listarBuscas(tenantId)]);
    const t = agora();
    return buscas.map((b) => {
      const desde = b.ultimaVerificacao ?? b.criadoEm;
      const filtros = filtrosOportunidade.parse(b.filtros);
      const novas = analisadas
        .filter((o) => atende(o, filtros, t))
        .filter(
          (o) => o.primeiraVezEm > desde || (o.baixouPreco && (o.historicoPreco.at(-1)?.em ?? o.primeiraVezEm) > desde),
        )
        .sort((a, c) => c.pontuacao - a.pontuacao);
      return { busca: b, novidades: novas.length, exemplos: novas.slice(0, 5).map(resumo) };
    });
  }

  const resumo = (o: OportunidadeAnalisada) => ({
    id: o.id,
    codigoFonte: o.codigoFonte,
    fonte: o.fonte,
    cidade: o.cidade,
    uf: o.uf,
    bairro: o.bairro,
    tipo: o.tipo,
    nomeTipo: o.nomeTipo,
    modalidade: o.modalidade,
    nomeModalidade: o.nomeModalidade,
    preco: o.preco,
    avaliacao: o.avaliacao,
    descontoPct: o.descontoPct,
    pontuacao: o.pontuacao,
    precoM2: o.precoM2,
    areaPrivativa: o.areaPrivativa,
    areaTerreno: o.areaTerreno,
    quartos: o.quartos,
    vagas: o.vagas,
    aceitaFinanciamento: o.aceitaFinanciamento,
    aceitaFgts: o.aceitaFgts,
    baixouPreco: o.baixouPreco,
    precoAnterior: o.precoAnterior,
    primeiraVezEm: o.primeiraVezEm,
    custoTotal: o.custos.total,
    margemPct: o.custos.margemPct,
    riscosAltos: o.riscos.filter((r) => r.nivel === "alto").length,
    link: o.link,
  });

  function compativeis(o: OportunidadeAnalisada, encomendas: EncomendaResumo[]) {
    return encomendas.filter(
      (e) =>
        (!e.cidades?.length || e.cidades.some((c) => normalizarNome(c) === normalizarNome(o.cidade))) &&
        (!e.tipos?.length ||
          e.tipos.some(
            (t) =>
              t === o.tipo ||
              (o.tipo === "casa" && t.startsWith("casa")) ||
              (o.tipo === "rural" && ["chacara", "sitio", "fazenda"].includes(t)),
          )) &&
        (e.precoMax === undefined || o.custos.total <= e.precoMax * 1.05) &&
        (e.quartosMin === undefined || (o.quartos ?? 0) >= e.quartosMin),
    );
  }

  const ler = procedimentoComPermissao("leiloes.ler");
  const escrever = procedimentoComPermissao("leiloes.gravar");

  const admin = router({
    /** Visão geral: totais, regiões, destaques do dia e alertas das buscas salvas. */
    painel: ler.query(async ({ ctx }) => {
      const { analisadas } = await carregar(ctx.tenantId);
      const t = agora();
      const ativas = analisadas.filter((o) => o.ativo);
      const r = buscar(ativas, { porPagina: 12, ordem: "pontuacao" }, t);
      const [importacoes, al, acompanhamentos] = await Promise.all([
        repo.listarImportacoes(ctx.tenantId, 5),
        alertas(ctx.tenantId),
        repo.listarAcompanhamentos(ctx.tenantId),
      ]);
      return {
        totalAtivas: ativas.length,
        resumo: r.resumo,
        porRegiao: agrupar(ativas, "regiao"),
        porUf: agrupar(ativas, "uf"),
        destaques: r.itens.map(resumo),
        importacoes,
        alertas: al.map((a) => ({ id: a.busca.id, nome: a.busca.nome, novidades: a.novidades, exemplos: a.exemplos })),
        acompanhando: acompanhamentos.filter((a) => a.situacao !== "descartado").length,
        fontes: [
          {
            fonte: "caixa",
            nome: "Caixa — lista oficial diária de imóveis à venda",
            url: "https://venda-imoveis.caixa.gov.br/sistema/download-lista.asp",
            automatica: true,
          },
          {
            fonte: "uniao",
            nome: "União (SPU) — imóveis à venda, leilão e concorrência no portal vendasgov",
            url: "https://imoveis.vendasgov.serpro.gov.br/venda",
            automatica: true,
          },
          {
            fonte: "bcb",
            nome: "Banco Central — juros do financiamento imobiliário por banco (API Olinda)",
            url: "https://olinda.bcb.gov.br/olinda/servico/taxaJuros/versao/v2/aplicacao",
            automatica: true,
          },
          {
            fonte: "ibge",
            nome: "IBGE — municípios e divisões regionais (API de Localidades)",
            url: "https://servicodados.ibge.gov.br/api/docs/localidades",
            automatica: true,
          },
          {
            fonte: "planilha",
            nome: "Leiloeiros, judiciais e outros bancos — por planilha ou cadastro",
            url: null,
            automatica: false,
          },
        ],
      };
    }),

    buscar: ler.input(entradaBusca).query(async ({ ctx, input }) => {
      const { parametros, ...filtros } = input;
      const { todas, analisadas, mercado } = await carregar(ctx.tenantId);
      const base =
        parametros && Object.keys(parametros).length ? todas.map((o) => analisar(o, parametros, mercado)) : analisadas;
      const r = buscar(base, filtros, agora());
      return { ...r, itens: r.itens.map(resumo) };
    }),

    detalhe: ler
      .input(z.object({ id: z.string().uuid(), parametros: parametrosCusto.partial().optional() }))
      .query(async ({ ctx, input }) => {
        const { todas, analisadas, porId, mercado } = await carregar(ctx.tenantId);
        const base = porId.get(input.id);
        if (!base) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
        const acomp =
          (await repo.listarAcompanhamentos(ctx.tenantId)).find((a) => a.oportunidadeId === input.id) ?? null;
        const parametros = input.parametros ?? acomp?.parametros;
        const o = parametros ? analisar(todas.find((x) => x.id === input.id)!, parametros, mercado) : base;
        const mesmaCidade = analisadas.filter(
          (x) => x.ativo && x.uf === o.uf && x.cidade === o.cidade && x.tipo === o.tipo,
        );
        const m2 = mesmaCidade
          .map((x) => x.precoM2)
          .filter((x): x is number => x !== null)
          .sort((a, b) => a - b);
        const encomendas = (await opcoes.encomendas?.(ctx.tenantId)) ?? [];
        const comparavel = m2.length >= 5;
        return {
          oportunidade: { ...o, resumo: resumo(o) },
          acompanhamento: acomp,
          checklist: CHECKLIST,
          comparativo: {
            mesmaCidadeETipo: mesmaCidade.length,
            medianaM2: comparavel ? m2[Math.floor(m2.length / 2)]! : null,
            posicaoM2:
              o.precoM2 !== null && comparavel
                ? Math.round((m2.filter((x) => x < o.precoM2!).length / (m2.length - 1)) * 100)
                : null,
          },
          similares: mesmaCidade
            .filter((x) => x.id !== o.id)
            .sort((a, b) => b.pontuacao - a.pontuacao)
            .slice(0, 6)
            .map(resumo),
          encomendasCompativeis: compativeis(o, encomendas).map((e) => ({ id: e.id, rotulo: e.rotulo })),
        };
      }),

    /** Lista de UFs, mesorregiões, regiões intermediárias e cidades com a contagem de oportunidades ativas. */
    localidades: ler
      .input(z.object({ uf: z.string().length(2).optional() }).default({}))
      .query(async ({ ctx, input }) => {
        const { analisadas } = await carregar(ctx.tenantId);
        const ativas = analisadas.filter((o) => o.ativo);
        const contagem = (chave: (o: OportunidadeAnalisada) => string | null) => {
          const m = new Map<string, number>();
          for (const o of ativas) {
            const k = chave(o);
            if (k) m.set(k, (m.get(k) ?? 0) + 1);
          }
          return m;
        };
        const porUf = contagem((o) => o.uf);
        const loc = localidades();
        const uf = input.uf?.toUpperCase();
        const naUf = uf ? ativas.filter((o) => o.uf === uf) : [];
        const mapa = (lista: (string | null)[]) => {
          const m = new Map<string, number>();
          for (const x of lista) if (x) m.set(x, (m.get(x) ?? 0) + 1);
          return [...m.entries()]
            .map(([nome, total]) => ({ nome, total }))
            .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
        };
        const cidadesComOferta = contagem((o) => (o.uf === uf ? normalizarNome(o.cidade) : null));
        return {
          regioes: ["Norte", "Nordeste", "Centro-Oeste", "Sudeste", "Sul"].map((r) => ({
            nome: r,
            total: ativas.filter((o) => o.regiao === r).length,
          })),
          ufs: loc.ufs.map((u) => ({ ...u, total: porUf.get(u.uf) ?? 0 })),
          mesorregioes: uf ? mapa(naUf.map((o) => o.mesorregiao)) : [],
          regioesIntermediarias: uf ? mapa(naUf.map((o) => o.regiaoIntermediaria)) : [],
          cidades: uf
            ? loc.municipios(uf).map((m) => ({
                nome: m.cidade,
                mesorregiao: m.mesorregiao,
                total: cidadesComOferta.get(normalizarNome(m.cidade)) ?? 0,
              }))
            : [],
        };
      }),

    /** Mapa regional: agrega por região, UF, região intermediária, mesorregião ou cidade. */
    regional: ler
      .input(z.object({ nivel: z.enum(NIVEIS), filtros: filtrosOportunidade.optional() }))
      .query(async ({ ctx, input }) => {
        const { analisadas } = await carregar(ctx.tenantId);
        const t = agora();
        const f = filtrosOportunidade.parse(input.filtros ?? {});
        const primeira = dataPrimeiraCarga(analisadas);
        const sel = analisadas.filter((o) => atende(o, f, t, primeira));
        return {
          nivel: input.nivel as NivelRegional,
          grupos: agrupar(sel, input.nivel).slice(0, 200),
          total: sel.length,
        };
      }),

    /** CSV (";", UTF-8 com BOM) do resultado de uma busca, para planilha. */
    exportar: ler.input(entradaBusca).mutation(async ({ ctx, input }) => {
      const { parametros, ...filtros } = input;
      const { todas, analisadas, mercado } = await carregar(ctx.tenantId);
      const base =
        parametros && Object.keys(parametros).length ? todas.map((o) => analisar(o, parametros, mercado)) : analisadas;
      const t = agora();
      const f = filtrosOportunidade.parse(filtros);
      const primeira = dataPrimeiraCarga(base);
      const sel = base
        .filter((o) => atende(o, f, t, primeira))
        .sort((a, b) => b.pontuacao - a.pontuacao)
        .slice(0, 5000);
      const cab = [
        "Código",
        "Fonte",
        "UF",
        "Cidade",
        "Bairro",
        "Endereço",
        "Tipo",
        "Modalidade",
        "Preço",
        "Avaliação",
        "Desconto %",
        "Custo total",
        "Margem %",
        "Nota",
        "Área",
        "Quartos",
        "Financiamento",
        "Link",
      ];
      const esc = (v: unknown) => {
        const s = v === null || v === undefined ? "" : typeof v === "number" ? String(v).replace(".", ",") : String(v);
        return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      const linhas = sel.map((o) =>
        [
          o.codigoFonte,
          o.fonte,
          o.uf,
          o.cidade,
          o.bairro,
          o.endereco,
          NOME_TIPO[o.tipo],
          NOME_MODALIDADE[o.modalidade],
          o.preco,
          o.avaliacao,
          o.descontoPct,
          o.custos.total,
          o.custos.margemPct,
          o.pontuacao,
          o.areaPrivativa ?? o.areaTerreno,
          o.quartos,
          o.aceitaFinanciamento === null ? "" : o.aceitaFinanciamento ? "Sim" : "Não",
          o.link,
        ]
          .map(esc)
          .join(";"),
      );
      return {
        nome: `oportunidades-${t.toISOString().slice(0, 10)}.csv`,
        total: sel.length,
        conteudo: `﻿${[cab.join(";"), ...linhas].join("\n")}\n`,
      };
    }),

    importacoes: ler.query(({ ctx }) => repo.listarImportacoes(ctx.tenantId, 30)),

    /** Baixa agora a lista oficial da Caixa (do Brasil todo ou de uma UF) e concilia. */
    importarCaixa: escrever
      .input(z.object({ uf: z.string().length(2).optional() }).default({}))
      .mutation(async ({ ctx, input }) => {
        try {
          return await importarCaixa(ctx.tenantId, input.uf);
        } catch (e) {
          throw new TRPCError({
            code: "BAD_GATEWAY",
            message: `Não foi possível baixar a lista da Caixa agora: ${(e as Error).message}. Dá para baixar o arquivo no site da Caixa e enviar por aqui.`,
          });
        }
      }),

    /** Baixa agora os imóveis da União (SPU) e concilia. */
    importarUniao: escrever.mutation(async ({ ctx }) => {
      try {
        return await importarUniao(ctx.tenantId);
      } catch (e) {
        throw new TRPCError({
          code: "BAD_GATEWAY",
          message: `Não foi possível consultar o portal de imóveis da União agora: ${(e as Error).message}.`,
        });
      }
    }),

    /** Atualiza todas as fontes automáticas (Caixa e União) de uma vez. */
    atualizarTodas: escrever.mutation(({ ctx }) => atualizarTodas(ctx.tenantId)),

    /** Juros atuais do financiamento imobiliário (BCB), para estimar a parcela de quem compra financiado. */
    juros: ler.query(async () => {
      try {
        return { juros: await juros(), erro: null };
      } catch (e) {
        return { juros: null, erro: `Banco Central indisponível agora: ${(e as Error).message}` };
      }
    }),

    /** Detalhe oficial de um imóvel da Caixa: matrícula, comarca, datas do leilão, regras de despesas. */
    detalheFonte: ler.input(z.object({ id: z.string().uuid() })).query(async ({ ctx, input }) => {
      const { todas } = await carregar(ctx.tenantId);
      const o = todas.find((x) => x.id === input.id);
      if (!o) throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
      if (o.fonte !== "caixa") return { disponivel: false as const, detalhe: null, erro: null };
      try {
        return { disponivel: true as const, detalhe: await detalheCaixa(o.codigoFonte), erro: null };
      } catch (e) {
        return {
          disponivel: true as const,
          detalhe: null,
          erro: `A página da Caixa não respondeu agora (${(e as Error).message}). Abra o link oficial.`,
        };
      }
    }),

    /** Envio de arquivo: a lista da Caixa baixada à mão ou a planilha de um leiloeiro. */
    importarArquivo: escrever
      .input(
        z.object({
          formato: z.enum(["caixa", "planilha"]),
          fonte: fonteLeilao.default("manual"),
          conteudoBase64: z.string().min(10).max(40_000_000),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const bruto = new Uint8Array(Buffer.from(input.conteudoBase64, "base64"));
        if (input.formato === "caixa") {
          const lida = dadosDaListaCaixa(bruto, localidades());
          if (!lida.dados.length)
            throw new TRPCError({ code: "BAD_REQUEST", message: "Não reconheci o arquivo como a lista da Caixa." });
          const ufs = [...new Set(lida.dados.map((d) => d.uf))];
          return aplicarImportacao(ctx.tenantId, "caixa", lida.dados, {
            completa: true,
            erros: lida.erros,
            dataGeracaoFonte: lida.dataGeracao,
            ufs: ufs.length > 20 ? undefined : ufs,
          });
        }
        const texto = new TextDecoder(/�/.test(new TextDecoder("utf-8").decode(bruto)) ? "latin1" : "utf-8").decode(
          bruto,
        );
        const lida = dadosDaPlanilha(texto, input.fonte, localidades());
        if (!lida.dados.length)
          throw new TRPCError({ code: "BAD_REQUEST", message: lida.erros[0] ?? "A planilha não tem linhas válidas." });
        return aplicarImportacao(ctx.tenantId, input.fonte, lida.dados, {
          completa: false,
          erros: lida.erros,
          dataGeracaoFonte: null,
        });
      }),

    /** Cadastro manual (edital de leilão judicial, imóvel de outro banco, indicação). */
    cadastrar: escrever.input(entradaCadastro).mutation(async ({ ctx, input }) => {
      const loc = localidades().achar(input.uf, input.cidade);
      const { uf: _u, cidade: _c, codigoFonte, ...resto } = input;
      const dados: DadosFonte = {
        ...loc,
        ...resto,
        codigoFonte: codigoFonte ?? `M${agora().getTime().toString(36).toUpperCase()}`,
        descontoPct:
          input.avaliacao && input.avaliacao > input.preco
            ? Math.round((1 - input.preco / input.avaliacao) * 1000) / 10
            : 0,
      };
      const r = await aplicarImportacao(ctx.tenantId, input.fonte, [dados], {
        completa: false,
        erros: [],
        dataGeracaoFonte: null,
      });
      const { todas } = await carregar(ctx.tenantId);
      return {
        ...r,
        id: todas.find((o) => o.fonte === input.fonte && o.codigoFonte === dados.codigoFonte)?.id ?? null,
      };
    }),

    buscas: router({
      listar: ler.query(({ ctx }) => repo.listarBuscas(ctx.tenantId)),
      salvar: escrever
        .input(
          z.object({
            id: z.string().uuid().optional(),
            nome: z.string().trim().min(2).max(80),
            filtros: filtrosOportunidade.partial(),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const existentes = await repo.listarBuscas(ctx.tenantId);
          const atual = input.id ? existentes.find((b) => b.id === input.id) : undefined;
          const { pagina: _p, porPagina: _pp, ...filtros } = input.filtros;
          const b: BuscaSalva = {
            id: atual?.id ?? gerarId(),
            tenantId: ctx.tenantId,
            nome: input.nome,
            filtros: filtros as FiltrosOportunidade,
            criadoEm: atual?.criadoEm ?? agora(),
            criadoPor: atual?.criadoPor ?? ctx.usuarioId ?? "equipe",
            ultimaVerificacao: atual?.ultimaVerificacao ?? agora(),
          };
          return repo.salvarBusca(b);
        }),
      remover: escrever.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
        await repo.removerBusca(ctx.tenantId, input.id);
        return { ok: true };
      }),
      /** Marca as novidades como vistas. */
      visto: escrever.input(z.object({ id: z.string().uuid() })).mutation(async ({ ctx, input }) => {
        const b = (await repo.listarBuscas(ctx.tenantId)).find((x) => x.id === input.id);
        if (!b) throw new TRPCError({ code: "NOT_FOUND", message: "Busca não encontrada." });
        return repo.salvarBusca({ ...b, ultimaVerificacao: agora() });
      }),
      alertas: ler.query(async ({ ctx }) =>
        (await alertas(ctx.tenantId)).map((a) => ({
          id: a.busca.id,
          nome: a.busca.nome,
          filtros: a.busca.filtros,
          novidades: a.novidades,
          exemplos: a.exemplos,
        })),
      ),
    }),

    acompanhamentos: router({
      listar: ler.query(async ({ ctx }) => {
        const [{ porId }, lista] = await Promise.all([
          carregar(ctx.tenantId),
          repo.listarAcompanhamentos(ctx.tenantId),
        ]);
        return lista
          .sort((a, b) => b.atualizadoEm.getTime() - a.atualizadoEm.getTime())
          .map((a) => {
            const o = porId.get(a.oportunidadeId);
            return { ...a, oportunidade: o ? { ...resumo(o), ativo: o.ativo, saiuEm: o.saiuEm } : null };
          });
      }),
      salvar: escrever
        .input(
          z.object({
            oportunidadeId: z.string().uuid(),
            situacao: z.enum(["acompanhando", "em_analise", "oferecido", "proposta", "arrematado", "descartado"]),
            checklist: z.record(z.string(), z.boolean()).default({}),
            parametros: parametrosCusto.partial().default({}),
            nota: z.string().max(4000).default(""),
          }),
        )
        .mutation(async ({ ctx, input }) => {
          const { porId } = await carregar(ctx.tenantId);
          if (!porId.has(input.oportunidadeId))
            throw new TRPCError({ code: "NOT_FOUND", message: "Oportunidade não encontrada." });
          const atual = (await repo.listarAcompanhamentos(ctx.tenantId)).find(
            (a) => a.oportunidadeId === input.oportunidadeId,
          );
          const a: Acompanhamento = {
            id: atual?.id ?? gerarId(),
            tenantId: ctx.tenantId,
            ...input,
            atualizadoEm: agora(),
            atualizadoPor: ctx.usuarioId ?? "equipe",
          };
          return repo.salvarAcompanhamento(a);
        }),
    }),
  });

  const routerLeiloes = router({ admin });

  const modulo = definirModulo({
    nome: "leiloes",
    versao: "0.1.0",
    descricao:
      "Radar de leilões e vendas diretas: lista oficial da Caixa, planilhas de leiloeiros, custo total, risco e oportunidades por região.",
    dependeDe: [],
    permissoes: ["leiloes.ler", "leiloes.gravar"],
    eventosPublicados: Object.values(EVENTOS_LEILOES),
    router: routerLeiloes,
    ferramentas: [
      {
        nome: "leiloes_buscar_oportunidades",
        descricao:
          "Busca imóveis de leilão e venda direta de banco por cidade, UF, região, tipo, preço e desconto. Devolve nota, custo total estimado e link da fonte oficial.",
        entrada: filtrosOportunidade,
        permissao: "leiloes.ler",
        efeitoColateral: false,
        async executar(ctx, e) {
          const { analisadas } = await carregar(ctx.tenantId);
          const r = buscar(analisadas, { ...(e as FiltrosOportunidade), porPagina: 10 }, agora());
          return { total: r.total, itens: r.itens.map(resumo) };
        },
      },
    ],
    iniciar(deps) {
      publicarEvento = async (tipo, tenantId, dados) => {
        await deps.eventos.publicar(tipo, tenantId, dados);
      };
    },
  });

  /** Rotas fora do tRPC, chamadas pelo agendador com token (ver apps/api). */
  const http = {
    /** Radar diário: baixa a lista nacional da Caixa, concilia e calcula os alertas das buscas salvas. */
    async radarDiario(
      tenantId: string,
    ): Promise<{ importacao: Importacao; alertas: { busca: string; novidades: number }[] }> {
      return importarCaixa(tenantId);
    },
    /** Radar diário completo: todas as fontes automáticas, cada uma isolada da falha das outras. */
    radarTodasFontes: (tenantId: string) => atualizarTodas(tenantId),
  };

  return { modulo, router: routerLeiloes, http, repositorio: repo };
}
