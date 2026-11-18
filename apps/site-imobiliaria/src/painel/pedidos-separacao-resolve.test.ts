import { describe, expect, it } from "vitest";
import { ehPedidoResolve } from "../lib/resolveStorage";

describe("Separação de Pedidos Imobiliária e Módulo Resolve", () => {
  it("deve identificar pedidos originados do Resolve Casa Nova", () => {
    const pedidoResolveEmergencial = {
      tipo: "contato",
      mensagem:
        "[RESOLVE CASA NOVA · 🚨 ATENDIMENTO EMERGENCIAL (EM ATÉ 1 HORA · COBRANÇA +100%)] OS: OS-2026-914 | Protocolo: RES-2026-376350 - Instalação de Torneira",
    };

    const pedidoResolveNormal = {
      tipo: "contato",
      mensagem: "Pedido de adesão ao plano Manutenção Total Resolve (R$ 99.00/mês)\nEndereço: Rua 15, 100",
    };

    const pedidoResolveOrdem = {
      tipo: "contato",
      mensagem: "Ordem de Serviço gerada pela Loja Resolve: Troca de Chuveiro e Reparos Gerais.",
    };

    expect(ehPedidoResolve(pedidoResolveEmergencial)).toBe(true);
    expect(ehPedidoResolve(pedidoResolveNormal)).toBe(true);
    expect(ehPedidoResolve(pedidoResolveOrdem)).toBe(true);
  });

  it("NÃO deve identificar pedidos legítimos da Imobiliária como Resolve", () => {
    const pedidoVisitaImovel = {
      tipo: "visita",
      mensagem: "Gostaria de agendar uma visita no apartamento do Edifício Splendore.",
    };

    const pedidoProposta = {
      tipo: "proposta",
      mensagem: "Tenho interesse em fazer uma proposta de compra à vista para a casa no Tarumã.",
    };

    const pedidoDuvida = {
      tipo: "interesse",
      mensagem: "Qual é o valor do condomínio desta casa no Jardim Europa?",
    };

    const pedidoAnuncio = {
      tipo: "anunciar",
      mensagem: "Quero colocar meu imóvel à venda com exclusividade.",
    };

    expect(ehPedidoResolve(pedidoVisitaImovel)).toBe(false);
    expect(ehPedidoResolve(pedidoProposta)).toBe(false);
    expect(ehPedidoResolve(pedidoDuvida)).toBe(false);
    expect(ehPedidoResolve(pedidoAnuncio)).toBe(false);
  });
});
