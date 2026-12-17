import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  calcularDigitoChaveNfe44,
  calcularDigitosCnpj,
  FUSO_HORARIO_CUIABA,
  formatarDataCuiaba,
  formatarDataHoraCuiaba,
  formatarMoeda,
  formatarMoedaCentavos,
  formatarPercentual,
  formatarQuantidadeBalanca,
  mascararCep,
  mascararCnpj,
  mascararCpf,
  mascararPlacaMercosul,
  mascararTelefone,
  validarCep,
  validarChaveNfe44,
  validarChavePix,
  validarCnpj,
  validarCnpjAlfanumerico,
  validarCpf,
  validarPlacaMercosul,
  validarTelefone,
} from "./formatadores.js";

describe("Módulo Central de Formatação, Máscaras e Validadores (America/Cuiaba)", () => {
  it("formata moeda, centavos, percentual, balança e datas no fuso America/Cuiaba", () => {
    expect(FUSO_HORARIO_CUIABA).toBe("America/Cuiaba");
    expect(formatarMoeda(1234.56).replace(/\s/g, " ")).toBe("R$ 1.234,56");
    expect(formatarMoedaCentavos(4890000).replace(/\s/g, " ")).toBe("R$ 48.900,00");
    expect(formatarPercentual(15.8)).toBe("15,8%");
    expect(formatarQuantidadeBalanca(12.5, "t")).toBe("12,500 t");

    // 2026-11-11T02:30:00Z = 2026-11-10 22:30:00 em America/Cuiaba (UTC-4)
    expect(formatarDataCuiaba("2026-11-11T02:30:00Z")).toBe("10/11/2026");
    expect(formatarDataHoraCuiaba("2026-11-11T02:30:00Z")).toContain("22:30");
  });

  it("valida e mascara CPF, CNPJ numérico e CNPJ alfanumérico 2026 (Módulo 11 RFB)", () => {
    expect(validarCpf("00000001244")).toBe(true);
    expect(validarCpf("111.111.111-11")).toBe(false);
    expect(mascararCpf("00000001244")).toBe("000.000.012-44");

    expect(validarCnpj("50.073.355/0001-89")).toBe(true);
    expect(validarCnpj("50.073.355/0002-60")).toBe(true);
    expect(validarCnpj("00.000.000/0000-00")).toBe(false);

    // CNPJ Alfanumérico 2026 (IN RFB 2.229/2024)
    const dvAlfa = calcularDigitosCnpj("12ABC34501DE");
    const cnpjAlfa = `12ABC34501DE${dvAlfa}`;
    expect(validarCnpjAlfanumerico(cnpjAlfa)).toBe(true);
    expect(mascararCnpj(cnpjAlfa)).toBe(`12.ABC.345/01DE-${dvAlfa}`);
  });

  it("valida chave NF-e de 44 dígitos (Módulo 11 SEFAZ), chave PIX, CEP, telefone e placa Mercosul", () => {
    const base43 = "5126115007335500018955001000001234100001234";
    const dv = calcularDigitoChaveNfe44(base43);
    const chave44 = `${base43}${dv}`;
    expect(validarChaveNfe44(chave44).valida).toBe(true);
    expect(validarChaveNfe44(`${base43}${(dv + 1) % 10}`).valida).toBe(false);

    expect(validarChavePix("50.073.355/0001-89").valida).toBe(true);
    expect(validarChavePix("00000001244").valida).toBe(true);
    expect(validarChavePix("contato@nossaguimaraes.com.br").valida).toBe(true);

    expect(validarCep("78300-000")).toBe(true);
    expect(mascararCep("78300000")).toBe("78300-000");
    expect(validarTelefone("65999056008")).toBe(true);
    expect(mascararTelefone("65999056008")).toBe("(65) 99905-6008");
    expect(validarPlacaMercosul("ABC1D23")).toBe(true);
    expect(mascararPlacaMercosul("ABC1234")).toBe("ABC-1234");
  });

  it("disponibiliza os 7 componentes padronizados das Fases B e C no frontend da Plataforma", () => {
    const raizRepo = resolve(import.meta.dirname, "../../..");
    const componentes = [
      "apps/site-imobiliaria/src/componentes/EstadoVazio.tsx",
      "apps/site-imobiliaria/src/componentes/Skeleton.tsx",
      "apps/site-imobiliaria/src/componentes/ConfirmarAcao.tsx",
      "apps/site-imobiliaria/src/componentes/TrilhaDeMigalhas.tsx",
      "apps/site-imobiliaria/src/componentes/AtalhosTeclado.tsx",
      "apps/site-imobiliaria/src/componentes/ExportadorRelatorio.tsx",
      "apps/site-imobiliaria/src/componentes/ScoreRiscoFornecedor.tsx",
    ];
    for (const rel of componentes) {
      expect(existsSync(resolve(raizRepo, rel)), `Componente ausente: ${rel}`).toBe(true);
    }
  });
});
