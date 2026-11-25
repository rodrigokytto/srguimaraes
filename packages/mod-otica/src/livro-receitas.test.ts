import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoLivroReceitas } from "./livro-receitas.ts";

describe("Livro de Registro de Receitas e Alertas de Vencimento - Onda 1 Ótica", () => {
  const tenantId = "a0000000-0000-0000-0000-000000000001";
  const empresaId = "b0000000-0000-0000-0000-000000000002";
  let repo: RegistrosMemoria;

  beforeEach(() => {
    repo = new RegistrosMemoria();
    ServicoLivroReceitas.configurar(repo);
  });

  it("deve lavrar registro no livro de receitas com numeração consecutiva e hash SHA-256", async () => {
    const reg1 = await ServicoLivroReceitas.registrarReceita(tenantId, empresaId, {
      dataEntrada: "2026-11-16",
      pacienteNome: "Carlos Alberto da Silva",
      pacienteTelefone: "(65) 90000-0001",
      prescritor: {
        nome: "Dr. João Oftalmologista",
        conselho: "CRM-MT 4890",
      },
      olhoDireito: {
        esferico: -1.75,
        cilindrico: -0.5,
        eixo: 90,
        adicao: null,
        dnp: 31,
        altura: null,
      },
      olhoEsquerdo: {
        esferico: -2.0,
        cilindrico: 0,
        eixo: 0,
        adicao: null,
        dnp: 31.5,
        altura: null,
      },
      tipoLente: "monofocal",
      materialLente: "resina_antirreflexo",
      responsavelTecnico: {
        nome: "Óptico Responsável Casa Nova",
        registro: "CRTO-MT 789",
      },
    });

    expect(reg1.numeroOrdem).toBe(1);
    expect(reg1.hashSha256.length).toBe(64);
    expect(reg1.dataValidadeReceita).toBe("2027-11-16");

    const reg2 = await ServicoLivroReceitas.registrarReceita(tenantId, empresaId, {
      dataEntrada: "2026-11-16",
      pacienteNome: "Ana Beatriz Rocha",
      prescritor: {
        nome: "Dra. Paula Oftalmologista",
        conselho: "CRM-MT 5512",
      },
      olhoDireito: {
        esferico: 1.5,
        cilindrico: -0.75,
        eixo: 180,
        adicao: 2.0,
        dnp: 30,
        altura: 18,
      },
      olhoEsquerdo: {
        esferico: 1.25,
        cilindrico: -0.5,
        eixo: 175,
        adicao: 2.0,
        dnp: 30,
        altura: 18,
      },
      tipoLente: "multifocal",
      responsavelTecnico: {
        nome: "Óptico Responsável Casa Nova",
        registro: "CRTO-MT 789",
      },
    });

    expect(reg2.numeroOrdem).toBe(2);
    expect(reg2.hashSha256).not.toBe(reg1.hashSha256);
  });

  it("deve emitir relatório de alerta categorizando receitas vencidas e próximas do vencimento", async () => {
    // 1. Receita vencida (emitida há mais de 1 ano, ou validade anterior)
    await ServicoLivroReceitas.registrarReceita(tenantId, empresaId, {
      dataEntrada: "2025-10-01",
      dataValidadeReceita: "2026-10-01",
      pacienteNome: "Cliente Receita Vencida",
      prescritor: { nome: "Dr. Oftalmo", conselho: "CRM 123" },
      olhoDireito: { esferico: -1, cilindrico: 0, eixo: 0, adicao: null, dnp: 30, altura: null },
      olhoEsquerdo: { esferico: -1, cilindrico: 0, eixo: 0, adicao: null, dnp: 30, altura: null },
      tipoLente: "monofocal",
      responsavelTecnico: { nome: "Optico", registro: "CRTO 1" },
    });

    // 2. Receita a vencer em 15 dias
    await ServicoLivroReceitas.registrarReceita(tenantId, empresaId, {
      dataEntrada: "2025-12-01",
      dataValidadeReceita: "2026-12-01",
      pacienteNome: "Cliente Vence em Dezembro",
      prescritor: { nome: "Dr. Oftalmo", conselho: "CRM 123" },
      olhoDireito: { esferico: 0, cilindrico: -0.5, eixo: 90, adicao: null, dnp: 30, altura: null },
      olhoEsquerdo: { esferico: 0, cilindrico: -0.5, eixo: 90, adicao: null, dnp: 30, altura: null },
      tipoLente: "monofocal",
      responsavelTecnico: { nome: "Optico", registro: "CRTO 1" },
    });

    // Referência: 2026-11-16
    const alertas = await ServicoLivroReceitas.relatorioAlertasVencimento(tenantId, empresaId, "2026-11-16");

    expect(alertas.length).toBe(2);
    const vencida = alertas.find((a) => a.pacienteNome === "Cliente Receita Vencida");
    expect(vencida?.status).toBe("vencida");
    expect(vencida?.diasParaVencer).toBeLessThan(0);

    const proxima = alertas.find((a) => a.pacienteNome === "Cliente Vence em Dezembro");
    expect(proxima?.status).toBe("vence_em_30_dias");
    expect(proxima?.diasParaVencer).toBe(15);
  });
});
