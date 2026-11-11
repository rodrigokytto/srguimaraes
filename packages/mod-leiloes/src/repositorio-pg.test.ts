import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checklistPadrao, normalizarChecklist } from "./analise-humana.ts";
import { conciliar, dadosDaListaCaixa } from "./importador.ts";
import { Localidades } from "./localidades.ts";
import { RepositorioPostgresLeiloes } from "./repositorio-pg.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";

/** Postgres embutido (PGlite) com a migration real do módulo. */
describe("repositório Postgres de leilões", () => {
  let pg: PGlite;
  let repo: RepositorioPostgresLeiloes;
  const agora = new Date("2026-10-21T09:00:00Z");
  let n = 0;
  const gerarId = () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`;

  beforeAll(async () => {
    pg = new PGlite();
    // Todas as migrations, na ordem em que o servidor aplica.
    for (const m of [
      "0001_leiloes.sql",
      "0002_fonte_uniao.sql",
      "0003_fontes_parceiros.sql",
      "0004_analise_unificada.sql",
    ])
      await pg.exec(readFileSync(new URL(`../migrations/${m}`, import.meta.url), "utf8"));
    repo = new RepositorioPostgresLeiloes(drizzle(pg) as unknown as Banco);
  }, 30000);

  afterAll(async () => {
    await pg?.close();
  }, 30000);

  it("grava e relê oportunidades com datas e histórico", async () => {
    const { dados } = dadosDaListaCaixa(
      readFileSync(new URL("../dados/amostra-caixa-MT.csv", import.meta.url)),
      Localidades.doArquivo(),
    );
    const r = conciliar([], dados, { tenantId: TENANT, fonte: "caixa", agora, gerarId, completa: true });
    await repo.salvarOportunidades(TENANT, r.alteradas);
    await repo.salvarImportacao(r.importacao);
    const lidas = await repo.listarOportunidades(TENANT);
    expect(lidas).toHaveLength(dados.length);
    const o = lidas.find((x) => x.codigoFonte === dados[0]!.codigoFonte)!;
    expect(o.primeiraVezEm).toEqual(agora);
    expect(o.historicoPreco[0]?.em).toEqual(agora);

    const r2 = conciliar(lidas, dados.slice(1), {
      tenantId: TENANT,
      fonte: "caixa",
      agora: new Date("2026-10-22T09:00:00Z"),
      gerarId,
      completa: true,
    });
    await repo.salvarOportunidades(TENANT, r2.alteradas);
    expect((await repo.listarOportunidades(TENANT)).filter((x) => !x.ativo)).toHaveLength(1);
    expect((await repo.listarImportacoes(TENANT))[0]?.novos).toBe(dados.length);
  }, 30000);

  it("buscas salvas e acompanhamento", async () => {
    const [o] = await repo.listarOportunidades(TENANT);
    await repo.salvarBusca({
      id: gerarId(),
      tenantId: TENANT,
      nome: "Casas MT",
      filtros: { ufs: ["MT"], tipos: ["casa"] },
      criadoEm: agora,
      criadoPor: "u1",
      ultimaVerificacao: agora,
      escopo: "pessoal",
    });
    expect((await repo.listarBuscas(TENANT))[0]).toMatchObject({
      filtros: { ufs: ["MT"], tipos: ["casa"] },
      escopo: "pessoal",
    });
    const a = {
      id: gerarId(),
      tenantId: TENANT,
      oportunidadeId: o!.id,
      situacao: "acompanhando" as const,
      checklist: checklistPadrao(),
      parametros: {},
      nota: "",
      responsavel: null,
      anotacoes: [],
      motivoDescarte: null,
      atualizadoEm: agora,
      atualizadoPor: "u1",
    };
    await repo.salvarAcompanhamento(a);
    await repo.salvarAcompanhamento({
      ...a,
      id: gerarId(),
      situacao: "proposta",
      responsavel: "Ana",
      anotacoes: [{ em: agora.toISOString(), autor: "u1", texto: "Proposta enviada" }],
    });
    const lista = await repo.listarAcompanhamentos(TENANT);
    expect(lista).toHaveLength(1);
    expect(lista[0]).toMatchObject({
      situacao: "proposta",
      responsavel: "Ana",
      anotacoes: [{ texto: "Proposta enviada" }],
    });
    expect(lista[0]!.checklist.find((c) => c.chave === "matricula")?.situacao).toBe("pendente");

    await repo.registrarAuditoria({
      id: gerarId(),
      tenantId: TENANT,
      oportunidadeId: o!.id,
      em: agora,
      ator: "u1",
      acao: "situacao",
      detalhe: "teste",
    });
    expect(await repo.listarAuditoria(TENANT, o!.id)).toMatchObject([{ acao: "situacao", detalhe: "teste" }]);
    // O formato antigo do checklist (chave → marcado) continua legível.
    expect(normalizarChecklist({ matricula: true }).find((c) => c.chave === "matricula")?.situacao).toBe("ok");
  }, 30000);

  it("guarda detalhes da fonte com datas e os feeds de parceiros", async () => {
    const [o] = await repo.listarOportunidades(TENANT);
    const detalhes = {
      consultadoEm: agora,
      matriculas: ["123"],
      comarca: "CUIABA-MT",
      oficio: "05",
      inscricaoImobiliaria: null,
      aceitaFgts: true,
      financiamento: "Permite financiamento - somente SBPE.",
      despesasCondominio: null,
      despesasTributos: null,
      edital: "0001/2026",
      editalPublicadoEm: "01/10/2026",
      leiloeiro: null,
      primeiroLeilao: new Date("2026-11-30T13:00:00Z"),
      segundoLeilao: null,
      precoSegundoLeilao: 100000,
      linkMatricula: null,
      linkEdital: null,
      foto: null,
      latitude: null,
      longitude: null,
      observacoes: [],
    };
    await repo.salvarOportunidades(TENANT, [{ ...o!, detalhes }]);
    const relida = (await repo.listarOportunidades(TENANT)).find((x) => x.id === o!.id)!;
    expect(relida.detalhes?.primeiroLeilao).toEqual(detalhes.primeiroLeilao);
    expect(relida.detalhes?.consultadoEm).toEqual(agora);

    const f = {
      id: gerarId(),
      tenantId: TENANT,
      nome: "Leiloeiro",
      origem: "judicial" as const,
      url: "https://x.exemplo/feed.csv",
      formato: "csv" as const,
      ativa: true,
      criadoEm: agora,
      ultimaColeta: null,
      ultimoResultado: null,
    };
    await repo.salvarFonteExterna(f);
    await repo.salvarFonteExterna({ ...f, ultimoResultado: "3 lidos" });
    expect(await repo.listarFontesExternas(TENANT)).toMatchObject([{ nome: "Leiloeiro", ultimoResultado: "3 lidos" }]);
    await repo.removerFonteExterna(TENANT, f.id);
    expect(await repo.listarFontesExternas(TENANT)).toEqual([]);
  }, 30000);
});
