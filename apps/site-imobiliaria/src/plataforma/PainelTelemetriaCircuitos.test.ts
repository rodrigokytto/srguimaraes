import { describe, expect, it } from "vitest";
import { CIRCUITOS_OFICIAIS_24 } from "./PainelTelemetriaCircuitos";

describe("PainelTelemetriaCircuitos - 24 Circuitos Oficiais", () => {
  it("deve conter exatamente 24 circuitos oficiais homologados", () => {
    expect(CIRCUITOS_OFICIAIS_24.length).toBe(24);
  });

  it("todos os 24 circuitos devem possuir identificadores únicos, siglas e endpoints oficiais", () => {
    const ids = CIRCUITOS_OFICIAIS_24.map((c) => c.id);
    const siglas = CIRCUITOS_OFICIAIS_24.map((c) => c.sigla);

    expect(new Set(ids).size).toBe(24);
    expect(new Set(siglas).size).toBe(24);

    for (const circuito of CIRCUITOS_OFICIAIS_24) {
      expect(circuito.nome.length).toBeGreaterThan(2);
      expect(circuito.orgaoResponsavel.length).toBeGreaterThan(2);
      expect(circuito.circuitoEndpoint.length).toBeGreaterThan(5);
      expect(circuito.protocoloCifra.length).toBeGreaterThan(3);
      expect(circuito.baseLegal.length).toBeGreaterThan(5);
      expect(circuito.parecerAuditoria.length).toBeGreaterThan(10);
      expect(circuito.latenciaMsPadrao).toBeGreaterThan(0);
      expect(circuito.latenciaMsPadrao).toBeLessThan(1000);
    }
  });

  it("deve conter todos os 24 órgãos e circuitos oficiais catalogados", () => {
    const ids = CIRCUITOS_OFICIAIS_24.map((c) => c.id);
    const orgaosObrigatorios = [
      "rfb_mod11",
      "serpro_9dig",
      "kytto_waha",
      "eventbus_eda",
      "susep_621",
      "notarial_ri",
      "bacen_dict",
      "detran_mt",
      "concessionarias",
      "justica_tjmt",
      "esocial_fgts",
      "dpo_lgpd",
      "ibge_censo_sidra",
      "pgfn_sefaz_mt",
      "cgu_ceis_pep",
      "cenprot_protestos",
      "cvm_sfn_bancos",
      "registro_br_rdap",
      "sema_ibama_car",
      "bndt_tst_trabalhista",
      "sefaz_cad_icms_produtor",
      "bacen_scr_registrato",
      "jucemat_redesim_atos",
      "tse_tre_biometria",
    ];

    expect(ids.length).toBe(24);
    for (const orgao of orgaosObrigatorios) {
      expect(ids).toContain(orgao);
    }
  });

  it("deve conter autoridade oficial da Receita Federal com validação de Módulo 11", () => {
    const rfb = CIRCUITOS_OFICIAIS_24.find((c) => c.id === "rfb_mod11");
    expect(rfb).toBeDefined();
    expect(rfb?.nome).toContain("RFB Módulo 11");
    expect(rfb?.circuitoEndpoint).toContain("ALGORITMO-MOD11");
    expect(rfb?.baseLegal).toContain("Instrução Normativa RFB");
  });

  it("deve conter conectores regionais de Mato Grosso (TJMT, DETRAN-MT, SEFAZ-MT, SEMA-MT, JUCEMAT)", () => {
    const ids = CIRCUITOS_OFICIAIS_24.map((c) => c.id);
    expect(ids).toContain("justica_tjmt");
    expect(ids).toContain("detran_mt");
    expect(ids).toContain("sefaz_cad_icms_produtor");
    expect(ids).toContain("sema_ibama_car");
    expect(ids).toContain("jucemat_redesim_atos");
    expect(ids).toContain("notarial_ri");
  });
});
