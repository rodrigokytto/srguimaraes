import { describe, expect, it } from "vitest";
import { MotorProspeccaoClientesIa } from "./radar-prospeccao-clientes.ts";

const acervoSimulado = [
  {
    id: "imob-01",
    codigo: "CN-101",
    titulo: "Casa de Alto Padrão no Jardim Europa",
    tipo: "casa",
    precoVenda: 1200000,
    bairro: "Jardim Europa",
  },
  {
    id: "imob-02",
    codigo: "CN-102",
    titulo: "Sobrado Moderno com Piscina no Tarumã",
    tipo: "sobrado",
    precoVenda: 890000,
    bairro: "Tarumã",
  },
  {
    id: "imob-03",
    codigo: "CN-103",
    titulo: "Casa Residencial Morada do Sol",
    tipo: "casa",
    precoVenda: 320000,
    bairro: "Morada do Sol",
  },
];

describe("Motor de Prospecção Preditiva de Clientes IA", () => {
  it("deve qualificar clientes e cruzar com o acervo real de imóveis", () => {
    const res = MotorProspeccaoClientesIa.buscarEQualificar({}, acervoSimulado);
    expect(res.totalPotenciaisDisponiveis).toBeGreaterThanOrEqual(10);
    expect(res.totalFiltrados).toBeGreaterThanOrEqual(10);
    expect(res.clientes.length).toBeGreaterThanOrEqual(10);

    const produtorAgro = res.clientes.find((c) => c.segmento === "agronegocio");
    expect(produtorAgro).toBeDefined();
    expect(produtorAgro!.capacidadeCompraEstimada).toBeGreaterThan(500000);
    expect(produtorAgro!.imoveisRecomendadosAcervo.length).toBeGreaterThan(0);
  });

  it("deve filtrar por segmento econômico específico", () => {
    const res = MotorProspeccaoClientesIa.buscarEQualificar({ segmento: "medicos_saude" }, acervoSimulado);
    expect(res.clientes.every((c) => c.segmento === "medicos_saude")).toBe(true);
    expect(res.clientes.length).toBeGreaterThan(0);
  });

  it("deve calcular o resumo estatístico por segmentos econômicos", () => {
    const res = MotorProspeccaoClientesIa.buscarEQualificar({}, acervoSimulado);
    expect(res.resumoSegmentos.agronegocio).toBeGreaterThan(0);
    expect(res.resumoSegmentos.empresarios).toBeGreaterThan(0);
    expect(res.resumoSegmentos.servidores_publicos).toBeGreaterThan(0);
  });

  it("deve gerar o grafo de relacionamentos 360 do cliente com nós de empresa, banco e imóveis", () => {
    const grafo = MotorProspeccaoClientesIa.gerarGrafoCliente("pot-001", acervoSimulado);
    expect(grafo).toBeDefined();
    expect(grafo!.nodes.length).toBeGreaterThanOrEqual(5);
    expect(grafo!.edges.length).toBeGreaterThanOrEqual(4);

    const noTitular = grafo!.nodes.find((n) => n.categoria === "TITULAR");
    expect(noTitular).toBeDefined();
    expect(noTitular!.label).toContain("Valdir");

    const noEmpresa = grafo!.nodes.find((n) => n.categoria === "EMPRESA");
    expect(noEmpresa).toBeDefined();

    const noBanco = grafo!.nodes.find((n) => n.categoria === "BANCO");
    expect(noBanco).toBeDefined();

    expect(grafo!.metricas.totalNos).toBe(grafo!.nodes.length);
    expect(grafo!.metricas.totalArestas).toBe(grafo!.edges.length);
  });

  it("deve sincronizar evento interno EDA com hash SHA-256 e recibo Ultra", () => {
    const evento = MotorProspeccaoClientesIa.sincronizarPorEventoInterno("pot-001", acervoSimulado);
    expect(evento).toBeDefined();
    expect(evento!.topico).toBe("interno.imobiliaria.prospeccao.cliente_qualificado");
    expect(evento!.hashSha256).toHaveLength(64);
    expect(evento!.reciboUltra.confirmado).toBe(true);
    expect(evento!.reciboUltra.protocoloUltra).toContain("ULTRA-EDA-TGA");
    expect(evento!.reciboUltra.codigoRetornoHttp).toBe(200);
  });
});
