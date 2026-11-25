import { describe, expect, it } from "vitest";
import {
  analisarCrediarioProprio,
  calcularProbabilidadeRecompraWeibull,
  emitirNfceOticaMt,
  extrairPrescricaoOftalmicaOcr,
  gerarArquivoVcaOma,
  gerenciarOsLaboratorio,
  preverDemandaCrostonSba,
  QUATRO_LOJAS_CASA_NOVA,
  realizarFechamentoCegoCaixa,
  registrarAcessoDadoSaudeLgpd,
  simularEspessuraEPesoLente,
  verificarReceitaVencida,
} from "./otica-avancada.ts";

describe("Módulo Avançado de Ótica Casa Nova - Homologação Pericial e Competitiva", () => {
  it("1. deve simular espessura e peso de lentes comparando índices 1.50 a 1.74", () => {
    const sim = simularEspessuraEPesoLente({
      grauEsferico: -5.0, // Alta miopia
      grauCilindrico: -1.0,
      tamanhoAroMm: 52,
    });

    expect(sim).toHaveLength(5);
    const lente150 = sim.find((l) => l.indice === "1.50");
    const lente174 = sim.find((l) => l.indice === "1.74");

    expect(lente150).toBeDefined();
    expect(lente174).toBeDefined();
    // A lente 1.74 deve ser significativamente mais fina na borda que a 1.50
    expect(lente174!.espessuraBordaMm).toBeLessThan(lente150!.espessuraBordaMm);
    expect(lente174!.recomendadaParaGrau).toBe(true);
  });

  it("2. deve aprovar crediário próprio para cliente com bom score na Mesa 5 Cs e gerar carnê com Pix", () => {
    const prop = analisarCrediarioProprio({
      clienteCpf: "123.456.789-00",
      clienteNome: "Fernanda Silveira",
      scoreMesaCredito: 780, // Score A
      rendaMensalCentavos: 500000, // R$ 5.000,00
      valorVendaCentavos: 120000, // R$ 1.200,00
      valorEntradaCentavos: 20000, // R$ 200,00 entrada
      numeroParcelasDesejadas: 5,
    });

    expect(prop.aprovado).toBe(true);
    expect(prop.classificacaoRisco).toBe("A");
    expect(prop.taxaJurosMensalPct).toBe(0.0);
    // (1200 - 200) / 5 = 200 cada parcela
    expect(prop.valorParcelaCentavos).toBe(20000);
    expect(prop.parcelasCarnet).toHaveLength(5);
    expect(prop.parcelasCarnet[0]!.qrCodePixPayload).toContain("br.gov.bcb.pix");
  });

  it("3. deve registrar acesso a dado sensível de saúde (LGPD art. 11) com hash SHA-256 de auditoria", () => {
    const log = registrarAcessoDadoSaudeLgpd({
      pacienteCpf: "987.654.321-99",
      prescricaoId: "RX-2026-9921",
      operadorId: "op-balcao-1",
      operadorNome: "Juliana Atendente",
      finalidade: "venda_balcao",
    });

    expect(log.id).toMatch(/^LOG-SAUDE-/);
    expect(log.termoConsentimentoSha256).toHaveLength(64);
    expect(log.ipOrigem).toBeDefined();
  });

  it("4. deve extrair prescrição oftálmica via OCR/Visão com grau esférico, cilíndrico, eixo e adição", () => {
    const textoOcr = `
CLÍNICA DE OLHOS TANGARÁ
Dr. Roberto Valadares - CRM-MT 6542
OD: -2.50 -1.00 90
OE: -3.00 -0.50 85
Adição: +2.00
DNP: 31mm
    `;

    const rx = extrairPrescricaoOftalmicaOcr(textoOcr);
    expect(rx.olhoDireito.esferico).toBe(-2.5);
    expect(rx.olhoDireito.cilindrico).toBe(-1.0);
    expect(rx.olhoDireito.eixoGraus).toBe(90);
    expect(rx.olhoEsquerdo.esferico).toBe(-3.0);
    expect(rx.olhoEsquerdo.cilindrico).toBe(-0.5);
    expect(rx.olhoEsquerdo.eixoGraus).toBe(85);
    expect(rx.adicaoPerto).toBe(2.0);
    expect(rx.tipoLenteIndicada).toBe("multifocal");
    expect(rx.consistenteClinicamente).toBe(true);
  });

  it("5. deve alertar receita vencida (> 365 dias) segundo norma do CFM com template WAHA formatado", () => {
    const dataAntiga = new Date();
    dataAntiga.setDate(dataAntiga.getDate() - 380); // 380 dias atrás

    const alerta = verificarReceitaVencida({
      clienteCpf: "111.222.333-44",
      clienteNome: "Cláudio Bastos",
      clienteTelefone: "(65) 90000-0001",
      dataExameOriginal: dataAntiga,
      lojaNome: "Ótica Tangará Matriz",
    });

    expect(alerta.situacao).toBe("vencida");
    expect(alerta.diasDesdeExame).toBeGreaterThanOrEqual(379);
    expect(alerta.mensagemWahaFormatada).toContain("Conselho Federal de Medicina");
    expect(alerta.mensagemWahaFormatada).toContain("1 ano");
  });

  it("6. deve monitorar etapas da OS de laboratório e calcular horas de atraso quando exceder SLA", () => {
    const dataAberta = new Date();
    dataAberta.setHours(dataAberta.getHours() - 72); // Aberta há 72 horas

    const os = gerenciarOsLaboratorio({
      numeroOs: "OS-OT-2026-0044",
      clienteNome: "Beatriz Gusmão",
      lojaOrigemId: "LOJA-01-TGA-CENTRO",
      dataAbertura: dataAberta,
      prazoSlaHoras: 48, // SLA de 48h
      etapaAtual: "3_surfacagem_tratamento",
    });

    expect(os.atrasada).toBe(true);
    expect(os.horasAtraso).toBeGreaterThanOrEqual(23);
  });

  it("7. deve gerar arquivo padrão industrial OMA/DCS VCA com todos os parâmetros ópticos", () => {
    const vca = gerarArquivoVcaOma({
      numeroOs: "OS-LAB-2026-0089",
      olhoDireito: { esferico: -2.0, cilindrico: -0.75, eixo: 180, dnp: 31.5, altura: 19 },
      olhoEsquerdo: { esferico: -1.75, cilindrico: -0.5, eixo: 175, dnp: 32.0, altura: 19 },
      adicao: 1.75,
      tipoMaterial: "1.67",
      diametroAroMm: 53,
      ponteMm: 17,
    });

    expect(vca).toContain("_REQ=DO");
    expect(vca).toContain("JOB=OS-LAB-2026-0089");
    expect(vca).toContain("SPH_R=-2.00");
    expect(vca).toContain("CYL_R=-0.75");
    expect(vca).toContain("AXIS_R=180");
    expect(vca).toContain("ADD_R=1.75");
    expect(vca).toContain("END_JOB");
  });

  it("8. deve prever demanda intermitente de armações via Croston/SBA", () => {
    // Histórico de vendas semanais com muitos zeros (típico de armações de grife)
    const historico = [0, 2, 0, 0, 1, 0, 3, 0, 0, 2];
    const prev = preverDemandaCrostonSba(historico);

    expect(prev.demandaPrevistaProximoPeriodo).toBeGreaterThan(0);
    expect(prev.tamanhoMedioDemandaZ).toBeGreaterThan(0);
    expect(prev.intervaloMedioP).toBeGreaterThan(0);
  });

  it("9. deve emitir NFC-e 4.00 SEFAZ-MT com ICMS 17%, FECOEP 2% e chave de 44 dígitos válida", () => {
    const nfce = emitirNfceOticaMt({
      numeroNfce: 1045,
      serie: 1,
      lojaCnpj: "12.345.678/0001-90",
      itens: [
        {
          codigo: "ARM-101",
          descricao: "Armação Acetato Casa Nova Classic",
          ncm: "9003.11.00",
          cfop: "5.102",
          quantidade: 1,
          valorUnitarioCentavos: 40000, // R$ 400,00
        },
      ],
      formaPagamento: "pix",
    });

    expect(nfce.chaveAcesso44).toHaveLength(44);
    expect(nfce.valorTotalCentavos).toBe(40000);
    expect(nfce.icmsNormalCentavos).toBe(6800); // 17% de 400
    expect(nfce.fecoepCentavos).toBe(800); // 2% de 400
    expect(nfce.urlQrCodeSefazMt).toContain("sefaz.mt.gov.br/nfce");
    expect(nfce.xmlAssinado).toContain("<vFCP>8.00</vFCP>");
  });

  it("10. deve realizar fechamento cego de caixa por operador com apuração de quebra", () => {
    const fechamento = realizarFechamentoCegoCaixa({
      turnoId: "TURNO-TGA-01-20261121",
      operadorId: "op-1",
      operadorNome: "Maria Clara",
      saldoAberturaCentavos: 10000, // R$ 100,00 troco inicial
      totalVendasSistema: {
        dinheiro: 50000, // R$ 500,00
        pix: 120000,
        cartaoCredito: 300000,
        cartaoDebito: 80000,
        crediario: 150000,
        totalGeral: 700000,
      },
      dinheiroFisicoGavetaDeclaradoCentavos: 60000, // Exatamente 100 + 500 = 600
    });

    expect(fechamento.status).toBe("fechado_conforme");
    expect(fechamento.diferencaQuebraCaixaCentavos).toBe(0);
  });

  it("11. deve estimar probabilidade de recompra por curva de Weibull com base nos meses decorridos", () => {
    const r1 = calcularProbabilidadeRecompraWeibull({ mesesDesdeUltimaCompra: 6 });
    const r2 = calcularProbabilidadeRecompraWeibull({ mesesDesdeUltimaCompra: 24 }); // 2 anos

    expect(r1.probabilidadePct).toBeLessThan(r2.probabilidadePct);
    expect(r2.probabilidadePct).toBeGreaterThanOrEqual(60);
    expect(r2.recomendacaoAcao).toContain("Disparo imediato");
  });

  it("12. deve gerenciar as 4 lojas físicas de Mato Grosso com estoques e metas individualizadas", () => {
    expect(QUATRO_LOJAS_CASA_NOVA).toHaveLength(4);
    const matriz = QUATRO_LOJAS_CASA_NOVA.find((l) => l.cidade.includes("Tangará"));
    const cuiaba = QUATRO_LOJAS_CASA_NOVA.find((l) => l.cidade.includes("Cuiabá"));
    const rondonopolis = QUATRO_LOJAS_CASA_NOVA.find((l) => l.cidade.includes("Rondonópolis"));

    expect(matriz).toBeDefined();
    expect(cuiaba).toBeDefined();
    expect(rondonopolis).toBeDefined();
    expect(matriz!.cnpj).toMatch(/^12\.345\.678\/0001-/);
    expect(matriz!.saldoEstoquePecas).toBeGreaterThan(0);
  });
});
