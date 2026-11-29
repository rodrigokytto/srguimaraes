import { afterEach, describe, expect, it, vi } from "vitest";
import { canalLembretesAluguel } from "./lembretes-aluguel.ts";

const VARIAVEIS = [
  "WAHA_URL",
  "WAHA_CHAVE",
  "WAHA_API_KEY",
  "WAHA_SESSAO",
  "PORTAL_WHATSAPP_META_TOKEN",
  "PORTAL_WHATSAPP_META_PHONE_ID",
  "PORTAL_WHATSAPP_META_GRAPH_VERSION",
];

function limparAmbiente() {
  for (const v of VARIAVEIS) vi.stubEnv(v, "");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("canal dos lembretes de aluguel", () => {
  it("sem WAHA nem Meta configurados não há canal nem chamada de rede", () => {
    limparAmbiente();
    const rede = vi.fn();
    vi.stubGlobal("fetch", rede);
    expect(canalLembretesAluguel()).toBeUndefined();
    expect(rede).not.toHaveBeenCalled();
  });

  it("devolve o id que o WAHA informou", async () => {
    limparAmbiente();
    vi.stubEnv("WAHA_URL", "https://waha.exemplo.invalid");
    vi.stubEnv("WAHA_CHAVE", "chave-de-teste");
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ id: { _serialized: "true_5565000000000@c.us_ABC" } }), { status: 200 }),
      ),
    );
    const enviar = canalLembretesAluguel();
    await expect(enviar?.("65000000000", 1, ["10/12", "R$ 1.000,00"])).resolves.toBe("true_5565000000000@c.us_ABC");
  });

  it("quando nenhum provedor confirma, falha em vez de inventar id", async () => {
    limparAmbiente();
    vi.stubEnv("WAHA_URL", "https://waha.exemplo.invalid");
    vi.stubEnv("WAHA_CHAVE", "chave-de-teste");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("erro", { status: 500 })),
    );
    const enviar = canalLembretesAluguel();
    await expect(enviar?.("65000000000", 0, ["10/12", "R$ 1.000,00", "pix"])).rejects.toThrow(/não enviado/);
  });
});
