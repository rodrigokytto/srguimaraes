import { describe, expect, it } from "vitest";
import {
  COTAS_CARTEIRA_DEMO,
  calcularKpisCarteira,
  calcularKpisIntegracao,
  calcularSimulacaoConsorcio,
  carregarLogsIntegracao,
  executarTesteIntegracao,
  exportarCarteiraCsv,
  filtrarCarteira,
  formatarMoeda,
  formatarPercentual,
  gerarTextoPropostaWhatsApp,
  simularMultiplasAdministradoras,
  TABELAS_ADMINISTRADORAS,
} from "./motor-consorcios";

describe("Motor de Cálculos de Consórcio Gama Patrimonial", () => {
  it("deve simular consórcio imobiliário de R$ 500.000 em 200 meses com economia expressiva contra financiamento", () => {
    const res = calcularSimulacaoConsorcio({
      categoria: "imobiliario",
      valorCredito: 500_000,
      prazoMeses: 200,
      administradoraSugerida: "porto_seguro",
    });

    expect(res.valorCredito).toBe(500_000);
    expect(res.prazoMeses).toBe(200);
    expect(res.taxaAdmTotalPct).toBe(18.0);
    expect(res.fundoReservaPct).toBe(2.0);

    // Parcela mensal deve ficar bem abaixo da parcela de financiamento bancário
    expect(res.parcelaIntegralMensal).toBeGreaterThan(2500);
    expect(res.parcelaIntegralMensal).toBeLessThan(3500);

    // O consórcio deve economizar mais de 40% em relação ao financiamento bancário
    expect(res.comparativoFinanciamento.economiaConsorcioValor).toBeGreaterThan(300_000);
    expect(res.comparativoFinanciamento.economiaConsorcioPercentual).toBeGreaterThan(35);

    // Lance embutido de 30% em R$ 500k = R$ 150k
    expect(res.lanceEmbutidoMaximo.permite).toBe(true);
    expect(res.lanceEmbutidoMaximo.valorMaximoLance).toBe(150_000);
    expect(res.lanceEmbutidoMaximo.creditoLiquidoRecebido).toBe(350_000);
  });

  it("deve calcular parcela reduzida de 70% corretamente", () => {
    const res = calcularSimulacaoConsorcio({
      categoria: "imobiliario",
      valorCredito: 300_000,
      prazoMeses: 180,
      modalidadeParcela: "reduzida_70",
    });

    expect(res.parcelaReduzidaMensal).toBeDefined();
    expect(res.parcelaReduzidaMensal).toBeCloseTo(res.parcelaIntegralMensal * 0.7, 1);
  });

  it("deve simular consórcio de pesados/agrícola de R$ 800.000 em 120 meses", () => {
    const res = calcularSimulacaoConsorcio({
      categoria: "pesados_agro",
      valorCredito: 800_000,
      prazoMeses: 120,
      administradoraSugerida: "randon",
    });

    expect(res.taxaAdmTotalPct).toBe(15.5);
    expect(res.lanceEmbutidoMaximo.permite).toBe(true);
    expect(res.lanceEmbutidoMaximo.valorMaximoLance).toBe(240_000);
    expect(res.comparativoFinanciamento.economiaConsorcioValor).toBeGreaterThan(500_000);
  });

  it("deve formatar moedas e percentuais no padrão brasileiro", () => {
    expect(formatarMoeda(1234.56)).toContain("1.234,56");
    expect(formatarPercentual(18.5)).toBe("18,50%");
  });

  it("deve conter regras válidas para exatamente 26 administradoras homologadas pelo BACEN", () => {
    const admins = Object.keys(TABELAS_ADMINISTRADORAS);
    expect(admins.length).toBe(26);

    for (const key of admins) {
      const reg = TABELAS_ADMINISTRADORAS[key as keyof typeof TABELAS_ADMINISTRADORAS];
      expect(reg.id).toBe(key);
      expect(reg.nome.length).toBeGreaterThan(3);
      expect(reg.taxaAdmMediaPct).toBeGreaterThan(10);
      expect(reg.fundoReservaPct).toBeGreaterThanOrEqual(1);
      expect(reg.prazosDisponiveis.length).toBeGreaterThan(0);
      expect(reg.codigoBacen).toBeDefined();
      expect(reg.cnpj).toBeDefined();
      expect(reg.tipoInstituicao).toBeDefined();
      expect(reg.endpointBaseUrl).toBeDefined();
      expect(reg.protocoloIntegracao).toBeDefined();
      expect(reg.latenciaMediaMs).toBeGreaterThan(50);
      expect(reg.recursosIntegracao).toBeDefined();
    }
  });

  it("deve simular em paralelo múltiplas administradoras homologadas e ordenar por melhor condição", () => {
    const lista = simularMultiplasAdministradoras({
      categoria: "imobiliario",
      valorCredito: 600_000,
      prazoMeses: 180,
    });

    expect(lista.length).toBeGreaterThanOrEqual(10);
    expect(lista[0]?.resultado.parcelaIntegralMensal).toBeLessThanOrEqual(
      lista[lista.length - 1]?.resultado.parcelaIntegralMensal ?? 0,
    );
  });

  it("deve simular corretamente categorias de pesados/agro com montadoras especializadas", () => {
    const agro = simularMultiplasAdministradoras({
      categoria: "pesados_agro",
      valorCredito: 1_200_000,
      prazoMeses: 120,
    });

    const ids = agro.map((a) => a.administradora.id);
    expect(ids).toContain("john_deere");
    expect(ids).toContain("cnh_industrial");
    expect(ids).toContain("scania");
    expect(ids).toContain("volvo");
    expect(ids).toContain("randon");
  });

  it("deve calcular corretamente os KPIs consolidados da carteira de consórcios", () => {
    const kpis = calcularKpisCarteira(COTAS_CARTEIRA_DEMO);
    expect(kpis.volumeTotalSobGestao).toBeGreaterThan(5_000_000);
    expect(kpis.volumeContemplado).toBeGreaterThan(1_000_000);
    expect(kpis.totalCotasAtivas).toBeGreaterThan(0);
    expect(kpis.arrecadacaoMensalParcelas).toBeGreaterThan(10_000);
  });

  it("deve filtrar a carteira por termo de busca e status", () => {
    const resultadoBusca = filtrarCarteira(COTAS_CARTEIRA_DEMO, {
      busca: "Marcos",
      status: "todos",
      administradora: "todas",
      categoria: "todas",
    });
    expect(resultadoBusca.length).toBe(1);
    expect(resultadoBusca[0]?.clienteNome).toContain("Marcos");

    const contempladas = filtrarCarteira(COTAS_CARTEIRA_DEMO, {
      busca: "",
      status: "contemplada_lance",
      administradora: "todas",
      categoria: "todas",
    });
    expect(contempladas.length).toBeGreaterThanOrEqual(1);
    expect(contempladas.every((c) => c.status === "contemplada_lance")).toBe(true);
  });

  it("deve exportar a carteira em formato CSV válido", () => {
    const csv = exportarCarteiraCsv(COTAS_CARTEIRA_DEMO);
    expect(csv).toContain("ID Cota;Proposta;Grupo;Cota");
    expect(csv).toContain("Goiânia");
    expect(csv.split("\r\n").length).toBeGreaterThan(COTAS_CARTEIRA_DEMO.length);
  });

  it("deve gerar texto profissional de proposta para envio no WhatsApp", () => {
    const simulacao = calcularSimulacaoConsorcio({
      categoria: "imobiliario",
      valorCredito: 500_000,
      prazoMeses: 180,
      administradoraSugerida: "porto_seguro",
    });
    const texto = gerarTextoPropostaWhatsApp("Carlos Silva", simulacao, TABELAS_ADMINISTRADORAS.porto_seguro);
    expect(texto).toContain("Carlos Silva");
    expect(texto).toContain("Porto Seguro Consórcios");
    expect(texto).toContain("GAMA PATRIMONIAL");
    expect(texto).toContain("Sua Economia Real em Juros");
  });

  it("deve calcular KPIs de integração e conectores com 26 administradoras", () => {
    const kpis = calcularKpisIntegracao();
    expect(kpis.totalAdministradoras).toBe(26);
    expect(kpis.ativasOnline).toBeGreaterThanOrEqual(20);
    expect(kpis.latenciaMedia).toBeGreaterThan(50);
    expect(kpis.latenciaMedia).toBeLessThan(300);
    expect(kpis.taxaDisponibilidadePct).toBeGreaterThanOrEqual(99);
  });

  it("deve carregar logs de transmissão de APIs e permitir teste de conexão simulado", () => {
    const logsIniciais = carregarLogsIntegracao();
    expect(logsIniciais.length).toBeGreaterThanOrEqual(5);

    // Sem integração contratada, nenhuma chamada é feita: sem HTTP 200, sem latência e sem resposta montada.
    const resultadoTeste = executarTesteIntegracao("john_deere", "catalogo");
    expect(resultadoTeste.status).toBe("nao_configurado");
    expect(resultadoTeste.statusHttp).toBe(0);
    expect(resultadoTeste.latenciaMs).toBeNull();
    expect(resultadoTeste.administradoraNome).toContain("John Deere");
    expect(resultadoTeste.mensagem).toContain("não configurada");
    expect(resultadoTeste.detalhesJson).toEqual({ chamadaRealizada: false });

    const logsAposTeste = carregarLogsIntegracao();
    expect(logsAposTeste.length).toBe(logsIniciais.length + 1);
    expect(logsAposTeste[0]?.administradoraId).toBe("john_deere");
  });
});
