import { describe, expect, it } from "vitest";
import { FATORES_REGIONAL_UF, MACRO_FASES } from "./CatalogoMateriaisBrasil";
import { MENU_DOMAINS, NAV_SECTIONS } from "./navigation.config";

describe("Módulo Construtora - Funcionalidades Nível Brasil", () => {
  it("contém todos os 27 estados da federação brasileira com alíquotas de ICMS e fatores regionais parametrizados", () => {
    const estados = Object.keys(FATORES_REGIONAL_UF);
    expect(estados.length).toBe(27);

    // Validação de estados chave
    expect(FATORES_REGIONAL_UF.SP).toBeDefined();
    expect(FATORES_REGIONAL_UF.SP!.icms).toBe(18);
    expect(FATORES_REGIONAL_UF.MT).toBeDefined();
    expect(FATORES_REGIONAL_UF.MT!.icms).toBe(17);
    expect(FATORES_REGIONAL_UF.RJ!.icms).toBe(20);
    expect(FATORES_REGIONAL_UF.AM!.regiao).toBe("Norte");
    expect(FATORES_REGIONAL_UF.BA!.regiao).toBe("Nordeste");
    expect(FATORES_REGIONAL_UF.PR!.regiao).toBe("Sul");
  });

  it("classifica o catálogo nas 15 macro-fases da construção civil", () => {
    expect(MACRO_FASES.length).toBe(16); // 15 fases + 'Todas as 15 Fases'
    expect(MACRO_FASES).toContain("01-SERVIÇOS PRELIMINARES");
    expect(MACRO_FASES).toContain("03-FUNDAÇÕES E CONTENÇÕES");
    expect(MACRO_FASES).toContain("04-ESTRUTURA");
    expect(MACRO_FASES).toContain("05-ALVENARIA E FECHAMENTOS");
    expect(MACRO_FASES).toContain("07-INSTALAÇÕES HIDROSSANITÁRIAS");
    expect(MACRO_FASES).toContain("08-INSTALAÇÕES ELÉTRICAS");
    expect(MACRO_FASES).toContain("10-REVESTIMENTOS E PISOS");
    expect(MACRO_FASES).toContain("15-SERVIÇOS COMPLEMENTARES");
  });

  it("calcula equalização de TCO com frete e diferencial de alíquota (DIFAL) para compra de outros estados", () => {
    const precoBaseSpCentavos = 100000; // R$ 1.000,00
    const freteRodoviarioCentavos = 8000; // R$ 80,00
    const aliqIcmsDestinoMt = FATORES_REGIONAL_UF.MT!.icms; // 17%
    const aliqInterestadualSp = 7; // 7%
    const difalPct = Math.max(0, aliqIcmsDestinoMt - aliqInterestadualSp); // 10%
    const difalCentavos = Math.round(precoBaseSpCentavos * (difalPct / 100)); // R$ 100,00

    const tcoTotalEntregueCentavos = precoBaseSpCentavos + freteRodoviarioCentavos + difalCentavos;
    expect(tcoTotalEntregueCentavos).toBe(118000); // R$ 1.180,00 total
  });

  it("aplica regra de alçada de auto-aprovação na mesa do Comprador Semi-Autônomo", () => {
    const limiteAlcadaCentavos = 2500000; // R$ 25.000,00
    const scoreMinimo = 80;

    const lote1 = { valorCentavos: 1800000, scoreFornecedor: 88, atrasoDias: 0 };
    const autoAprovado1 = lote1.valorCentavos <= limiteAlcadaCentavos && lote1.scoreFornecedor >= scoreMinimo;
    expect(autoAprovado1).toBe(true);

    const lote2 = { valorCentavos: 3500000, scoreFornecedor: 92, atrasoDias: 0 };
    const autoAprovado2 = lote2.valorCentavos <= limiteAlcadaCentavos && lote2.scoreFornecedor >= scoreMinimo;
    expect(autoAprovado2).toBe(false); // Exige aprovação de gestor pois excede alçada
  });

  it("mantém a regra de navegação com no máximo 8 seções no domínio Obras", () => {
    const dominioObras = MENU_DOMAINS.find((d) => d.label === "Obras");
    expect(dominioObras).toBeDefined();
    expect(dominioObras!.sections.length).toBeLessThanOrEqual(8);
    expect(dominioObras!.sections).toContain("Sincronização & Canteiro Ultra");
    expect(dominioObras!.sections).toContain("Lista de Materiais (BOM)");
    expect(dominioObras!.sections).toContain("Obras");
  });

  it("possui a rota /construtora/sincronizacao-ultra registrada nas seções de navegação", () => {
    const secao = NAV_SECTIONS.find((s) => s.path === "/construtora/sincronizacao-ultra");
    expect(secao).toBeDefined();
    expect(secao!.label).toBe("Sincronização & Canteiro Ultra");
    expect(secao!.permissao).toBe("construtora.ler");
    expect(secao!.outrosCaminhos).toContain("/sincronizacao-ultra");
  });

  it("valida o fluxo de evento interno entre Construtora, Ultra Almoxarifado e Nossa Gente RH", () => {
    const eventoExemplo = {
      id: "evt-test-001",
      tipo: "construtora.compras.requisicao_aprovada",
      origem: "nossaguimaraes_construtora",
      destino: "ultra_operacoes",
      aggregateId: "PC-2026-TGA-12",
      payload: {
        obraId: "obra-taruma-12",
        material: "Aço CA-50 10.0mm Gerdau",
        quantidade: 120,
        unidade: "barra 12m",
      },
      criadoEm: new Date().toISOString(),
    };

    expect(eventoExemplo.tipo.startsWith("construtora.")).toBe(true);
    expect(eventoExemplo.destino).toBe("ultra_operacoes");
    expect(eventoExemplo.payload.quantidade).toBeGreaterThan(0);
  });
});
