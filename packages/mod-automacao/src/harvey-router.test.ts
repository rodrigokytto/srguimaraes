import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it } from "vitest";
import { criarModuloAutomacao } from "./index.ts";

const tenant = "00000000-0000-4000-8000-000000000001";
it("router exige tenant e permissões separadas para ler, revisar e aprovar", async () => {
  const modulo = criarModuloAutomacao({
    repositorio: new RegistrosMemoria(),
    fluxos: [],
    ferramentas: [],
    resolverEmpresa: async () => ({ id: "empresa", nome: "Empresa" }),
  });
  const chamar = (permissoes: string[], tenantId: string | null = tenant) =>
    modulo.router.createCaller({
      tenantId,
      usuarioId: "teste",
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  await expect(chamar(["*"], null).harvey.listar({ site: "teste" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  await expect(chamar([]).harvey.listar({ site: "teste" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    chamar(["automacao.ler"]).harvey.importar({
      site: "teste",
      itens: [{ id: "um", company: "Empresa", status: "new", industry: "", source_url: "" }],
    }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(
    chamar(["automacao.executar"]).harvey.aprovar({ site: "teste", id: "a".repeat(64), versao: 1 }),
  ).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect((await chamar(["automacao.ler"]).harvey.listar({ site: "teste" })).podeAprovar).toBe(false);
});
