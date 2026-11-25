import { describe, expect, it } from "vitest";
import type { Pedido } from "../../lib/api";
import { agruparClientes, buscarPedidos, filtrarOperacao, hojeLocal, visitaAtiva } from "./operacao";

import { raizGestao } from "./rotas";

function pedido(dados: Partial<Pedido> = {}): Pedido {
  return {
    id: "pedido-1",
    nome: "João da Silva",
    telefone: "+5565900000001",
    email: null,
    protocolo: "CN-0001",
    imovelCodigo: "CA123",
    criadoEm: "2026-10-21T14:00:00Z",
    status: "novo",
    visita: null,
    ...dados,
  } as Pedido;
}
describe("Operação da imobiliária", () => {
  it("encontra nomes sem exigir acentos e sem distinguir maiúsculas", () => {
    expect(buscarPedidos([pedido()], " JOAO ")).toHaveLength(1);
  });
  it("encontra telefone mesmo com formatação", () => {
    expect(buscarPedidos([pedido()], "(65) 90000-0001")).toHaveLength(1);
  });
  it("permite buscar protocolo ou código do imóvel e conserva a lista vazia", () => {
    expect(buscarPedidos([pedido()], "cn-0001")).toHaveLength(1);
    expect(buscarPedidos([pedido()], "CA123")).toHaveLength(1);
    expect(buscarPedidos([pedido()], "outro")).toHaveLength(0);
    expect(buscarPedidos([], "")).toEqual([]);
  });
  it("agrupa por telefone normalizado e conserva o histórico mais recente primeiro", () => {
    const resultado = agruparClientes([
      pedido({ id: "antigo", telefone: "+55 (65) 90000-0001", criadoEm: "2026-10-20T14:00:00Z" }),
      pedido({ id: "novo", nome: "João atualizado" }),
    ]);
    expect(resultado).toHaveLength(1);
    expect(resultado[0]?.nome).toBe("João atualizado");
    expect(resultado[0]?.pedidos.map((p) => p.id)).toEqual(["novo", "antigo"]);
  });
  it("não funde pessoas diferentes apenas pelo nome", () => {
    expect(agruparClientes([pedido(), pedido({ id: "pedido-2", telefone: "+5565900000002" })])).toHaveLength(2);
  });
  it("não altera a ordenação dos dados de origem", () => {
    const pedidos = [pedido({ id: "antigo", criadoEm: "2026-10-20T14:00:00Z" }), pedido({ id: "novo" })];
    agruparClientes(pedidos);
    expect(pedidos[0]?.id).toBe("antigo");
  });
  it("usa a data de Cuiabá na virada do dia UTC", () => {
    expect(hojeLocal(new Date("2026-10-22T02:00:00Z"))).toBe("2026-10-21");
    expect(hojeLocal(new Date("2026-10-22T04:00:00Z"))).toBe("2026-10-22");
  });
  it("retira encerrados e fechados da agenda de visitas ativas", () => {
    const visita = { data: "2026-10-22", periodo: "manha" as const };
    expect(visitaAtiva(pedido({ visita }))).toBe(true);
    expect(visitaAtiva(pedido({ visita, status: "perdido" }))).toBe(false);
    expect(visitaAtiva(pedido({ visita, status: "ganho" }))).toBe(false);
    expect(visitaAtiva(pedido())).toBe(false);
  });
});

describe("Integração entre portais e gestão", () => {
  const agora = new Date("2026-10-21T18:00:00Z").getTime();
  it("mantém origem e período no recorte aberto pelo portal", () => {
    const lista = [
      pedido({ origem: "site" }),
      pedido({ id: "outro-canal", origem: "portal" }),
      pedido({ id: "antigo", origem: "site", criadoEm: "2026-08-01T00:00:00Z" }),
    ];
    expect(filtrarOperacao(lista, new URLSearchParams("origem=site&dias=30"), agora).map((p) => p.id)).toEqual([
      "pedido-1",
    ]);
  });
  it("abre visitas com etapas posteriores, sem contar captação", () => {
    const lista = [
      pedido({ id: "visita", status: "visita_agendada" }),
      pedido({ id: "ganho", status: "ganho" }),
      pedido({ id: "novo", status: "novo" }),
      pedido({ id: "captacao", status: "ganho", tipo: "anunciar" }),
    ];
    expect(filtrarOperacao(lista, new URLSearchParams("grupo=visitas"), agora).map((p) => p.id)).toEqual([
      "visita",
      "ganho",
    ]);
  });
  it("preserva o grupo de propostas mesmo antes da atualização do status", () => {
    const lista = [
      pedido({ id: "proposta", tipo: "proposta", status: "novo" }),
      pedido({ id: "ganho", status: "ganho" }),
      pedido({ id: "contato", status: "novo" }),
    ];
    expect(filtrarOperacao(lista, new URLSearchParams("grupo=propostas"), agora).map((p) => p.id)).toEqual([
      "proposta",
      "ganho",
    ]);
  });
  it("filtra pedidos pelo imóvel sem confundir código com identificador", () => {
    const lista = [pedido({ id: "a", imovelId: "imovel-a" }), pedido({ id: "b", imovelId: "imovel-b" })];
    expect(filtrarOperacao(lista, new URLSearchParams("imovel=imovel-a"), agora).map((p) => p.id)).toEqual(["a"]);
  });
  it("mantém links operacionais na mesma navegação e preserva a rota antiga", () => {
    expect(raizGestao("/plataforma/imoveis/123")).toBe("/plataforma");
    expect(raizGestao("/painel/funil")).toBe("/painel");
    expect(raizGestao("/plataformafalsa")).toBe("/painel");
  });
});
