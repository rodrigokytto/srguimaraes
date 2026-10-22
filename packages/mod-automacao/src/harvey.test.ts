import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { ComercialHarvey } from "./harvey.ts";

const T = "00000000-0000-4000-8000-000000000001";
const U = "00000000-0000-4000-8000-000000000002";
const lote = [
  {
    id: "externo-1",
    company: "Empresa Exemplo",
    industry: "Serviços",
    source_url: "https://example.org",
    status: "new",
    email: "ignorado@example.org",
    score: 100,
  },
];
describe("Ponte comercial Harvey", () => {
  it("projeta campos mínimos, deduplica e isola empresa e tenant", async () => {
    const s = new ComercialHarvey(new RegistrosMemoria());
    expect(await s.importar(T, "empresa", lote, "operador")).toEqual({ importados: 1, repetidos: 0 });
    expect(await s.importar(T, "empresa", lote, "operador")).toEqual({ importados: 0, repetidos: 1 });
    const [r] = await s.listar(T, "empresa");
    expect(JSON.stringify(r)).not.toContain("ignorado@");
    expect(r?.pontuacao).toBe(0);
    expect(await s.listar(U, "empresa")).toEqual([]);
    expect(await s.listar(T, "outra")).toEqual([]);
  });
  it("exige evidências e invalida aprovação após editar; rejeita versão antiga", async () => {
    const s = new ComercialHarvey(new RegistrosMemoria());
    await s.importar(T, "empresa", lote, "operador");
    const [r] = await s.listar(T, "empresa");
    if (!r) throw Error("Sem registro");
    await expect(s.aprovar(T, "empresa", r.id, 1, "gestor")).rejects.toThrow();
    const revisado = await s.revisar(
      T,
      "empresa",
      r.id,
      1,
      { setor: true, regiao: true, necessidade: true, fonte: true },
      "Olá, podemos conversar sobre sua necessidade?",
      "operador",
    );
    expect(revisado.pontuacao).toBe(100);
    const aprovado = await s.aprovar(T, "empresa", r.id, 2, "gestor");
    expect(aprovado.aprovacao?.por).toBe("gestor");
    await expect(
      s.revisar(T, "empresa", r.id, 2, revisado.evidencias, "Outro texto de revisão", "operador"),
    ).rejects.toThrow();
    const editado = await s.revisar(T, "empresa", r.id, 3, revisado.evidencias, "Outro texto de revisão", "operador");
    expect(editado.aprovacao).toBeNull();
    await expect(s.aprovar(T, "outra", r.id, 4, "gestor")).rejects.toThrow();
  });
  it("rejeita lote inválido antes de gravar e bloqueia abordagens já contatadas", async () => {
    const s = new ComercialHarvey(new RegistrosMemoria());
    await expect(s.importar(T, "empresa", [...lote, { id: "invalido" }], "op")).rejects.toThrow();
    expect(await s.listar(T, "empresa")).toEqual([]);
    await s.importar(T, "empresa", [{ ...lote[0], status: "contacted" }], "op");
    const [r] = await s.listar(T, "empresa");
    if (!r) throw Error("Sem registro");
    await s.revisar(
      T,
      "empresa",
      r.id,
      1,
      { setor: true, regiao: true, necessidade: true, fonte: true },
      "Texto suficiente para revisão",
      "op",
    );
    await expect(s.aprovar(T, "empresa", r.id, 2, "gestor")).rejects.toThrow();
  });
});

it("atualiza estado restritivo upstream sem apagar texto e sem reabrir contato", async () => {
  const s = new ComercialHarvey(new RegistrosMemoria());
  await s.importar(T, "empresa", lote, "op");
  const [r] = await s.listar(T, "empresa");
  if (!r) throw Error("Sem registro");
  await s.revisar(
    T,
    "empresa",
    r.id,
    1,
    { setor: true, regiao: true, necessidade: true, fonte: true },
    "Texto local que será preservado",
    "op",
  );
  await s.aprovar(T, "empresa", r.id, 2, "gestor");
  await s.importar(T, "empresa", [{ ...lote[0], status: "contacted" }], "op");
  await s.importar(T, "empresa", lote, "op");
  const [atual] = await s.listar(T, "empresa");
  expect(atual?.estadoOrigem).toBe("contacted");
  expect(atual?.texto).toBe("Texto local que será preservado");
  expect(atual?.aprovacao).toBeNull();
});
