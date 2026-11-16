import { describe, expect, it, vi } from "vitest";
import {
  configPortalTransparenciaDoAmbiente,
  criarClientePortalTransparencia,
  dataIso,
  texto,
} from "./portal-transparencia.ts";

const CPF = "52998224725";
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });

describe("cliente do Portal da Transparência", () => {
  it("converte datas e textos da API", () => {
    expect(dataIso("31/12/2024")).toBe("2024-12-31");
    expect(dataIso("2024-12-31T00:00:00")).toBe("2024-12-31");
    expect(dataIso("Sem informação")).toBeNull();
    expect(texto({ descricaoResumida: "Impedimento" })).toBe("Impedimento");
    expect(texto({ nome: "Órgão" })).toBe("Órgão");
  });

  it("envia a chave no cabeçalho e mapeia PEP e sanções", async () => {
    const requisitar = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(((init?.headers ?? {}) as Record<string, string>)["chave-api-dados"]).toBe("chave-teste");
      const u = String(url);
      if (u.includes("/peps"))
        return resposta([
          {
            cpf: "***.982.247-**",
            descricao_funcao: "Vereador",
            nome_orgao: "Câmara fictícia",
            dt_fim_exercicio: "31/12/2024",
            dt_fim_carencia: "31/12/2029",
          },
        ]);
      if (u.includes("/ceis"))
        return resposta([
          {
            sancionado: { codigoFormatado: "529.982.247-25" },
            tipoSancao: { descricaoResumida: "Impedimento" },
            orgaoSancionador: { nome: "Órgão fictício" },
            dataInicioSancao: "01/01/2025",
            dataFimSancao: "",
          },
        ]);
      return resposta([]);
    });
    const c = criarClientePortalTransparencia({ chave: "chave-teste" }, requisitar as typeof fetch);
    expect(await c.pep(CPF)).toEqual([
      {
        funcao: "Vereador",
        orgao: "Câmara fictícia",
        inicioExercicio: null,
        fimExercicio: "2024-12-31",
        fimCarencia: "2029-12-31",
      },
    ]);
    expect(await c.sancoes(CPF)).toEqual([
      { cadastro: "CEIS", tipo: "Impedimento", orgao: "Órgão fictício", inicio: "2025-01-01", fim: null },
    ]);
    expect(requisitar.mock.calls.some(([u]) => String(u).includes("/ceaf?cpfSancionado=52998224725"))).toBe(true);
  });

  it("descarta registro de outro CPF e explica chave recusada", async () => {
    const outro = criarClientePortalTransparencia({ chave: "k" }, (async () =>
      resposta([{ cpf: "111.444.777-35", descricao_funcao: "x" }])) as typeof fetch);
    expect(await outro.pep(CPF)).toEqual([]);
    const recusa = criarClientePortalTransparencia({ chave: "k" }, (async () => resposta({}, 401)) as typeof fetch);
    await expect(recusa.pep(CPF)).rejects.toThrow("recusou a chave");
  });

  it("só liga com a chave no ambiente", () => {
    expect(configPortalTransparenciaDoAmbiente({})).toBeNull();
    expect(configPortalTransparenciaDoAmbiente({ PORTAL_TRANSPARENCIA_CHAVE: " k " })).toEqual({ chave: "k" });
  });
});
