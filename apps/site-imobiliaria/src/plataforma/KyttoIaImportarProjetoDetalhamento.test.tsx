import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";
import KyttoIaImportarProjetoDetalhamento from "./KyttoIaImportarProjetoDetalhamento";
import {
  carregarEstadoPacote,
  criarProjetoInicialFallback,
  obterPacoteHomologado,
  PACOTE_CASA_PATIO_420,
  PACOTE_CASA_POPULAR_48,
  salvarEstadoPacote,
  salvarIdPacoteAtivo,
} from "./kytto-ia-projeto/pacotesEngenhariaKyttoIa";

describe("KyttoIaImportarProjetoDetalhamento & Pacotes Independentes", () => {
  beforeEach(() => {
    // Garante que o pacote ativo padrão seja Casa Popular
    salvarIdPacoteAtivo(PACOTE_CASA_POPULAR_48.id);
  });

  it("deve renderizar a interface oficial com o Seletor Visual dos Dois Pacotes Independentes", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <KyttoIaImportarProjetoDetalhamento />
      </MemoryRouter>,
    );

    // Identidade Guimarães Construtora
    expect(html).toContain("Engenharia de Projetos IA · Guimarães Construtora");

    // Título do seletor visual independente
    expect(html).toContain("Pacotes de Engenharia Homologados (Isolamento Total entre Execuções)");

    // Dois pacotes presentes no seletor
    expect(html).toContain("Casa Popular - Habitação Econômica 48m² (MCMV)");
    expect(html).toContain("Casa Pátio - Residência Contemporânea Alto Padrão 420m²");
    expect(html).toContain("PROJ-CASA-POPULAR-48");
    expect(html).toContain("PROJ-CASA-PATIO-420");
  });

  it("deve preservar a pendência de medição física de +1,65 m² na Casa Popular", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <KyttoIaImportarProjetoDetalhamento />
      </MemoryRouter>,
    );

    // Pendência de medição in loco (49,65 m² vs 48,00 m²)
    expect(html).toContain("49,65 m²");
    expect(html).toContain("+1,65 m²");
    expect(html).toContain("Pendência de Medição");
    expect(html).toContain("Memorial_Descritivo_Casa_Popular_48m2_R01.pdf");
  });

  it("deve registrar o status honesto por disciplina e listar os documentos faltantes quando a entrada for por Memorial", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <KyttoIaImportarProjetoDetalhamento />
      </MemoryRouter>,
    );

    // Seção de auditoria técnica
    expect(html).toContain("Auditoria Técnica por Disciplina &amp; Rastreabilidade de Entrada");
    expect(html).toContain("Honestidade Técnica");
    expect(html).toContain("Memorial Descritivo sem pranchas executivas enviadas");
    expect(html).toContain("Documentos Faltantes para Homologação Executiva (5 itens)");

    // Disciplinas listadas
    expect(html).toContain("Arquitetura");
    expect(html).toContain("Estrutural");
    expect(html).toContain("Hidrossanitário");
    expect(html).toContain("Elétrico");
    expect(html).toContain("Geotecnia (Sondagem SPT)");

    // Marcas abertas/sugeridas
    expect(html).toContain("Sugerida SINAPI (Aberta)");
  });

  it("deve sincronizar perfeitamente custos, padrões e piscina segregada da Casa Pátio", () => {
    // Simula troca para a Casa Pátio via persistência
    salvarIdPacoteAtivo(PACOTE_CASA_PATIO_420.id);

    const pacotePatio = obterPacoteHomologado(PACOTE_CASA_PATIO_420.id);
    expect(pacotePatio.areaConstruidaM2).toBe(420.0);
    expect(pacotePatio.piscinaSegregada).toBeDefined();
    expect(pacotePatio.piscinaSegregada?.areaM2).toBe(32.0);
    expect(pacotePatio.piscinaSegregada?.valorCentavos).toBe(8500000); // R$ 85.000,00
    expect(pacotePatio.marcasAprovadas).toBe(true);

    const html = renderToStaticMarkup(
      <MemoryRouter>
        <KyttoIaImportarProjetoDetalhamento />
      </MemoryRouter>,
    );

    // Área coberta 420 m²
    expect(html).toContain("420");
    // Piscina segregada orçada à parte
    expect(html).toContain("Piscina Segregada");
    expect(html).toContain("85.000,00");
    // Acervo completo
    expect(html).toContain("Casa_Patio_420m_Executivo_R03.ifc");
  });

  it("não deve conter qualquer referência residual a Chalé das Mães ou Haras", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <KyttoIaImportarProjetoDetalhamento />
      </MemoryRouter>,
    );

    expect(html.toLowerCase()).not.toContain("chalé das mães");
    expect(html.toLowerCase()).not.toContain("chale das maes");
    expect(html.toLowerCase()).not.toContain("haras");
  });

  it("deve validar o fallback e a integridade matemática da Curva ABC e Parecer", () => {
    const fallbackPop = criarProjetoInicialFallback(PACOTE_CASA_POPULAR_48.id);
    expect(fallbackPop.resumoFinanceiro.totalGeralCentavos).toBe(10464000); // R$ 104.640,00
    expect(fallbackPop.resumoFinanceiro.custoPorM2Centavos).toBe(218000); // R$ 2.180,00/m²
    expect(fallbackPop.parecerGeralKyttoIa).toContain("104.640,00");
    expect(fallbackPop.parecerGeralKyttoIa).toContain("2.180,00");
    expect(fallbackPop.parecerGeralKyttoIa).toContain("+1,65 m²");

    const fallbackPatio = criarProjetoInicialFallback(PACOTE_CASA_PATIO_420.id);
    expect(fallbackPatio.resumoFinanceiro.totalGeralCentavos).toBe(212200000); // R$ 2.122.000,00
    expect(fallbackPatio.resumoFinanceiro.custoPorM2Centavos).toBe(485000); // R$ 4.850,00/m²
    expect(fallbackPatio.parecerGeralKyttoIa).toContain("2.037.000,00");
    expect(fallbackPatio.parecerGeralKyttoIa).toContain("85.000,00");
    expect(fallbackPatio.parecerGeralKyttoIa).toContain("2.122.000,00");
  });

  it("deve garantir persistência e recuperação fiel no localStorage (simulação F5)", () => {
    // 1. Salva estado personalizado da Casa Popular
    salvarEstadoPacote(PACOTE_CASA_POPULAR_48.id, {
      areaM2: 48,
      nomeObra: "Casa Popular 48m² - Teste F5",
      padraoSelecionado: "mcmv",
    });

    // 2. Salva estado personalizado da Casa Pátio
    salvarEstadoPacote(PACOTE_CASA_PATIO_420.id, {
      areaM2: 420,
      nomeObra: "Casa Pátio 420m² - Teste F5",
      padraoSelecionado: "alto_padrao",
    });

    // 3. Recupera isoladamente sem colisão
    const estadoPop = carregarEstadoPacote(PACOTE_CASA_POPULAR_48.id);
    const estadoPatio = carregarEstadoPacote(PACOTE_CASA_PATIO_420.id);

    expect(estadoPop.nomeObra).toBe("Casa Popular 48m² - Teste F5");
    expect(estadoPop.padraoSelecionado).toBe("mcmv");

    expect(estadoPatio.nomeObra).toBe("Casa Pátio 420m² - Teste F5");
    expect(estadoPatio.padraoSelecionado).toBe("alto_padrao");
  });
});
