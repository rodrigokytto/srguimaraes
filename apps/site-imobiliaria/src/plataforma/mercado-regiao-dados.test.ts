import { describe, expect, it } from "vitest";
import {
  ANUNCIOS_MERCADO_TGA,
  IMOBILIARIAS_TANGARA_SERRA,
  IMOVEIS_NOSSOS_INICIAIS,
  normalizarBairroTga,
  obterNomeConcorrente,
} from "./dados-concorrentes-tga";

describe("Inteligência de Mercado Real · Tangará da Serra (MT)", () => {
  it("carrega o acervo auditado de mais de 2.000 anúncios concorrentes", () => {
    expect(ANUNCIOS_MERCADO_TGA.length).toBeGreaterThan(2000);
    const ativos = ANUNCIOS_MERCADO_TGA.filter((a) => a.status === "ativo");
    const novos = ANUNCIOS_MERCADO_TGA.filter((a) => a.status === "novo");
    const retirados = ANUNCIOS_MERCADO_TGA.filter((a) => a.status === "retirado");

    expect(ativos.length).toBeGreaterThan(1000);
    expect(novos.length).toBeGreaterThan(300);
    expect(retirados.length).toBeGreaterThan(100);
  });

  it("garante a integridade dos dados de imobiliárias e construtoras mapeadas", () => {
    expect(IMOBILIARIAS_TANGARA_SERRA.length).toBeGreaterThanOrEqual(20);
    const ids = IMOBILIARIAS_TANGARA_SERRA.map((i) => i.id);
    expect(ids).toContain("pompeu");
    expect(ids).toContain("edna-telles");
    expect(ids).toContain("realize");
    expect(ids).toContain("andry");
    expect(ids).toContain("moradda");
  });

  it("normaliza os bairros centrais e periféricos de Tangará da Serra", () => {
    expect(normalizarBairroTga("JARDIM TARUMA")).toBe("Jardim Tarumã");
    expect(normalizarBairroTga("centro")).toBe("Centro");
    expect(normalizarBairroTga("PARQUE DO BOSQUE")).toBe("Parque do Bosque");
    expect(normalizarBairroTga("Jd Europa")).toBe("Jardim Europa");
    expect(normalizarBairroTga("Tangará II")).toBe("Jardim Tangará II");
  });

  it("resolve nomes amigáveis para todas as fontes", () => {
    expect(obterNomeConcorrente("pompeu")).toBe("Pompeu Imobiliária");
    expect(obterNomeConcorrente("andry")).toBe("Andry Imobiliária");
    expect(obterNomeConcorrente("edna-telles")).toBe("Edna Telles Imóveis");
  });

  it("valida acervo próprio inicial com propriedades registradas", () => {
    expect(IMOVEIS_NOSSOS_INICIAIS.length).toBeGreaterThan(100);
  });
});
