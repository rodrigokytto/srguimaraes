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
