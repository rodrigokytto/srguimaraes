import { describe, expect, it } from "vitest";
import { AuditorJuridicoContratos } from "./auditor-juridico-contratos.js";
import { MotorViabilidadeFinanceira } from "./motor-viabilidade-financeira.js";

describe("Motor de Viabilidade Financeira & Auditoria Jurídica de Compras (Guimarães Construtora & Engenharia)", () => {
  it("calcula modelo financeiro canônico com VPL, TIR e Payback Descontado (Comprador Inteligente)", () => {
    const resultado = MotorViabilidadeFinanceira.calcular({
      tituloEstudo: "Aquisição de Insumos Estruturais com Cotação Autônoma",
      obraNome: "Residencial Tarumã - Casa 12",
      investimentoInicialCentavos: 5000000, // R$ 50.000,00
      vidaUtilMeses: 24,
      taxaDescontoAnual: 12, // 12% a.a.
      economiaMensalCentavos: 450000, // R$ 4.500,00 / mês
      custoOperacionalMensalCentavos: 30000, // R$ 300,00 / mês
    });

    expect(resultado.vplReais).toBeGreaterThan(0);
    expect(resultado.tirAnualPercentual).toBeGreaterThan(50);
    expect(resultado.paybackDescontadoMeses).toBeLessThan(15);
    expect(resultado.veredictoIa.status).toBe("viavel_recomendado");
    expect(resultado.cenarios.otimista.vplReais).toBeGreaterThan(resultado.cenarios.base.vplReais);
    expect(resultado.cenarios.estresse.vplReais).toBeDefined();
    expect(resultado.percentualEconomiaTco).toBeGreaterThan(0);
    expect(resultado.fluxoMensalDetalhado).toHaveLength(24);
    expect(resultado.mixMateriais.length).toBeGreaterThanOrEqual(5);
    expect(resultado.curvaPontosGrafico).toHaveLength(24);
    expect(resultado.premissasDetalhadas.spreadTirVsTma).toBeGreaterThan(0);
  });

  it("avalia conformidade contratual com camada LLM Judge e signatários da diretoria", () => {
    const parecer = AuditorJuridicoContratos.auditar({
      tituloContrato: "Contrato de Fornecimento de Concreto e Cimento",
      numeroContrato: "CTR-2026-TGA-01",
      tipoContrato: "fornecimento_materiais",
      fornecedorNome: "Votorantim Cimentos S/A",
      fornecedorCnpj: "01.001.001/0001-13",
      fornecedorEndereco: "Cuiabá - MT",
      valorTotalCentavos: 4890000,
      prazoEntregaDias: 3,
      foroEleicao: "Comarca de Tangará da Serra - MT",
      reajusteIndice: "INCC-DI / FGV",
      retencaoGarantiaPercentual: 5,
    });

    expect(parecer.statusGeral).toBe("aprovado");
    expect(parecer.scoreConformidadeGeral).toBeGreaterThanOrEqual(90);
    expect(parecer.vereditoLlmJudge).toContain("APROVADO POR REGRAS DETERMINÍSTICAS");
    expect(parecer.signatariosHomologados.contratante.nome).toBe("Rodrigo Gonçalves");
    expect(parecer.dimensoes.length).toBe(6);
    expect(parecer.secoesMinuta.length).toBeGreaterThanOrEqual(10);
    expect(parecer.minutaCompletaTexto).toContain("RODRIGO FICTÍCIO TESTE");
    expect(parecer.rastreabilidadeProcesso.protocoloGovernancaGuimaraes).toMatch(/^NC-PROC-2026-\d+$/);
    expect(parecer.rastreabilidadeProcesso.motorAssinatura).toContain(
      "Assinatura Eletrônica Avançada Guimarães Construtora & Engenharia",
    );
    expect(parecer.esteiraGovernancaGuimaraes.etapas).toHaveLength(5);
    expect(parecer.followUpInteracoes.length).toBeGreaterThanOrEqual(3);
    expect(parecer.auditoriaCriptografica.hashSha256Minuta).toMatch(/^[a-f0-9]{64}$/);
    expect(parecer.auditoriaCriptografica.hashCadeiaEvidencia).toMatch(/^[a-f0-9]{64}$/);
  });

  it("identifica risco crítico quando o foro de eleição não é Tangará da Serra", () => {
    const parecer = AuditorJuridicoContratos.auditar({
      tituloContrato: "Contrato com Foro Fora de MT",
      numeroContrato: "CTR-RISCO-02",
      tipoContrato: "fornecimento_materiais",
      fornecedorNome: "Fornecedor Remoto S/A",
      fornecedorCnpj: "18.727.053/0001-74",
      fornecedorEndereco: "São Paulo - SP",
      valorTotalCentavos: 1000000,
      prazoEntregaDias: 10,
      foroEleicao: "Comarca de São Paulo - SP", // FORO FORA DO DOMICÍLIO DA OBRA
      reajusteIndice: "IGP-M",
      retencaoGarantiaPercentual: 0,
    });

    expect(parecer.statusGeral).not.toBe("aprovado");
    const dimensaoForo = parecer.dimensoes.find((d) => d.nome.includes("Foro"));
    expect(dimensaoForo?.status).toBe("critico");
  });
});
