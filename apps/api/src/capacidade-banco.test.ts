import { conectar } from "@plataforma/db";
import { expect, it } from "vitest";
import { opcoesPoolBanco } from "./capacidade-banco.ts";

it("recusa orçamento de pool ausente em texto inválido ou acima do teto operacional", () => {
  expect(opcoesPoolBanco({})).toEqual({ maximoConexoes: 3, esperaConexaoMs: 15000 });
  expect(opcoesPoolBanco({ DB_POOL_MAX: "2" })).toEqual({ maximoConexoes: 2, esperaConexaoMs: 15000 });
  for (const DB_POOL_MAX of ["", "0", "-1", "1.5", "21", "infinito"])
    expect(() => opcoesPoolBanco({ DB_POOL_MAX })).toThrow();
  for (const esperaConexaoMs of [0, 999, 30001, 1.5, Infinity])
    expect(() => conectar("postgres://nao-conectar", { esperaConexaoMs })).toThrow("Espera por conexão");
  for (const maximoConexoes of [0, -1, 1.5, 101, Infinity])
    expect(() => conectar("postgres://nao-conectar", { maximoConexoes })).toThrow("Limite de conexões inválido.");
});
