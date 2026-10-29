import { describe, expect, it } from "vitest";
import { criarCofre } from "./avisos-equipe.ts";
import { criarCofreCertificado } from "./cofre-certificado.ts";

describe("cofre próprio do certificado", () => {
  it("não permite novas escritas com o segredo do painel", () => {
    const cofre = criarCofreCertificado({ segredoLegado: "l".repeat(32) });
    expect(cofre.disponivel).toBe(false);
    expect(() => cofre.cifrar("teste")).toThrow("segredo próprio");
    const antigo = criarCofre("l".repeat(32), "certificado-icp").cifrar("legado");
    expect(cofre.decifrar(antigo)).toBe("legado");
  });
  it("preserva leitura após rotação e recusa chave errada e adulteração", () => {
    const antigo = criarCofreCertificado({ segredo: "a".repeat(32), chaveId: "a" });
    const cifrado = antigo.cifrar("teste privado");
    const novo = criarCofreCertificado({ segredo: "b".repeat(32), chaveId: "b", anteriores: { a: "a".repeat(32) } });
    expect(novo.decifrar(cifrado)).toBe("teste privado");
    expect(novo.cifrar("novo")).toMatch(/^k1:b:/);
    expect(() => criarCofreCertificado({ segredo: "b".repeat(32), chaveId: "b" }).decifrar(cifrado)).toThrow();
    expect(() => antigo.decifrar(cifrado.replace("k1:a:", "k1:b:"))).toThrow();
  });
});
