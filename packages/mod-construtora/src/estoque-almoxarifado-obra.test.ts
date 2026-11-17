import { describe, expect, it } from "vitest";
import {
  type ItemEstoque,
  processarEntradaNfeAlmoxarifado,
  processarSaidaMaterialAlmoxarifado,
  verificarAlertasRessuprimento,
} from "./estoque-almoxarifado-obra.ts";

describe("Módulo de Gestão de Estoque e Almoxarifado por Obra", () => {
  const itemCimentoBase: ItemEstoque = {
    id: "mat-cimento-cp2",
    obraId: "obra-morada-sol",
    codigoMaterial: "SINAPI-01379",
    descricao: "Cimento Portland Composto CP II-E-32 Saco 50kg",
    unidadeMedida: "SC",
    categoria: "cimento_agregados",
    saldoFisico: 100,
    saldoReservado: 20,
    saldoDisponivel: 80,
    estoqueMinimo: 50,
    pontoRessuprimento: 80,
    custoMedioUnitario: 38.0,
    localizacaoFisicaAlmoxarifado: "Galpão A - Palete 01",
    loteAtual: "LOTE-VOTORAN-2026",
    requerInspecaoRecebimento: true,
  };

  it("deve processar entrada por NF-e recalculando saldo e custo médio ponderado", () => {
    // 100 sacos a R$ 38 = R$ 3.800
    // Entrada: 100 sacos a R$ 42 = R$ 4.200
    // Total: 200 sacos por R$ 8.000 -> Custo médio = R$ 40,00
    const { itemAtualizado, movimento } = processarEntradaNfeAlmoxarifado({
      itemAtual: itemCimentoBase,
      quantidadeRecebida: 100,
      custoUnitarioNfe: 42.0,
      chaveNfe: "51261145892102000144550010000012341234567890",
      responsavelNome: "Almoxarife João Carlos",
      lote: "LOTE-NOV-2026-B",
    });

    expect(itemAtualizado.saldoFisico).toBe(200);
    expect(itemAtualizado.saldoDisponivel).toBe(180);
    expect(itemAtualizado.custoMedioUnitario).toBe(40.0);
    expect(movimento.tipoMovimento).toBe("entrada_nfe");
    expect(movimento.saldoAposMovimento).toBe(200);
    expect(movimento.custoTotal).toBe(4200);
  });

  it("deve processar saída por requisição de mestre de obras com sucesso", () => {
    const { itemAtualizado, movimento } = processarSaidaMaterialAlmoxarifado({
      itemAtual: itemCimentoBase,
      quantidadeRetirada: 30,
      numeroRequisicao: "REQ-2026-089",
      etapaEap: "02.03 - Fundação Radier",
      unidadeObra: "Casa 07",
      mestreObrasNome: "Mestre Sebastião",
    });

    expect(itemAtualizado.saldoFisico).toBe(70);
    expect(itemAtualizado.saldoDisponivel).toBe(50);
    expect(movimento.tipoMovimento).toBe("saida_requisicao_eap");
    expect(movimento.quantidade).toBe(-30);
    expect(movimento.unidadeDestino).toBe("Casa 07");
  });

  it("deve impedir saída que exceda o saldo disponível", () => {
    expect(() =>
      processarSaidaMaterialAlmoxarifado({
        itemAtual: itemCimentoBase,
        quantidadeRetirada: 90, // Disponível é 80
        numeroRequisicao: "REQ-2026-090",
        etapaEap: "02.03",
        unidadeObra: "Casa 08",
        mestreObrasNome: "Mestre Sebastião",
      }),
    ).toThrowError(/Saldo insuficiente/);
  });

  it("deve detectar ponto de ressuprimento e gerar alerta com quantidade sugerida", () => {
    const itemEmAlerta: ItemEstoque = {
      ...itemCimentoBase,
      saldoFisico: 40,
      saldoReservado: 0,
      saldoDisponivel: 40, // Abaixo do ponto de ressuprimento (80) e abaixo do mínimo (50)
    };

    const alertas = verificarAlertasRessuprimento([itemEmAlerta]);
    expect(alertas.length).toBe(1);
    expect(alertas[0]!.urgencia).toBe("alta");
    expect(alertas[0]!.quantidadeSugeridaCompra).toBeGreaterThanOrEqual(50);
  });
});
