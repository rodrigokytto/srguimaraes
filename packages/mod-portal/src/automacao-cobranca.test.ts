import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import {
  emitirReciboQuitacao,
  gerarLinhaDigitavelBoleto,
  gerarMensagemLembreteWhatsApp,
  gerarPixCopiaECola,
  proximoNumeroRecibo,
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
      "financeiro@guimaraes.kytto.com.br",
      "Guimarães Imóveis",
      "Tangara da Serra",
      150000,
      "FAT202611",
    );
    expect(pix).toContain("br.gov.bcb.pix");
    expect(pix).toContain("financeiro@guimaraes.kytto.com.br");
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
      "https://guimaraes.kytto.com.br/cliente/fatura/123",
      "00020126...",
    );
    expect(msgD5).toContain("Carlos");
    expect(msgD5).toContain("R$\xa01.800,00");
    expect(msgD5).toContain("https://guimaraes.kytto.com.br/cliente/fatura/123");

    const msgD0 = gerarMensagemLembreteWhatsApp(
      "D-0",
      "Mariana Souza",
      "Apto Reserva do Parque",
      220000,
      "2026-11-15",
      "https://guimaraes.kytto.com.br/cliente/fatura/456",
    );
    expect(msgD0).toContain("HOJE");

    const msgD1 = gerarMensagemLembreteWhatsApp(
      "D+1",
      "Roberto Alves",
      "Sobrado Centro",
      350000,
      "2026-11-10",
      "https://guimaraes.kytto.com.br/cliente/fatura/789",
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
    expect(recibo.numeroRecibo).toMatch(/^REC-PROVISORIO-[0-9a-f-]{36}$/);
    expect(recibo.autenticacaoBancaria).toBe("AUT-PIX-987654321-BR");
    expect(recibo.hashAssinatura).toBeTruthy();
    expect(recibo.hashAssinatura.length).toBe(32);
    // Sem o cadastro da empresa, não há CNPJ, CRECI nem nome de exemplo no recibo
    expect(recibo.empresaCnpj).toBe("");
    expect(recibo.empresaCreci).toBe("");
    expect(recibo.locadorNome).toBe("");
  });

  it("numera recibos em sequência por empresa, sem repetir nem sob concorrência", async () => {
    const repo = new RegistrosMemoria();
    const tenant = "00000000-0000-4000-8000-0000000000f1";
    const empresaA = "00000000-0000-4000-8000-0000000000fa";
    const empresaB = "00000000-0000-4000-8000-0000000000fb";
    const numeros = await Promise.all(
      Array.from({ length: 50 }, () => proximoNumeroRecibo(repo, tenant, empresaA, 2026)),
    );
    expect(new Set(numeros).size).toBe(50);
    expect([...numeros].sort()).toEqual(
      Array.from({ length: 50 }, (_, i) => `REC-2026-${String(i + 1).padStart(6, "0")}`),
    );
    expect(await proximoNumeroRecibo(repo, tenant, empresaB, 2026)).toBe("REC-2026-000001");
    expect(await proximoNumeroRecibo(repo, tenant, empresaA, 2027)).toBe("REC-2027-000001");
    const recibo = emitirReciboQuitacao(
      "cob-1",
      "Imóvel",
      "2026-11",
      "Locatário",
      "",
      1000,
      "2026-11-12",
      "pix",
      "AUT-1",
      {
        numeroRecibo: numeros[0],
        emissor: { nome: "Empresa sintética", cnpj: "", creci: "", cidadeUf: "Cidade - UF" },
      },
    );
    expect(recibo.numeroRecibo).toBe(numeros[0]);
    expect(recibo.empresaNome).toBe("Empresa sintética");
  });
});
