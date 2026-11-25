import { describe, expect, it } from "vitest";
import { jaro, jaroWinkler, levenshtein, similaridadeTokens } from "./comparacao.ts";
import { analisarEmail, emailDescartavel, normalizarTelefone } from "./contatos.ts";
import { chaveEndereco } from "./endereco.ts";
import { metaphoneBR } from "./fonetica.ts";
import { normalizarNomeEmpresa, normalizarNomePessoa, removerAcentos, tokensNome } from "./texto.ts";

describe("normalização de nomes", () => {
  it("remove acentos e letras especiais", () => {
    expect(removerAcentos("João Ñúñez Gonçalves Straße")).toBe("Joao Nunez Goncalves Strasse");
  });
  it("normaliza nome de pessoa sem tratamento nem pontuação", () => {
    expect(normalizarNomePessoa("  Dr. JOSÉ   da Silva-Neto ")).toBe("jose da silva neto");
    expect(tokensNome("Maria das Graças de Souza")).toEqual(["maria", "gracas", "souza"]);
  });
  it("remove as formas jurídicas do nome da empresa", () => {
    expect(normalizarNomeEmpresa("Comercial Silva LTDA")).toBe("comercial silva");
    expect(normalizarNomeEmpresa("Comercial Silva - ME")).toBe("comercial silva");
    expect(normalizarNomeEmpresa("COMERCIAL SILVA EIRELI")).toBe("comercial silva");
    expect(normalizarNomeEmpresa("Comercial Silva Ltda. - EPP")).toBe("comercial silva");
    expect(normalizarNomeEmpresa("Agropecuária Boa Vista S/A")).toBe("agropecuaria boa vista");
    expect(normalizarNomeEmpresa("Silva & Filhos Comércio")).toBe("silva e filhos comercio");
  });
});

describe("fonética brasileira (MetaphoneBR)", () => {
  it.each([
    ["Thiago", "Tiago"],
    ["Luiz", "Luis"],
    ["Souza", "Sousa"],
    ["Walter", "Valter"],
    ["Rafael", "Raphael"],
    ["Heloísa", "Eloisa"],
    ["Kátia", "Cátia"],
    ["Gisele", "Jizele"],
    ["Thaís", "Taís"],
    ["Ygor", "Igor"],
  ])("%s soa como %s", (a, b) => {
    expect(metaphoneBR(a)).toBe(metaphoneBR(b));
  });
  it("mantém diferenças que importam (vogal final e consoantes)", () => {
    expect(metaphoneBR("Mariana")).not.toBe(metaphoneBR("Mariano"));
    expect(metaphoneBR("Pedro")).not.toBe(metaphoneBR("Paulo"));
    expect(metaphoneBR("Thiago Souza")).toBe("TIAGO SOUSA");
  });
});

describe("comparação de textos", () => {
  it("Levenshtein", () => {
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("", "abc")).toBe(3);
  });
  it("Jaro e Jaro-Winkler com os valores de referência", () => {
    expect(jaro("martha", "marhta")).toBeCloseTo(0.9444, 3);
    expect(jaroWinkler("martha", "marhta")).toBeCloseTo(0.9611, 3);
    expect(jaroWinkler("dixon", "dicksonx")).toBeCloseTo(0.8133, 3);
    expect(jaroWinkler("abc", "xyz")).toBe(0);
  });
  it("similaridade por palavras tolera palavra a mais", () => {
    expect(similaridadeTokens("mariana alves", "mariana a alves")).toBe(1);
    expect(similaridadeTokens("ana lima", "pedro lima")).toBeLessThan(0.8);
  });
});

describe("telefone E.164", () => {
  it("inclui o 9º dígito e valida o celular", () => {
    expect(normalizarTelefone("(65) 9999-1234")).toEqual({
      e164: "+5565900000001",
      tipo: "celular",
      nonoDigitoIncluido: true,
    });
    expect(normalizarTelefone("+55 65 90000-0001")).toEqual({
      e164: "+5565900000001",
      tipo: "celular",
      nonoDigitoIncluido: false,
    });
  });
  it("reconhece fixo e recusa número inexistente", () => {
    expect(normalizarTelefone("(65) 3326-4004")?.tipo).toBe("fixo");
    expect(normalizarTelefone("(65) 0000-0000")).toBeNull();
    expect(normalizarTelefone("123")).toBeNull();
  });
});

describe("e-mail", () => {
  it("valida o formato", () => {
    expect(analisarEmail(" Cliente@Exemplo.com.br ")?.email).toBe("cliente@exemplo.com.br");
    expect(analisarEmail("sem-arroba")).toBeNull();
    expect(analisarEmail("a..b@exemplo.com")).toBeNull();
    expect(analisarEmail("a@-exemplo.com")).toBeNull();
    expect(analisarEmail("a@exemplo.c")).toBeNull();
  });
  it("marca descartável e sugere correção sem trocar", () => {
    expect(emailDescartavel("x@mailinator.com")).toBe(true);
    expect(emailDescartavel("x@sub.yopmail.com")).toBe(true);
    expect(emailDescartavel("x@gmail.com")).toBe(false);
    expect(analisarEmail("maria@gmial.com")).toMatchObject({ email: "maria@gmial.com", sugestao: "maria@gmail.com" });
  });
});

describe("chave de endereço", () => {
  it("padroniza rua, número, quadra, lote e CEP", () => {
    const a = chaveEndereco({
      logradouro: "R. das Flores",
      numero: "120",
      complemento: "Qd. 3 Lt. 4",
      cep: "78300-100",
    });
    const b = chaveEndereco({
      logradouro: "Rua das Flores",
      numero: "nº 120",
      complemento: "Quadra 3 Lote 4",
      cep: "78300100",
    });
    expect(a).toBe("rua flores|120|q3|lt4|78300100");
    expect(b).toBe(a);
    expect(chaveEndereco({ logradouro: "Av. Brasil", numero: "45", cidade: "Tangará da Serra", uf: "MT" })).toBe(
      "av brasil|45|tangara da serra mt",
    );
    expect(chaveEndereco({ cep: "78300-100" })).toBeNull();
  });
});
