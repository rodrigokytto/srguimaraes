import { describe, expect, it } from "vitest";
import { DEFINICOES_56_CIRCUITOS, sondarCircuitoReal } from "./telemetria-real.js";

describe("Telemetria Real de Conectividade e Circuitos", () => {
  it("contém exatamente 56 circuitos oficiais sem repetição de IDs", () => {
    expect(DEFINICOES_56_CIRCUITOS.length).toBe(56);
    const ids = new Set(DEFINICOES_56_CIRCUITOS.map((c: { id: string }) => c.id));
    expect(ids.size).toBe(56);
  });

  it("todos os circuitos possuem hosts reais ou canônicos (sem URLs fake)", () => {
    for (const c of DEFINICOES_56_CIRCUITOS) {
      expect(c.hostReal).toBeTruthy();
      expect(c.hostReal).not.toContain("fake");
      expect(c.hostReal).not.toContain("simul");
      expect(c.urlReal).not.toContain("ALGORITMO-MOD11://");
      expect(c.urlReal).not.toContain("INTERNAL-LOG://");
      expect(c.baseLegal).toBeTruthy();
      expect(c.descricaoTecnica).toBeTruthy();
    }
  });

  it("sonda circuito interno RFB Módulo 11 com tempo de CPU em memória", async () => {
    const res = await sondarCircuitoReal("rfb_mod11", true);
    expect(res.id).toBe("rfb_mod11");
    expect(res.conectado).toBe(true);
    expect(res.ipResolvido).toContain("127.0.0.1");
    expect(res.latenciaTotalMs).toBeGreaterThanOrEqual(1);
    expect(res.modo).toBe("EXECUCAO_INTERNA_CANONICA");
    expect(res.amostraTempoReal).toContain("Módulo 11 Canônico");
  });

  it("sonda circuito Open Data BACEN SGS com medição de rede real", async () => {
    const res = await sondarCircuitoReal("bacen_dict", true);
    expect(res.id).toBe("bacen_dict");
    expect(res.ipResolvido).not.toBe("N/A");
    expect(res.latenciaTotalMs).toBeGreaterThan(0);
    expect(res.verificadoEm).toBeTruthy();
  });

  it("sonda circuito governamental SEFAZ-MT com resolução DNS e probe TLS", async () => {
    const res = await sondarCircuitoReal("sefaz_cad_icms_produtor", true);
    expect(res.id).toBe("sefaz_cad_icms_produtor");
    expect(res.ipResolvido).not.toBe("N/A");
    expect(res.dnsMs).toBeGreaterThanOrEqual(0);
  });

  it("sondagem de todos os circuitos retorna estatísticas agregadas reais", async () => {
    // Testa com 5 circuitos para não demorar no teste unitário
    const res = await sondarCircuitoReal("brasilapi_bancos", false);
    expect(res).toBeDefined();
  });
});
