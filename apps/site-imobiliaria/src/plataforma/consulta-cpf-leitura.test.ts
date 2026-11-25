import { describe, expect, it } from "vitest";
import { lerConsulta, piorNivel } from "./consulta-cpf-leitura";

describe("leitura das fontes da Consulta CPF", () => {
  it("consulta que não rodou nunca vira sem apontamento", () => {
    expect(lerConsulta("protestos", "bloqueada_sem_consentimento", null).nivel).toBe("nao_consultada");
    expect(lerConsulta("protestos", "bloqueada_fonte_desconectada", null).nivel).toBe("nao_consultada");
    expect(lerConsulta("protestos", "erro", { motivo: "Saldo esgotado" }).frase).toContain("Saldo esgotado");
  });
  it("traduz o resumo em frase e nível", () => {
    expect(
      lerConsulta("sancoes_onu", "realizada", {
        correspondencias: 1,
        correspondenciaForte: true,
        referenciasOnu: "QDi.900",
      }),
    ).toMatchObject({ nivel: "restricao" });
    expect(
      lerConsulta("protestos", "realizada", {
        constamProtestos: true,
        quantidadeProtestos: 1,
        valorProtestosCentavos: 184500,
        ufsProtesto: "MT",
      }).frase,
    ).toMatch(/1 protesto, R\$\s?1\.845,00 \(MT\)/);
    expect(
      lerConsulta("processos_judiciais", "realizada", {
        execucoesComoReu: 1,
        despejosComoReu: 0,
        valorPassivoAtivoCentavos: 920000,
      }).nivel,
    ).toBe("atencao");
    expect(
      lerConsulta("certidao_trabalhista", "realizada", { debitoTrabalhista: false, certidaoValidaAte: "2027-05-24" })
        .frase,
    ).toContain("24/05/2027");
    expect(lerConsulta("obito", "realizada", { obitoConsta: false }).nivel).toBe("ok");
  });
  it("o pior nível manda no resumo", () => {
    expect(
      piorNivel([
        { nivel: "ok", frase: "" },
        { nivel: "atencao", frase: "" },
      ]),
    ).toBe("atencao");
    expect(
      piorNivel([
        { nivel: "ok", frase: "" },
        { nivel: "nao_consultada", frase: "" },
      ]),
    ).toBe("nao_consultada");
  });
});

describe("leitura da OFAC", () => {
  it("homônimo é atenção; correspondência forte é restrição", () => {
    expect(
      lerConsulta("sancoes_ofac", "realizada", {
        correspondencias: 1,
        correspondenciaForte: false,
        referenciasOfac: "OFAC-1",
      }).nivel,
    ).toBe("atencao");
    expect(
      lerConsulta("sancoes_ofac", "realizada", {
        correspondencias: 1,
        correspondenciaForte: true,
        referenciasOfac: "OFAC-1",
      }).nivel,
    ).toBe("restricao");
    expect(lerConsulta("sancoes_ofac", "realizada", { correspondencias: 0 }).nivel).toBe("ok");
  });
});

describe("leitura do SCR e do Open Finance", () => {
  it("SCR com vencido é atenção; limpo e conferido é sem apontamento", () => {
    const base = { dataBase: "2026-10", endividamentoCentavos: 100, instituicoes: 1, autenticidadeConferida: true };
    expect(lerConsulta("scr", "realizada", { ...base, vencidoCentavos: 5000 }).nivel).toBe("atencao");
    expect(lerConsulta("scr", "realizada", base).nivel).toBe("ok");
    expect(lerConsulta("scr", "realizada", { ...base, autenticidadeConferida: false }).nivel).toBe("atencao");
  });
  it("Open Finance com empréstimo em atraso é atenção", () => {
    expect(lerConsulta("open_finance", "realizada", { emprestimoEmAtraso: true }).nivel).toBe("atencao");
    expect(lerConsulta("open_finance", "realizada", { rendaMediaCentavos: 500000 }).nivel).toBe("info");
  });
});

describe("leitura das listas públicas e do extrato", () => {
  it("lista com correspondência é atenção", () => {
    expect(lerConsulta("tcu_inabilitados", "realizada", { correspondencias: 1, referencias: "TC 1" }).nivel).toBe(
      "atencao",
    );
    expect(lerConsulta("lista_suja_mte", "realizada", { correspondencias: 0 }).nivel).toBe("ok");
  });
  it("extrato com juros de cheque especial recorrente é atenção", () => {
    const r = lerConsulta("extrato_bancario", "realizada", {
      rendaMediaCentavos: 450000,
      estabilidadeRenda: "estável",
      mesesComJurosChequeEspecial: 3,
      mesesAnalisados: 3,
    });
    expect(r.nivel).toBe("atencao");
    expect(r.frase).toContain("cheque especial em 3 meses");
  });
});
