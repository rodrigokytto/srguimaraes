import { describe, expect, it } from "vitest";
import { CIRCUITOS_OFICIAIS_24 } from "./PainelTelemetriaCircuitos";

describe("PainelTelemetriaCircuitos - EDA, Bases Conectadas e SLA", () => {
  it("deve conter o circuito dedicado ao Barramento EDA (Nossa Gente ⇄ Ultra)", () => {
    const circuitoEda = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "eventbus_eda");
    expect(circuitoEda).toBeDefined();
    expect(circuitoEda?.nome).toContain("Nossa Gente ⇄ Ultra");
    expect(circuitoEda?.protocoloCifra).toContain("HMAC-SHA-256");
    expect(circuitoEda?.latenciaMsPadrao).toBeLessThanOrEqual(6);
  });

  it("deve conter circuitos de bases estaduais estratégicas de Mato Grosso", () => {
    const sefaz = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "sefaz_cad_icms_produtor");
    const jucemat = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "jucemat_redesim_atos");
    const sema = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "sema_ibama_car");
    const cartorio = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "notarial_ri");

    expect(sefaz).toBeDefined();
    expect(jucemat).toBeDefined();
    expect(sema).toBeDefined();
    expect(cartorio).toBeDefined();

    expect(sefaz?.descricaoTecnica).toContain("CAD-ICMS");
    expect(jucemat?.parecerAuditoria).toContain("JUCEMAT");
    expect(sema?.parecerAuditoria).toContain("SIMCAR");
    expect(cartorio?.orgaoResponsavel).toContain("Tangará da Serra");
  });

  it("deve conter circuitos do Sistema Financeiro Nacional e Regulação Habitacional", () => {
    const bacenScr = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "bacen_scr_registrato");
    const bacenSgs = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "bacen_dict");
    const susep = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "susep_621");

    expect(bacenScr).toBeDefined();
    expect(bacenSgs).toBeDefined();
    expect(susep).toBeDefined();

    expect(susep?.baseLegal).toContain("Circular SUSEP");
    expect(bacenScr?.baseLegal).toContain("Resolução CMN");
  });

  it("deve garantir que todas as latências padrão estejam no limiar seguro de alta performance", () => {
    for (const c of CIRCUITOS_OFICIAIS_24) {
      expect(c.latenciaMsPadrao).toBeGreaterThan(0);
      expect(c.latenciaMsPadrao).toBeLessThan(50); // Todas as latências abaixo de 50ms
    }
  });
});
