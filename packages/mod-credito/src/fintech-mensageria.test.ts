import { describe, expect, it } from "vitest";
import { AdaptadorMensageriaBancaria, bancosMensageriaConectados } from "./bancos.ts";
import {
  calcularSimulacaoMultiBancos,
  gerarDossieProbatorioFinSignature,
  gerarNotificacaoMensageriaCliente,
  TABELA_BANCOS_FINANCIAMENTO,
} from "./fintech-mensageria.ts";

describe("FinTech Mensageria Bancária & Hub Multi-Bancos", () => {
  it("contém os 6 principais bancos brasileiros + Finaya Hub cadastrados e consistentes", () => {
    const bancos = Object.keys(TABELA_BANCOS_FINANCIAMENTO);
    expect(bancos).toContain("caixa");
    expect(bancos).toContain("itau");
    expect(bancos).toContain("bradesco");
    expect(bancos).toContain("santander");
    expect(bancos).toContain("bb");
    expect(bancos).toContain("inter");
    expect(bancos).toContain("finaya");

    for (const b of Object.values(TABELA_BANCOS_FINANCIAMENTO)) {
      expect(b.taxaReferenciaAnual).toBeGreaterThan(0);
      expect(b.taxaMinimaAnual).toBeLessThanOrEqual(b.taxaReferenciaAnual);
      expect(b.quotaMaximaSac).toBeGreaterThanOrEqual(0.7);
      expect(b.prazoMaximoMeses).toBeGreaterThanOrEqual(360);
      expect(b.canalOficial).toBeTruthy();
    }
  });

  it("calcula a simulação multi-bancos comparativa para imóvel de R$ 500.000 com entrada de R$ 100.000", () => {
    const resultado = calcularSimulacaoMultiBancos({
      valorImovel: 500_000,
      entrada: 100_000,
      prazoMeses: 360,
      sistema: "sac",
      rendaFamiliarBruta: 15_000,
      usoFgts: 20_000,
    });

    expect(resultado.valorImovel).toBe(500_000);
    expect(resultado.entradaEfetiva).toBe(120_000);
    expect(resultado.valorFinanciadoBase).toBe(380_000);
    expect(resultado.bancos.length).toBeGreaterThanOrEqual(7);

    // Caixa deve ter a menor taxa nominal ou Finaya leilão
    expect(["caixa", "finaya", "guimaraes_corban"]).toContain(resultado.melhorOpcaoTaxa);

    for (const item of resultado.bancos) {
      expect(item.primeiraParcela).toBeGreaterThan(item.ultimaParcela); // SAC parcela cai
      expect(item.rendaMinimaExigida).toBeCloseTo(item.primeiraParcela / 0.3, 0);
      expect(item.comprometimentoRendaPercent).toBeLessThan(35);
      expect(["aprovado_estimado", "margem_atencao"]).toContain(item.statusAprovacao);
      expect(item.whatsappLink).toContain("https://wa.me/");
    }
  });

  it("gera dossiê probatório de formalização (FinSignature) com hash SHA-256 e termos regulatórios", () => {
    const dossie = gerarDossieProbatorioFinSignature({
      dossieId: "11111111-2222-3333-4444-555555555555",
      nome: "Comprador Homologado",
      cpf: "123.456.789-00",
      rendaCentavos: 1_200_000,
      valorImovelCentavos: 45_000_000,
      financiadoCentavos: 36_000_000,
      bancoDestino: "Caixa Econômica Federal",
      sistema: "SAC",
    });

    expect(dossie.id).toContain("FINSIG-");
    expect(dossie.hashSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(dossie.autorizacaoScrBacen).toBe(true);
    expect(dossie.consentimentoLgpd).toBe(true);
    expect(dossie.termoScr).toContain("SCR");
    expect(dossie.termoLgpd).toContain("LGPD");
    expect(dossie.trilhaAuditoria.length).toBeGreaterThanOrEqual(2);
  });

  it("transmite proposta pelo adaptador de mensageria com protocolo canônico e atualiza esteira", async () => {
    const adaptador = new AdaptadorMensageriaBancaria(
      "caixa",
      "Caixa Econômica Federal",
      "Correspondente Caixa Aqui Digital / SIOPI",
    );

    expect(adaptador.situacao().conectado).toBe(true);

    const respostaEnvio = await adaptador.enviar({
      tenantId: "t-1",
      dossieId: "d-1",
      operacao: "financiamento_imobiliario",
      valores: {
        valorBemCentavos: 50_000_000,
        entradaCentavos: 10_000_000,
        compromissosMensaisCentavos: 0,
        aluguelCentavos: 0,
        prazoMeses: 360,
        taxaAnualPercent: 9.99,
        sistema: "SAC",
      },
      rendaCompostaCentavos: 1_500_000,
    });

    expect(respostaEnvio.estado).toBe("enviado");
    expect(respostaEnvio.protocolo).toMatch(/^CEF-TGA-\d{4}-[A-Z0-9]+$/);

    const consulta1 = await adaptador.consultar(respostaEnvio.protocolo);
    expect(consulta1.estado).toBe("em_analise_banco");

    const consulta2 = await adaptador.consultar(respostaEnvio.protocolo);
    expect(consulta2.estado).toBe("aprovado_banco");
  });

  it("retorna catálogo de bancos mensageria totalmente conectados", () => {
    const conectados = bancosMensageriaConectados();
    expect(conectados.length).toBeGreaterThanOrEqual(7);
    const ativos = conectados.filter((b) => b.situacao().conectado);
    expect(ativos.length).toBe(conectados.length);
  });

  it("gera notificação para WhatsApp com mensagem amigável e status oficial", () => {
    const notif = gerarNotificacaoMensageriaCliente({
      nomeCliente: "Carlos Silva",
      codigoImovel: "CA2663",
      nomeBanco: "Caixa Econômica Federal",
      protocolo: "CEF-TGA-2026-9A8B7C",
      estadoBanco: "aprovado_banco",
      valorFinanciadoFormatado: "R$ 440.000,00",
      marcaImobiliaria: "Guimarães Imóveis",
    });

    expect(notif.titulo).toBe("Crédito Imobiliário Pré-Aprovado!");
    expect(notif.mensagemWhatsApp).toContain("Carlos Silva");
    expect(notif.mensagemWhatsApp).toContain("PRÉ-APROVADO");
    expect(notif.mensagemWhatsApp).toContain("CEF-TGA-2026-9A8B7C");
  });
});
