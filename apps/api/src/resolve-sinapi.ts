/**
 * Referência SINAPI da Resolve gravada no banco (item 2 da auditoria v37).
 *
 * Antes, a vitrine e o orçamento liam um JSON estático (`catalogo-resolve-completo-7500.json`) com contagens
 * fixas na tela. Agora:
 * - a equipe carrega a tabela do mês (CSV oficial da Caixa ou do ETL aprovado), dizendo mês, UF, regime e fonte;
 * - cada carga fica gravada por empresa, com totais calculados do que foi lido (nada de "7.500" escrito à mão);
 * - a vitrine pública e o catálogo de serviços leem só a carga vigente; sem carga, a resposta é vazia e diz isso.
 *
 * O leitor do CSV é o mesmo da Construtora (`lerTabelaSinapi`, função pura exportada): a Resolve não lê as
 * tabelas da Construtora nem altera o módulo dela.
 */

import { listarPorVinculo, type RepositorioRegistros } from "@plataforma/db";
import { lerTabelaSinapi } from "@plataforma/mod-construtora";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao } from "./ia-onda33.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

export const PERMISSOES_RESOLVE_EQUIPE = [
  "portal.gerenciar",
  "acesso.gerenciar",
  "resolve.operacao",
  "keyuser.resolve.apenas",
] as const;

const TIPO = {
  carga: "resolve_sinapi_carga",
  item: "resolve_sinapi_item",
  vigente: "resolve_sinapi_vigente",
};

export interface CargaSinapiResolve {
  mes: string;
  uf: string;
  desoneracao: "desonerado" | "nao_desonerado";
  fonte: string;
  total: number;
  insumos: number;
  composicoes: number;
  carregadaEm: string;
  carregadaPor: string;
}

export interface ItemSinapiResolve {
  codigo: string;
  tipo: "insumo" | "composicao";
  descricao: string;
  unidade: string;
  precoCentavos: number;
  mes: string;
}

const mes = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês no formato AAAA-MM.");

const cargaEntrada = z.object({
  mes,
  uf: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/)
    .default("MT"),
  desoneracao: z.enum(["desonerado", "nao_desonerado"]).default("nao_desonerado"),
  fonte: z.string().trim().min(3, "Diga de onde veio a tabela (ex.: Caixa, relatório SINAPI MT do mês).").max(200),
  tipoPadrao: z.enum(["insumo", "composicao"]).default("composicao"),
  /** CSV inteiro ou um lote dele (o cabeçalho vai em cada lote). */
  csv: z.string().min(10).max(12_000_000),
  /** Marca esta carga como a referência vigente da vitrine e do orçamento. */
  vigente: z.boolean().default(true),
});

export class ServicoSinapiResolve {
  private repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }

  async carregar(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = cargaEntrada.parse(corpo);
    const leitura = lerTabelaSinapi(d.csv, {
      uf: d.uf,
      mes: d.mes,
      desoneracao: d.desoneracao,
      tipoPadrao: d.tipoPadrao,
    });
    if (leitura.itens.length === 0)
      throw new ErroHttp(400, "Nenhum item válido no arquivo.", { diagnosticos: leitura.diagnosticos });
    const em = this.agora().toISOString();
    const carga = await this.repo.transacao(tenant, async (tx) => {
      for (const i of leitura.itens) {
        const item: ItemSinapiResolve = {
          codigo: i.codigo,
          tipo: i.tipo,
          descricao: i.descricao,
          unidade: i.unidade,
          precoCentavos: i.precoCentavos,
          mes: d.mes,
        };
        await tx.salvar(TIPO.item, `${empresa}:${d.mes}:${i.codigo}`, empresa, item);
      }
      const todos = (await tx.listar<ItemSinapiResolve>(TIPO.item, empresa)).filter((i) => i.mes === d.mes);
      const c: CargaSinapiResolve = {
        mes: d.mes,
        uf: d.uf,
        desoneracao: d.desoneracao,
        fonte: d.fonte,
        total: todos.length,
        insumos: todos.filter((i) => i.tipo === "insumo").length,
        composicoes: todos.filter((i) => i.tipo === "composicao").length,
        carregadaEm: em,
        carregadaPor: autor,
      };
      await tx.salvar(TIPO.carga, `${empresa}:${d.mes}`, empresa, c);
      if (d.vigente) await tx.salvar(TIPO.vigente, empresa, empresa, { mes: d.mes });
      return c;
    });
    return {
      carga,
      lidos: leitura.itens.length,
      ignoradas: leitura.ignoradas,
      diagnosticos: leitura.diagnosticos,
    };
  }

  async cargas(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const lista = await tx.listar<CargaSinapiResolve>(TIPO.carga, empresa);
      const vigente = (await tx.obter<{ mes: string }>(TIPO.vigente, empresa, empresa))?.mes ?? null;
      return { vigente, cargas: lista.sort((a, b) => b.mes.localeCompare(a.mes)) };
    });
  }

  /** Carga vigente da empresa; null quando a equipe ainda não carregou nenhuma tabela. */
  async vigente(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const v = await tx.obter<{ mes: string }>(TIPO.vigente, empresa, empresa);
      return v ? await tx.obter<CargaSinapiResolve>(TIPO.carga, `${empresa}:${v.mes}`, empresa) : null;
    });
  }

  /** Item da carga vigente (ou do mês pedido): usado para ligar um serviço do catálogo à referência. */
  async item(tenant: string, empresa: string, codigo: string, mesRef?: string) {
    const c = mesRef ? { mes: mesRef } : await this.vigente(tenant, empresa);
    if (!c) return null;
    return this.repo.transacao(tenant, (tx) =>
      tx.obter<ItemSinapiResolve>(TIPO.item, `${empresa}:${c.mes}:${codigo.trim()}`, empresa),
    );
  }

  async buscar(
    tenant: string,
    empresa: string,
    filtro: { busca?: string; tipo?: "insumo" | "composicao"; pagina?: number; porPagina?: number },
  ) {
    const carga = await this.vigente(tenant, empresa);
    if (!carga) return { carga: null, total: 0, pagina: 1, itens: [] as ItemSinapiResolve[] };
    const termo = semAcento(filtro.busca ?? "");
    // Código SINAPI: leitura direta pela chave, sem varrer a tabela.
    if (/^\d{3,10}$/.test(termo)) {
      const achado = await this.item(tenant, empresa, termo, carga.mes);
      const itens = achado && (!filtro.tipo || achado.tipo === filtro.tipo) ? [achado] : [];
      return { carga, total: itens.length, pagina: 1, itens };
    }
    // Mês vigente (e tipo) filtrados no banco: os meses antigos da empresa não são carregados.
    const doMes = await this.repo.transacao(tenant, (tx) =>
      listarPorVinculo<ItemSinapiResolve>(tx, TIPO.item, empresa, {
        vinculo: { campo: "mes", valor: carga.mes },
        campoOrdem: "codigo",
        ...(filtro.tipo ? { iguais: { tipo: filtro.tipo } } : {}),
      }),
    );
    const todos = termo ? doMes.filter((i) => semAcento(i.descricao).includes(termo)) : doMes;
    const porPagina = Math.min(Math.max(filtro.porPagina ?? 50, 1), 10_000);
    const pagina = Math.max(filtro.pagina ?? 1, 1);
    return {
      carga,
      total: todos.length,
      pagina,
      itens: todos
        .sort((a, b) => a.descricao.localeCompare(b.descricao))
        .slice((pagina - 1) * porPagina, pagina * porPagina),
    };
  }
}

const semAcento = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

const filtroBusca = z.object({
  site: z.string().min(2).max(60).optional(),
  busca: z.string().max(120).optional(),
  tipo: z.enum(["insumo", "composicao"]).optional(),
  pagina: z.coerce.number().int().min(1).max(10_000).optional(),
  porPagina: z.coerce.number().int().min(1).max(10_000).optional(),
});

export function registrarSinapiResolve(app: FastifyInstance, deps: DepsProtecao & { servico: ServicoSinapiResolve }) {
  const rota = criarProtecao(deps);
  const P = "/api/resolve/equipe/sinapi";
  app.get(
    `${P}/cargas`,
    rota(PERMISSOES_RESOLVE_EQUIPE, async (e) => ({
      ok: true,
      ...(await deps.servico.cargas(e.tenantId, e.empresaId)),
    })),
  );
  app.put(
    `${P}/carga`,
    rota(PERMISSOES_RESOLVE_EQUIPE, async (e, req) => ({
      ok: true,
      ...(await deps.servico.carregar(e.tenantId, e.empresaId, e.usuarioId, req.body)),
    })),
  );
  app.get(
    `${P}/itens`,
    rota(PERMISSOES_RESOLVE_EQUIPE, async (e, req) => ({
      ok: true,
      ...(await deps.servico.buscar(e.tenantId, e.empresaId, filtroBusca.parse(req.query ?? {}))),
    })),
  );

  // Vitrine pública: só a referência (código, descrição, unidade e preço do mês), com mês e fonte.
  app.get("/api/publico/resolve/sinapi", async (req, reply) => {
    const q = filtroBusca.safeParse(req.query ?? {});
    if (!q.success) return reply.code(400).send({ ok: false, erro: "Filtro inválido." });
    const site = q.data.site ? await deps.site(q.data.site) : null;
    if (!site) return reply.code(404).send({ ok: false, erro: "Loja não encontrada." });
    const r = await deps.servico.buscar(site.tenantId, site.empresaId, q.data);
    return {
      ok: true,
      referencia: r.carga
        ? {
            mes: r.carga.mes,
            uf: r.carga.uf,
            desoneracao: r.carga.desoneracao,
            fonte: r.carga.fonte,
            total: r.carga.total,
            insumos: r.carga.insumos,
            composicoes: r.carga.composicoes,
            carregadaEm: r.carga.carregadaEm,
          }
        : null,
      aviso: r.carga ? null : "Tabela SINAPI ainda não carregada pela equipe.",
      total: r.total,
      pagina: r.pagina,
      itens: r.itens,
    };
  });
}
