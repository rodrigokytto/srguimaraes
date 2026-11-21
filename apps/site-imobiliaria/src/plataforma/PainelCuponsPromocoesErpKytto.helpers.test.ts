import { describe, expect, it } from "vitest";
import type { CupomLoja } from "../../../api/src/erp-loja-operacao-modelo.ts";
import {
  avaliarRegraCupomRapida,
  calcularMetricasCupons,
  gerarCsvCupons,
} from "./PainelCuponsPromocoesErpKytto.helpers";

const cupomBase: CupomLoja = {
  id: "cup-1",
  tenantId: "t-1",
  empresaId: "e-1",
  codigo: "DESC10",
  titulo: "Desconto 10%",
  descricao: "10% em compras",
  tipoDesconto: "porcentagem",
  valorDesconto: 10,
  status: "ativo",
  regras: {
    valorMinimoPedidoCentavos: 10000, // R$ 100,00
    valorMaximoDescontoCentavos: 5000, // R$ 50,00
    limiteUsoGlobal: 100,
    limitePorCpf: 1,
    apenasPrimeiraCompra: false,
    bairrosPermitidos: ["Centro", "Vila Nova"],
    categoriasPermitidas: [],
    dataInicioIso: "2026-01-01T00:00:00Z",
    dataFimIso: "2026-12-31T23:59:59Z",
  },
  canaisDivulgacao: ["loja_resolve", "whatsapp_waha"],
  copyWhatsappSugerida: "Aproveite 10% de desconto!",
  versao: 1,
  usosAtuais: 5,
  totalEconomizadoCentavos: 7500, // R$ 75,00
  totalVendasGeradasCentavos: 75000, // R$ 750,00
  criadoEmIso: "2026-01-01T00:00:00Z",
  atualizadoEmIso: "2026-01-01T00:00:00Z",
  excluidoEmIso: null,
  duplicadoDe: null,
};

describe("helpers de cupons ERP", () => {
  it("calcula metricas consolidadas corretamente", () => {
    const cupomPausado: CupomLoja = {
      ...cupomBase,
      id: "cup-2",
      status: "pausado",
      totalEconomizadoCentavos: 2500,
      totalVendasGeradasCentavos: 25000,
    };
    const metricas = calcularMetricasCupons([cupomBase, cupomPausado]);
    expect(metricas.total).toBe(2);
    expect(metricas.ativos).toBe(1);
    expect(metricas.pausados).toBe(1);
    expect(metricas.totalEconomizadoCentavos).toBe(10000);
    expect(metricas.totalVendasGeradasCentavos).toBe(100000);
  });

  it("gera CSV com colunas e dados formatados", () => {
    const csv = gerarCsvCupons([cupomBase]);
    expect(csv.startsWith("\uFEFFCódigo;Título;Tipo Desconto")).toBe(true);
    expect(csv).toContain('"DESC10";"Desconto 10%";porcentagem;10%;100,00;50,00');
    expect(csv).toContain('"Centro, Vila Nova"');
  });

  it("avalia regras de cupom com valor minimo, teto e bairro", () => {
    // Pedido abaixo do mínimo
    const r1 = avaliarRegraCupomRapida(cupomBase, 5000, "Centro");
    expect(r1.valido).toBe(false);
    expect(r1.motivo).toContain("Valor mínimo");

    // Bairro não atendido
    const r2 = avaliarRegraCupomRapida(cupomBase, 15000, "Jardim Aeroporto");
    expect(r2.valido).toBe(false);
    expect(r2.motivo).toContain("não é atendido");

    // Cupom válido com 10% de R$ 200 = R$ 20
    const r3 = avaliarRegraCupomRapida(cupomBase, 20000, "Centro");
    expect(r3.valido).toBe(true);
    expect(r3.descontoCentavos).toBe(2000);

    // Cupom com teto: 10% de R$ 600 = R$ 60, mas teto é R$ 50
    const r4 = avaliarRegraCupomRapida(cupomBase, 60000, "Centro");
    expect(r4.valido).toBe(true);
    expect(r4.descontoCentavos).toBe(5000);

    // Cupom pausado
    const r5 = avaliarRegraCupomRapida({ ...cupomBase, status: "pausado" }, 20000, "Centro");
    expect(r5.valido).toBe(false);
    expect(r5.motivo).toContain("pausado");
  });
});
