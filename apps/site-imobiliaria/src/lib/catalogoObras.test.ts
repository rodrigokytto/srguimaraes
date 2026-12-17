import { describe, expect, it } from "vitest";
import {
  buscarCatalogo,
  extrairTokens,
  ITEM_OUTROS_SOBMEDIDA,
  type ItemCatalogoFiscal,
  normalizarTexto,
  stemTermo,
} from "./catalogoObras";

describe("Motor de Catálogo & Busca Inteligente Resolve Guimarães", () => {
  it("deve normalizar texto removendo acentos e pontuação", () => {
    expect(normalizarTexto("Troca de Lâmpadas Elétricas & Iluminação!")).toBe("troca de lampadas eletricas iluminacao");
    expect(normalizarTexto("Pressurização de Água SAMAE (42°C)")).toBe("pressurizacao de agua samae 42 c");
  });

  it("deve aplicar stem básico para plurais em português", () => {
    expect(stemTermo("lampadas")).toBe("lampada");
    expect(stemTermo("chuveiros")).toBe("chuveiro");
    expect(stemTermo("disjuntores")).toBe("disjuntor");
    expect(stemTermo("torneiras")).toBe("torneira");
    expect(stemTermo("instalacoes")).toBe("instalacao");
  });

  it("deve extrair tokens úteis ignorando stop-words", () => {
    const tokens = extrairTokens("troca de lâmpada na sala de estar");
    expect(tokens).toContain("troca");
    expect(tokens).toContain("lampada");
    expect(tokens).toContain("sala");
    expect(tokens).not.toContain("de");
    expect(tokens).not.toContain("na");
  });

  it("deve encontrar itens quando o cliente busca 'troca de lampada' mesmo com variações de acento e plural", () => {
    const baseMock: ItemCatalogoFiscal[] = [
      {
        id: "mat-001",
        cod: "SINAPI-45123",
        tipo: "material",
        cat: "Iluminação",
        desc: "LÂMPADA LED 10 W BIVOLT BRANCA, FORMATO TRADICIONAL (BASE E27)",
        un: "UN",
        preco: 4.5,
        ncm: "9405.11.90",
        cfop: "5.102",
        cnae: "4744-0/99",
        issqn: 0,
        icms: 17,
        csosn: "102",
        pis: 1.65,
        cofins: 7.6,
        conta: "1.1.05.01.001",
        tags: ["lampada", "led", "e27", "iluminacao"],
      },
      {
        id: "srv-001",
        cod: "RESOLVE-ELE-01",
        tipo: "servico",
        cat: "Instalações Elétricas",
        desc: "Troca e Instalação de Lâmpadas, Plafons, Spots e Fitas LED",
        un: "UN",
        preco: 65.0,
        ncm: "N/A (Serviço LC 116/03 - Subitem 07.02)",
        lc116: "07.02",
        cfop: "5.933",
        cnae: "4321-5/00",
        issqn: 2.0,
        icms: 0,
        csosn: "102",
        pis: 1.65,
        cofins: 7.6,
        conta: "3.1.01.01.001",
        tags: ["troca de lampada", "troca de lampadas", "trocar lampada", "iluminacao"],
      },
      {
        id: "mat-002",
        cod: "SINAPI-88990",
        tipo: "material",
        cat: "Instalações Hidráulicas",
        desc: "TORNEIRA DE PAREDE PARA PIA DE COZINHA 1/2 POL",
        un: "UN",
        preco: 45.0,
        ncm: "8481.80.19",
        cfop: "5.102",
        cnae: "4744-0/99",
        issqn: 0,
        icms: 17,
        csosn: "102",
        pis: 1.65,
        cofins: 7.6,
        conta: "1.1.05.01.001",
      },
      ITEM_OUTROS_SOBMEDIDA,
    ];

    // Busca sem acento e no singular
    const resultados = buscarCatalogo(baseMock, "troca de lampada");
    expect(resultados.length).toBeGreaterThanOrEqual(2);
    // O serviço de troca deve ser o primeiro resultado devido a match de tokens + tag + tipo serviço
    expect(resultados[0]!.item.id).toBe("srv-001");
    expect(resultados[0]!.item.ncm).toBe("N/A (Serviço LC 116/03 - Subitem 07.02)");
    expect(resultados[0]!.item.issqn).toBe(2.0);
    expect(resultados[0]!.item.cfop).toBe("5.933");
  });

  it("deve encontrar e manter dados fiscais completos do item 'Outros / Sob Medida'", () => {
    expect(ITEM_OUTROS_SOBMEDIDA.ncm).toBe("9999.99.99");
    expect(ITEM_OUTROS_SOBMEDIDA.lc116).toBe("07.05");
    expect(ITEM_OUTROS_SOBMEDIDA.cnae).toBe("4330-4/99");
    expect(ITEM_OUTROS_SOBMEDIDA.issqn).toBe(2.0);
    expect(ITEM_OUTROS_SOBMEDIDA.cfop).toBe("5.933");

    const resultados = buscarCatalogo([ITEM_OUTROS_SOBMEDIDA], "serviço sob medida");
    expect(resultados.length).toBe(1);
    expect(resultados[0]!.item.id).toBe("srv-outros-sobmedida");
  });
});
