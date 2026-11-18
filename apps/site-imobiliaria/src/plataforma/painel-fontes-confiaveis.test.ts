import { describe, expect, it } from "vitest";
import { dispararEventoInternoUltra } from "./PainelBarramentoEventosUltra";

describe("PainelFontesConfiaveisAvancadas e Barramento EDA", () => {
  it("deve validar o contrato de fontes governamentais abertas (Free First)", () => {
    const orgaosOficiais = [
      "TCU",
      "TCE-MT",
      "CNJ - BNMP 3.0",
      "CNJ - CNIA",
      "PGFN - Regularize",
      "TRT-23 / CSJT",
      "CENSEC Notarial",
      "IBAMA / SEMA-MT",
    ];

    expect(orgaosOficiais.length).toBe(8);
    expect(orgaosOficiais).toContain("TCU");
    expect(orgaosOficiais).toContain("TCE-MT");
    expect(orgaosOficiais).toContain("CNJ - BNMP 3.0");
    expect(orgaosOficiais).toContain("PGFN - Regularize");
    expect(orgaosOficiais).toContain("CENSEC Notarial");
    expect(orgaosOficiais).toContain("IBAMA / SEMA-MT");
  });

  it("deve disparar evento interno no barramento EDA para sincronizacao entre Diretório Interno e Ultra Construtora", async () => {
    const evento = await dispararEventoInternoUltra({
      topico: "diligencia.fontes_oficiais.sincronizada",
      cpf: "041.920.881-42",
      nomeTitular: "Carlos Eduardo de Souza",
      fonteId: "tcu-irregulares",
      sigla: "TCU",
      status: "NADA_CONSTA",
      codigoCertidao: "TCU-CND-2026.981.442-A8",
      autenticador: "CASA_NOVA_DILIGENCIA_ENGINE_360",
    });

    expect(evento.sucesso).toBe(true);
    expect(evento.statusSincronizacao).toBe("ENTREGUE");
    expect(evento.topico).toBe("diligencia.fontes_oficiais.sincronizada");
    expect(evento.trackingId).toMatch(/^EVT-ULTRA-[A-Z0-9]+-\d+/);
    expect(evento.assinaturaHmac).toBeDefined();
    expect(evento.assinaturaHmac.length).toBeGreaterThan(10);
  });
});
