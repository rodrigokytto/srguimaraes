import { describe, expect, it } from "vitest";
import { resumirErroInterno } from "./resumo-erro.ts";

describe("resumirErroInterno", () => {
  it("usa a causa mais funda e nunca leva a mensagem", () => {
    const causa = Object.assign(new Error("duplicate key value (telefone)=(65999990000)"), { code: "23505" });
    const embrulho = Object.assign(new Error("Internal server error"), { cause: causa });
    const r = resumirErroInterno(embrulho);
    expect(r.tipo).toBe("Error");
    expect(r.codigoCausa).toBe("23505");
    expect(r.pilha.length).toBeGreaterThan(0);
    expect(r.pilha.every((l) => l.startsWith("at "))).toBe(true);
    expect(JSON.stringify(r)).not.toContain("65999990000");
  });

  it("ignora código que não parece um código", () => {
    const e = Object.assign(new Error("x"), { code: "valor com espaço e dado 123.456.789-00" });
    expect(resumirErroInterno(e).codigoCausa).toBeUndefined();
  });

  it("aceita valor que não é Error", () => {
    expect(resumirErroInterno("falhou")).toEqual({ tipo: "string", pilha: [] });
  });
});
