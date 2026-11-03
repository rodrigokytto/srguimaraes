import { describe, expect, it } from "vitest";
import { campoDaPendencia } from "./pendencias-captacao";

describe("atalhos das pendências de captação", () => {
  it("leva os itens do modelo a seus campos, sem confundir residência e imóvel", () => {
    expect(campoDaPendencia("Código do imóvel")).toBe("Referência do imóvel (código)");
    expect(campoDaPendencia("Residência do proprietário")).toBe("Endereço do proprietário");
    expect(campoDaPendencia("Endereço privado do imóvel")).toBe("Endereço privado do imóvel");
    expect(campoDaPendencia("Existência de cônjuge")).toBe("Possui cônjuge ou companheiro?");
    expect(campoDaPendencia("Descrição do imóvel")).toBe("Descrição completa do imóvel");
    expect(campoDaPendencia("Área construída")).toBe("Área construída (m²)");
  });
});
