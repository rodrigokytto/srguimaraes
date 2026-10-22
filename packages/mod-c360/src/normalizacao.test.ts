import { describe, expect, it } from "vitest";
import {
  calcularChaves,
  chaveEndereco,
  foneticaNome,
  foneticaPalavra,
  jaroWinkler,
  normalizarEmailC360,
  normalizarNome,
  normalizarTelefone,
} from "./normalizacao.ts";

describe("normalização de nomes", () => {
  it("tira acento, sufixo societário e partículas", () => {
    expect(normalizarNome("Óticas  São João LTDA.")).toBe("oticas sao joao");
    expect(normalizarNome("Construtora Alfa S/A")).toBe("construtora alfa");
    expect(normalizarNome("Construtora Alfa S.A.")).toBe("construtora alfa");
    expect(normalizarNome("Padaria Beta ME")).toBe("padaria beta");
    expect(normalizarNome("Maria da Conceição dos Santos")).toBe("maria conceicao santos");
    expect(normalizarNome("Comércio Gama EIRELI - EPP")).toBe("comercio gama");
  });
});

describe("fonética brasileira", () => {
  const iguais: Array<[string, string]> = [
    ["Souza", "Sousa"],
    ["Luiz", "Luis"],
    ["Thiago", "Tiago"],
    ["Felipe", "Philipe"],
    ["Walter", "Valter"],
    ["Cristina", "Christina"],
    ["Rodrigues", "Rodriguez"],
    ["Gonçalves", "Goncalves"],
    ["Ketlin", "Quetlin"],
    ["Jeferson", "Geferson"],
    ["Ana", "Anna"],
  ];
  it.each(iguais)("%s soa como %s", (a, b) => {
    expect(foneticaPalavra(a)).toBe(foneticaPalavra(b));
  });
  it("separa nomes que soam diferente", () => {
    expect(foneticaPalavra("Mário")).not.toBe(foneticaPalavra("Márcio"));
    expect(foneticaPalavra("Paulo")).not.toBe(foneticaPalavra("Pedro"));
  });
  it("aplica ao nome inteiro sem partículas", () => {
    expect(foneticaNome("Luiz de Souza")).toBe(foneticaNome("Luis Sousa"));
  });
});

describe("telefone E.164", () => {
  it("acrescenta o 9º dígito no celular antigo", () => {
    expect(normalizarTelefone("(65) 9999-1234")).toEqual({ e164: "+5565999991234", tipo: "celular" });
    expect(normalizarTelefone("+55 65 99999-1234")).toEqual({ e164: "+5565999991234", tipo: "celular" });
    expect(normalizarTelefone("065 99999 1234")?.e164).toBe("+5565999991234");
  });
  it("mantém fixo e recusa inválido", () => {
    expect(normalizarTelefone("(65) 3322-1234")).toEqual({ e164: "+556533221234", tipo: "fixo" });
    expect(normalizarTelefone("1234")).toBeNull();
    expect(normalizarTelefone("(00) 99999-1234")).toBeNull();
  });
});

describe("e-mail", () => {
  it("valida e marca descartável", () => {
    expect(normalizarEmailC360(" Cliente@Exemplo.com.br ")).toEqual({
      email: "cliente@exemplo.com.br",
      descartavel: false,
    });
    expect(normalizarEmailC360("teste@mailinator.com")?.descartavel).toBe(true);
    expect(normalizarEmailC360("sem-arroba")).toBeNull();
  });
});

describe("endereço", () => {
  it("abreviações e extenso caem na mesma chave", () => {
    const a = chaveEndereco("R. das Flores, 120 - Centro, 78000-000");
    const b = chaveEndereco("Rua Flores nº 120 Centro CEP 78000000");
    expect(a?.chave).toBe(b?.chave);
    expect(a?.cep).toBe("78000000");
  });
  it("quadra e lote", () => {
    expect(chaveEndereco("Av. Brasil Q. 12 Lt. 4")?.chave).toBe(
      chaveEndereco("Avenida Brasil Quadra 12 Lote 4")?.chave,
    );
  });
});

describe("Jaro-Winkler", () => {
  it("vai de 0 a 1 e premia prefixo comum", () => {
    expect(jaroWinkler("martha", "marhta")).toBeCloseTo(0.961, 3);
    expect(jaroWinkler("abc", "abc")).toBe(1);
    expect(jaroWinkler("abc", "xyz")).toBe(0);
  });
});

describe("chaves do registro", () => {
  it("separa e-mail descartável e documento inválido", () => {
    const c = calcularChaves({
      nome: "João Teste",
      documento: "111.111.111-11",
      emails: ["joao@exemplo.com.br", "joao@mailinator.com"],
      telefones: ["65 9999-1234", "65 99999-1234"],
    });
    expect(c.documento).toBeNull();
    expect(c.documentoInvalido).toBe(true);
    expect(c.emails).toEqual(["joao@exemplo.com.br"]);
    expect(c.emailsDescartaveis).toEqual(["joao@mailinator.com"]);
    expect(c.telefones).toEqual(["+5565999991234"]);
  });
});
