import { describe, expect, it } from "vitest";
import { cnpjValido, cpfValido, normalizarData, problemaCampo } from "./validacao.ts";

describe("validação de campos extraídos", () => {
  it("confere dígitos de CPF e CNPJ", () => {
    expect(cpfValido("000.000.014-06")).toBe(true);
    expect(cpfValido("111.444.777-36")).toBe(false);
    expect(cpfValido("000.000.000-00")).toBe(false);
    expect(cnpjValido("11.222.333/0001-81")).toBe(true);
    expect(cnpjValido("11.222.333/0001-00")).toBe(false);
    expect(cnpjValido("11111111111111")).toBe(false);
  });
  it("normaliza datas e recusa data inexistente", () => {
    expect(normalizarData("29/02/2024")).toBe("2024-02-29");
    expect(normalizarData("29/02/2026")).toBeNull();
    expect(normalizarData("2026-10-21")).toBe("2026-10-21");
    expect(normalizarData("21-10-2026")).toBeNull();
  });
  it("marca problema por tipo de campo", () => {
    const hoje = "2026-10-21";
    expect(problemaCampo("cpf", "000.000.014-06", hoje)).toBeNull();
    expect(problemaCampo("cpf", "123", hoje)).toMatch(/CPF/);
    expect(problemaCampo("cnpj_empregador", "11.222.333/0001-00", hoje)).toMatch(/CNPJ/);
    expect(problemaCampo("data_emissao", "22/10/2026", hoje)).toMatch(/futuro/);
    expect(problemaCampo("validade", "22/10/2030", hoje)).toBeNull();
    expect(problemaCampo("nome", "  ", hoje)).toMatch(/vazio/);
  });
});
