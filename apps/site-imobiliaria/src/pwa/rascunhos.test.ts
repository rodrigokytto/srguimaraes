import { describe, expect, it } from "vitest";
import { abrirRascunho, cifrarRascunho, limparDadosOffline } from "./rascunhos";

describe("rascunhos privados", () => {
  it("cifra sem texto pessoal e exige senha e contexto corretos", async () => {
    const r = await cifrarRascunho("contexto-ficticio", { nome: "Pessoa Fictícia" }, "Senha-ficticia-123");
    expect(JSON.stringify(r)).not.toContain("Pessoa Fictícia");
    expect(await abrirRascunho(r, "Senha-ficticia-123", "contexto-ficticio")).toEqual({ nome: "Pessoa Fictícia" });
    await expect(abrirRascunho(r, "outra-senha-123", "contexto-ficticio")).rejects.toThrow();
    await expect(abrirRascunho(r, "Senha-ficticia-123", "outro-contexto")).rejects.toThrow();
  });
  it("recusa senha fraca e prazo vencido", async () => {
    await expect(cifrarRascunho("x", {}, "123")).rejects.toThrow();
    const r = await cifrarRascunho("x", {}, "Senha-ficticia-123");
    await expect(abrirRascunho({ ...r, expira: 0 }, "Senha-ficticia-123", "x")).rejects.toThrow();
  });
  it("remove banco, consentimento e autorizações da cópia", () => {
    expect(
      limparDadosOffline({
        nome: "Fictício",
        consentimentoContato: true,
        captacao: { banco: "segredo", pix: "segredo", descricaoImovel: "Casa", autorizacaoModeloRevisado: true },
      }),
    ).toEqual({ nome: "Fictício", captacao: { descricaoImovel: "Casa" } });
  });
});

it("mantém identificadores independentes e autentica a revisão local", async () => {
  const a = await cifrarRascunho("grupo-ficticio", { nome: "Fictício A" }, "Senha-ficticia-123");
  const b = await cifrarRascunho("grupo-ficticio", { nome: "Fictício B" }, "Senha-ficticia-123");
  expect(a.id).not.toBe(b.id);
  expect(a.revisao).toBe(1);
  await expect(abrirRascunho({ ...a, revisao: 99 }, "Senha-ficticia-123", "grupo-ficticio")).rejects.toThrow();
});

it("recusa sobreposição de uma revisão que já mudou", async () => {
  const { conferirRevisao } = await import("./rascunhos");
  const a = await cifrarRascunho("ficticio", {}, "Senha-ficticia-123");
  const b = await cifrarRascunho("ficticio", {}, "Senha-ficticia-123", a);
  expect(() => conferirRevisao(a, b)).not.toThrow();
  expect(() => conferirRevisao(b, b)).toThrow("Outra janela");
});

it("identifica alterações que nunca podem ser protegidas no cofre", async () => {
  const { partesForaDoCofre } = await import("./rascunhos");
  expect(
    partesForaDoCofre({
      nome: "Fictício",
      captacao: { banco: "Fictício", descricaoImovel: "Casa" },
      consentimentoContato: true,
    }),
  ).toEqual({ captacao: { banco: "Fictício" }, consentimentoContato: true });
});

it("não deixa um objeto financeiro vazio apagar dados bancários ao recuperar", () => {
  const atual = { financeiro: { banco: "Banco fictício privado" }, descricaoImovel: "Anterior" };
  const protegido = limparDadosOffline({ captacao: { ...atual, descricaoImovel: "Revisada" } }) as {
    captacao: Record<string, unknown>;
  };
  expect(protegido.captacao).not.toHaveProperty("financeiro");
  expect({ ...atual, ...protegido.captacao }.financeiro).toEqual(atual.financeiro);
});
