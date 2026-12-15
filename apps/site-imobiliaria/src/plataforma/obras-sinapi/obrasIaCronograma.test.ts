import { describe, expect, it } from "vitest";
import { OBRAS_CADASTRO_COMPLETO } from "./dadosObrasCompletas";
import { gerarObraCompletaComIa } from "./geradorAutomaticoIaObras";
import {
  converterLinhasEmServicos,
  limparNumeroBr,
  PRESETS_IMPORTACAO_OBRAS,
  parsearTextoPlanilha,
} from "./importadorObrasPlanilha";
import {
  adicionarDiasUteis,
  calcularPrazosCronogramaComIa,
  diferencaDiasUteis,
  ehDiaUtil,
  formatarDataBr,
  parsearDataBr,
} from "./motorIaPrazosCronograma";

describe("Motor de Prazos por IA & Cronograma SINAPI", () => {
  it("deve lidar corretamente com datas e dias úteis", () => {
    const dataSegunda = parsearDataBr("01/09/2026"); // Terça-feira
    expect(ehDiaUtil(dataSegunda)).toBe(true);

    const dataFinal = adicionarDiasUteis(dataSegunda, 5);
    expect(formatarDataBr(dataFinal)).toBe("07/09/2026");

    const diferenca = diferencaDiasUteis(dataSegunda, dataFinal);
    expect(diferenca).toBe(5);
  });

  it("deve calcular o caminho crítico e prazos por IA para Comercial Léo Pastel", () => {
    const leoPastel = OBRAS_CADASTRO_COMPLETO.find((o) => o.id === "obra-04");
    expect(leoPastel).toBeDefined();
    expect(leoPastel!.servicosTecnicos).toBeDefined();
    expect(leoPastel!.servicosTecnicos!.length).toBeGreaterThan(10);

    const { obraAtualizada, servicosAtualizados, iaInfo } = calcularPrazosCronogramaComIa(leoPastel!);

    expect(servicosAtualizados.length).toBe(20);
    expect(iaInfo.totalDiasUteis).toBeGreaterThan(30);
    expect(iaInfo.caminhoCriticoIds.length).toBeGreaterThan(0);
    expect(iaInfo.alertasRiscosClimaticos.length).toBeGreaterThan(0);
    expect(obraAtualizada.percentualConcluido).toBeGreaterThan(80);
  });

  it("deve limpar números no formato brasileiro", () => {
    expect(limparNumeroBr("R$ 1.250,50")).toBe(1250.5);
    expect(limparNumeroBr("38,20")).toBe(38.2);
    expect(limparNumeroBr("1500")).toBe(1500);
    expect(limparNumeroBr(null)).toBe(0);
  });

  it("deve importar texto de planilha tabulada e converter em serviços técnicos", () => {
    const preset = PRESETS_IMPORTACAO_OBRAS[0]!;
    const linhas = parsearTextoPlanilha(preset.csvExemplo);

    expect(linhas.length).toBeGreaterThan(10);
    expect(linhas[0]!.codigoSinapi).toBe("SINAPI 97901");
    expect(linhas[0]!.quantidade).toBe(45);
    expect(linhas[0]!.custoUnitario).toBe(142.5);

    const servicos = converterLinhasEmServicos(linhas, "obra-teste-import");
    expect(servicos.length).toBe(linhas.length);
    expect(servicos[0]!.etapaNome).toBe("Demolições Controladas & Reforço Metálico");
  });

  it("deve gerar automaticamente uma obra completa com IA a partir de descrição", () => {
    const obraGerada = gerarObraCompletaComIa({
      promptDescricao: "Retrofit de restaurante comercial com cozinha industrial em Tangará da Serra",
      areaM2: 180,
      tipoObra: "Comercial / Loja",
      padraoAcabamento: "Alto Padrão",
      tamanhoEquipe: "reforcada",
      dataInicioDesejada: "01/09/2026",
    });

    expect(obraGerada.id).toBeDefined();
    expect(obraGerada.servicosTecnicos).toBeDefined();
    expect(obraGerada.servicosTecnicos!.length).toBeGreaterThan(10);
    expect(obraGerada.etapas.length).toBeGreaterThan(3);
    expect(obraGerada.custoOrcadoSinapi).toBeGreaterThan(100000);
    expect(obraGerada.iaCronogramaInfo).toBeDefined();
    expect(obraGerada.iaCronogramaInfo!.caminhoCriticoIds.length).toBeGreaterThan(0);
  });
});
