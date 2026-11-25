import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Banco } from "@plataforma/db";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ArmazemPessoasPostgres } from "./armazem.ts";
import { ServicoCliente360 } from "./cliente360.ts";
import { cpfFicticio, EMPRESAS_EXEMPLO } from "./exemplo.ts";

const A = "00000000-0000-4000-8000-0000000000c1";
const B = "00000000-0000-4000-8000-0000000000c2";
const { otica: OT, imobiliaria: IM } = EMPRESAS_EXEMPLO;

describe("Cliente 360 no Postgres (PGlite + migrations + RLS)", () => {
  let pg: PGlite;
  beforeAll(async () => {
    pg = new PGlite();
    // Todas as migrations do módulo, na ordem: o teste acompanha o banco de produção.
    for (const m of readdirSync(new URL("../migrations/", import.meta.url))
      .filter((f) => f.endsWith(".sql"))
      .sort())
      await pg.exec(readFileSync(new URL(`../migrations/${m}`, import.meta.url), "utf8"));
    // Papel sem privilégio: superusuário ignora RLS.
    await pg.exec(`
      CREATE ROLE app_pessoas;
      GRANT USAGE ON SCHEMA pessoas TO app_pessoas;
      GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA pessoas TO app_pessoas;
      SET ROLE app_pessoas;
    `);
  }, 60_000);
  afterAll(async () => {
    await pg?.close();
  });
  it("inclui atendimento persistido sem duplicar a pessoa nem transferir contatos", async () => {
    const C = "00000000-0000-4000-8000-0000000000c4";
    const servico = new ServicoCliente360({ armazem: new ArmazemPessoasPostgres(drizzle(pg) as unknown as Banco) });
    const origem = await servico.identificar(
      C,
      {
        ...OT,
        sistema: "teste-inclusao",
        idExterno: "isolado",
        nome: "Pessoa Fictícia Inclusão",
        emails: ["inclusao@example.invalid"],
      },
      "operador",
    );
    const entrada = {
      pessoaId: origem.pessoaId,
      ...IM,
      empresaTipo: "imobiliaria" as const,
      motivo: "Atendimento presencial solicitado",
    };
    const a = await servico.iniciarAtendimento(C, entrada, "operador");
    const b = await servico.iniciarAtendimento(C, entrada, "operador");
    expect(a.pessoaId).toBe(origem.pessoaId);
    expect(b.registroId).toBe(a.registroId);
    await expect(servico.iniciarAtendimento(B, entrada, "operador")).rejects.toThrow();
    await pg.query("begin");
    await pg.query("select set_config('app.tenant_id',$1,true)", [C]);
    const linhas = await pg.query<{ emails: string[]; telefones: string[] }>(
      "select emails,telefones from pessoas.registro_fonte where id=$1",
      [a.registroId],
    );
    await pg.query("commit");
    expect(linhas.rows[0]).toEqual({ emails: [], telefones: [] });
  });

  it("busca por nome inclui cadastros originais sem nome normalizado e mantém RLS", async () => {
    const legado = "00000000-0000-4000-8000-0000000000c3";
    await pg.query("begin");
    await pg.query("select set_config('app.tenant_id',$1,true)", [legado]);
    await pg.query("insert into pessoas.pessoa(id,tenant_id,tipo,nome) values ($1,$2,'PF','Pessoa Fictícia Legada')", [
      "00000000-0000-4000-8000-00000000cc01",
      legado,
    ]);
    await pg.query("commit");
    const servico = new ServicoCliente360({ armazem: new ArmazemPessoasPostgres(drizzle(pg) as unknown as Banco) });
    expect(await servico.opcoesCadastro(legado, "ficticia legada")).toEqual([
      expect.objectContaining({ nome: "Pessoa Fictícia Legada" }),
    ]);
    expect(await servico.opcoesCadastro(A, "ficticia legada")).toEqual([]);
  });

  it("une, separa, desfaz, isola tenants e protege as tabelas de prova", async () => {
    let relogio = new Date("2026-10-21T12:00:00.000Z").getTime();
    const servico = new ServicoCliente360({
      armazem: new ArmazemPessoasPostgres(drizzle(pg) as unknown as Banco),
      agora: () => {
        relogio += 1000;
        return new Date(relogio);
      },
    });
    const cpf = cpfFicticio("401203305");
    const a = await servico.identificar(
      A,
      {
        ...OT,
        sistema: "pdv",
        idExterno: "1",
        nome: "Mariana Alves Ribeiro",
        documento: cpf,
        nascimento: "1988-04-12",
        telefones: ["(65) 90000-0001"],
        endereco: { logradouro: "Av. Brasil", numero: "450", cidade: "Tangará da Serra", uf: "MT", cep: "78300-000" },
        vinculos: ["cliente_otica"],
        consentimentos: [{ finalidade: "marketing_proprio", situacao: "concedido", canal: "loja" }],
      },
      "u1",
    );
    const b = await servico.identificar(
      A,
      { ...IM, sistema: "crm", idExterno: "9", nome: "Mariana A. Ribeiro", documento: cpf, vinculos: ["locatario"] },
      "u1",
    );
    expect(b.pessoaId).toBe(a.pessoaId);
    await servico.rastrear(A, {
      registro: { empresaId: IM.empresaId, sistema: "crm", idExterno: "9" },
      tipo: "visita",
      ocorridoEm: "2026-10-10T10:00:00-04:00",
      chave: "visita-1",
    });
    expect(
      (
        await servico.rastrear(A, {
          registro: { empresaId: IM.empresaId, sistema: "crm", idExterno: "9" },
          tipo: "visita",
          ocorridoEm: "2026-10-10T10:00:00-04:00",
          chave: "visita-1",
        })
      ).duplicado,
    ).toBe(true);
    const perfil = await servico.perfil(A, a.pessoaId, { completo: false, autor: "u2" });
    expect(perfil.cadastros).toHaveLength(2);
    expect(perfil.linhaDoTempo).toHaveLength(3);
    expect(perfil.pessoa.campos.cidade?.valor).toBe("Tangará da Serra/MT");
    expect(perfil.pessoa.qualidade).toBeGreaterThan(50);

    // Separar e desfazer persistem.
    const sep = await servico.separar(A, a.pessoaId, [b.registroId], "u1", "Teste de separação");
    const novo = sep.eventos.find((e) => e.tipo === "pessoas.pessoa.criada")!.dados.pessoaId as string;
    const pb = await servico.perfil(A, novo, { completo: true, autor: "u2" });
    expect(pb.linhaDoTempo.map((e) => e.tipo).sort()).toEqual(["cadastro", "visita"]);
    await servico.desfazer(A, pb.historico.find((h) => h.tipo === "separar")!.id, "u1", "Era a mesma");
    expect(await servico.resolverPessoa(A, novo)).toBe(a.pessoaId);

    // Tenant B não enxerga nada de A, nem pelo serviço nem por consulta direta sob RLS.
    expect(await servico.listar(B, "mariana")).toEqual([]);
    await expect(servico.perfil(B, a.pessoaId, { completo: true, autor: "x" })).rejects.toThrow("não encontrada");
    await pg.query("select set_config('app.tenant_id', $1, false)", [B]);
    for (const t of [
      "pessoa",
      "registro_fonte",
      "identidade",
      "evento",
      "julgamento_par",
      "consentimento",
      "acesso_perfil",
    ])
      expect((await pg.query(`select 1 from pessoas.${t}`)).rows).toHaveLength(0);
    await expect(
      pg.query(
        "insert into pessoas.segmento (id, tenant_id, nome, regra, autor) values (gen_random_uuid(), $1, 'x', '{}', 'x')",
        [A],
      ),
    ).rejects.toThrow();

    // Tabelas de prova só crescem; o evento só deixa apagar o resumo; saúde barrada no banco.
    await pg.query("select set_config('app.tenant_id', $1, false)", [A]);
    await expect(pg.query("update pessoas.julgamento_par set motivo = 'x'")).rejects.toThrow(/só aceita novas linhas/);
    await expect(pg.query("delete from pessoas.consentimento")).rejects.toThrow(/só aceita novas linhas/);
    await expect(pg.query("delete from pessoas.acesso_perfil")).rejects.toThrow(/só aceita novas linhas/);
    await expect(pg.query("update pessoas.evento set valor_centavos = 1")).rejects.toThrow(/imutável/);
    await expect(pg.query("delete from pessoas.evento")).rejects.toThrow(/não pode ser removido/);
    await pg.query("update pessoas.evento set resumo = null");
    const reg = (await pg.query<{ id: string }>("select id from pessoas.registro_fonte limit 1")).rows[0]!;
    await expect(
      pg.query(
        "insert into pessoas.evento (id, tenant_id, registro_id, empresa_id, tipo, ocorrido_em, resumo) values (gen_random_uuid(), $1, $2, $3, 'atendimento', now(), 'grau da receita')",
        [A, reg.id, OT.empresaId],
      ),
    ).rejects.toThrow();
    await expect(
      pg.query(
        "insert into pessoas.evento (id, tenant_id, registro_id, empresa_id, tipo, ocorrido_em) values (gen_random_uuid(), $1, $2, $3, 'receita', now())",
        [A, reg.id, OT.empresaId],
      ),
    ).rejects.toThrow();
    // Pessoa fundida não volta a ser ativa (id nunca reaproveitado).
    await expect(pg.query("update pessoas.pessoa set status = 'ativa' where id = $1", [novo])).rejects.toThrow(
      /reaproveitado/,
    );

    // Scores e anonimização no banco.
    expect((await servico.recalcular(A)).scores).toBeGreaterThan(0);
    await servico.anonimizar(A, a.pessoaId, "dpo", "Pedido do titular");
    const linhas = (await pg.query("select * from pessoas.registro_fonte")).rows;
    expect(JSON.stringify(linhas)).not.toContain(cpf);
    expect((await pg.query("select * from pessoas.identidade")).rows).toHaveLength(0);
  }, 60_000);
  it("retira preferência persistida sem apagar auditoria nem cruzar tenants", async () => {
    const tenantA = "00000000-0000-4000-8000-0000000000d1";
    const tenantB = "00000000-0000-4000-8000-0000000000d2";
    const armazem = new ArmazemPessoasPostgres(drizzle(pg) as unknown as Banco);
    const servico = new ServicoCliente360({ armazem });
    const registro = {
      ...IM,
      sistema: "crm",
      idExterno: "preferencia-persistida",
      nome: "Pessoa Fictícia Preferência",
    };
    const a = await servico.identificar(tenantA, registro, "teste");
    const b = await servico.identificar(tenantB, registro, "teste");
    const preferencia = await servico.registrarPreferencia(
      tenantA,
      a.pessoaId,
      { categoria: "imovel", origem: "titular", empresaId: IM.empresaId, texto: "Quer casa com jardim" },
      "teste",
    );
    await armazem.transacao(tenantB, (tx) => tx.apagarResumoEvento(preferencia.id));
    expect(
      (await servico.complementacaoPerfil(tenantA, a.pessoaId, "teste", null)).apoioVenda!.preferencias,
    ).toHaveLength(1);
    await expect(servico.removerPreferencia(tenantB, b.pessoaId, preferencia.id, "teste")).rejects.toThrow(
      "não encontrada",
    );
    await servico.removerPreferencia(tenantA, a.pessoaId, preferencia.id, "teste");
    expect((await servico.complementacaoPerfil(tenantA, a.pessoaId, "teste", null)).apoioVenda!.preferencias).toEqual(
      [],
    );
    const eventos = await armazem.transacao(tenantA, (tx) =>
      tx.listar<{ id: string; resumo: string | null }>("evento", { id: preferencia.id }),
    );
    expect(eventos).toEqual([expect.objectContaining({ id: preferencia.id, resumo: null })]);
  });
});
