import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type ArmazemPessoas, ArmazemPessoasMemoria, ArmazemPessoasPostgres } from "./armazem.ts";
import { ServicoCliente360 } from "./cliente360.ts";
import { carregarExemplo, EMPRESAS_EXEMPLO } from "./exemplo.ts";

const T = "00000000-0000-4000-8000-0000000000d1";
const AGORA = new Date("2026-11-16T12:00:00.000Z");
const { imobiliaria: IM, otica: OT } = EMPRESAS_EXEMPLO;

async function montar(armazem: ArmazemPessoas) {
  let relogio = AGORA.getTime();
  const servico = new ServicoCliente360({
    armazem,
    agora: () => {
      relogio += 1000;
      return new Date(relogio);
    },
  });
  await carregarExemplo(servico, T, AGORA);
  // Pessoas a mais para paginação, filtro de cidade e de qualidade.
  for (let i = 0; i < 23; i++)
    await servico.identificar(
      T,
      {
        ...(i % 2 ? IM : OT),
        sistema: "teste-lista",
        idExterno: `lista-${i}`,
        nome: `Pessoa Fictícia Lista ${String(i).padStart(2, "0")}`,
        endereco: { cidade: i % 3 ? "Tangará da Serra" : "Cuiabá", uf: "MT" },
      },
      "teste",
    );
  await servico.recalcular(T);
  return servico;
}

async function pglite() {
  const pg = new PGlite();
  // Todas as migrations do módulo, na ordem: o teste acompanha o banco de produção.
  for (const m of readdirSync(new URL("../migrations/", import.meta.url))
    .filter((f) => f.endsWith(".sql"))
    .sort())
    await pg.exec(readFileSync(new URL(`../migrations/${m}`, import.meta.url), "utf8"));
  await pg.exec(`
    CREATE ROLE app_lista;
    GRANT USAGE ON SCHEMA pessoas TO app_lista;
    GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pessoas TO app_lista;
    SET ROLE app_lista;
  `);
  return pg;
}

describe("Cliente 360: lista com filtros, painel e lotes (memória e Postgres iguais)", () => {
  let pg: PGlite;
  let memoria: ServicoCliente360;
  let postgres: ServicoCliente360;
  beforeAll(async () => {
    pg = await pglite();
    memoria = await montar(new ArmazemPessoasMemoria());
    postgres = await montar(new ArmazemPessoasPostgres(drizzle(pg) as unknown as Banco));
  }, 120_000);
  afterAll(async () => {
    await pg?.close();
  });

  const nomes = (r: { itens: { nome: string }[] }) => r.itens.map((i) => i.nome);

  it("pagina com total e mantém a ordem por nome nas duas implementações", async () => {
    for (const s of [memoria, postgres]) {
      const p0 = await s.pesquisar(T, { pagina: 0, limite: 10 });
      const p1 = await s.pesquisar(T, { pagina: 1, limite: 10 });
      expect(p0.itens).toHaveLength(10);
      expect(p0.total).toBeGreaterThan(20);
      expect(p1.total).toBe(p0.total);
      expect(nomes(p0)).toEqual([...nomes(p0)].sort((a, b) => a.localeCompare(b, "pt-BR")));
      expect(new Set([...nomes(p0), ...nomes(p1)]).size).toBe(20);
    }
    expect(nomes(await postgres.pesquisar(T, { pagina: 0, limite: 10 }))).toEqual(
      nomes(await memoria.pesquisar(T, { pagina: 0, limite: 10 })),
    );
  });

  it("filtra por nome, cidade sem acento, empresa, tipo e qualidade", async () => {
    for (const s of [memoria, postgres]) {
      const porNome = await s.pesquisar(T, { termo: "lista 0", pagina: 0, limite: 50 });
      expect(porNome.total).toBe(10);
      const cuiaba = await s.pesquisar(T, { termo: "Fictícia Lista", cidade: "cuiaba", pagina: 0, limite: 50 });
      expect(cuiaba.total).toBe(8);
      expect(cuiaba.itens.every((i) => i.cidade?.startsWith("Cuiabá"))).toBe(true);
      const otica = await s.pesquisar(T, { termo: "Lista", empresas: ["otica"], pagina: 0, limite: 50 });
      expect(otica.total).toBe(12);
      expect(otica.itens.every((i) => i.empresas.includes("otica"))).toBe(true);
      const pj = await s.pesquisar(T, { tipo: "PJ", pagina: 0, limite: 50 });
      expect(pj.itens.every((i) => i.tipo === "PJ")).toBe(true);
      const boas = await s.pesquisar(T, { qualidadeMin: 60, ordem: "qualidade", desc: true, pagina: 0, limite: 50 });
      expect(boas.itens.every((i) => i.qualidade >= 60)).toBe(true);
      expect(boas.itens.map((i) => i.qualidade)).toEqual([...boas.itens.map((i) => i.qualidade)].sort((a, b) => b - a));
    }
  });

  it("filtra pelo score gravado e pelo segmento", async () => {
    for (const s of [memoria, postgres]) {
      const quentes = await s.pesquisar(T, { score: { tipo: "compra_locacao", minimo: 1 }, pagina: 0, limite: 50 });
      const painel = await s.painel(T);
      expect(quentes.total).toBeGreaterThan(0);
      expect(quentes.total).toBeGreaterThanOrEqual(painel.oportunidades.compraLocacao.length);
      const seg = await s.salvarSegmento(
        T,
        { nome: "Lista em Cuiabá", regra: { "==": [{ var: "cidade" }, "Cuiabá/MT"] } },
        "teste",
      );
      const r = await s.pesquisar(T, { termo: "Lista", segmentoId: seg.id, pagina: 0, limite: 5 });
      expect(r.total).toBe(8);
      expect(r.itens).toHaveLength(5);
      expect(r.itens.every((i) => i.cidade === "Cuiabá/MT")).toBe(true);
    }
  });

  it("CPF no termo faz a busca exata de sempre", async () => {
    for (const s of [memoria, postgres]) {
      const qualquer = (await s.pesquisar(T, { tipo: "PF", pagina: 0, limite: 100 })).itens;
      const perfil = await s.perfil(T, qualquer[0]!.id, { completo: true, autor: "t" });
      const doc = perfil.cadastros.find((c) => c.documento)?.documento;
      if (!doc) continue;
      const r = await s.pesquisar(T, { termo: doc, pagina: 0, limite: 10 });
      expect(r.itens.map((i) => i.id)).toContain(perfil.pessoa.id);
    }
  });

  it("painel conta no banco o mesmo que na memória e traz oportunidades sem contato", async () => {
    const a = await memoria.painel(T);
    const b = await postgres.painel(T);
    for (const campo of ["pessoas", "cadastros", "empresas", "qualidadeMedia", "novas", "qualidadeBaixa"] as const)
      expect(b[campo]).toBe(a[campo]);
    expect(b.porEmpresa).toEqual(a.porEmpresa);
    expect(b.faixasRfm).toEqual(a.faixasRfm);
    expect(b.conflitosPendentes).toBe(a.conflitosPendentes);
    expect(b.oportunidades.compraLocacao.map((o) => o.valor)).toEqual(
      a.oportunidades.compraLocacao.map((o) => o.valor),
    );
    expect(a.pessoas).toBeGreaterThan(20);
    expect(a.novas).toBe(a.pessoas);
    const chaves = Object.keys(a.oportunidades.compraLocacao[0] ?? {});
    expect(chaves.sort()).toEqual(["cidade", "faixa", "nome", "pessoaId", "valor"]);
    const resumo = await postgres.resumo(T);
    expect(resumo).toMatchObject({ pessoas: b.pessoas, cadastros: b.cadastros, empresas: b.empresas });
  });

  it("exportar registra o acesso de cada pessoa exportada", async () => {
    for (const s of [memoria, postgres]) {
      const r = await s.exportarLista(T, { termo: "Lista 2", cidade: "Cuiabá" }, "gestor-teste");
      expect(r.itens.length).toBeGreaterThan(0);
      const acessos = await s.acessos(T, r.itens[0]!.id);
      expect(acessos.some((x) => x.acao === "exportar_lista" && x.autor === "gestor-teste")).toBe(true);
    }
  });

  it("recálculo em lotes grava os mesmos scores que o cálculo individual", async () => {
    const pessoa = (await memoria.pesquisar(T, { score: { tipo: "rfm", minimo: 1 }, pagina: 0, limite: 1 })).itens[0];
    expect(pessoa).toBeDefined();
    const antes = await memoria.scoresGravados(T, pessoa!.id);
    await memoria.recalcular(T, pessoa!.id);
    const depois = await memoria.scoresGravados(T, pessoa!.id);
    const semData = (l: typeof antes) =>
      l
        .map(({ calculadoEm: _c, ...x }) => x)
        .sort((x, y) => `${x.tipo}${x.escopo}`.localeCompare(`${y.tipo}${y.escopo}`));
    expect(semData(depois)).toEqual(semData(antes));
  });

  it("ordem por nome ignora acento e caixa do mesmo jeito nas duas implementações", async () => {
    for (const s of [memoria, postgres]) {
      for (const [i, nome] of [
        "Zé Ordem Fictício",
        "ana Ordem Fictícia",
        "Álvaro Ordem Fictício",
        "Bruno Ordem Fictício",
      ].entries())
        await s.identificar(T, { ...IM, sistema: "teste-ordem", idExterno: `ordem-${i}`, nome }, "teste");
      const r = await s.pesquisar(T, { termo: "Ordem Fict", pagina: 0, limite: 10 });
      expect(nomes(r)).toEqual([
        "Álvaro Ordem Fictício",
        "ana Ordem Fictícia",
        "Bruno Ordem Fictício",
        "Zé Ordem Fictício",
      ]);
    }
  });

  it("recálculo geral não devolve score a quem foi anonimizado", async () => {
    for (const s of [memoria, postgres]) {
      const { pessoaId } = await s.identificar(
        T,
        { ...IM, sistema: "teste-anon", idExterno: "anon-1", nome: "Pessoa Fictícia Anonimizada" },
        "teste",
      );
      await s.recalcular(T, pessoaId);
      await s.anonimizar(T, pessoaId, "dpo-teste", "Pedido do titular");
      await s.recalcular(T);
      expect(await s.scoresGravados(T, pessoaId)).toEqual([]);
    }
  });
});
