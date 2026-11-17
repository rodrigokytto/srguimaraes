import { describe, expect, it } from "vitest";
import { CATALOGO_PADRAO_TANGARA, iaKyttoCasanova, wahaCliente } from "./index.ts";

describe("WAHA Servidor e Cliente Kytto", () => {
  it("deve instanciar o cliente WAHA com configurações padrão", () => {
    expect(wahaCliente).toBeDefined();
    const config = wahaCliente.obterConfig();
    expect(config.baseUrl).toContain("http");
    expect(config.sessaoPadrao).toBeDefined();
  });

  it("deve verificar assinatura HMAC-SHA512 corretamente", () => {
    const payload = JSON.stringify({ event: "message", data: { text: "Olá" } });
    const chave = "secret-test-key-123";
    const crypto = require("node:crypto");
    const hmacValido = crypto.createHmac("sha512", chave).update(payload).digest("hex");

    const resultadoValido = wahaCliente.verificarAssinaturaHmac(payload, hmacValido, chave);
    expect(resultadoValido).toBe(true);

    const resultadoInvalido = wahaCliente.verificarAssinaturaHmac(payload, "hmac-falso", chave);
    expect(resultadoInvalido).toBe(false);
  });
});

describe("IA da Kytto Casa Nova (iaKyttoCasanova)", () => {
  it("deve carregar catálogo padrão de Tangará da Serra com bairros nobres", () => {
    expect(CATALOGO_PADRAO_TANGARA.length).toBeGreaterThanOrEqual(4);
    const bairros = CATALOGO_PADRAO_TANGARA.map((im) => im.bairro.toLowerCase());
    expect(bairros.some((b) => b.includes("tarumã") || b.includes("taruma"))).toBe(true);
    expect(bairros.some((b) => b.includes("buritis"))).toBe(true);
  });

  it("deve buscar imóveis no catálogo real por bairro e tipo", () => {
    const buscaTaruma = iaKyttoCasanova.buscarCatalogoReal({ bairro: "Tarumã" });
    expect(buscaTaruma.length).toBeGreaterThan(0);
    expect(buscaTaruma[0]?.titulo).toContain("Tarumã");

    const buscaApartamento = iaKyttoCasanova.buscarCatalogoReal({ tipo: "apartamento" });
    expect(buscaApartamento.length).toBeGreaterThan(0);
    expect(buscaApartamento[0]?.tipo).toBe("apartamento");
  });

  it("deve identificar mensagens da equipe e ativar staff takeover", () => {
    const ehEquipe = iaKyttoCasanova.verificarSeMensagemEhDaEquipe(
      "+5565996604681",
      "Pode deixar que eu assumo o cliente aqui",
    );
    expect(ehEquipe).toBe(true);

    const ehCliente = iaKyttoCasanova.verificarSeMensagemEhDaEquipe("+5514997462929", "Qual o valor do imóvel?");
    expect(ehCliente).toBe(false);
  });

  it("deve processar mensagem de cliente e gerar resposta contextualizada com segurança", async () => {
    const resultado = await iaKyttoCasanova.processarMensagem({
      mensagem: "Olá! Gostaria de saber mais sobre casas no Tarumã em Tangará da Serra",
      telefoneCliente: "+5565999998888",
      nomeCliente: "Carlos Mendes",
    });

    expect(resultado).toBeDefined();
    expect(resultado.respostaTexto.length).toBeGreaterThan(10);
    expect(resultado.delayHumanoMs).toBeGreaterThanOrEqual(0);
    expect(resultado.modeloUtilizado).toBeDefined();
  }, 20000);

  it("deve respeitar pausa de equipe quando ativada", async () => {
    const telefone = "+5565991112222";
    iaKyttoCasanova.registrarAtendimentoHumano(telefone, 30); // 30 minutos

    const resultado = await iaKyttoCasanova.processarMensagem({
      mensagem: "Tem alguém aí?",
      telefoneCliente: telefone,
      nomeCliente: "Maria Silva",
    });

    expect(resultado.acaoDeterminada).toBe("pausa_equipe_celular");
    expect(resultado.respostaTexto).toBe("");
  });
});
