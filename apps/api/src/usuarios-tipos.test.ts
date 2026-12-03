import { describe, expect, it } from "vitest";
import { podeSerResponsavelAtendimento } from "./usuarios-tipos.ts";

describe("podeSerResponsavelAtendimento", () => {
  it("aceita corretor e gerente ativos, além de administrador e operação", () => {
    for (const perfil of ["administrador", "operacao", "gerente", "corretor"] as const) {
      expect(podeSerResponsavelAtendimento({ ativo: true, perfil })).toBe(true);
    }
  });

  it("recusa quem está inativo, mesmo sendo corretor", () => {
    expect(podeSerResponsavelAtendimento({ ativo: false, perfil: "corretor" })).toBe(false);
  });

  it("recusa perfis sem atendimento da imobiliária", () => {
    for (const perfil of ["cliente", "financeiro", "otica_atendente", "consulta"] as const) {
      expect(podeSerResponsavelAtendimento({ ativo: true, perfil })).toBe(false);
    }
  });

  it("aceita quando o perfil de atendimento é um dos perfis adicionais", () => {
    expect(podeSerResponsavelAtendimento({ ativo: true, perfil: "financeiro", perfis: ["corretor"] })).toBe(true);
  });
});
