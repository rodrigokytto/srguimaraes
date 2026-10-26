import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { comTenant, conectar, RegistrosPostgres } from "@plataforma/db";
import { fonteCadastrosFiscal } from "@plataforma/mod-pessoas";
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ServicoRecibos } from "./documentos.ts";
import { EventosEmailFiscal } from "./eventos-email.ts";
import { CaixaSaida, type MensagemFiscal } from "./saida.ts";

const T = "00000000-0000-4000-8000-000000000101",
  OUTRO = "00000000-0000-4000-8000-000000000102";
const E = "00000000-0000-4000-8000-000000000111",
  P = "00000000-0000-4000-8000-000000000121";
describe.skipIf(!process.env.TESTES_INTEGRACAO && !process.env.TESTES_FISCAL_POSTGRES_URL)(
  "Fiscal e cadastro em Postgres real",
  () => {
    let container: StartedPostgreSqlContainer | undefined;
    let conexao: ReturnType<typeof conectar>, restrita: ReturnType<typeof conectar>;
    beforeAll(async () => {
      let url = process.env.TESTES_FISCAL_POSTGRES_URL;
      if (!url) {
        container = await new PostgreSqlContainer("postgres:17-alpine").start();
        url = container.getConnectionUri();
      }
      conexao = conectar(url);
      // Banco deve ser descartável e exclusivo para a suíte.
      await conexao.pool.query(readFileSync(new URL("../migrations/0001_registros.sql", import.meta.url), "utf8"));
      const pessoas = readFileSync(new URL("../../mod-pessoas/migrations/0001_pessoas.sql", import.meta.url), "utf8");
      // Migrações versionadas são aplicadas uma única vez pelo executor.
      await conexao.pool.query(pessoas);
      const papel = `fiscal_teste_${randomUUID().replaceAll("-", "")}`;
      await conexao.pool.query(
        `CREATE ROLE ${papel} LOGIN PASSWORD 'senha-ficticia-local'; GRANT USAGE ON SCHEMA fiscal,pessoas TO ${papel}; GRANT SELECT,INSERT,UPDATE ON ALL TABLES IN SCHEMA fiscal,pessoas TO ${papel};`,
      );
      const destino = new URL(url);
      destino.username = papel;
      destino.password = "senha-ficticia-local";
      restrita = conectar(destino.toString());
    }, 120000);
    afterAll(async () => {
      await restrita?.pool.end();
      await conexao?.pool.end();
      await container?.stop();
    });
    it("reabre a caixa de saída sem perder documento ou duplicar entrega concorrente", async () => {
      const repo = new RegistrosPostgres(restrita.banco, "fiscal");
      const s = new ServicoRecibos(repo, true, () => new Date("2026-10-26T14:00:00Z"));
      const r = await s.criar(T, E, "teste", {
        chave: "postgres-fiscal-automatico",
        emitente: { nome: "Empresa fictícia", cnpj: "11222333000181" },
        pagador: { nome: "Pessoa fictícia", documento: "52998224725" },
        destinatario: { nome: "Pessoa fictícia", email: "teste@example.invalid" },
        valorCentavos: 12345,
        referente: "Persistência fiscal fictícia",
        competencia: "2026-10",
        categoria: "outro",
      });
      await Promise.all(
        Array.from({ length: 4 }, () =>
          s.confirmar(T, E, "teste", r.id, { pagoEm: "2026-10-26", comprovante: "COMPROVANTE-FICTICIO" }),
        ),
      );
      const preparar = async (): Promise<MensagemFiscal> => ({
        assunto: "Recibo fictício",
        texto: "Teste",
        anexos: [
          { nome: "recibo.pdf", tipo: "application/pdf", base64: Buffer.from("%PDF-ficticio").toString("base64") },
        ],
      });
      const enviar = vi.fn(async () => ({ id: "smtp-local-ficticio" }));
      const config = { preparar, transporte: { enviar, disponivel: () => true } };
      const caixas = Array.from(
        { length: 4 },
        () => new CaixaSaida(new RegistrosPostgres(restrita.banco, "fiscal"), config),
      );
      await Promise.all(caixas.map((c) => c.processarUma(T, E)));
      expect(enviar).toHaveBeenCalledTimes(1);
      expect((await caixas[0]!.listar(T, E))[0]!.estado).toBe("aceito");
      expect(await caixas[0]!.listar(OUTRO, E)).toEqual([]);
      await expect(
        comTenant(restrita.banco, T, (tx) =>
          tx.execute(
            sql`insert into fiscal.registro(tenant_id,tipo,id,payload) values(${OUTRO}::uuid,'entrega','invasao','{}')`,
          ),
        ),
      ).rejects.toThrow();
    });
    it("persiste notificações deduplicadas e restringe a leitura por tenant", async () => {
      const evento = {
        id: "msg_pg_ficticio",
        hash: "hash-ficticio",
        provedorId: "00000000-0000-4000-8000-000000000099",
        estado: "entregue" as const,
        em: "2026-10-26T14:00:00Z",
      };
      const repo = new RegistrosPostgres(restrita.banco, "fiscal");
      await new EventosEmailFiscal(repo).receber(T, E, "conta-pg", evento);
      await new EventosEmailFiscal(new RegistrosPostgres(restrita.banco, "fiscal")).receber(T, E, "conta-pg", evento);
      expect(await repo.transacao(T, (tx) => tx.listar("evento_email", E))).toHaveLength(1);
      expect(await repo.transacao(OUTRO, (tx) => tx.listar("evento_email", E))).toEqual([]);
    });
    it("filtra o serviço cadastral pelo vínculo da empresa e RLS", async () => {
      await comTenant(restrita.banco, T, async (tx) => {
        await tx.execute(
          sql`insert into pessoas.pessoa(id,tenant_id,tipo,nome,documento) values(${P}::uuid,${T}::uuid,'PF','Pessoa fictícia PG','52998224725')`,
        );
        await tx.execute(
          sql`insert into pessoas.contato(tenant_id,pessoa_id,tipo,valor) values(${T}::uuid,${P}::uuid,'email','cadastro@example.invalid')`,
        );
        await tx.execute(
          sql`insert into pessoas.vinculo(tenant_id,pessoa_id,empresa_id,papel) values(${T}::uuid,${P}::uuid,${E}::uuid,'fornecedor')`,
        );
      });
      const fonte = fonteCadastrosFiscal(restrita.banco);
      expect(await fonte.buscar(T, E, "fictícia")).toHaveLength(1);
      expect((await fonte.obter(T, E, P))?.papeis).toEqual(["fornecedor"]);
      expect(await fonte.obter(OUTRO, E, P)).toBeNull();
      expect(await fonte.obter(T, "00000000-0000-4000-8000-000000000112", P)).toBeNull();
      expect(await fonte.buscar(T, E, "%_")).toHaveLength(0);
      await expect(
        comTenant(restrita.banco, T, (tx) =>
          tx.execute(
            sql`insert into pessoas.contato(tenant_id,pessoa_id,tipo,valor) values(${OUTRO}::uuid,${P}::uuid,'email','invasao@example.invalid')`,
          ),
        ),
      ).rejects.toThrow();
    });
  },
);
