import { describe, expect, it } from "vitest";
import {
  buscarImoveisPorSimilaridadeMulticriterio,
  calcularDistanciaHaversineKm,
  calcularSimilaridadeCosseno,
  emitirTermoCoCorretagem,
  extrairDadosImovelPorTextoOuMatricula,
  type ImovelVetorizavel,
} from "./imobiliaria-avancada.js";

describe("Módulo Imobiliária Avançada - Casa Nova Kytto (Similaridade, Parser e Parcerias)", () => {
  // 1. Testes de Geometria e Similaridade Matemática
  it("1. Calcula distância Haversine com precisão entre bairros de Tangará da Serra MT", () => {
    // Centro (-14.6231, -57.4912) até Jardim Tarumã (-14.6150, -57.4820)
    const dist = calcularDistanciaHaversineKm(-14.6231, -57.4912, -14.615, -57.482);
    expect(dist).toBeGreaterThan(0.5);
    expect(dist).toBeLessThan(3.0);
  });

  it("2. Calcula similaridade de cosseno exata entre vetores", () => {
    const v1 = [1, 2, 3];
    const v2 = [1, 2, 3];
    const cos1 = calcularSimilaridadeCosseno(v1, v2);
    expect(Math.round(cos1 * 100) / 100).toBe(1.0);

    const v3 = [1, 0, 0];
    const v4 = [0, 1, 0];
    const cosOrtogonal = calcularSimilaridadeCosseno(v3, v4);
    expect(cosOrtogonal).toBe(0.0);
  });

  it("3. Busca imóveis por similaridade multicritério ordenando por compatibilidade", () => {
    const acervo: ImovelVetorizavel[] = [
      {
        id: "IMOB-01",
        codigoReferencia: "CA-101",
        titulo: "Casa Ampla no Tarumã",
        tipo: "casa",
        bairro: "Jardim Tarumã",
        precoVendaCentavos: 52000000, // R$ 520.000,00
        areaPrivativaM2: 160,
        quartos: 3,
        suites: 1,
        vagas: 2,
      },
      {
        id: "IMOB-02",
        codigoReferencia: "AP-202",
        titulo: "Apartamento Centro Compacto",
        tipo: "apartamento",
        bairro: "Centro",
        precoVendaCentavos: 28000000, // R$ 280.000,00
        areaPrivativaM2: 65,
        quartos: 2,
        suites: 0,
        vagas: 1,
      },
      {
        id: "IMOB-03",
        codigoReferencia: "SO-303",
        titulo: "Sobrado Alto Padrão Buritis",
        tipo: "sobrado",
        bairro: "Jardim Buritis",
        precoVendaCentavos: 95000000, // R$ 950.000,00
        areaPrivativaM2: 280,
        quartos: 4,
        suites: 2,
        vagas: 3,
      },
    ];

    const resultados = buscarImoveisPorSimilaridadeMulticriterio(
      acervo,
      {
        precoAlvoCentavos: 50000000, // Procura ~500k
        areaAlvoM2: 150,
        quartosAlvo: 3,
        suitesAlvo: 1,
        vagasAlvo: 2,
        bairroPreferencia: "Jardim Tarumã",
      },
      3,
    );

    expect(resultados.length).toBe(3);
    // A casa do Tarumã deve ser a primeira por extrema similaridade de perfil e localização
    expect(resultados[0]!.imovel.codigoReferencia).toBe("CA-101");
    expect(resultados[0]!.scoreSimilaridadePct).toBeGreaterThan(85);
    expect(resultados[0]!.componentesExplicabilidade.compatibilidadePrecoPct).toBeGreaterThan(90);
  });

  // 2. Testes de Parser Semântico de Imóveis (Texto / Matrícula)
  it("4. Extrai metadados cadastrais a partir de descrição de anúncio em texto natural", () => {
    const textoAnuncio =
      "Excelente sobrado à venda no Jardim Buritis em Tangará da Serra. Possui 180 m² de área construída, 3 quartos sendo 1 suíte, 2 garagens. Valor R$ 650.000,00. Matrícula nº 45892 no cartório.";

    const extraido = extrairDadosImovelPorTextoOuMatricula(textoAnuncio);

    expect(extraido.tipo).toBe("sobrado");
    expect(extraido.bairro).toBe("Jardim Buritis");
    expect(extraido.bairroValidadoTangara).toBe(true);
    expect(extraido.areaPrivativaM2).toBe(180);
    expect(extraido.quartos).toBe(3);
    expect(extraido.suites).toBe(1);
    expect(extraido.vagas).toBe(2);
    expect(extraido.precoVendaCentavos).toBe(65000000);
    expect(extraido.numeroMatriculaCartorio).toBe("45892");
    expect(extraido.cartorioRegistro).toContain("1º Ofício de Registro de Imóveis");
    expect(extraido.scoreConfiancaExtracaoPct).toBe(100);
  });

  // 3. Teste de Rede de Parcerias e Co-Corretagem (CRECI-MT)
  it("5. Emite termo de co-corretagem e calcula split de comissão 50/50 com retenção de ISSQN", () => {
    const termo = emitirTermoCoCorretagem({
      imovelCodigo: "CA-101",
      valorTransacaoCentavos: 50000000, // R$ 500.000,00
      comissaoTotalPct: 6.0, // 6% = R$ 30.000,00 (3.000.000 centavos)
      taxaPlataformaCasanovaPct: 1.0, // 1% retido = R$ 300,00
      corretorCaptador: {
        nome: "Ana Paula Corretora",
        creci: "CRECI-MT 12345",
        imobiliariaOuParceiro: "Casa Nova Imóveis",
        percentualSplitPct: 50,
      },
      corretorVendedor: {
        nome: "Marcos Lima",
        creci: "CRECI-MT 54321",
        imobiliariaOuParceiro: "Imobiliária Parceira TGA",
        percentualSplitPct: 50,
      },
    });

    expect(termo.comissaoBrutaTotalCentavos).toBe(3000000);
    expect(termo.retencaoPlataformaCentavos).toBe(30000);
    expect(termo.comissaoLiquidaDistribuivelCentavos).toBe(2970000);
    expect(termo.honorariosCaptadorCentavos).toBe(1485000);
    expect(termo.honorariosVendedorCentavos).toBe(1485000);
    // ISSQN 3% de 14.850 = 445,50 -> 44550 centavos
    expect(termo.retencaoIssqnCaptadorCentavos).toBe(44550);
    expect(termo.termoJuridicoFormatado).toContain("TERMO DE PARCERIA IMOBILIÁRIA E CO-CORRETAGEM");
    expect(termo.hashAutenticidadeSha256.length).toBe(64);
  });
});
