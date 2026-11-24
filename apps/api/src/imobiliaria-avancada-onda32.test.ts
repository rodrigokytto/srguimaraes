import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  analisarCadastroImovelIa,
  analisarCreditoLocaticio5Cs,
  analisarFotosAcervoIa,
  executarBuscaSemantica,
  gerarRoteiroVideoImovelIa,
  gerarTermoParceriaMls,
  gerarVetorSemantico128,
  registrarRotasImobiliariaAvancada,
  similaridadeCosseno,
  simularEsteiraCorbanMcmv2026,
} from "./imobiliaria-avancada-onda32.ts";

describe("Imobiliária Avançada - Onda v32", () => {
  it("deve analisar cadastro de imóvel por texto com inferência de tipologia, bairro de Tangará da Serra e cap rate", () => {
    const texto =
      "Vendo linda casa no Jardim Europa com 3 quartos sendo 1 suíte, 2 banheiros, piscina privativa e espaço gourmet com churrasqueira. Terreno de 360m2 e área construída de 160m2. Valor R$ 780.000,00.";
    const res = analisarCadastroImovelIa(texto);

    expect(res.sucesso).toBe(true);
    expect(res.dadosCadastrais.tipo).toBe("casa");
    expect(res.dadosCadastrais.bairro).toBe("Jardim Europa");
    expect(res.dadosCadastrais.quartos).toBe(3);
    expect(res.dadosCadastrais.suites).toBe(1);
    expect(res.dadosCadastrais.diferenciais).toContain("Piscina privativa");
    expect(res.dadosCadastrais.diferenciais).toContain("Espaço gourmet com churrasqueira");
    expect(res.dadosCadastrais.valorVendaSugerido).toBe(780000);
    expect(res.dadosCadastrais.capRateAnualEstimadoPct).toBeGreaterThan(5.0);
    expect(res.sugestoesMarketingIa.tituloMagneticoPortal).toContain("Casa com 3 Quartos (1 Suíte) no Jardim Europa");
    expect(res.enquadramentoFiscal.elegivelMcmv2026).toBe(false); // acima do teto de 350 mil
    expect(res.enquadramentoFiscal.faixaMcmvProvavel).toBe("SBPE");
  });

  it("deve enquadrar imóvel no Minha Casa Minha Vida 2026 quando valor for até R$ 350 mil", () => {
    const texto =
      "Casa térrea no Tangará II com 2 quartos, 1 banheiro, sala e cozinha integradas, área de 65m2 construída. Valor R$ 220.000,00 aceita financiamento.";
    const res = analisarCadastroImovelIa(texto);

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

  it("deve simular esteira habitacional Corban MCMV 2026 com SAC e PRICE em 7 bancos", () => {
    const res = simularEsteiraCorbanMcmv2026({
      valorImovel: 250000,
      valorEntrada: 50000,
      rendaFamiliarBruta: 4200,
      prazoMeses: 420,
      tabelaPreferencia: "SAC",
    });

    expect(res.enquadramento.programa).toBe("Minha Casa Minha Vida 2026");
    expect(res.enquadramento.faixaMcmv).toBe("Faixa 2");
    expect(res.enquadramento.subsidioFederalEstimado).toBeGreaterThan(0);
    expect(res.comparativoBancario.length).toBe(7);

    const caixa = res.comparativoBancario.find((b) => b.banco.includes("Caixa"));
    expect(caixa).toBeDefined();
    expect(caixa?.primeiraParcela).toBeLessThanOrEqual(res.capacidadePagamento.margemMaxima30Pct);
    expect(caixa?.aprovacaoRendaConforme).toBe(true);
    expect(res.etapasEsteiraCorban.length).toBe(5);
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

  it("deve registrar e responder pelas rotas HTTP Fastify da Imobiliária Avançada", async () => {
    const app = Fastify();
    registrarRotasImobiliariaAvancada(app);

    // Teste 1: Cadastro inteligente
    const respCad = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/cadastro-inteligente-ia/analisar",
      payload: { textoLivre: "Sobrado com 4 quartos no Jardim Tarumã com piscina e churrasqueira por 890 mil." },
    });
    expect(respCad.statusCode).toBe(200);
    const bodyCad = respCad.json();
    expect(bodyCad.ok).toBe(true);
    expect(bodyCad.resultado.dadosCadastrais.tipo).toBe("sobrado");

    // Teste 2: Busca semântica
    const respBusca = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/busca-semantica",
      payload: { consulta: "sobrado com piscina no Tarumã", limite: 2 },
    });
    expect(respBusca.statusCode).toBe(200);
    const bodyBusca = respBusca.json();
    expect(bodyBusca.embeddingsAtivo).toBe(true);

    // Teste 3: Esteira Corban MCMV
    const respCorban = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/corban/esteira-habitacional",
      payload: { valorImovel: 280000, valorEntrada: 56000, rendaFamiliarBruta: 5500 },
    });
    expect(respCorban.statusCode).toBe(200);
    expect(respCorban.json().esteira.comparativoBancario.length).toBe(7);

    // Teste 4: Análise de crédito inquilino
    const respCred = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/locacao/analise-credito-inquilino",
      payload: {
        proponenteNome: "Ana Paula Souza",
        proponenteCpf: "12345678901",
        rendaLiquidaMensal: 6000,
        valorAluguelMaisEncargos: 1500,
      },
    });
    expect(respCred.statusCode).toBe(200);
    expect(respCred.json().parecer.parecerFinal).toBe("Aprovado sem restrições");

    // Teste 5: Termo MLS
    const respMls = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/rede-parcerias/termo-digital",
      payload: {
        imovelCodigo: "CA-1020",
        imovelEndereco: "Jardim Europa, Tangará da Serra",
        captadorNome: "Rodrigo",
        captadorCreci: "6949",
        vendedorNome: "Lucas",
        vendedorCreci: "11220",
      },
    });
    expect(respMls.statusCode).toBe(200);
    expect(respMls.json().termo.hashSha256.length).toBe(64);

    // Teste 6: Web-Push do Corretor
    const respPush = await app.inject({
      method: "POST",
      url: "/api/corretor/notificacoes/registrar-push",
      payload: {
        endpoint: "https://fcm.googleapis.com/fcm/send/exemplo-token",
        keys: { p256dh: "key-p256dh-valida", auth: "auth-secret-123" },
      },
    });
    expect(respPush.statusCode).toBe(200);
    expect(respPush.json().ok).toBe(true);
  });
});
