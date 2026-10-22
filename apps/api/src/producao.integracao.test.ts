import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { conectar, RegistrosPostgres } from "@plataforma/db";
import { EmissoesCobranca, MesaCredito, ServicoPortal } from "@plataforma/mod-portal";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { aplicarMigracoes, verificarMigracoes } from "./migracoes.ts";
import { pastasMigracoes } from "./pastas-migracoes.ts";
import { concederPermissoesRuntime } from "./permissoes-runtime.ts";
import { prontidao, validarPapelBanco } from "./producao.ts";

const url = process.env.POSTGRES_TESTE_URL;
describe.skipIf(!url)("Produção com Postgres real isolado", () => {
  let admin: ReturnType<typeof conectar>, outra: ReturnType<typeof conectar>, app: ReturnType<typeof conectar>;
  const tenant = "00000000-0000-4000-8000-000000000001",
    outroTenant = "00000000-0000-4000-8000-000000000002",
    empresa = "00000000-0000-4000-8000-000000000011";
  beforeAll(async () => {
    const u = new URL(url!);
    if (
      !u.pathname.startsWith("/nossacasa_teste_") ||
      u.hostname !== "localhost" ||
      !/^\/tmp\/nossacasa-prd-[a-zA-Z0-9]+\/socket$/.test(u.searchParams.get("host") ?? "")
    )
      throw new Error("A integração só aceita o banco temporário local do teste.");
    admin = conectar(url!);
    outra = conectar(url!);
    const role = `portal_teste_${process.pid}`;
    await admin.pool.query(`CREATE ROLE ${role} LOGIN NOSUPERUSER NOBYPASSRLS`);
    u.username = role;
    app = conectar(u.toString());
  });
  afterAll(async () => {
    await app?.pool.end();
    await outra?.pool.end();
    await admin?.pool.end();
  });
  it("serializa dois migradores e não executa os mesmos arquivos duas vezes", async () => {
    const resultados = await Promise.all([
      aplicarMigracoes(admin.pool, pastasMigracoes(), () => {}),
      aplicarMigracoes(outra.pool, pastasMigracoes(), () => {}),
    ]);
    const lista = await admin.pool.query("select nome from public.migracao_aplicada");
    expect(resultados.reduce((a, b) => a + b, 0)).toBe(lista.rowCount);
    expect(resultados).toContain(0);
    expect(lista.rowCount).toBeGreaterThan(0);
    expect(new Set(lista.rows.map((r) => r.nome)).size).toBe(lista.rowCount);
    const role = new URL(app.pool.options.connectionString!).username;
    await concederPermissoesRuntime(admin.pool, role);
  });
  it("verifica migrations com runtime sem DDL nem bypass de RLS", async () => {
    expect(await verificarMigracoes(app.pool, pastasMigracoes())).toBeGreaterThan(0);
    await expect(validarPapelBanco(admin.pool)).rejects.toThrow("SUPERUSER");
    await expect(validarPapelBanco(app.pool)).resolves.toBeUndefined();
    await expect(app.pool.query("create table portal.proibida(id int)")).rejects.toThrow();
    expect(await prontidao([app.pool])).toBe(true);
  });
  it("runtime consulta os schemas IA e Cliente 360 sem receber DDL", async () => {
    await expect(app.pool.query("select count(*) from ia.registro")).resolves.toBeDefined();
    await expect(app.pool.query("select count(*) from pessoas.registro_fonte")).resolves.toBeDefined();
    await expect(app.pool.query("create table ia.nao_permitida(id int)")).rejects.toThrow();
    await expect(app.pool.query("create table pessoas.nao_permitida(id int)")).rejects.toThrow();
  });
  it("persiste mesa de crédito com RLS e atualização concorrente entre conexões", async () => {
    const e = { tenant, empresa, ator: "analista-ficticio" };
    const repo = new RegistrosPostgres(app.banco, "portal"),
      portal = new ServicoPortal(repo, true);
    const { cliente } = await portal.convidar(e, {
      nome: "Cliente fictício da mesa PG",
      login: "mesa-pg-ficticia",
      papel: "comprador",
    });
    const mesa = new MesaCredito(repo, true);
    const d = await mesa.criar(e, {
      clienteId: cliente.id,
      produto: "imobiliario",
      referencia: "Imóvel fictício PG",
      responsavel: "Equipe fictícia",
      prazo: "2026-12-01",
      valorBemCentavos: 30000000,
      entradaCentavos: 6000000,
      rendaCentavos: 1000000,
      compromissosCentavos: 0,
      limiteComprometimento: 30,
    });
    const segunda = new MesaCredito(new RegistrosPostgres(app.banco, "portal"), true);
    const comando = { versao: 1, acao: "anotar" as const, evidencia: "Concorrência fictícia em Postgres real" };
    const resultados = await Promise.allSettled([mesa.comandar(e, d.id, comando), segunda.comandar(e, d.id, comando)]);
    expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await segunda.listar(e)).find((r) => r.id === d.id)?.historico).toHaveLength(2);
    expect(await segunda.listar({ ...e, tenant: outroTenant })).toEqual([]);
    expect(await segunda.listar({ ...e, empresa: "00000000-0000-4000-8000-000000000099" })).toEqual([]);
  });
  it("mantém conta e liquidação após reconectar e bloqueia outro tenant", async () => {
    const repo = new RegistrosPostgres(app.banco, "portal"),
      s = new ServicoPortal(repo, true),
      e = { tenant, empresa, ator: "integracao-ficticia" };
    const c = await s.convidar(e, {
      nome: "Cliente fictício Postgres real",
      login: "postgres-real",
      papel: "comprador",
    });
    await s.ativar(tenant, empresa, c.codigo, "Senha-ficticia-integracao");
    const cob = await s.cobrar(e, {
      clienteId: c.cliente.id,
      descricao: "Parcela fictícia real PG",
      valorCentavos: 10000,
      vencimento: "2026-11-01",
      natureza: "receber",
    });
    await Promise.all(
      [1, 2].map(() =>
        s.conciliar(e, cob.id, {
          tipo: "liquidacao",
          referencia: "PG-REAL-1",
          valorCentavos: 10000,
          data: "2026-10-21",
          evidencia: "Liquidação fictícia conferida no teste",
        }),
      ),
    );
    const nova = conectar(app.pool.options.connectionString!);
    try {
      const segunda = new ServicoPortal(new RegistrosPostgres(nova.banco, "portal"), true);
      const login = (await segunda.entrar(tenant, empresa, "postgres-real", "Senha-ficticia-integracao"))!;
      const p = await segunda.painel((await segunda.validar(login.token))!);
      expect(p.cobrancas[0]?.situacao).toBe("paga");
      expect(p.movimentos).toHaveLength(1);
      expect((await segunda.resumo({ ...e, tenant: outroTenant })).clientes).toEqual([]);
    } finally {
      await nova.pool.end();
    }
    const client = await app.pool.connect();
    try {
      await client.query("begin");
      await client.query("select set_config('app.tenant_id',$1,true)", [outroTenant]);
      expect((await client.query("select * from portal.registro")).rows).toEqual([]);
      await expect(
        client.query("insert into portal.registro(tenant_id,tipo,id,payload) values($1,'teste','invasao','{}')", [
          tenant,
        ]),
      ).rejects.toThrow();
      await client.query("rollback");
    } finally {
      client.release();
    }
  });
  it("persiste emissão incerta e recupera o vínculo sem reenviar ao banco", async () => {
    const repo = new RegistrosPostgres(app.banco, "portal"),
      s = new ServicoPortal(repo, true),
      e = { tenant, empresa, ator: "equipe-ficticia" };
    const c = await s.convidar(e, { nome: "Cliente fictício de emissão", login: "pg-emissao", papel: "comprador" });
    const cob = await s.cobrar(e, {
      clienteId: c.cliente.id,
      descricao: "Cobrança fictícia de emissão",
      valorCentavos: 10000,
      vencimento: "2026-12-01",
      natureza: "receber",
    });
    const entrada = {
      cobrancaId: cob.id,
      conexaoId: "00000000-0000-4000-8000-000000000099",
      clienteExterno: "cus_ficticio",
      forma: "PIX" as const,
      valorCentavos: 10000,
      vencimento: cob.vencimento,
      descricao: cob.descricao,
    };
    let chamadas = 0;
    const emissor = {
      emitir: async () => {
        chamadas++;
        throw new Error("timeout fictício");
      },
      recuperar: async () => null,
    };
    expect((await new EmissoesCobranca(repo, true).executar(e, entrada, emissor)).situacao).toBe("incerta");
    await expect(s.cancelarCobranca(e, cob.id, "Cancelamento fictício com emissão pendente")).rejects.toThrow();
    const pago = {
      id: "pay_pg_ficticio",
      cliente: "cus_ficticio",
      valorCentavos: 10000,
      vencimento: cob.vencimento,
      situacao: "aberta" as const,
      ambiente: "homologacao" as const,
    };
    const r = await new EmissoesCobranca(repo, true).executar(e, entrada, { ...emissor, recuperar: async () => pago });
    expect(r.situacao).toBe("emitida");
    expect(chamadas).toBe(1);
    expect((await s.buscarCobranca(e, cob.id)).externa?.id).toBe(pago.id);
  });
  it("reverte transação e recusa migration adulterada no banco real", async () => {
    const repo = new RegistrosPostgres(app.banco, "portal");
    await expect(
      repo.transacao(tenant, async (tx) => {
        await tx.salvar("teste", "rollback", empresa, { valor: 1 });
        throw new Error("falha-ficticia");
      }),
    ).rejects.toThrow();
    expect(await repo.transacao(tenant, (tx) => tx.obter("teste", "rollback"))).toBeNull();
    const dir = mkdtempSync(join(tmpdir(), "prd-hash-"));
    const arquivo = join(dir, "0001_integridade.sql");
    writeFileSync(arquivo, "create table public.integridade_producao(id int);");
    await aplicarMigracoes(admin.pool, [{ modulo: "integridade", dir }], () => {});
    writeFileSync(arquivo, "create table public.integridade_producao(id bigint);");
    await expect(aplicarMigracoes(admin.pool, [{ modulo: "integridade", dir }], () => {})).rejects.toThrow("alterada");
  });
});
