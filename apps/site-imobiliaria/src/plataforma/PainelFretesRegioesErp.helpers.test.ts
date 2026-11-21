import { describe, expect, it } from "vitest";
import type { FreteLoja } from "../../../api/src/erp-loja-operacao-modelo.ts";
import {
  calcularMetricasFretes,
  gerarCsvFretes,
  moedaParaCentavos,
  moedaParaEdicao,
  simularFreteRapido,
} from "./PainelFretesRegioesErp.helpers";

describe("valores monetários da tabela de fretes", () => {
  it.each([
    ["12.34", 1234],
    ["12,34", 1234],
    ["15.90", 1590],
    ["15,90", 1590],
    ["1.234,56", 123456],
    ["R$ 1.234,56", 123456],
    ["1234.56", 123456],
    ["1.234", 123400],
    ["0", 0],
    ["0,00", 0],
    ["12,", 1200],
    ["", null],
    ["   ", null],
    ["inválido", null],
    ["-12,34", null],
    ["1,234", null],
    ["1.23.4", null],
    ["Infinity", null],
  ])("converte %s sem alterar a ordem de grandeza", (texto, centavos) => {
    expect(moedaParaCentavos(String(texto))).toBe(centavos);
  });
  it("preserva null distinto de zero e os centavos ao voltar para edição", () => {
    expect(moedaParaEdicao(null)).toBe("");
    expect(moedaParaEdicao(0)).toBe("0,00");
    expect(moedaParaCentavos(moedaParaEdicao(1234))).toBe(1234);
  });
});

describe("métricas, CSV e simulação rápida de fretes", () => {
  const faixaAtivaComTarifa: FreteLoja = {
    id: "f-1",
    tenantId: "t-1",
    empresaId: "e-1",
    codigo: "CENTRO",
    nome: "Região Central",
    municipio: "Tangará da Serra",
    uf: "MT",
    codigoIbge: "5107958",
    regiao: "central",
    bairros: ["Centro", "Tarumã"],
    localidades: [],
    faixasCep: [],
    descricaoCobertura: "Atendimento centro",
    modalidade: "ambos",
    tipoCalculo: "fixo",
    valorFixoCentavos: 1590,
    valorKmCentavos: null,
    distanciaMinKm: 0,
    distanciaMaxKm: null,
    kmInclusos: 0,
    cobrarRetorno: false,
    pedidoMinimoCentavos: 0,
    freteGratisAcimaCentavos: null,
    pesoMaxKg: 50,
    prazoMinHoras: 1,
    prazoMaxHoras: 24,
    diasAtendimento: [1, 2, 3, 4, 5],
    janelaAtendimento: "comercial",
    veiculo: "moto",
    prioridade: 10,
    inicioVigencia: "2026-01-01T00:00:00Z",
    fimVigencia: null,
    status: "ativo",
    fonteReferencia: "operacao",
    coberturaConferida: true,
    observacoes: "",
    versao: 1,
    criadoEmIso: "2026-01-01T00:00:00Z",
    atualizadoEmIso: "2026-01-01T00:00:00Z",
    excluidoEmIso: null,
    duplicadoDe: null,
  };

  const faixaRascunhoSemTarifa: FreteLoja = {
    ...faixaAtivaComTarifa,
    id: "f-2",
    codigo: "DISTRITO_PROG",
    nome: "Distrito Progresso",
    regiao: "rural",
    bairros: ["Progresso"],
    valorFixoCentavos: null,
    status: "rascunho",
  };

  it("calcula metricas de fretes com e sem tarifa", () => {
    const m = calcularMetricasFretes([faixaAtivaComTarifa, faixaRascunhoSemTarifa]);
    expect(m.total).toBe(2);
    expect(m.ativos).toBe(1);
    expect(m.comTarifa).toBe(1);
    expect(m.aConfigurar).toBe(1);
  });

  it("gera CSV completo das faixas de frete", () => {
    const csv = gerarCsvFretes([faixaAtivaComTarifa, faixaRascunhoSemTarifa]);
    expect(csv.startsWith("\uFEFFCódigo;Nome;Região")).toBe(true);
    expect(csv).toContain('"CENTRO";"Região Central";central;"Tangará da Serra"');
    expect(csv).toContain("15,90");
    expect(csv).toContain("A configurar");
  });

  it("simula frete rapido para bairro atendido e nao atendido", () => {
    const r1 = simularFreteRapido([faixaAtivaComTarifa], "Centro");
    expect(r1.encontrado).toBe(true);
    expect(r1.tarifaFormatada).toContain("15,90");

    const r2 = simularFreteRapido([faixaAtivaComTarifa], "Bairro Inexistente");
    expect(r2.encontrado).toBe(false);
    expect(r2.motivo).toContain("Nenhuma faixa");
  });
});
