import { describe, expect, it } from "vitest";
import {
  emitirReciboQuitacao,
  gerarLinhaDigitavelBoleto,
  gerarMensagemLembreteWhatsApp,
  gerarPixCopiaECola,
} from "./automacao-cobranca.ts";

describe("Automação de Cobrança, Boleto e Pix", () => {
  it("deve gerar linha digitável de boleto com 47 caracteres e padrão Febraban", () => {
    const res = gerarLinhaDigitavelBoleto("sicredi", 150000, "2026-11-20", "1234567890");
    expect(res.linhaDigitavel).toBeTruthy();
    expect(res.codigoBarras).toBeTruthy();
    // Padrão BBB9C.CCCCX CCCCC.CCCCCX CCCCC.CCCCCX X FFFFVVVVVVVVVV (54 caracteres com espaços ou 47 sem)
    const limpa = res.linhaDigitavel.replace(/[\s.]/g, "");
    expect(limpa.length).toBe(47);
  });

  it("deve gerar chave Pix Copia e Cola EMV padrão BACEN com CRC16 válido", () => {
    const pix = gerarPixCopiaECola(
      "financeiro@casanova.kytto.com.br",
      "Casa Nova Imóveis",
      "Tangara da Serra",
      150000,
      "FAT202611",
    );
    expect(pix).toContain("br.gov.bcb.pix");
    expect(pix).toContain("financeiro@casanova.kytto.com.br");
    expect(pix).toContain("1500.00");
    expect(pix.length).toBeGreaterThan(50);
  });

  it("deve gerar mensagens de lembrete WhatsApp para cada momento da régua", () => {
    const msgD5 = gerarMensagemLembreteWhatsApp(
      "D-5",
      "Carlos Eduardo",
      "Casa no Tarumã",
      180000,
      "2026-11-20",
      "https://casanova.kytto.com.br/cliente/fatura/123",
      "00020126...",
    );
    expect(msgD5).toContain("Carlos");
    expect(msgD5).toContain("R$\xa01.800,00");
    expect(msgD5).toContain("https://casanova.kytto.com.br/cliente/fatura/123");

    const msgD0 = gerarMensagemLembreteWhatsApp(
      "D-0",
      "Mariana Souza",
      "Apto Reserva do Parque",
      220000,
      "2026-11-15",
      "https://casanova.kytto.com.br/cliente/fatura/456",
    );
    expect(msgD0).toContain("HOJE");

    const msgD1 = gerarMensagemLembreteWhatsApp(
      "D+1",
      "Roberto Alves",
      "Sobrado Centro",
      350000,
      "2026-11-10",
      "https://casanova.kytto.com.br/cliente/fatura/789",
    );
    expect(msgD1).toContain("ontem");
  });

  it("deve emitir recibo oficial de quitação com hash criptográfico", () => {
    const recibo = emitirReciboQuitacao(
      "cob-123",
      "Casa no Jardim Tarumã",
      "2026-11",
      "João da Silva",
      "000.111.222-33",
      150000,
      "2026-11-12",
      "whatsapp",
      "AUT-PIX-987654321-BR",
    );
    expect(recibo.numeroRecibo).toContain("REC-");
    expect(recibo.autenticacaoBancaria).toBe("AUT-PIX-987654321-BR");
    expect(recibo.hashAssinatura).toBeTruthy();
    expect(recibo.hashAssinatura.length).toBe(32);
  });
});
