import React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PainelBarramentoEventosUltra } from "./PainelBarramentoEventosUltra";
import { PainelEleitoralESirc } from "./PainelEleitoralESirc";
import { PainelRendaBacenAvancada } from "./PainelRendaBacenAvancada";

describe("Novas Fontes Integradas & Sincronização por Eventos Internos", () => {
  it("PainelEleitoralESirc renderiza dados do TSE, SIRC, Senatran e Concessionárias", () => {
    const html = renderToString(
      React.createElement(PainelEleitoralESirc, {
        nomeCliente: "RODRIGO FICTÍCIO TESTE",
        cpf: "000.000.001-91",
      }),
    );

    expect(html).toContain("Justiça Eleitoral (TSE / TRE-MT)");
    expect(html).toContain("Registro Civil Notarial (SIRC / CNJ)");
    expect(html).toContain("CNH Digital (Senatran / DETRAN-MT)");
    expect(html).toContain("Energisa Mato Grosso");
    expect(html).toContain("SAMAE");
    expect(html).toContain("Tangará da Serra");
  });

  it("PainelRendaBacenAvancada renderiza declaração IRPF, extrato FGTS Caixa e bancos regionais", () => {
    const html = renderToString(
      React.createElement(PainelRendaBacenAvancada, {
        nomeCliente: "RODRIGO FICTÍCIO TESTE",
        cpf: "000.000.001-91",
        rendaMensal: 31000,
      }),
    );

    expect(html).toContain("Declaração IRPF / DIRPF");
    expect(html).toContain("Extrato Analítico FGTS (Caixa Econômica)");
    expect(html).toContain("Caixa Econômica Federal");
    expect(html).toContain("Sicredi Sudoeste MT/PA");
    expect(html).toContain("Banco do Brasil");
    expect(html).toContain("78.41.90.22.18-84-RFB");
  });

  it("PainelBarramentoEventosUltra renderiza topologia do barramento e eventos canônicos", () => {
    const html = renderToString(
      React.createElement(PainelBarramentoEventosUltra, {
        proponente: {
          cpf: "000.000.001-91",
          nome: "RODRIGO FICTÍCIO TESTE",
          score: 840,
          renda: 31000,
        },
      }),
    );

    expect(html).toContain("Barramento de Eventos Internos (EDA)");
    expect(html).toContain("Diretório Interno RH / DP (Empresa Fictícia)");
    expect(html).toContain("Ultra Construtora ERP");
    expect(html).toContain("Kytto Enterprise EventBus");
    expect(html).toContain("Disparar Evento Interno Agora");
    expect(html).toContain("nossagente.pessoa.qualificacao_sincronizada");
  });
});
