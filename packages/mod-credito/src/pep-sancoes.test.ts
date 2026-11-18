import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { type ClientePortalTransparencia, FontePepSancoes, resumirPepSancoes } from "./pep-sancoes.ts";

const T = "00000000-0000-4000-8000-000000000001";
const P = "00000000-0000-4000-8000-000000000002";
// CPF de teste com dígitos válidos (não pertence a pessoa real usada aqui).
const CPF = "000.000.012-44";
const agora = new Date("2026-11-14T12:00:00Z");

describe("PEP e sanções", () => {
  it("resumo separa PEP e sanções vigentes das históricas", () => {
    const r = resumirPepSancoes(
      [
        {
          funcao: "Secretário municipal",
          orgao: "Prefeitura fictícia",
          inicioExercicio: "2020-01-01",
          fimExercicio: "2023-12-31",
          fimCarencia: "2028-12-31",
        },
      ],
      [
        { cadastro: "CEIS", tipo: "Impedimento", orgao: "Órgão fictício", inicio: "2025-01-01", fim: "2027-01-01" },
        { cadastro: "CNEP", tipo: "Multa", orgao: "Órgão fictício", inicio: "2018-01-01", fim: "2019-01-01" },
      ],
      agora,
    );
    expect(r).toMatchObject({ pep: true, pepFuncao: "Secretário municipal", sancoesVigentes: 1, sancoesHistoricas: 1 });
    expect(r.sancoesCadastros).toBe("CEIS: Impedimento");
    expect(
      resumirPepSancoes(
        [{ funcao: "x", orgao: "y", inicioExercicio: null, fimExercicio: "2015-01-01", fimCarencia: "2020-01-01" }],
        [],
        agora,
      ).pep,
    ).toBe(false);
  });

  it("confere o CPF, guarda 7 dias em cache e não leva o CPF no resumo", async () => {
    const cliente: ClientePortalTransparencia = { pep: vi.fn(async () => []), sancoes: vi.fn(async () => []) };
    let dia = agora;
    const fonte = new FontePepSancoes({
      repositorio: new RegistrosMemoria(),
      cliente,
      agora: () => dia,
      dados: async () => ({ tipo: "PF", nome: "Pessoa de teste", documento: CPF, nascimento: null }),
    });
    const a = await fonte.consultar(T, P);
    expect(a.resumo).toMatchObject({ pep: false, sancoesVigentes: 0, doCache: false });
    expect(JSON.stringify(a)).not.toContain("00000001244");
    expect((await fonte.consultar(T, P)).resumo.doCache).toBe(true);
    dia = new Date(agora.getTime() + 8 * 864e5);
    expect((await fonte.consultar(T, P)).resumo.doCache).toBe(false);
    expect(cliente.pep).toHaveBeenCalledTimes(2);
  });

  it("recusa CPF inválido sem chamar a API", async () => {
    const cliente: ClientePortalTransparencia = { pep: vi.fn(async () => []), sancoes: vi.fn(async () => []) };
    const fonte = new FontePepSancoes({
      repositorio: new RegistrosMemoria(),
      cliente,
      dados: async () => ({ tipo: "PF", nome: "Pessoa de teste", documento: "111.111.111-11", nascimento: null }),
    });
    await expect(fonte.consultar(T, P)).rejects.toThrow("dígitos inválidos");
    expect(cliente.pep).not.toHaveBeenCalled();
  });
});
