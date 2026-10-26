import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { BaseConhecimento } from "./conhecimento.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
const escopo = { tenantId: T, empresaId: E };
const entrada = () => ({
  chave: randomUUID(),
  titulo: "Manual fictício de repasses",
  origem: "Procedimento interno fictício",
  visibilidade: "equipe" as const,
  paginas: [{ numero: 3, texto: "O repasse de aluguel é realizado após a conciliação do pagamento." }],
});
describe("Base documental autorizada", () => {
  it("só retorna versão aprovada com página e hash, persiste e retira da consulta", async () => {
    const repo = new RegistrosMemoria(),
      a = new BaseConhecimento(repo);
    const v = await a.registrar(escopo, "equipe", entrada());
    expect(await a.buscar(escopo, "repasse aluguel", false)).toEqual([]);
    await a.aprovar(escopo, v.id, "admin");
    const b = new BaseConhecimento(repo),
      fontes = await b.buscar(escopo, "repasse aluguel", false);
    expect(fontes).toHaveLength(1);
    expect(fontes[0]).toMatchObject({ versaoId: v.id, pagina: 3, versao: 1, hashConteudo: v.hashConteudo });
    expect(fontes[0]!.trecho).toBe(entrada().paginas[0]!.texto);
    await b.retirar(escopo, v.id, "admin");
    expect(await b.buscar(escopo, "repasse aluguel", false)).toEqual([]);
    await expect(b.obter(escopo, v.id, false, false)).rejects.toThrow("indisponível");
  });
  it("deduplica ingestão e troca ativa sem incluir rascunhos ou reativar versão antiga", async () => {
    const b = new BaseConhecimento(new RegistrosMemoria()),
      dados = entrada();
    const v = await b.registrar(escopo, "equipe", dados);
    expect((await b.registrar(escopo, "equipe", dados)).id).toBe(v.id);
    await expect(b.registrar(escopo, "equipe", { ...dados, titulo: "Outro título" })).rejects.toThrow("chave");
    await b.aprovar(escopo, v.id, "admin");
    const v2 = await b.registrar(escopo, "equipe", {
      ...entrada(),
      documentoId: v.documentoId,
      paginas: [{ numero: 1, texto: "O repasse de aluguel agora segue o calendário de liquidação." }],
    });
    expect((await b.buscar(escopo, "repasse aluguel", false))[0]!.versao).toBe(1);
    await b.aprovar(escopo, v2.id, "admin");
    expect((await b.buscar(escopo, "repasse aluguel", false))[0]!.versao).toBe(2);
    await expect(b.aprovar(escopo, v.id, "admin")).rejects.toThrow("anterior");
  });
  it("filtra empresa, tenant e restritos antes de devolver fontes", async () => {
    const b = new BaseConhecimento(new RegistrosMemoria());
    const v = await b.registrar(escopo, "equipe", { ...entrada(), visibilidade: "restrito" });
    await b.aprovar(escopo, v.id, "admin");
    expect(await b.buscar(escopo, "aluguel", false)).toEqual([]);
    expect(await b.buscar(escopo, "aluguel", true)).toHaveLength(1);
    expect(await b.buscar({ ...escopo, empresaId: "00000000-0000-4000-8000-000000000012" }, "aluguel", true)).toEqual(
      [],
    );
    expect(await b.buscar({ ...escopo, tenantId: "00000000-0000-4000-8000-000000000002" }, "aluguel", true)).toEqual(
      [],
    );
    await expect(
      b.aprovar({ ...escopo, empresaId: "00000000-0000-4000-8000-000000000012" }, v.id, "admin"),
    ).rejects.toThrow("indisponível");
    expect(await b.buscar(escopo, "assunto inexistente", true)).toEqual([]);
  });
});
