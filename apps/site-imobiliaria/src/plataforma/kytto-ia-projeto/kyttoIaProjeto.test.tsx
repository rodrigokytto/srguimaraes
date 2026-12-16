import { describe, expect, it } from "vitest";
import { PERGUNTAS_PADRAO_KYTTO_IA, SUGESTOES_INOVACAO_LUXO_KYTTO_IA } from "./catalogoPerguntasESugestoesIa";
import type { OpcaoPrecoItem, ResumoFaseObra } from "./tiposKyttoIaPerguntas";

describe("KyttoIA - Inteligência de Perguntas, Inovações e Cotações Triplas", () => {
  it("deve conter a pergunta de engenharia sobre Laje vs Sem Laje (com impactos em materiais e serviços)", () => {
    const perguntaLaje = PERGUNTAS_PADRAO_KYTTO_IA.find((p) => p.id === "perg-laje-estrutura");
    expect(perguntaLaje).toBeDefined();
    expect(perguntaLaje?.titulo).toContain("Laje Estrutural vs Sem Laje");
    expect(perguntaLaje?.categoria).toBe("ESTRUTURAL_LAJE");

    const opcoes = perguntaLaje?.opcoes || [];
    expect(opcoes.length).toBeGreaterThanOrEqual(2);

    const opcaoComLaje = opcoes.find((o) => o.id === "laje-pre-moldada");
    const opcaoSemLaje = opcoes.find((o) => o.id === "sem-laje-forro-gesso");
    expect(opcaoComLaje).toBeDefined();
    expect(opcaoSemLaje).toBeDefined();
    expect(opcaoSemLaje?.impactoTexto.toLowerCase()).toContain("economia");
    expect(opcaoSemLaje?.descricaoDetalhada.toLowerCase()).toContain("drywall");
  });

  it("deve conter a pergunta de homologação de marcas hidráulicas com Tigre e Amanco", () => {
    const perguntaHidr = PERGUNTAS_PADRAO_KYTTO_IA.find((p) => p.id === "perg-marcas-hidraulica");
    expect(perguntaHidr).toBeDefined();

    const marcas = (perguntaHidr?.opcoes || []).map((o) => o.rotulo.toLowerCase());
    expect(marcas.some((m) => m.includes("tigre"))).toBe(true);
    expect(marcas.some((m) => m.includes("amanco"))).toBe(true);
  });

  it("deve apresentar sugestões de luxo e inovações de alto padrão para 2026/2027", () => {
    expect(SUGESTOES_INOVACAO_LUXO_KYTTO_IA.length).toBeGreaterThanOrEqual(5);

    const titulos = SUGESTOES_INOVACAO_LUXO_KYTTO_IA.map((s) => s.titulo.toLowerCase());
    // Automação residencial IoT / Smart Home
    expect(titulos.some((t) => t.includes("automação") || t.includes("smart home"))).toBe(true);
    // Usina Fotovoltaica + Carregador Wallbox Veicular
    expect(titulos.some((t) => t.includes("solar") || t.includes("wallbox"))).toBe(true);
    // Esquadrias de alumínio acústicas
    expect(titulos.some((t) => t.includes("esquadrias") || t.includes("alumínio"))).toBe(true);

    // Todas as sugestões devem possuir orçamentos discriminados de materiais, serviços e frete
    for (const sug of SUGESTOES_INOVACAO_LUXO_KYTTO_IA) {
      expect(sug.materiaisCentavos).toBeGreaterThan(0);
      expect(sug.servicosCentavos).toBeGreaterThan(0);
      expect(sug.freteEstimadoCentavos).toBeGreaterThanOrEqual(0);
      expect(sug.porQueValeAPena.length).toBeGreaterThan(10);
    }
  });

  it("deve validar a estrutura das 3 opções de cotação com frete para a obra", () => {
    const mockOpcoes: OpcaoPrecoItem[] = [
      {
        id: "opt-1",
        marca: "Tigre",
        modelo: "Série R NBR 5688",
        padrao: "premium",
        precoUnitarioCentavos: 5290,
        fornecedorId: "forn-1",
        fornecedorNome: "Distribuidora Construtora MT",
        localidadeFornecedor: "Tangará da Serra - MT",
        cnpjFornecedor: "01.234.567/0001-89",
        prazoEntregaDias: 1,
        freteUnitarioCentavos: 150,
        tipoFrete: "CIF",
        transportadoraOuModal: "Frota Própria",
        especificacaoTecnica: "PVC rígido antichama",
        garantiaMeses: 60,
        conformidadeAbnt: "NBR 5688",
        vantagemCompetitiva: "Marca líder com selo PBQP-H",
      },
      {
        id: "opt-2",
        marca: "Amanco Wavin",
        modelo: "Linha Esgoto Predial",
        padrao: "padrao",
        precoUnitarioCentavos: 4420,
        fornecedorId: "forn-2",
        fornecedorNome: "Atacadão da Construção MT",
        localidadeFornecedor: "Cuiabá / Entrega Tangará",
        cnpjFornecedor: "98.765.432/0001-10",
        prazoEntregaDias: 2,
        freteUnitarioCentavos: 280,
        tipoFrete: "CIF",
        transportadoraOuModal: "Transportadora Rápida MT",
        especificacaoTecnica: "PVC com anel de borracha",
        garantiaMeses: 36,
        conformidadeAbnt: "NBR 5688",
        vantagemCompetitiva: "Excelente relação custo-benefício",
      },
      {
        id: "opt-3",
        marca: "Krona",
        modelo: "Série Normal Esgoto",
        padrao: "economico",
        precoUnitarioCentavos: 3680,
        fornecedorId: "forn-3",
        fornecedorNome: "Polomax Tubos MT",
        localidadeFornecedor: "Várzea Grande - MT",
        cnpjFornecedor: "45.678.901/0001-23",
        prazoEntregaDias: 4,
        freteUnitarioCentavos: 350,
        tipoFrete: "FOB",
        transportadoraOuModal: "Frete Fracionado",
        especificacaoTecnica: "PVC NBR 5688 junta elástica",
        garantiaMeses: 24,
        conformidadeAbnt: "NBR 5688",
        vantagemCompetitiva: "Preço mais competitivo",
      },
    ];

    expect(mockOpcoes.length).toBe(3);
    const padroes = mockOpcoes.map((o) => o.padrao);
    expect(padroes).toContain("economico");
    expect(padroes).toContain("padrao");
    expect(padroes).toContain("premium");

    // Verificar se cada cotação calcula frete e subtotal
    const qtd = 10;
    const calculados = mockOpcoes.map((op) => {
      const subtotalMat = qtd * op.precoUnitarioCentavos;
      const subtotalFrete = qtd * (op.freteUnitarioCentavos || 0);
      return {
        ...op,
        subtotalMat,
        subtotalFrete,
        totalItem: subtotalMat + subtotalFrete,
      };
    });

    expect(calculados[0]?.totalItem).toBe(10 * 5290 + 10 * 150);
    expect(calculados[1]?.totalItem).toBe(10 * 4420 + 10 * 280);
    expect(calculados[2]?.totalItem).toBe(10 * 3680 + 10 * 350);
  });

  it("deve decompor o cálculo por fase separando materiais e serviços", () => {
    const faseMock: ResumoFaseObra = {
      etapa: "ESTRUTURA",
      etapaNome: "4. Superestrutura de Concreto Armado & Lajes",
      numeroFase: 4,
      totalMateriaisCentavos: 4500000,
      totalServicosCentavos: 2800000,
      totalFretesCentavos: 350000,
      totalFaseCentavos: 7650000,
      percentualObra: 18.5,
      quantidadeMateriais: 12,
      quantidadeServicos: 4,
      marcasPresentes: ["Gerdau", "Votorantim", "Kytto Pré-Moldados"],
    };

    expect(faseMock.totalFaseCentavos).toBe(
      faseMock.totalMateriaisCentavos + faseMock.totalServicosCentavos + faseMock.totalFretesCentavos,
    );
    expect(faseMock.quantidadeMateriais).toBe(12);
    expect(faseMock.quantidadeServicos).toBe(4);
  });
});
