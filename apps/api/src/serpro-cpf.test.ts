import { describe, expect, it, vi } from "vitest";
import { configSerproDoAmbiente, criarClienteSerproCpf, nascimentoIso } from "./serpro-cpf.ts";

const resposta = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

describe("cliente SERPRO Consulta CPF", () => {
  it("converte a data da API e lê a configuração do ambiente", () => {
    expect(nascimentoIso("14111970")).toBe("1970-11-14");
    expect(nascimentoIso("1970-11-14")).toBe("1970-11-14");
    expect(nascimentoIso("99999999")).toBeNull();
    expect(configSerproDoAmbiente({})).toBeNull();
    expect(configSerproDoAmbiente({ SERPRO_CPF_MODO: "demonstracao" })).toMatchObject({ modo: "demonstracao" });
    expect(() => criarClienteSerproCpf({ modo: "producao" })).toThrow(/SERPRO_CPF_CHAVE/);
  });

  it("demonstração usa a base de testes com o token público e devolve o formato da mesa", async () => {
    const f = vi.fn(async () =>
      resposta(200, {
        ni: "40442820135",
        nome: "Rone Pereira",
        situacao: { codigo: "0", descricao: "Regular" },
        nascimento: "14111970",
      }),
    );
    const c = criarClienteSerproCpf({ modo: "demonstracao" }, f as never);
    expect(await c.consultar("40442820135", null)).toEqual({
      ni: "40442820135",
      nome: "Rone Pereira",
      situacao: { codigo: "0", descricao: "Regular" },
      nascimento: "1970-11-14",
      anoObito: null,
    });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("consulta-cpf-df-trial/v1/cpf/40442820135");
    expect((init.headers as Record<string, string>).Authorization).toMatch(/^Bearer /);
  });

  it("produção pede token, reaproveita, renova no 401 e monta a URL v3 com nascimento", async () => {
    let tokens = 0;
    const f = vi.fn(async (url: string) => {
      if (url.endsWith("/token")) return resposta(200, { access_token: `t${++tokens}`, expires_in: 3600 });
      if (tokens === 1 && f.mock.calls.filter((c) => !String(c[0]).endsWith("/token")).length === 1)
        return resposta(401, {});
      if (url.includes("00000000000")) return resposta(404, {});
      return resposta(200, { ni: "52998224725", nome: "MARIA", situacao: { codigo: "0", descricao: "Regular" } });
    });
    const c = criarClienteSerproCpf(
      {
        modo: "producao",
        chave: "k",
        segredo: "s",
        url: "https://exemplo.serpro/api/v3/cpf/{cpf}?nascimento={nascimento}",
      },
      f as never,
    );
    const r = await c.consultar("52998224725", "1980-05-10");
    expect(r?.nome).toBe("MARIA");
    expect(tokens).toBe(2);
    expect(String(f.mock.calls.at(-1)?.[0])).toBe("https://exemplo.serpro/api/v3/cpf/52998224725?nascimento=19800510");
    expect(await c.consultar("00000000000", "1980-05-10")).toBeNull();
    expect(tokens).toBe(2);
    await expect(c.consultar("52998224725", null)).rejects.toThrow(/data de nascimento/);
  });

  it.skipIf(!process.env.SERPRO_TESTE_REAL)("consulta de verdade a base de demonstração do SERPRO", async () => {
    const c = criarClienteSerproCpf({ modo: "demonstracao" });
    expect((await c.consultar("40442820135", null))?.situacao.descricao).toBe("Regular");
  });
});
