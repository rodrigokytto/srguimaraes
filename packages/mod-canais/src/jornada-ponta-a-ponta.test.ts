import { describe, expect, it } from "vitest";
import { iaKyttoGuimaraes } from "./ia-kytto-guimaraes.ts";

describe("Jornada Ponta a Ponta no WhatsApp: BANT, Simulação Caixa MCMV e Visita no Jardim Tarumã", () => {
  it("deve conduzir a jornada completa com qualificação BANT de 0 a 100 pontos, simulação Caixa e agendamento", async () => {
    const telefone = "+5565992228899";
    const nome = "Lucas Dias da Silva";

    // =========================================================================
    // TURNO 1: Apresentação da Demanda e Orçamento (Jardim Tarumã 3 Quartos)
    // =========================================================================
    console.log("\n=======================================================");
    console.log("TURNO 1: Lead demonstra interesse em imóvel no Jardim Tarumã");
    console.log("=======================================================");
    const r1 = await iaKyttoGuimaraes.processarMensagem({
      telefoneCliente: telefone,
      nomeCliente: nome,
      mensagem:
        "Olá! Gostaria de comprar uma casa térrea no Jardim Tarumã com 3 quartos para minha família, meu orçamento é cerca de 450 mil reais ou renda de 10 mil.",
    });

    console.log(`[Guimaraes]: ${r1.respostaTexto}`);
    console.log(`[Ação]: ${r1.acaoDeterminada}`);
    console.log(`[BANT Score]: ${r1.qualificacaoBant?.scoreSdr} pts (Budget: ${r1.qualificacaoBant?.budget})`);

    expect(r1.respostaTexto).toBeDefined();
    expect(r1.qualificacaoBant).toBeDefined();
    // Budget e Need identificados
    expect(r1.qualificacaoBant?.scoreSdr).toBeGreaterThanOrEqual(50);
    expect(r1.qualificacaoBant?.budget).toContain("Faixa de Renda");
    expect(r1.qualificacaoBant?.need).toContain("Tangará");

    // =========================================================================
    // TURNO 2: Envio de CPF para Simulação Caixa e Análise de Crédito
    // =========================================================================
    console.log("\n=======================================================");
    console.log("TURNO 2: Lead informa CPF para simulação habitacional Caixa");
    console.log("=======================================================");
    const r2 = await iaKyttoGuimaraes.processarMensagem({
      telefoneCliente: telefone,
      nomeCliente: nome,
      mensagem: "meu cpf é 000.000.002-72, sou Lucas, pode fazer a simulação do financiamento Caixa?",
    });

    console.log(`[Guimaraes]: ${r2.respostaTexto}`);
    console.log(`[Ação]: ${r2.acaoDeterminada}`);
    console.log(`[BANT Score]: ${r2.qualificacaoBant?.scoreSdr} pts (Authority: ${r2.qualificacaoBant?.authority})`);

    expect(r2.dadosCadastrais?.cpfFormatado).toBe("000.000.002-72");
    // Agora tem Budget + Need + Authority = 75 pontos (Qualificado!)
    expect(r2.qualificacaoBant?.scoreSdr).toBeGreaterThanOrEqual(75);
    expect(r2.qualificacaoBant?.qualificado).toBe(true);
    expect(r2.respostaTexto).toContain("Recebi seu CPF");
    expect(r2.respostaTexto).toContain("Lucas");
    expect(r2.respostaTexto).not.toMatch(/PRÉ-APROVADO|Score \d/i);

    // =========================================================================
    // TURNO 3: Aceite e Agendamento de Visita Presencial no Imóvel
    // =========================================================================
    console.log("\n=======================================================");
    console.log("TURNO 3: Lead solicita agendamento de visita no Jardim Tarumã");
    console.log("=======================================================");
    const r3 = await iaKyttoGuimaraes.processarMensagem({
      telefoneCliente: telefone,
      nomeCliente: nome,
      mensagem: "perfeito, gostei muito da simulação! podemos agendar a visita presencial para amanhã às 10h?",
    });

    console.log(`[Guimaraes]: ${r3.respostaTexto}`);
    console.log(`[Ação]: ${r3.acaoDeterminada}`);
    console.log(`[BANT Score]: ${r3.qualificacaoBant?.scoreSdr} pts (Timeline: ${r3.qualificacaoBant?.timeline})`);

    // Validações do Turno 3
    expect(r3.acaoDeterminada).toContain("visita");
    expect(r3.respostaTexto).toContain("Visita confirmadíssima");
    expect(r3.respostaTexto).toContain("Jardim Tarumã");
    expect(r3.respostaTexto).toContain("Rodrigo Gonçalves");
    expect(r3.respostaTexto).toContain("CRECI J 6949");
    // BANT Total = 100 pontos
    expect(r3.qualificacaoBant?.scoreSdr).toBe(100);
    expect(r3.qualificacaoBant?.timeline).toContain("Imediato");
    console.log(
      "=======================================================\nJornada ponta a ponta 100% validada e homologada!\n=======================================================",
    );
  });
});
