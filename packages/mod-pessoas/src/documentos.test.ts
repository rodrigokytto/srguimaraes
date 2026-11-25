import { describe, expect, it } from "vitest";
import { cnpjValido, cpfValido, normalizarDocumento, normalizarEmail, normalizarTelefoneBR } from "./documentos.ts";

describe("documentos", () => {
  it("valida CPF", () => {
    expect(cpfValido("000.000.012-44")).toBe(true);
    expect(cpfValido("529.982.247-24")).toBe(false);
    expect(cpfValido("111.111.111-11")).toBe(false);
  });

  it("valida CNPJ", () => {
    expect(cnpjValido("11.222.333/0001-81")).toBe(true);
    expect(cnpjValido("11.222.333/0001-80")).toBe(false);
  });

  it("valida o CNPJ alfanumérico (IN RFB 2.229/2024)", () => {
    expect(cnpjValido("12.ABC.345/01DE-35")).toBe(true);
    expect(cnpjValido("12abc34501de35")).toBe(true);
    expect(cnpjValido("12.ABC.345/01DE-34")).toBe(false);
    expect(normalizarDocumento("12.ABC.345/01DE-35")).toEqual({ tipo: "PJ", documento: "12ABC34501DE35" });
  });

  it("normaliza documento e identifica o tipo", () => {
    expect(normalizarDocumento("000.000.012-44")).toEqual({ tipo: "PF", documento: "00000001244" });
    expect(normalizarDocumento("11222333000181")).toEqual({ tipo: "PJ", documento: "11222333000181" });
    expect(normalizarDocumento("123")).toBeNull();
  });

  it("normaliza telefone para E.164 e inclui o nono dígito", () => {
    expect(normalizarTelefoneBR("(65) 90000-0001")).toBe("+5565900000001");
    expect(normalizarTelefoneBR("+55 65 90000-0001")).toBe("+5565900000001");
    expect(normalizarTelefoneBR("065 3322-1100")).toBe("+5565900000001");
    expect(normalizarTelefoneBR("12")).toBeNull();
  });

  it("normaliza e-mail", () => {
    expect(normalizarEmail("  Cliente@Exemplo.COM ")).toBe("cliente@exemplo.com");
    expect(normalizarEmail("sem-arroba")).toBeNull();
  });
});
