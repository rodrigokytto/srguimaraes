import { describe, expect, it, vi } from "vitest";
import { criarClientePluggy } from "./open-finance-pluggy.ts";
import { criarClienteProtestosDirectd, lerProtestosDirectd } from "./protestos-directd.ts";

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json" } });

describe("Pluggy (Open Finance)", () => {
  it("autentica uma vez, lê contas, transações, investimentos e empréstimos e converte para centavos", async () => {
    const requisitar = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.endsWith("/auth")) return json({ apiKey: "k" });
      if (u.includes("/items/")) return json({ id: "item-1", status: "UPDATED", connector: { name: "Banco A" } });
      if (u.includes("/consents")) return json({ results: [{ revokedAt: null, expiresAt: "2027-12-01T00:00:00Z" }] });
      if (u.includes("/accounts"))
        return json({
          results: [
            { id: "c1", type: "BANK", balance: 1234.56 },
            { id: "c2", type: "CREDIT", balance: 800, creditData: { creditLimit: 5000 } },
          ],
        });
      if (u.includes("/transactions"))
        return json({
          totalPages: 1,
          results: [
            { date: "2026-11-05T00:00:00Z", amount: 6000, type: "CREDIT", category: "Salary" },
            { date: "2026-11-06T00:00:00Z", amount: -150.5, type: "DEBIT", category: "Groceries" },
          ],
        });
      if (u.includes("/investments")) return json({ results: [{ balance: 10000 }] });
      if (u.includes("/loans"))
        return json({
          results: [
            { contractOutstandingBalance: 20000, installmentAmount: 800, installments: { pastDueInstallments: 0 } },
          ],
        });
      return json({}, 404);
    }) as unknown as typeof fetch;
    const c = criarClientePluggy({ clientId: "id", clientSecret: "s" }, requisitar, () =>
      Date.parse("2026-11-16T12:00:00Z"),
    );
    const d = await c.dados(["item-1"], "2026-08-18");
    expect(d).toMatchObject({
      instituicoes: ["Banco A"],
      saldoContasCentavos: 123_456,
      investimentosCentavos: 1_000_000,
      consentimentoAtivo: true,
      cartoes: [{ faturaAbertaCentavos: 80_000, limiteCentavos: 500_000 }],
      emprestimos: [{ saldoDevedorCentavos: 2_000_000, parcelaMensalCentavos: 80_000, atrasado: false }],
    });
    expect(d.transacoes.map((t) => t.valorCentavos)).toEqual([600_000, -15_050]);
    const auths = (requisitar as unknown as ReturnType<typeof vi.fn>).mock.calls.filter((x) =>
      String(x[0]).endsWith("/auth"),
    );
    expect(auths).toHaveLength(1);
  });

  it("token de conexão usa o id interno da pessoa", async () => {
    const corpos: string[] = [];
    const requisitar = (async (url: string | URL | Request, init?: RequestInit) => {
      if (String(url).endsWith("/auth")) return json({ apiKey: "k" });
      corpos.push(String(init?.body));
      return json({ accessToken: "tok" });
    }) as unknown as typeof fetch;
    const c = criarClientePluggy({ clientId: "id", clientSecret: "s" }, requisitar);
    expect((await c.tokenConexao("00000000-0000-4000-8000-000000000002")).token).toBe("tok");
    expect(JSON.parse(corpos[0] ?? "{}")).toEqual({
      options: { clientUserId: "00000000-0000-4000-8000-000000000002", avoidDuplicates: true },
    });
  });

  it("lê o dono (clientUserId) de uma conexão para conferir o convite", async () => {
    const requisitar = (async (url: string | URL | Request) => {
      if (String(url).endsWith("/auth")) return json({ apiKey: "k" });
      if (String(url).endsWith("/items/item-1")) return json({ id: "item-1", clientUserId: "convite-9" });
      return new Response("", { status: 404 });
    }) as unknown as typeof fetch;
    const c = criarClientePluggy({ clientId: "id", clientSecret: "s" }, requisitar);
    expect(await c.donoDoItem("item-1")).toBe("convite-9");
    expect(await c.donoDoItem("item-2")).toBeNull();
  });
});

describe("Protestos (Direct Data)", () => {
  it("lê o envelope e soma UFs", () => {
    expect(
      lerProtestosDirectd({
        metaDados: {},
        retorno: {
          constamProtestos: true,
          numeroTotalProtestos: 2,
          valorTotalProtestos: "1.500,00",
          protestosPorUF: [{ uf: "SP" }, { uf: "MT" }],
        },
      }),
    ).toEqual({ constam: true, quantidade: 2, valorTotalCentavos: 150_000, ufs: ["MT", "SP"] });
    expect(lerProtestosDirectd({ retorno: { constamProtestos: false, numeroTotalProtestos: 0 } }).constam).toBe(false);
  });
  it("erro não expõe a URL com o documento", async () => {
    const c = criarClienteProtestosDirectd("t", (async () => json({}, 500)) as unknown as typeof fetch);
    await expect(c.consultar("00000001244")).rejects.toThrow(/^Consulta de protestos indisponível \(HTTP 500\)\.$/);
  });
});
