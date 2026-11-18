import { cpfValido } from "@plataforma/mod-pessoas";
import { describe, expect, it } from "vitest";
import { prepararColaboradorUisa } from "./importacao-uisa.ts";

const empresaId = "00000000-0000-4000-8360-00000000a002";
const colunas = [
  "ID Colaborador",
  "Colaborador",
  "CPF",
  "Col Data Nascimento",
  "Col Cep",
  "Estado",
  "RG",
  "Empresa",
  "Empresa",
];
// Identidade inteiramente fictícia, construída para exercitar os dígitos verificadores.
const valores = [
  "00123",
  "Pessoa Fictícia de Teste",
  "40120330504",
  "12/04/1988 00:00:00",
  "78300000",
  "mato grosso",
  "RG fictício",
  "1",
  "Empresa fictícia",
];

describe("migração operacional Empresa Fictícia", () => {
  it("preserva o ID, o documento válido e a data sem inventar consentimento ou papel comercial", () => {
    expect(cpfValido(valores[2]!)).toBe(true);
    const r = prepararColaboradorUisa({ colunas, valores, empresaId });
    expect(r.entrada).toMatchObject({
      idExterno: "00123",
      documento: valores[2],
      nascimento: "1988-04-12",
      tipo: "PF",
      sistema: "uisa_gt",
      vinculos: [],
      consentimentos: [],
      emails: [],
      telefones: [],
      verificados: [],
    });
    expect(r.entrada.endereco).toMatchObject({ cep: "78300000", uf: "MT" });
    expect(r.operacional).toEqual({ colunas, valores });
  });
  it("mantém todas as colunas originais, inclusive rótulos repetidos e RG, fora da entrada 360", () => {
    const r = prepararColaboradorUisa({ colunas, valores, empresaId });
    expect(r.operacional.colunas.filter((c) => c === "Empresa")).toHaveLength(2);
    expect(r.entrada).not.toHaveProperty("RG");
  });
  it.each(["00000000000", "123", "12345678900"])("recusa documento inválido sem expor seu valor", (cpf) => {
    const v = [...valores];
    v[2] = cpf;
    expect(() => prepararColaboradorUisa({ colunas, valores: v, empresaId })).toThrow("CPF inválido na origem");
  });
  it("não transforma matrícula em nome nem cria uma pessoa sem ID de origem", () => {
    const v = [...valores];
    v[1] = "0123456";
    expect(() => prepararColaboradorUisa({ colunas, valores: v, empresaId })).toThrow("Nome sem identificação");
    v[1] = valores[1]!;
    v[0] = "";
    expect(() => prepararColaboradorUisa({ colunas, valores: v, empresaId })).toThrow("ID de origem ausente");
  });
  it("recusa layout ambíguo ou truncado e data impossível", () => {
    expect(() =>
      prepararColaboradorUisa({ colunas: [...colunas, "CPF"], valores: [...valores, valores[2]!], empresaId }),
    ).toThrow("Coluna CPF ambígua");
    expect(() => prepararColaboradorUisa({ colunas, valores: valores.slice(1), empresaId })).toThrow(
      "Layout incompleto",
    );
    const v = [...valores];
    v[3] = "31/02/2000 00:00:00";
    expect(() => prepararColaboradorUisa({ colunas, valores: v, empresaId })).toThrow("Nascimento inválido");
  });
  it("preserva ausência de nascimento e endereço sem fabricar dados", () => {
    const v = [...valores];
    v[3] = "";
    v[4] = "";
    v[5] = "";
    const r = prepararColaboradorUisa({ colunas, valores: v, empresaId });
    expect(r.entrada.nascimento).toBeUndefined();
    expect(r.entrada.endereco).toBeUndefined();
  });
  it("preserva número com observação longa no complemento e sinaliza a revisão", () => {
    const c = [...colunas, "Col Numero"];
    const numero = "Sem número, entrada pela rua lateral";
    const r = prepararColaboradorUisa({ colunas: c, valores: [...valores, numero], empresaId });
    expect(r.entrada.endereco?.numero).toBeUndefined();
    expect(r.entrada.endereco?.complemento).toBe(numero);
    expect(r.pendencias).toEqual(["endereco.numero_longo_preservado_no_complemento"]);
    expect(r.operacional.valores.at(-1)).toBe(numero);
  });
});
