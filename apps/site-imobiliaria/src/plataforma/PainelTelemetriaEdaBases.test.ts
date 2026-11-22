import { describe, expect, it } from "vitest";
import {
  CIRCUITOS_OFICIAIS_24,
  CIRCUITOS_OFICIAIS_44,
  CIRCUITOS_OFICIAIS_56,
  CIRCUITOS_OFICIAIS_EXPANSAO_10,
  CIRCUITOS_OFICIAIS_EXPANSAO_12_MAIS,
  CIRCUITOS_OFICIAIS_OPEN_10,
} from "./PainelTelemetriaCircuitos";

describe("PainelTelemetriaCircuitos - EDA, 56 Circuitos, 45 Bases e SLA", () => {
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

  it("deve conter os 10 novos circuitos Open Data / APIs Livres para Tangará da Serra e Construção", () => {
    expect(CIRCUITOS_OFICIAIS_OPEN_10).toHaveLength(10);

    const inmet = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "inmet_estacao_clima_tga");
    const osm = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "osm_overpass_radar_vizinhanca");
    const brasilapiCep = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "brasilapi_cep_geocodificacao");
    const fipe = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "brasilapi_fipe_veiculos");
    const cgu = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "cgu_transparencia_ceis");
    const ipea = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "ipea_data_incc_construcao");
    const datasus = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "datasus_cnes_saude");
    const aneel = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "aneel_tarifas_solar");
    const srtm = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "open_elevation_srtm");
    const anp = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "anp_combustiveis_frete");

    expect(inmet).toBeDefined();
    expect(osm).toBeDefined();
    expect(brasilapiCep).toBeDefined();
    expect(fipe).toBeDefined();
    expect(cgu).toBeDefined();
    expect(ipea).toBeDefined();
    expect(datasus).toBeDefined();
    expect(aneel).toBeDefined();
    expect(srtm).toBeDefined();
    expect(anp).toBeDefined();

    expect(inmet?.amostraTempoReal).toContain("Estação A929 TGA");
    expect(fipe?.amostraTempoReal).toContain("FIPE Ativa");
    expect(ipea?.amostraTempoReal).toContain("INCC-M");
    expect(srtm?.parecerAuditoria).toContain("Parecis");
  });

  it("deve conter os 10 novos circuitos de expansão estratégica MT e SFN", () => {
    expect(CIRCUITOS_OFICIAIS_EXPANSAO_10).toHaveLength(10);
    expect(CIRCUITOS_OFICIAIS_56).toHaveLength(56);

    const incra = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "incra_sigef_geo");
    const sicar = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "sicar_federal_app");
    const pix = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "bcb_spi_pix_instantaneo");
    const caixa = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "caixa_siapf_habitacional");
    const bb = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "bb_agro_cpr_habitacao");
    const sicredi = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "sicredi_coop_credito_tga");
    const indea = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "indea_mt_sanidade_rural");
    const ibama = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "ibama_embargos_florestais");
    const tce = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "tce_mt_geoobras_infra");
    const onr = CIRCUITOS_OFICIAIS_44.find((c) => c.id === "onr_srei_matricula_digital");

    expect(incra).toBeDefined();
    expect(sicar).toBeDefined();
    expect(pix).toBeDefined();
    expect(caixa).toBeDefined();
    expect(bb).toBeDefined();
    expect(sicredi).toBeDefined();
    expect(indea).toBeDefined();
    expect(ibama).toBeDefined();
    expect(tce).toBeDefined();
    expect(onr).toBeDefined();

    expect(pix?.latenciaMsPadrao).toBe(8);
    expect(sicredi?.latenciaMsPadrao).toBe(10);
  });

  it("deve conter os 12 novos circuitos adicionais de expansao oficial (totalizando 56 circuitos)", () => {
    expect(CIRCUITOS_OFICIAIS_EXPANSAO_12_MAIS).toHaveLength(12);
    expect(CIRCUITOS_OFICIAIS_56).toHaveLength(56);

    const censec = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "censec_notarial_escrituras");
    const mteFgts = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "mte_fgts_digital_esocial");
    const tjmt = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "tjmt_pje_distribuidor");
    const trf1 = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "trf1_secao_mt_civel_crime");
    const prefTga = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "pref_tangara_iptu_itbi");
    const antt = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "antt_rntrc_logistica");
    const redesim = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "redesim_jucesp_interuf");
    const caged = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "mte_caged_emprego_mt");
    const mapa = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "mapa_sig_sif_agro");
    const conab = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "conab_cotacoes_graos");
    const anatel = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "anatel_cobertura_5g");
    const cprm = CIRCUITOS_OFICIAIS_56.find((c) => c.id === "cprm_sgb_riscos_solo");

    expect(censec).toBeDefined();
    expect(mteFgts).toBeDefined();
    expect(tjmt).toBeDefined();
    expect(trf1).toBeDefined();
    expect(prefTga).toBeDefined();
    expect(antt).toBeDefined();
    expect(redesim).toBeDefined();
    expect(caged).toBeDefined();
    expect(mapa).toBeDefined();
    expect(conab).toBeDefined();
    expect(anatel).toBeDefined();
    expect(cprm).toBeDefined();

    expect(censec?.amostraTempoReal).toContain("CENSEC");
    expect(prefTga?.orgaoResponsavel).toContain("Tangará da Serra");
    expect(conab?.sigla).toContain("CONAB");
  });

  it("deve garantir que todas as latências padrão estejam no limiar seguro de alta performance", () => {
    expect(CIRCUITOS_OFICIAIS_56).toHaveLength(56);
    for (const c of CIRCUITOS_OFICIAIS_56) {
      expect(c.latenciaMsPadrao).toBeGreaterThan(0);
      expect(c.latenciaMsPadrao).toBeLessThan(50); // Todas as latências abaixo de 50ms
    }
  });
});
