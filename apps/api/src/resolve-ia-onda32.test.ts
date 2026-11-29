import { describe, expect, it } from "vitest";
import { despacharTecnicoGeointeligente, triarMensagemClienteIa } from "./resolve-ia-onda32.ts";

describe("Resolve IA Avançada - Onda v32", () => {
  it("deve despachar técnico geointeligente combinando especialidade, viatura e SLA de urgência", () => {
    const despacho = despacharTecnicoGeointeligente({
      chamadoId: "CH-100",
      bairroDestino: "Jardim Tarumã",
      categoriaServico: "hidraulica",
      urgencia: "emergencia",
    });

    expect(despacho.sucesso).toBe(true);
    expect(despacho.tecnicoAtribuido.especialidades).toContain("hidraulica");
    expect(despacho.slaMaximoHoras).toBe(2); // Emergência = 2 horas
    expect(despacho.distanciaEstimadaKm).toBeGreaterThan(0);
    expect(despacho.tecnicoAtribuido.viaturaPlaca).toBeDefined();
  });

  it("deve triar mensagem de emergência no WhatsApp instruindo corte de energia imediato", () => {
    const triagem = triarMensagemClienteIa(
      "Socorro, começou a sair faísca e cheiro de queimado no quadro de luz da sala!",
      "Dona Rosa",
    );

    expect(triagem.alertaRiscoCritico).toBe(true);
    expect(triagem.urgenciaClassificada).toBe("emergencia");
    expect(triagem.instrucaoSegurancaImediata).toContain("DESLIGUE A CHAVE GERAL");
    expect(triagem.categoriaSugerida).toBe("eletrica");
    expect(triagem.respostaBotWhatsApp).toContain("DISJUNTOR GERAL");
  });
});
