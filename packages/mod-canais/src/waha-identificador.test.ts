import { afterEach, describe, expect, it, vi } from "vitest";
import { WahaCliente } from "./waha-cliente.ts";

const resposta = (corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status: 201, headers: { "content-type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("identificador confirmado do WAHA", () => {
  it.each([
    [{ id: { id: "id-curto-ficticio", _serialized: "id-serializado-ficticio" } }, "id-serializado-ficticio"],
    [{ id: { id: "id-curto-ficticio" } }, "id-curto-ficticio"],
    [{ key: { id: "id-chave-ficticio" } }, "id-chave-ficticio"],
    [{ _serialized: "  id-serializado-ficticio  " }, "id-serializado-ficticio"],
  ])("normaliza o recibo sem persistir objeto (%j)", async (corpo, identificador) => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn<typeof fetch>()
        .mockImplementation(async (url) => resposta(String(url).endsWith("/api/startTyping") ? {} : corpo)),
    );
    const cliente = new WahaCliente({ baseUrl: "https://waha.teste.example", sessaoPadrao: "casanova" });
    const envio = await cliente.enviarTexto("5565000000001", "Mensagem de teste");
    expect(envio.ok).toBe(true);
    expect(envio.wamid).toBe(identificador);
    expect(typeof envio.wamid).toBe("string");
  });

  it.each([{ id: {} }, { id: 42 }, { id: true }, { id: "  " }, { id: { _serialized: {} } }, {}])(
    "não confirma aceite sem identificador válido (%j)",
    async (corpo) => {
      vi.stubGlobal(
        "fetch",
        vi.fn<typeof fetch>().mockImplementation(async () => resposta(corpo)),
      );
      const cliente = new WahaCliente({ baseUrl: "https://waha.teste.example", sessaoPadrao: "casanova" });
      const envio = await cliente.enviarTexto("5565000000001", "Mensagem de teste");
      expect(envio).toMatchObject({ ok: false, incerto: true });
      expect(envio.wamid).toBeUndefined();
    },
  );
});
