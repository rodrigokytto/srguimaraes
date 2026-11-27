import { describe, expect, it } from "vitest";
import {
  analisarCadastroImovelIa,
  analisarCreditoLocaticio5Cs,
  analisarFotosAcervoIa,
  executarBuscaSemantica,
  gerarRoteiroVideoImovelIa,
  gerarTermoParceriaMls,
  gerarVetorSemantico128,
  referenciasM2DoAcervo,
  similaridadeCosseno,
  simularEsteiraCorbanMcmv2026,
} from "./imobiliaria-avancada-onda32.ts";

describe("Imobiliária Avançada - Onda v32", () => {
  // Acervo gravado da empresa: é dele que sai a referência de preço por m² (sem tabela fixa no código).
  const acervo = [
    { bairro: "Jardim Europa", precoVenda: 600_000, precoAluguel: 3_000, areaConstruida: 150 }, // 4000/m², 20/m²
    { bairro: "Jardim Europa", precoVenda: 900_000, precoAluguel: 5_000, areaConstruida: 200 }, // 4500/m², 25/m²
    { bairro: "Jardim Europa", precoVenda: 500_000, areaConstruida: 100 }, // 5000/m²
    { bairro: "Tangará II", precoVenda: 200_000, areaConstruida: 80 },
  ];

  it("referência de m² por bairro é a mediana do acervo gravado, com o tamanho da amostra", () => {
    const refs = referenciasM2DoAcervo(acervo);
    const europa = refs.find((r) => r.bairro === "Jardim Europa");
    expect(europa).toMatchObject({
      medianaM2Venda: 4500,
      amostrasVenda: 3,
      medianaM2Locacao: 22.5,
      amostrasLocacao: 2,
    });
    expect(referenciasM2DoAcervo([])).toEqual([]);
  });

  it("sem preço no texto, sugere área × mediana do bairro no acervo; mudar o acervo muda o valor", () => {
    const texto = "Casa no Jardim Europa com 3 quartos e área construída de 120m2.";
    const r1 = analisarCadastroImovelIa(texto, referenciasM2DoAcervo(acervo));
    expect(r1.dadosCadastrais.valorVendaSugerido).toBe(540_000); // 120 × 4500
    expect(r1.origemValores.venda).toBe("acervo");
    expect(r1.origemValores.referencia).toMatchObject({ bairro: "Jardim Europa", amostrasVenda: 3 });
    const outroAcervo = [{ bairro: "Jardim Europa", precoVenda: 300_000, areaConstruida: 100 }];
    const r2 = analisarCadastroImovelIa(texto, referenciasM2DoAcervo(outroAcervo));
    expect(r2.dadosCadastrais.valorVendaSugerido).toBe(360_000); // 120 × 3000
  });

  it("sem acervo no bairro, não inventa valor: 0 e 'sem referência'", () => {
    const r = analisarCadastroImovelIa("Casa no Jardim Europa com área construída de 120m2.");
    expect(r.dadosCadastrais.valorVendaSugerido).toBe(0);
    expect(r.dadosCadastrais.valorLocacaoSugerido).toBe(0);
    expect(r.dadosCadastrais.capRateAnualEstimadoPct).toBeNull();
    expect(r.origemValores).toMatchObject({ venda: "sem referência", locacao: "sem referência", referencia: null });
    expect(r.dadosCadastrais.bairro).toBeNull();
    expect(r.dadosCadastrais.quartos).toBeNull();
    expect(r.camposNaoInformados).toEqual(expect.arrayContaining(["bairro", "quartos", "vagasGaragem"]));
  });

  it("deve analisar cadastro de imóvel por texto com inferência de tipologia, bairro do acervo e cap rate", () => {
    const texto =
      "Vendo linda casa no Jardim Europa com 3 quartos sendo 1 suíte, 2 banheiros, piscina privativa e espaço gourmet com churrasqueira. Terreno de 360m2 e área construída de 160m2. Valor R$ 780.000,00.";
    const res = analisarCadastroImovelIa(texto, referenciasM2DoAcervo(acervo));

    expect(res.sucesso).toBe(true);
    expect(res.dadosCadastrais.tipo).toBe("casa");
    expect(res.dadosCadastrais.bairro).toBe("Jardim Europa");
    expect(res.dadosCadastrais.quartos).toBe(3);
    expect(res.dadosCadastrais.suites).toBe(1);
    expect(res.dadosCadastrais.diferenciais).toContain("Piscina privativa");
    expect(res.dadosCadastrais.diferenciais).toContain("Espaço gourmet com churrasqueira");
    expect(res.dadosCadastrais.valorVendaSugerido).toBe(780000);
    expect(res.origemValores.venda).toBe("texto");
    // Locação pela mediana do m² de locação do bairro (22,5/m² × 160 m² = 3.600) → cap rate 5,54% a.a.
    expect(res.dadosCadastrais.valorLocacaoSugerido).toBe(3600);
    expect(res.dadosCadastrais.capRateAnualEstimadoPct).toBeCloseTo(5.54, 2);
    expect(res.sugestoesMarketingIa.tituloMagneticoPortal).toContain("Casa com 3 Quartos (1 Suíte) no Jardim Europa");
    expect(res.enquadramentoFiscal.elegivelMcmv2026).toBe(false); // acima do teto de 350 mil
    expect(res.enquadramentoFiscal.faixaMcmvProvavel).toBe("SBPE");
  });

  it("deve enquadrar imóvel no Minha Casa Minha Vida 2026 quando valor for até R$ 350 mil", () => {
    const texto =
      "Casa térrea no Tangará II com 2 quartos, 1 banheiro, sala e cozinha integradas, área de 65m2 construída. Valor R$ 220.000,00 aceita financiamento.";
    const res = analisarCadastroImovelIa(texto, referenciasM2DoAcervo(acervo));

    expect(res.sucesso).toBe(true);
    expect(res.dadosCadastrais.bairro).toBe("Tangará II");
    expect(res.enquadramentoFiscal.elegivelMcmv2026).toBe(true);
    expect(res.enquadramentoFiscal.faixaMcmvProvavel).toBe("Faixa 2");
  });

  it("deve gerar vetor semântico de 128 dimensões e calcular similaridade de cosseno ponderada", () => {
    const v1 = gerarVetorSemantico128("casa com piscina no Jardim Europa");
    const v2 = gerarVetorSemantico128("imóvel com área gourmet e piscina no Europa");
    const v3 = gerarVetorSemantico128("terreno industrial no distrito com barracão");

    expect(v1.length).toBe(128);
    expect(v2.length).toBe(128);
    expect(v3.length).toBe(128);

    const sim12 = similaridadeCosseno(v1, v2);
    const sim13 = similaridadeCosseno(v1, v3);

    expect(sim12).toBeGreaterThan(sim13);
    expect(sim12).toBeGreaterThan(0.5);
  });

  it("deve executar busca semântica retornando matching points e justificativa neural", () => {
    const acervo = [
      {
        codigo: "CA-1020",
        titulo: "Casa com Piscina e Churrasqueira",
        tipo: "casa",
        bairro: "Jardim Europa",
        quartos: 3,
        valorVenda: 750000,
        valorLocacao: 4200,
        descricao: "Piscina privativa aquecida e espaço gourmet",
      },
      {
        codigo: "AP-2010",
        titulo: "Apartamento Central",
        tipo: "apartamento",
        bairro: "Centro",
        quartos: 2,
        valorVenda: 320000,
        valorLocacao: 2000,
        descricao: "Apartamento sem lazer",
      },
    ];

    const busca = executarBuscaSemantica("casa no Europa com piscina", acervo, 2);

    expect(busca.embeddingsAtivo).toBe(true);
    expect(busca.resultados.length).toBe(2);
    expect(busca.resultados[0]?.codigo).toBe("CA-1020");
    expect(busca.resultados[0]?.scoreSemanticoPct).toBeGreaterThan(70);
    expect(busca.resultados[0]?.matchingPoints.length).toBeGreaterThan(0);
  });

  const taxaEquipe = (linha: "SBPE" | "MCMV_FAIXA2" | "MCMV_FAIXA1", taxaNominalAa: number) => ({
    bancoNome: "Caixa Econômica Federal",
    linha,
    taxaNominalAa,
    prazoMaximoMeses: 420,
    fonteOficial: "Tabela da agência (cadastro da equipe)",
    vigenciaInicio: "2026-11-01",
    atualizadoPor: "gestor-a",
  });
  const dadosEsteira = {
    valorImovel: 250000,
    valorEntrada: 50000,
    rendaFamiliarBruta: 4200,
    prazoMeses: 420,
    tabelaPreferencia: "SAC" as const,
  };

  it("esteira habitacional calcula só com as taxas da equipe, sem protocolo e com etapas pendentes", () => {
    const res = simularEsteiraCorbanMcmv2026(dadosEsteira, [
      taxaEquipe("MCMV_FAIXA2", 5.5),
      taxaEquipe("SBPE", 10.5),
      taxaEquipe("MCMV_FAIXA1", 4.25), // fora do enquadramento (renda da Faixa 2)
    ]);
    expect(res.enquadramento.programa).toBe("Minha Casa Minha Vida 2026");
    expect(res.enquadramento.faixaMcmv).toBe("Faixa 2");
    expect(res.enquadramento.subsidioFederalEstimado).toBeNull();
    expect(res.comparativoBancario.map((b) => b.taxaNominalAnualPct)).toEqual([5.5, 10.5]);
    expect(res.comparativoBancario[0]).toMatchObject({
      fonteTaxa: "Tabela da agência (cadastro da equipe)",
      vigenciaTaxa: "2026-11-01",
      taxaCadastradaPor: "gestor-a",
    });
    expect(res.protocoloCorban).toBeNull();
    expect(res.etapasEsteiraCorban.every((e) => e.status === "pendente")).toBe(true);
  });

  it("mudar a taxa cadastrada muda a simulação; sem taxa, comparativo vazio e aviso", () => {
    const a = simularEsteiraCorbanMcmv2026(dadosEsteira, [taxaEquipe("SBPE", 9)]);
    const b = simularEsteiraCorbanMcmv2026(dadosEsteira, [taxaEquipe("SBPE", 12)]);
    expect(b.comparativoBancario[0]!.primeiraParcela).toBeGreaterThan(a.comparativoBancario[0]!.primeiraParcela);
    const vazio = simularEsteiraCorbanMcmv2026(dadosEsteira);
    expect(vazio.comparativoBancario).toEqual([]);
    expect(vazio.avisos[0]).toMatch(/Nenhuma taxa/);
  });

  it("deve avaliar crédito locatício com os 5 Cs emitindo parecer homologado", () => {
    const parecer = analisarCreditoLocaticio5Cs({
      proponenteNome: "Carlos Eduardo Silva",
      proponenteCpf: "01234567890",
      rendaLiquidaMensal: 8500,
      valorAluguelMaisEncargos: 2200,
      tempoEmpregoMeses: 36,
      profissaoRegime: "CLT",
      possuiRestricoesBancarias: false,
      patrimonioDeclarado: 120000,
    });

    expect(parecer.scoreGeral).toBeGreaterThanOrEqual(750);
    expect(parecer.classificacaoRisco).toMatch(/A|B/);
    expect(parecer.parecerFinal).toBe("Aprovado sem restrições");
    expect(parecer.avaliacao5Cs.capacidade.relacaoComprometimentoPct).toBeLessThanOrEqual(30);
    expect(parecer.garantiasValidadas.length).toBe(3);
  });

  it("deve gerar termo digital de parceria MLS 50/50 em conformidade com o CRECI-MT", () => {
    const termo = gerarTermoParceriaMls({
      imovelCodigo: "CA-1020",
      imovelEndereco: "Rua 15, Jardim Europa, Tangará da Serra - MT",
      captadorNome: "Rodrigo Gonçalves",
      captadorCreci: "CRECI-MT 6949",
      vendedorNome: "Renato Oliveira",
      vendedorCreci: "CRECI-MT 14220",
    });

    expect(termo.numeroTermo).toMatch(/^MLS-TGA-/);
    expect(termo.divisaoComissaoPct.captador).toBe(50);
    expect(termo.divisaoComissaoPct.vendedor).toBe(50);
    expect(termo.hashSha256.length).toBe(64);
    expect(termo.clausulasRegulamentares.length).toBe(3);
  });

  it("deve curar fotos com IA identificando ambientes e sugerindo capa de maior impacto", () => {
    const fotos = [
      { url: "https://casanova.kytto.com.br/fotos/banheiro.jpg", nomeArquivo: "banheiro-suite.jpg" },
      { url: "https://casanova.kytto.com.br/fotos/fachada.jpg", nomeArquivo: "fachada-principal.jpg" },
      { url: "https://casanova.kytto.com.br/fotos/piscina.jpg", nomeArquivo: "area-lazer-piscina.jpg" },
    ];

    const curadoria = analisarFotosAcervoIa(fotos);

    expect(curadoria.totalFotosAnalisadas).toBe(3);
    expect(curadoria.fotoCapaRecomendada).toBe("https://casanova.kytto.com.br/fotos/fachada.jpg");
    expect(curadoria.galeriaOrdenadaEstrategica[0]?.comodoIdentificado).toBe("Fachada");
  });

  it("deve gerar roteiro cinematográfico para redes sociais com hashtags de Tangará da Serra", () => {
    const roteiro = gerarRoteiroVideoImovelIa({
      imovelCodigo: "CA-1020",
      tituloImovel: "Casa Alto Padrão no Jardim Europa",
      tipo: "casa",
      bairro: "Jardim Europa",
      diferenciais: ["Piscina aquecida", "Espaço gourmet", "Energia solar"],
      valorVenda: 750000,
      duracao: 30,
    });

    expect(roteiro.duracaoSegundos).toBe(30);
    expect(roteiro.formato).toBe("9:16 (Reels/TikTok/Shorts)");
    expect(roteiro.cenas.length).toBe(4);
    expect(roteiro.hashtagsSugeridas).toContain("#ImoveisTangara");
    expect(roteiro.hashtagsSugeridas).toContain("#TangaraDaSerra");
  });
});
