import { describe, expect, it } from "vitest";
import { gerarRotaConversaMonitorada } from "./whatsapp-monitorado";

describe("Integração WhatsApp Monitorado Guimarães Construtora", () => {
  it("deve gerar rota padrão para /plataforma/atendimento com aba caixa e novo atendimento", () => {
    const rota = gerarRotaConversaMonitorada({
      telefone: "(65) 99987-1234",
      nome: "Marcos Vinícius",
    });

    expect(rota).toContain("/plataforma/atendimento?");
    expect(rota).toContain("aba=caixa");
    expect(rota).toContain("telefone=65999871234");
    expect(rota).toContain("nome=Marcos+Vin%C3%ADcius");
    expect(rota).toContain("novo=true");
  });

  it("deve incluir mensagem e pedidoId quando fornecidos", () => {
    const rota = gerarRotaConversaMonitorada({
      telefone: "65996604681",
      nome: "Cliente Interessado",
      mensagem: "Olá! Gostaria de informações sobre o imóvel 1001.",
      pedidoId: "PED-8829",
      origem: "funil_card",
    });

    const params = new URLSearchParams(rota.replace("/plataforma/atendimento?", ""));
    expect(params.get("aba")).toBe("caixa");
    expect(params.get("telefone")).toBe("65996604681");
    expect(params.get("nome")).toBe("Cliente Interessado");
    expect(params.get("mensagem")).toBe("Olá! Gostaria de informações sobre o imóvel 1001.");
    expect(params.get("pedidoId")).toBe("PED-8829");
    expect(params.get("origem")).toBe("funil_card");
    expect(params.get("novo")).toBe("true");
  });

  it("deve limpar caracteres não numéricos do telefone", () => {
    const rota = gerarRotaConversaMonitorada({
      telefone: "+55 (65) 9.9988-7766",
    });

    const params = new URLSearchParams(rota.replace("/plataforma/atendimento?", ""));
    expect(params.get("telefone")).toBe("5565999887766");
  });

  it("deve respeitar a opção novo: false quando especificado", () => {
    const rota = gerarRotaConversaMonitorada({
      telefone: "65999990000",
      novo: false,
    });

    const params = new URLSearchParams(rota.replace("/plataforma/atendimento?", ""));
    expect(params.get("novo")).toBeNull();
  });
});
