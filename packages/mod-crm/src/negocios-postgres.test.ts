import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { comTenant, conectar, RegistrosPostgres } from "@plataforma/db";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CentralNegocios, CRITERIOS_FRENTE } from "./negocios.ts";
import { SelecoesPrivadas } from "./selecoes.ts";

const T = "00000000-0000-4000-8000-000000000301",
  OUTRO = "00000000-0000-4000-8000-000000000302",
  E = "00000000-0000-4000-8000-000000000311",
  U = "00000000-0000-4000-8000-000000000321";
describe.skipIf(!process.env.TESTES_NEGOCIOS_POSTGRES_URL)("Negócios persistentes e isolamento nativo", () => {
  let admin: ReturnType<typeof conectar>, restrita: ReturnType<typeof conectar>, urlRestrita: string;
  beforeAll(async () => {
    const url = process.env.TESTES_NEGOCIOS_POSTGRES_URL!;
    admin = conectar(url);
    await admin.pool.query(readFileSync(new URL("../migrations/0002_acoes_comerciais.sql", import.meta.url), "utf8"));
    const papel = `negocio_teste_${randomUUID().replaceAll("-", "")}`;
    await admin.pool.query(
      `CREATE ROLE ${papel} LOGIN PASSWORD 'senha-ficticia-local';GRANT USAGE ON SCHEMA crm TO ${papel};GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA crm TO ${papel};`,
    );
    const u = new URL(url);
    u.username = papel;
    u.password = "senha-ficticia-local";
    urlRestrita = u.toString();
    restrita = conectar(urlRestrita);
  });
  afterAll(async () => {
    await restrita?.pool.end();
    await admin?.pool.end();
  });
  it("persiste motivo da seleção e rejeita resposta concorrente e outro tenant", async () => {
    const selecoes = new SelecoesPrivadas(new RegistrosPostgres(restrita.banco, "crm"));
    const id = randomUUID(),
      pedidoId = randomUUID(),
      imovel = randomUUID(),
      segredo = "f".repeat(64);
    await selecoes.criar(T, E, U, { id, pedidoId, imovelIds: [imovel], segredo });
    const outra = conectar(urlRestrita);
    try {
      const segunda = new SelecoesPrivadas(new RegistrosPostgres(outra.banco, "crm"));
      const resultados = await Promise.allSettled([
        selecoes.responder(T, E, id, segredo, imovel, "recusado", 1, "Bairro diferente do desejado"),
        segunda.responder(T, E, id, segredo, imovel, "recusado", 1, "Área menor que a desejada"),
      ]);
      expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      expect(resultados.filter((r) => r.status === "rejected")).toHaveLength(1);
      const salvo = await segunda.abrir(T, E, id, segredo);
      expect(salvo.versao).toBe(2);
      expect(salvo.detalhesRespostas[imovel]?.motivo).toBeTruthy();
      expect((await segunda.listar(T, E, pedidoId))[0]?.detalhesRespostas).toEqual(salvo.detalhesRespostas);
      await expect(segunda.abrir(OUTRO, E, id, segredo)).rejects.toThrow();
      await expect(segunda.abrir(T, U, id, segredo)).rejects.toThrow();
    } finally {
      await outra.pool.end();
    }
  });
  it("reabre livro financeiro, serializa concorrência e bloqueia outro tenant/empresa", async () => {
    const agora = () => new Date("2026-10-26T15:00:00Z"),
      e = { tenantId: T, empresaId: E };
    const c = new CentralNegocios(new RegistrosPostgres(restrita.banco, "crm"), agora, true);
    let n = await c.criar(e, U, {
      chave: randomUUID(),
      versao: "v1",
      frente: "recuperar_carteira",
      titulo: "Oportunidade fictícia PG",
      descricao: "Persistência de oportunidade e finanças fictícias",
      cidade: "Tangará da Serra",
      referencia: "Documento fictício",
      url: "/plataforma/negocios",
      observadoEm: agora().toISOString(),
      natureza: "manual",
      pendencias: [],
    });
    n = await c.qualificar(e, n.id, U, {
      versao: n.versao,
      responsavelId: U,
      prazo: "2026-11-01",
      criterios: CRITERIOS_FRENTE[n.frente].map((chave) => ({ chave, evidencia: "Conferência fictícia documentada" })),
    });
    n = await c.propor(e, n.id, U, {
      versao: n.versao,
      referencia: "Proposta fictícia",
      evidencia: "Proposta fictícia conferida",
      receitaEstimadaCentavos: 100000,
      custoEstimadoCentavos: 10000,
      validade: "2026-11-01",
    });
    n = await c.contratar(e, n.id, U, {
      versao: n.versao,
      referencia: "Contrato fictício PostgreSQL",
      evidencia: "Contrato fictício conferido",
      data: "2026-10-26",
      receitaCentavos: 100000,
      naturezaReceita: "comissao",
      modo: "manual",
    });
    const outra = conectar(urlRestrita);
    try {
      const c2 = new CentralNegocios(new RegistrosPostgres(outra.banco, "crm"), agora, true);
      const resultados = await Promise.allSettled([
        c.movimentar(e, n.id, U, {
          versao: n.versao,
          chave: randomUUID(),
          tipo: "recebimento",
          valorCentavos: 60000,
          data: "2026-10-26",
          evidencia: "Comprovante fictício primeiro",
        }),
        c2.movimentar(e, n.id, U, {
          versao: n.versao,
          chave: randomUUID(),
          tipo: "recebimento",
          valorCentavos: 60000,
          data: "2026-10-26",
          evidencia: "Comprovante fictício concorrente",
        }),
      ]);
      expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
      const salvo = (await c2.listar(e))[0]!;
      expect(c2.financeiro(salvo).recebidoCentavos).toBe(60000);
      expect(salvo.movimentos).toHaveLength(1);
      expect(await c2.listar({ ...e, tenantId: OUTRO })).toEqual([]);
      expect(await c2.listar({ ...e, empresaId: U })).toEqual([]);
      await expect(
        comTenant(outra.banco, T, (tx) =>
          tx.execute(
            sql`insert into crm.registro(tenant_id,tipo,id,payload) values(${OUTRO}::uuid,'negocio','invasao','{}')`,
          ),
        ),
      ).rejects.toThrow();
    } finally {
      await outra.pool.end();
    }
  });
});
