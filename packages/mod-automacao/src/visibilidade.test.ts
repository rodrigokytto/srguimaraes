import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it } from "vitest";
import { criarModuloAutomacao } from "./index.ts";

it("histórico de análise exige permissões das fontes usadas", async () => {
  const tenant = "00000000-0000-4000-8000-000000000001",
    empresa = "00000000-0000-4000-8000-000000000002";
  const a = criarModuloAutomacao({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: empresa, nome: "Teste" }),
    fluxos: [
      {
        id: "financeiro",
        versao: 1,
        nome: "Financeiro",
        descricao: "Resumo",
        passos: [{ id: "fonte", ferramenta: "saldo" }],
      },
    ],
    ferramentas: [
      {
        id: "saldo",
        permissao: "portal.financeiro",
        risco: "leitura",
        idempotente: true,
        executar: async () => ({ saldoCentavos: 12300 }),
      },
    ],
  });
  const contexto = {
    tenantId: tenant,
    empresaId: empresa,
    site: "teste",
    ator: "equipe",
    permissoes: ["portal.financeiro"],
  };
  await a.motor.enfileirar(contexto, "financeiro", "teste-visibilidade");
  await a.motor.processarUma(tenant, empresa);
  const caller = (permissoes: string[]) =>
    a.router.createCaller({
      tenantId: tenant,
      usuarioId: "equipe",
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  expect((await caller(["automacao.ler"]).resumo({ site: "teste" })).execucoes).toHaveLength(0);
  expect((await caller(["automacao.ler", "portal.financeiro"]).resumo({ site: "teste" })).execucoes).toHaveLength(1);
  expect((await caller(["*"]).resumo({ site: "teste" })).execucoes).toHaveLength(1);
  await a.motor.enfileirar(contexto, "financeiro", "teste-fila-privada");
  const processada = await caller(["automacao.executar"]).processar({ site: "teste" });
  expect(processada).toBeTruthy();
  expect(processada).not.toHaveProperty("resultados");
  expect(JSON.stringify(processada)).not.toContain("12300");
});
