import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { fakerPT_BR as faker } from "@faker-js/faker";
import type { Banco } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cpfFicticio } from "./exemplo.ts";
import {
  C360Memoria,
  C360Postgres,
  criarModuloC360,
  type EmpresaGrupo,
  type RepositorioC360,
  ServicoC360,
} from "./index.ts";

faker.seed(27560);
const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const IMOB = "00000000-0000-4000-8000-0000000000e1";
const OTICA = "00000000-0000-4000-8000-0000000000e2";
const EMPRESAS: EmpresaGrupo[] = [
  { id: IMOB, nome: "Imobiliária", tipo: "imobiliaria" },
  { id: OTICA, nome: "Ótica", tipo: "otica" },
];
const recibo = { versaoTexto: "v1", texto: "Texto fictício de consentimento para teste.", origem: "teste" };

/** Mesmo roteiro nas duas implementações: o resultado precisa ser idêntico. */
async function roteiro(repo: RepositorioC360) {
  let n = 0;
  let agora = new Date("2026-10-21T12:00:00Z");
  const s = new ServicoC360({
    repositorio: repo,
    empresas: async () => EMPRESAS,
    agora: () => agora,
    gerarId: () => `10000000-0000-4000-8000-${String(++n).padStart(12, "0")}`,
  });
  const passo = () => (agora = new Date(agora.getTime() + 3_600_000));
  const doc = cpfFicticio("400289221");
  const email = "contrato.teste@exemplo.com.br";
  await s.importar(A, "t", [
    {
      empresaId: IMOB,
      sistema: "crm",
      idExterno: "1",
      tipoFonte: "contrato",
      nome: "Pessoa Contrato",
      documento: doc,
      nascimento: "1980-05-06",
      telefones: ["(65) 99999-0001"],
      endereco: "Rua Teste, 10, 78000-000",
      papel: "locatario",
      consentimentos: [{ finalidade: "compartilhamento_grupo", canal: "whatsapp", status: "concedido", recibo }],
    },
    {
      empresaId: OTICA,
      sistema: "pdv",
      idExterno: "2",
      tipoFonte: "venda",
      nome: "Pessoa Contrato",
      documento: doc,
      emails: [email],
      papel: "cliente_otica",
    },
    { empresaId: IMOB, sistema: "site", idExterno: "3", tipoFonte: "lead_site", nome: "Pessoa C." },
  ]);
  passo();
  await s.unificar(A, "t");
  passo();
  await s.importar(A, "t", [
    { empresaId: IMOB, sistema: "site", idExterno: "3", tipoFonte: "lead_site", nome: "Pessoa C.", emails: [email] },
  ]);
  await s.registrarEvento(A, "t", {
    contrato: "track",
    empresaId: OTICA,
    sistema: "pdv",
    idExterno: "2",
    tipo: "otica.venda",
    titulo: "Compra",
    valorCentavos: 12345,
    em: "2026-10-01T10:00:00Z",
  });
  passo();
  const resumo = await s.unificar(A, "t");
  const regs = await repo.transacao(A, (tx) => tx.listarRegistros());
  const pessoa = regs[0]?.pessoaId as string;
  await s.recalcularScores(A);
  await s.salvarSegmento(A, "t", {
    nome: "Duas empresas",
    descricao: "",
    regra: { ">=": [{ var: "empresas.length" }, 2] },
  });
  const perfil = await s.perfil(A, pessoa, { podeVer: false });
  const hist = await repo.transacao(A, (tx) => tx.eventosUnificacaoDaPessoa(pessoa));
  passo();
  const desfeito = await s.desfazer(A, "t", hist.find((h) => h.tipo === "unir")?.id as string, "Teste de desfazer");
  const busca = await s.buscar(A, "Pessoa Contrato", false);
  return {
    resumo,
    perfil,
    desfeito,
    busca,
    regs: (await repo.transacao(A, (tx) => tx.listarRegistros())).map((r) => [r.idExterno, r.pessoaId]),
  };
}

describe("persistência do Cliente 360 (PGlite + RLS)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    await pg.exec(readFileSync(new URL("../migrations/0001_c360.sql", import.meta.url), "utf8"));
    // Papel sem privilégio: superusuário ignora RLS, então os testes rodam como a aplicação rodaria.
    await pg.exec(`
      CREATE ROLE app_c360;
      GRANT USAGE ON SCHEMA c360 TO app_c360;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA c360 TO app_c360;
      SET ROLE app_c360;
    `);
  }, 30_000);
  afterAll(async () => {
    await pg?.close();
  });
  const banco = () => drizzle(pg) as unknown as Banco;

  it("contrato: memória e Postgres dão o mesmo resultado", async () => {
    const mem = await roteiro(new C360Memoria());
    const pgr = await roteiro(new C360Postgres(banco()));
    expect(pgr).toEqual(mem);
    expect(mem.resumo.unioes).toBe(1);
    expect(mem.perfil?.status === "ativa" && mem.perfil.linhaDoTempo.itens).toHaveLength(1);
    expect(mem.desfeito.separacoes + mem.desfeito.reatribuicoes).toBeGreaterThan(0);
  });

  it("isola tenants pelo RLS", async () => {
    const repo = new C360Postgres(banco());
    expect(await repo.transacao(B, (tx) => tx.listarRegistros())).toEqual([]);
    expect(await repo.transacao(B, (tx) => tx.listarPessoas())).toEqual([]);
    const r = await pg.query<{ n: number }>("select count(*)::int as n from c360.registro_fonte");
    expect(r.rows[0]?.n).toBe(0); // sem app.tenant_id fixado, a política não devolve nada
  });

  it("histórico só aceita inserção e a receita é barrada no banco", async () => {
    await pg.exec(`SELECT set_config('app.tenant_id', '${A}', false)`);
    await expect(pg.exec("UPDATE c360.julgamento_par SET motivo = 'x'")).rejects.toThrow(/só aceita inserção/);
    const reg = await pg.query<{ id: string }>("select id from c360.registro_fonte limit 1");
    await expect(
      pg.query(
        `insert into c360.evento (tenant_id,id,registro_id,empresa_id,contrato,tipo,titulo,propriedades,em)
         values ($1, gen_random_uuid(), $2, $3, 'track', 'otica.venda', 'x', '{"olho_direito": {}}', now())`,
        [A, reg.rows[0]?.id, OTICA],
      ),
    ).rejects.toThrow(/evento_sem_receita/);
    await pg.exec(`SELECT set_config('app.tenant_id', '', false)`);
  });

  it("router: permissões e mascaramento", async () => {
    const m = criarModuloC360({ repositorio: new C360Postgres(banco()), empresas: async () => EMPRESAS });
    const chamador = (permissoes: string[]) =>
      m.router.createCaller({
        tenantId: B,
        usuarioId: "usuario-teste",
        permissoes: new Set(permissoes),
        db: null,
        eventos: new BarramentoMemoria(),
        servicos: new RegistroServicos(),
      });
    const leitor = chamador(["c360.ler"]);
    await expect(leitor.unificacao.executar()).rejects.toThrow(/c360.unificar/);
    await expect(
      leitor.fontes.importar({
        registros: [{ empresaId: IMOB, sistema: "crm", idExterno: "x", tipoFonte: "contrato", nome: "X" }],
      }),
    ).rejects.toThrow(/c360.importar/);
    const doc = cpfFicticio(faker.string.numeric({ length: 9, allowLeadingZeros: false }));
    const op = chamador(["c360.ler", "c360.importar", "c360.unificar", "c360.revisar"]);
    await op.fontes.importar({
      registros: [
        {
          empresaId: IMOB,
          sistema: "crm",
          idExterno: "77",
          tipoFonte: "contrato",
          nome: faker.person.fullName(),
          documento: doc,
          telefones: ["(65) 99999-0077"],
          emails: ["mascara.teste@exemplo.com.br"],
        },
      ],
    });
    await op.unificacao.executar();
    const [achado] = await op.buscar({ termo: doc });
    expect(achado?.documento).toMatch(/^•••\.•••\.•/);
    const perfil = await op.perfil({ pessoaId: achado?.id as string });
    if (perfil.status !== "ativa") throw new Error("perfil");
    expect(perfil.identidadeMascarada).toBe(true);
    expect(perfil.identidades.map((i) => i.valor).join(" ")).not.toContain(doc);
    expect(perfil.identidades.find((i) => i.tipo === "telefone")?.valor).toBe("(65) •••••-0077");
    expect(perfil.identidades.find((i) => i.tipo === "email")?.valor).toBe("m•••@exemplo.com.br");
    const admin = chamador(["*"]);
    const aberto = await admin.perfil({ pessoaId: achado?.id as string });
    if (aberto.status !== "ativa") throw new Error("perfil");
    expect(aberto.identidades.find((i) => i.tipo === "telefone")?.valor).toBe("(65) 99999-0077");
    const resumo = (await m.modulo.ferramentas?.[0]?.executar(
      {
        tenantId: B,
        usuarioId: null,
        permissoes: new Set(["c360.ler"]),
        db: null,
        eventos: new BarramentoMemoria(),
        servicos: new RegistroServicos(),
      },
      { pessoaId: achado?.id as string },
    )) as Record<string, unknown>;
    expect(JSON.stringify(resumo)).not.toMatch(/0077|exemplo\.com\.br|\d{11}/);
  });
});
