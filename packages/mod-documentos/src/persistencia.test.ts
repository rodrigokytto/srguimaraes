import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { type Banco, RegistrosPostgres } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type Antivirus, ArmazenamentoMemoria, criarModuloDocumentos } from "./index.ts";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const limpo: Antivirus = { nome: "falso", verificar: async () => ({ situacao: "limpo", motor: "falso" }) };

describe("persistência de documentos no schema documentos (PGlite + RLS)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_documentos.sql", import.meta.url), "utf8"));
    // Papel sem privilégio: superusuário ignora RLS.
    await pg.exec(`
      CREATE ROLE app_documentos;
      GRANT USAGE ON SCHEMA documentos TO app_documentos;
      GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA documentos TO app_documentos;
      SET ROLE app_documentos;
    `);
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });
  const armazenamento = new ArmazenamentoMemoria();
  const montar = () =>
    criarModuloDocumentos({
      repositorio: new RegistrosPostgres(drizzle(pg) as unknown as Banco, "documentos"),
      armazenamento,
      antivirus: limpo,
      agora: () => new Date("2026-10-21T15:00:00Z"),
    });
  const chamador = (m: ReturnType<typeof montar>, tenantId: string, permissoes: string[], usuarioId = "u1") =>
    m.router.createCaller({
      tenantId,
      usuarioId,
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  const TUDO = ["documentos.ler", "documentos.enviar", "documentos.revisar", "documentos.administrar"];

  it("continua numeração após reiniciar o serviço, aplica permissões e isola tenants", async () => {
    const tenant = "00000000-0000-4000-8000-00000000000c";
    const admin = chamador(montar(), tenant, TUDO).dossies;
    await expect(
      chamador(montar(), tenant, ["documentos.enviar"]).dossies.continuarNumeracao({
        ultimoNumero: 4200,
        referencia: "Livro fictício",
      }),
    ).rejects.toThrow("documentos.administrar");
    await admin.continuarNumeracao({ ultimoNumero: 4200, referencia: "Livro fictício" });
    const primeiro = await admin.criar({ jornada: "compra", titulo: "Teste fictício persistente" });
    expect(primeiro.numero).toBe(4201);
    const segundo = await chamador(montar(), tenant, TUDO).dossies.criar({
      jornada: "compra",
      titulo: "Teste após reinício",
    });
    expect(segundo.numero).toBe(4202);
    const outro = await chamador(montar(), "00000000-0000-4000-8000-00000000000d", TUDO).dossies.criar({
      jornada: "compra",
      titulo: "Outro tenant fictício",
    });
    expect(outro.numero).toBe(1);
  });

  it("persiste documento, duplicado, revisão e trilha de acesso; RLS isola tenants", async () => {
    const m = montar();
    const a = chamador(m, A, TUDO);
    const pessoa = faker.string.uuid();
    const arquivo = Buffer.from(`%PDF-1.4 ${faker.string.alphanumeric(30)}`).toString("base64");
    const e = {
      pessoaId: pessoa,
      tipo: "rg" as const,
      nomeArquivo: "rg.pdf",
      mime: "application/pdf" as const,
      conteudoBase64: arquivo,
    };
    const r1 = await a.enviar(e);
    expect((await a.enviar(e)).duplicado).toBe(true);
    const d = await a.detalhar({ id: r1.documento.id });
    await a.revisar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      decisao: "aprovado",
      campos: [{ nome: "nome", valor: "Pessoa" }],
    });
    await expect(chamador(m, A, [], "intruso").baixar({ id: d.id })).rejects.toThrow("Acesso negado");

    // Outra instância lê o mesmo estado.
    const outra = chamador(montar(), A, TUDO);
    expect((await outra.listar()).map((x) => [x.id, x.estado, x.aptoUsoDecisivo])).toEqual([[d.id, "aprovado", true]]);
    const trilha = await outra.acessos({ documentoId: d.id });
    expect(trilha.map((t) => [t.autor, t.permitido])).toEqual(
      expect.arrayContaining([
        ["intruso", false],
        ["u1", true],
      ]),
    );

    // Tenant B não vê nada de A.
    const b = chamador(montar(), B, TUDO);
    expect(await b.listar()).toEqual([]);
    await expect(b.detalhar({ id: d.id })).rejects.toThrow("não encontrado");
    // Mesmo arquivo em B não é "duplicado" de A.
    expect((await b.enviar(e)).duplicado).toBe(false);
    await pg.query("select set_config('app.tenant_id', $1, false)", [B]);
    expect((await pg.query("select * from documentos.registro where tenant_id <> $1", [B])).rows).toHaveLength(0);
    await expect(
      pg.query("insert into documentos.registro (tenant_id,tipo,id,payload) values ($1,'documento','x','{}')", [A]),
    ).rejects.toThrow();
    // Receita não entra nem por SQL direto.
    await expect(
      pg.query(
        "insert into documentos.registro (tenant_id,tipo,id,payload) values ($1,'documento','y','{\"tipo\":\"receita\"}')",
        [B],
      ),
    ).rejects.toThrow();
  });
});
