import { describe, expect, it } from "vitest";
import { MENU_DOMAINS, NAV_SECTIONS } from "./navigation.config";
import {
  CIDADES_MT_FRONT,
  gerar6SugestoesInteligentes,
  LISTA_LOCAIS_34,
  obterInfoDistanciaLocalidadeFront,
  recalcularCestaParaLocalidade,
} from "./PainelCotacaoMultiLocais";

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

  it("contém a matriz com as 24 principais cidades de Mato Grosso para logística", () => {
    const chaves = Object.keys(CIDADES_MT_FRONT);
    expect(chaves.length).toBeGreaterThanOrEqual(24);

    expect(CIDADES_MT_FRONT["tangara da serra"]).toBeDefined();
    expect(CIDADES_MT_FRONT["tangara da serra"]?.distanciaKmHubTangara).toBe(0);

    expect(CIDADES_MT_FRONT["cuiaba"]).toBeDefined();
    expect(CIDADES_MT_FRONT["cuiaba"]?.distanciaKmHubTangara).toBe(240);

    expect(CIDADES_MT_FRONT["sinop"]).toBeDefined();
    expect(CIDADES_MT_FRONT["sinop"]?.distanciaKmHubTangara).toBe(480);

    expect(CIDADES_MT_FRONT["sorriso"]).toBeDefined();
    expect(CIDADES_MT_FRONT["campo novo do parecis"]).toBeDefined();
    expect(CIDADES_MT_FRONT["sapezal"]).toBeDefined();
    expect(CIDADES_MT_FRONT["barra do bugres"]).toBeDefined();
    expect(CIDADES_MT_FRONT["nova olimpia"]).toBeDefined();
    expect(CIDADES_MT_FRONT["nobres"]).toBeDefined();
  });

  it("calcula distâncias e regras fiscais para localidades de MT e outros estados", () => {
    const infoTangara = obterInfoDistanciaLocalidadeFront("Tangará da Serra", "MT");
    expect(infoTangara.distanciaKmHubTangara).toBe(0);
    expect(infoTangara.aliquotaInternaIcmsPct).toBe(17);

    const infoCuiaba = obterInfoDistanciaLocalidadeFront("Cuiabá", "MT");
    expect(infoCuiaba.distanciaKmHubTangara).toBe(240);
    expect(infoCuiaba.tempoTransitoHorasTangara).toBe(3.5);

    const infoSp = obterInfoDistanciaLocalidadeFront("São Paulo", "SP");
    expect(infoSp.uf).toBe("SP");
    expect(infoSp.distanciaKmHubTangara).toBeGreaterThan(1500);
  });

  it("recalcula a cesta de itens com fretes e DIFAL para qualquer cidade solicitada", () => {
    const itensTangara = recalcularCestaParaLocalidade("Tangará da Serra", "MT", "melhor_score");
    expect(itensTangara.length).toBe(5);

    for (const item of itensTangara) {
      // Sempre busca em 3 a 5 locais para cada item
      expect(item.propostas.length).toBeGreaterThanOrEqual(3);
      expect(item.propostas.length).toBeLessThanOrEqual(5);
      expect(item.marcaSolicitada).toBeTruthy();
      expect(item.modeloSolicitado).toBeTruthy();
      expect(item.locaisCotadosTotal).toBeGreaterThanOrEqual(3);
      expect(item.totalReferenciaSinapiCentavos).toBeGreaterThan(0);
      expect(item.economiaMaximaCentavos).toBeGreaterThanOrEqual(0);

      // Propostas de fornecedores de fora de MT devem conter DIFAL de 10%
      const propSp = item.propostas.find((p) => p.ufOrigem === "SP" && p.localCategoria === "marketplace");
      if (propSp) {
        expect(propSp.difalAliquotaPct).toBe(10);
        expect(propSp.difalValorCentavos).toBeGreaterThan(0);
      }

      // Propostas locais de MT não sofrem DIFAL
      const propMt = item.propostas.find((p) => p.ufOrigem === "MT");
      if (propMt) {
        expect(propMt.difalAliquotaPct).toBe(0);
        expect(propMt.difalValorCentavos).toBe(0);
      }
    }
  });

  it("gera as 6 Sugestões Estratégicas Inteligentes Guimarães com justificativa e economia", () => {
    const sugestoes = gerar6SugestoesInteligentes("Tangará da Serra", "MT", 1984850, 1744319, 240531, 12.1);

    expect(sugestoes.length).toBe(6);

    const tipos = sugestoes.map((s) => s.tipo);
    expect(tipos).toContain("menor_tco");
    expect(tipos).toContain("menor_prazo");
    expect(tipos).toContain("pacote_consolidado");
    expect(tipos).toContain("fabricante_direto");
    expect(tipos).toContain("otimizacao_tributaria");
    expect(tipos).toContain("substituicao_tecnica");

    for (const s of sugestoes) {
      expect(s.titulo).toBeTruthy();
      expect(s.categoriaRotulo).toBeTruthy();
      expect(s.destaqueBadge).toBeTruthy();
      expect(s.corDestaque).toBeTruthy();
      expect(s.valorEstimadoCentavos).toBeGreaterThan(0);
      expect(s.economiaEstimadaCentavos).toBeGreaterThanOrEqual(0);
      expect(s.fornecedoresIndicados.length).toBeGreaterThan(0);
      expect(s.justificativaTecnica).toBeTruthy();
      expect(s.vantagemCompetitiva).toBeTruthy();
      expect(s.acaoRecomendada).toBeTruthy();
    }
  });
});
