import { describe, expect, it } from "vitest";
import { analisarDemandaComIaGcp } from "./analise-demanda-ia.ts";

describe("Análise de Viabilidade do Nascimento da Demanda com IA no GCP", () => {
  it("deve calcular custos paramétricos SINAPI-MT, VGV, BDI e retornar parecer técnico estruturado", async () => {
    const res = await analisarDemandaComIaGcp(
      {
        tituloProjeto: "Residencial Tarumã - Casa Térrea 150m²",
        cidade: "Tangará da Serra",
        bairro: "Tarumã",
        terrenoAreaM2: 300,
        terrenoValorCentavos: 12000000, // R$ 120.000
        padraoConstrutivo: "r1_normal",
        areaConstruidaM2: 150,
        custoM2SinapiCentavos: 174832, // R$ 1.748,32
        bdiPercentual: 22,
        despesasAprovacaoPercentual: 3.5,
        comissaoVendaPercentual: 5,
        margemAlvoPercentual: 20,
        prazoObraMeses: 8,
        modeloIa: "gemini-2.5-flash",
      },
      { id: "empresa-1", nome: "Construtora Nossa Guimarães" },
    );

    expect(res.sucesso).toBe(true);
    expect(res.projeto.cidade).toBe("Tangará da Serra");
    expect(res.projeto.areaConstruidaM2).toBe(150);
    expect(res.indicesOficiaisCaixa.custoM2SinapiReais).toBe(1748.32);

    // Custo Direto = 150 * 1748.32 = 262248
    expect(res.financeiro.custoDiretoObraReais).toBe(262248);
    // BDI = 262248 * 0.22 = 57694.56 -> 57695
    expect(res.financeiro.bdiObraReais).toBeCloseTo(57694.56, 1);
    // Custo Terreno = 120000
    expect(res.financeiro.custoTerrenoReais).toBe(120000);

    expect(res.financeiro.vgvSugeridoReais).toBeGreaterThan(res.financeiro.custoTotalEmpreendimentoReais);
    expect(res.financeiro.margemLiquidaPercentual).toBeGreaterThan(15);
    expect(res.financeiro.tirEstimadaPercentual).toBeGreaterThan(10);

    expect(res.parecerIaGcp.veredictoFinal).toMatch(/VIÁVEL/);
    expect(res.parecerIaGcp.parecerExecutivo).toBeTruthy();
    expect(res.parecerIaGcp.pontosFortes.length).toBeGreaterThan(0);
    expect(res.parecerIaGcp.salvaguardasTecnicasELogisticaMt.length).toBeGreaterThan(0);

    expect(res.compradoresMatch.length).toBeGreaterThan(0);
    expect(res.resumoDemandaLocal.demandaAtivaTangaraTotal).toBe(248);
  }, 60000);
});
