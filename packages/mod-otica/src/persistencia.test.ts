import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ServicoOtica } from "./dominio.ts";
import { criarModuloOtica, ReceitasPostgres } from "./index.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const E = "00000000-0000-4000-8000-0000000000e1";
const agora = () => new Date("2026-10-21T15:00:00Z");
const olho = { esferico: 0.75, cilindrico: -0.25, eixo: 180, adicao: 1.5, dnp: 32, altura: 18 };

describe("persistência da ótica no schema otica (PGlite + RLS)", () => {
  let pg: PGlite;
  // A inicialização do PostgreSQL em WASM varia com os recursos do CI: só a preparação tem janela própria.
  beforeAll(async () => {
    pg = new PGlite();
    for (const arquivo of readdirSync(new URL("../migrations/", import.meta.url)).sort())
      await pg.exec(readFileSync(new URL(`../migrations/${arquivo}`, import.meta.url), "utf8"));
    // Papel sem privilégio: superusuário ignora RLS, então os testes rodam como a aplicação rodaria.
    await pg.exec(`
      CREATE ROLE app_otica;
      GRANT USAGE ON SCHEMA otica TO app_otica;
      GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA otica TO app_otica;
      SET ROLE app_otica;
    `);
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });
  const montar = () => {
    const banco = drizzle(pg) as unknown as Banco;
    return criarModuloOtica({
      repositorio: new RegistrosPostgres(banco, "otica"),
      receitas: new ReceitasPostgres(banco),
      resolverEmpresa: async () => ({ id: E, nome: "Óticas" }),
      agora,
    });
  };
  const chamador = (m: ReturnType<typeof montar>, tenantId: string, permissoes: string[]) =>
    m.router.createCaller({
      tenantId,
      usuarioId: "usuario-teste",
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });

  it("persiste venda com baixa única, receita com trilha e isola tenants pelo RLS", async () => {
    const m = montar();
    const op = chamador(m, A, ["otica.ler", "otica.vender", "otica.estoque", "otica.os"]);
    const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja Centro", cidade: "Cuiabá" });
    const lente = await op.produtos.salvar({
      codigo: "LEN-1",
      descricao: "Lente multifocal",
      marca: "Teste",
      tipo: "lente",
      precoVendaCentavos: 90000,
      custoCentavos: 40000,
    });
    await op.estoque.movimentar({
      lojaId: loja.id,
      produtoId: lente.id,
      tipo: "entrada",
      quantidade: 4,
      referencia: "NF 9",
    });
    const pessoaId = faker.string.uuid();
    const venda = {
      chave: "venda-pg-00001",
      lojaId: loja.id,
      pessoaId,
      itens: [{ produtoId: lente.id, quantidade: 2 }],
      formaPagamento: "pix" as const,
    };
    const v1 = await op.vendas.registrar(venda);
    const v2 = await op.vendas.registrar(venda);
    expect(v2.id).toBe(v1.id);
    await expect(
      op.vendas.registrar({ ...venda, chave: "venda-pg-00002", itens: [{ produtoId: lente.id, quantidade: 3 }] }),
    ).rejects.toThrow("Saldo insuficiente");

    const receita = await chamador(m, A, ["otica.receita.gravar"]).receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-09-15",
      profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
      olhoDireito: olho,
      olhoEsquerdo: olho,
    });
    const os = await op.os.abrir({
      chave: "os-pg-000001",
      vendaId: v1.id,
      laboratorio: "Lab",
      prazoPrometido: "2026-10-28",
      receitaId: receita.id,
      medidas: { aroHorizontalMm: 50, aroVerticalMm: 36, ponteMm: 19, diagonalMaiorMm: 54 },
    });
    expect(os.protocolo).toBe("OS-2026-000001");

    // Outra instância (outro processo) enxerga o mesmo estado persistido.
    const outra = montar();
    const leitura = chamador(outra, A, ["otica.ler", "otica.receita.ler"]);
    expect((await leitura.estoque.saldos({ lojaId: loja.id }))[0]?.itens[0]?.quantidade).toBe(2);
    expect((await leitura.vendas.listar()).map((v) => v.id)).toEqual([v1.id]);
    const lidas = await leitura.receitas.daPessoa({ pessoaId });
    expect(lidas[0]).toMatchObject({ id: receita.id, validade: "2027-09-15", dataExame: "2026-09-15" });
    expect(lidas[0]?.olhoDireito).toEqual(olho);
    // Gravar, conferir para a OS (adição/altura, sem devolver valores) e a leitura da tela: todos com trilha.
    expect((await outra.receitas.repo.acessos(A, E)).map((a) => a.acao).sort()).toEqual(["gravar", "ler", "ler"]);

    // Tenant B não vê nada de A, nem pelo módulo nem por consulta direta sob RLS.
    const b = chamador(outra, B, ["otica.ler", "otica.receita.ler"]);
    expect((await b.resumo()).lojas).toEqual([]);
    expect(await b.receitas.daPessoa({ pessoaId })).toEqual([]);
    expect((await b.recompra.listar({})).itens).toEqual([]);
    expect(
      await new ServicoOtica(new RegistrosPostgres(drizzle(pg) as unknown as Banco, "otica"), agora).listarVendas(B, E),
    ).toEqual([]);
    await pg.query("select set_config('app.tenant_id', $1, false)", [B]);
    for (const tabela of ["registro", "receita"])
      expect((await pg.query(`select * from otica.${tabela} where tenant_id <> $1`, [B])).rows).toHaveLength(0);
    expect((await pg.query("select * from otica.receita_acesso")).rows).toHaveLength(1);
    await expect(
      pg.query("insert into otica.registro (tenant_id,tipo,id,payload) values ($1,'loja','invasao','{}')", [A]),
    ).rejects.toThrow();
    await pg.query("select set_config('app.tenant_id', $1, false)", [A]);
    expect((await pg.query("select * from otica.receita")).rows).toHaveLength(1);
    // A receita nunca vai para o registro genérico.
    await expect(
      pg.query("insert into otica.registro (tenant_id,tipo,id,payload) values ($1,'receita','x','{}')", [A]),
    ).rejects.toThrow();
  });

  it("receita lida pela foto: conferência persiste com trilha e não vaza para outro tenant", async () => {
    const m = montar();
    await pg.query("select set_config('app.tenant_id', $1, false)", [A]);
    const op = chamador(m, A, ["otica.ler", "otica.estoque"]);
    const loja = await op.lojas.salvar({ codigo: "OT-02", nome: "Loja Bairro", cidade: "Cuiabá" });
    const pessoaId = faker.string.uuid();
    const r = await chamador(m, A, ["otica.receita.gravar"]).receitas.gravar({
      pessoaId,
      lojaId: loja.id,
      dataExame: "2026-09-20",
      profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
      olhoDireito: olho,
      olhoEsquerdo: olho,
      origem: "foto_ia",
    });
    expect(r.aguardandoConferencia).toBe(true);
    await expect(chamador(m, B, ["otica.receita.conferir"]).receitas.conferir({ id: r.id })).rejects.toThrow(
      "não encontrada",
    );
    await chamador(m, A, ["otica.receita.conferir"]).receitas.conferir({ id: r.id });
    const [lida] = await chamador(montar(), A, ["otica.receita.ler"]).receitas.daPessoa({ pessoaId });
    expect(lida).toMatchObject({ origem: "foto_ia", conferidaPor: "usuario-teste" });
    expect(lida?.conferidaEm).toBe("2026-10-21T15:00:00.000Z");
    const acoes = (await m.receitas.repo.acessos(A, E)).filter((a) => a.pessoaId === pessoaId).map((a) => a.acao);
    expect(acoes.sort()).toEqual(["conferir", "gravar", "ler"]);

    // Livro de receitas no registro do schema otica: outra instância lê o mesmo livro e a cadeia confere.
    const livro = await chamador(m, A, ["otica.receita.gravar"]).livro.registrar({
      receitaId: r.id,
      pessoaId,
      responsavelTecnico: { nome: "Técnico Sintético", registro: "CRTO-MT 0000" },
    });
    const outra = chamador(montar(), A, ["otica.receita.ler"]);
    expect((await outra.livro.listar()).map((l) => l.hashSha256)).toEqual([livro.hashSha256]);
    expect(await outra.livro.verificar()).toMatchObject({ integro: true, lancamentos: 1 });
    expect(await chamador(montar(), B, ["otica.receita.ler"]).livro.listar()).toEqual([]);
    const linha = await pg.query("select payload from otica.registro where tipo = 'livro_receita'");
    expect(JSON.stringify(linha.rows)).not.toContain("esferico");
  });
});
