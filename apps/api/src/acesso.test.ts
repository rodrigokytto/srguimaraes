import { describe, expect, it } from "vitest";
import { resolverSegredoSessao } from "./acesso.ts";

describe("segredo de sessão", () => {
  it("exige segredo configurado em produção", () => {
    expect(() => resolverSegredoSessao({ NODE_ENV: "production" })).toThrow(/PAINEL_SEGREDO é obrigatório em produção/);
  });

  it("preserva o segredo fornecido pelo Secret Manager", () => {
    expect(resolverSegredoSessao({ NODE_ENV: "production", PAINEL_SEGREDO: "segredo-estavel" })).toBe(
      "segredo-estavel",
    );
  });

  it("gera segredo efêmero somente fora de produção", () => {
    const segredo = resolverSegredoSessao({ NODE_ENV: "development" });
    expect(segredo).toMatch(/^[a-f0-9]{64}$/);
  });
});
