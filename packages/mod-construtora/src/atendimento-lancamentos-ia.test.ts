import { describe, expect, it } from "vitest";
import { type EmpreendimentoLancamento, responderAtendimentoLancamentoIa } from "./atendimento-lancamentos-ia.ts";

describe("Módulo de IA de Atendimento para Lançamentos da Construtora", () => {
  const empreendimentoMock: EmpreendimentoLancamento = {
    id: "emp-morada-sol",
    nome: "Residencial Morada do Sol",
    bairroCidade: "Jardim Europa, Tangará da Serra/MT",
    estagioObra: "lancamento",
    dataPrevisaoEntrega: "2027-12",
    registroIncorporacaoArt: "R.I. R-04/18.924 - 1º Ofício",
    descricaoComercial: "Condomínio fechado com casas de 3 quartos, suíte e varanda gourmet.",
    diferenciais: ["Piscina adulto e infantil", "Portaria 24h", "Energia solar nas áreas comuns"],
    unidades: [
      {
        id: "u-01",
        numeroUnidade: "Casa 01",
        empreendimentoId: "emp-morada-sol",
        tipologia: "3 quartos com suíte (92m²)",
        areaPrivativaM2: 92.0,
        vagasGaragem: 2,
        posicaoSolar: "sol_da_manha",
        valorTabelaCentavos: 38000000, // R$ 380.000,00
        status: "disponivel",
      },
      {
        id: "u-02",
        numeroUnidade: "Casa 02",
        empreendimentoId: "emp-morada-sol",
        tipologia: "3 quartos com suíte (92m²)",
        areaPrivativaM2: 92.0,
        vagasGaragem: 2,
        posicaoSolar: "sol_da_tarde",
        valorTabelaCentavos: 36000000, // R$ 360.000,00
        status: "reservada",
      },
    ],
  };

  it("deve responder perguntas de preço com simulação de fluxo na planta e texto para WhatsApp", () => {
    const res = responderAtendimentoLancamentoIa({
      mensagemCliente: "Qual o valor e as parcelas durante a obra?",
      empreendimento: empreendimentoMock,
      clienteNome: "Rodrigo",
    });

    expect(res.textoResposta).toContain("Rodrigo");
    expect(res.textoResposta).toContain("Residencial Morada do Sol");
    expect(res.simulacaoPagamento).toBeDefined();
    expect(res.simulacaoPagamento?.sinalCentavos).toBe(3800000); // 10%
    expect(res.simulacaoPagamento?.quantidadeMensais).toBe(24);
    expect(res.propostaWhatsTextoPronto).toContain("Proposta Comercial");
    expect(res.propostaWhatsTextoPronto).toContain("Financiamento Caixa");
  });

  it("deve responder dúvidas sobre localização e prazo de entrega", () => {
    const res = responderAtendimentoLancamentoIa({
      mensagemCliente: "Onde fica localizado e quando fica pronto?",
      empreendimento: empreendimentoMock,
    });

    expect(res.textoResposta).toContain("Jardim Europa, Tangará da Serra/MT");
    expect(res.textoResposta).toContain("2027-12");
  });
});
