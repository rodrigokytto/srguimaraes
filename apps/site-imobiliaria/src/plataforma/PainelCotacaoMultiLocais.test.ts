import { describe, expect, it } from "vitest";
import { MENU_DOMAINS, NAV_SECTIONS } from "./navigation.config";
import { LISTA_LOCAIS_34 } from "./PainelCotacaoMultiLocais";

describe("Painel de Cotação Multi-Locais Frontend", () => {
  it("carrega a lista com 34 locais de cotação parametrizados", () => {
    expect(LISTA_LOCAIS_34.length).toBe(34);

    const mkts = LISTA_LOCAIS_34.filter((l) => l.categoria === "marketplace");
    expect(mkts.length).toBe(13);

    const fabs = LISTA_LOCAIS_34.filter((l) => l.categoria === "fabricante_direto");
    expect(fabs.length).toBe(9);

    const regMt = LISTA_LOCAIS_34.filter((l) => l.categoria === "regional_mt");
    expect(regMt.length).toBe(9);

    const gov = LISTA_LOCAIS_34.filter((l) => l.categoria === "governamental_oficial");
    expect(gov.length).toBe(3);
  });

  it("possui fornecedores estratégicos de Tangará da Serra e Mato Grosso", () => {
    const nomes = LISTA_LOCAIS_34.map((l) => l.nome);
    expect(nomes.some((n) => n.includes("Todimo"))).toBe(true);
    expect(nomes.some((n) => n.includes("Votorantim"))).toBe(true);
    expect(nomes.some((n) => n.includes("Gerdau"))).toBe(true);
    expect(nomes.some((n) => n.includes("Aço Tangará"))).toBe(true);
    expect(nomes.some((n) => n.includes("Usina Regional Parecis"))).toBe(true);
    expect(nomes.some((n) => n.includes("Madeireira & Formas Guaporé"))).toBe(true);
    expect(nomes.some((n) => n.includes("Casa das Tintas & Tintometria Tangará"))).toBe(true);
  });

  it("possui a rota /construtora/cotacao-multi-locais registrada no menu e domínios da plataforma", () => {
    const secao = NAV_SECTIONS.find((s) => s.path === "/construtora/cotacao-multi-locais");
    expect(secao).toBeDefined();
    expect(secao!.label).toBe("Cotação Multi-Locais (34 Redes)");
    expect(secao!.permissao).toBe("construtora.ler");

    const dominioObras = MENU_DOMAINS.find((d) => d.label === "Obras");
    expect(dominioObras).toBeDefined();
    expect(dominioObras!.sections).toContain("Cotação Multi-Locais (34 Redes)");
  });
});
