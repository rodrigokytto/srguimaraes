import { describe, expect, it } from "vitest";
import { CompradorSemiAutonomoNacional } from "./comprador-semi-autonomo.ts";
import { RepositorioPedidosCompra } from "./pedidos-compra.ts";

describe("Comprador Semi-Autônomo Nacional de Engenharia & Suprimentos", () => {
  it("auto-aprova e emite pedido automaticamente quando dentro da alçada e com fornecedor homologado", async () => {
    const tenantId = "tenant-semi-autonomo-1";
    const empresaId = "empresa-guimaraes";

    const resultado = await CompradorSemiAutonomoNacional.executar(tenantId, empresaId, {
      obraId: "obra-guimaraes-01",
      obraNome: "Edifício Guimarães Imperial",
      ufDestino: "SP",
      cidadeDestino: "São Paulo",
      cepDestino: "01310100",
      limiteAlcadaAutoAprovacaoCentavos: 1000000, // R$ 10.000,00
      itens: [
        {
          termo: "Cimento CP II-E-32 50kg",
          quantidade: 50,
          unidade: "saco",
          categoria: "Cimento e Concreto",
          precoReferenciaCentavos: 3800,
        },
      ],
    });

    expect(resultado).toBeDefined();
    expect(resultado.decisaoSemiAutonoma.statusDecisao).toBe("auto_aprovado_emitido");
    expect(resultado.decisaoSemiAutonoma.aprovadoAutomaticamente).toBe(true);
    expect(resultado.pedidoCriado.status).toBe("emitido");
    expect(resultado.fornecedorVencedor).toBeDefined();
    expect(resultado.parecerTecnicoIa).toContain("Mesa de Compras Semi-Autônoma");

    // Confere se o pedido foi salvo no repositório
    const pedidos = await RepositorioPedidosCompra.listar(tenantId);
    expect(pedidos.some((p) => p.id === resultado.pedidoCriado.id)).toBe(true);
  });

  it("recomenda melhor proposta e deixa pedido aguardando aprovação humana quando excede a alçada", async () => {
    const tenantId = "tenant-semi-autonomo-2";
    const empresaId = "empresa-guimaraes";

    const resultado = await CompradorSemiAutonomoNacional.executar(tenantId, empresaId, {
      obraId: "obra-guimaraes-02",
      obraNome: "Residencial Guimarães Classic",
      ufDestino: "MT",
      cidadeDestino: "Cuiabá",
      cepDestino: "78000000",
      limiteAlcadaAutoAprovacaoCentavos: 200000, // R$ 2.000,00 (alçada baixa)
      itens: [
        {
          termo: "Aço CA-50 10mm Gerdau",
          quantidade: 500, // 500 kg -> > R$ 4.000,00
          unidade: "kg",
          categoria: "Estrutural",
          precoReferenciaCentavos: 950,
        },
      ],
    });

    expect(resultado.decisaoSemiAutonoma.dentroAlcada).toBe(false);
    expect(resultado.decisaoSemiAutonoma.statusDecisao).toBe("recomendado_aguardando_gestor");
    expect(resultado.decisaoSemiAutonoma.aprovadoAutomaticamente).toBe(false);
    expect(resultado.pedidoCriado.status).toBe("aguardando_aprovacao");
    expect(resultado.decisaoSemiAutonoma.motivoDecisao).toContain("Alçada excedida");

    // Verifica que montou o mapa de cotação completo com 4 opções
    expect(resultado.itens[0]!.todasOpcoes.length).toBe(4);
    expect(resultado.itens[0]!.todasOpcoes[0]!.ranking).toBe(1);
    expect(resultado.itens[0]!.todasOpcoes[1]!.ranking).toBe(2);
  });

  it("equaliza frete e impostos conforme a UF de destino (SP, MT, RJ)", async () => {
    const tenantId = "tenant-semi-autonomo-3";
    const empresaId = "empresa-guimaraes";

    const emSp = await CompradorSemiAutonomoNacional.executar(tenantId, empresaId, {
      obraId: "obra-sp",
      obraNome: "Obra SP",
      ufDestino: "SP",
      cidadeDestino: "São Paulo",
      itens: [{ termo: "Tubo PVC 100mm", quantidade: 10, unidade: "m", categoria: "Hidráulica" }],
    });

    const emMt = await CompradorSemiAutonomoNacional.executar(tenantId, empresaId, {
      obraId: "obra-mt",
      obraNome: "Obra MT",
      ufDestino: "MT",
      cidadeDestino: "Tangará da Serra",
      itens: [{ termo: "Tubo PVC 100mm", quantidade: 10, unidade: "m", categoria: "Hidráulica" }],
    });

    expect(emSp.ufDestino).toBe("SP");
    expect(emMt.ufDestino).toBe("MT");
    // Preço no MT reflete o fator regional de logística
    expect(emMt.totalGeralCentavos).toBeGreaterThan(emSp.totalGeralCentavos);
  });
});
