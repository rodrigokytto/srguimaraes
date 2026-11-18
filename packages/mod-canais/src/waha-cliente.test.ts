import { afterEach, describe, expect, it, vi } from "vitest";
import { WahaCliente } from "./waha-cliente.ts";

const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

afterEach(() => vi.unstubAllGlobals());

describe("WahaCliente envio de texto", () => {
  it("envia o chatId normalizado e só confirma com o identificador real do provider", async () => {
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async (entrada) => {
      const url = String(entrada);
      if (url.endsWith("/api/startTyping")) return resposta({}, 200);
      return resposta({ id: "true-wamid-provider-001" }, 201);
    });
    vi.stubGlobal("fetch", requisitar);
    const cliente = new WahaCliente({
      baseUrl: "https://waha.teste.example",
      apiKey: "chave-ficticia",
      sessaoPadrao: "casanova",
    });

    const resultado = await cliente.enviarTexto("+55 (65) 00000-0001", "  mensagem de teste  ");

    expect(resultado).toEqual({ ok: true, wamid: "true-wamid-provider-001", chatId: "5565000000001@c.us" });
    expect(requisitar).toHaveBeenCalledTimes(2);
    const chamadaEnvio = requisitar.mock.calls.find(([url]) => String(url).endsWith("/api/sendText"));
    expect(chamadaEnvio).toBeDefined();
    if (!chamadaEnvio?.[1]) throw new Error("A chamada de envio não recebeu opções.");
    expect((chamadaEnvio[1].headers as Record<string, string>)["X-Api-Key"]).toBe("chave-ficticia");
    expect(JSON.parse(String(chamadaEnvio[1].body))).toEqual({
      session: "casanova",
      chatId: "5565000000001@c.us",
      text: "mensagem de teste",
    });
  });

  it("normaliza o identificador serializado quando o WAHA devolve id como objeto", async () => {
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async (entrada) => {
      if (String(entrada).endsWith("/api/startTyping")) return resposta({}, 200);
      return resposta({ id: { _serialized: "true-wamid-provider-object-001" } }, 201);
    });
    vi.stubGlobal("fetch", requisitar);
    const cliente = new WahaCliente({ baseUrl: "https://waha.teste.example", sessaoPadrao: "casanova" });

    const resultado = await cliente.enviarTexto("5565000000001", "mensagem");

    expect(resultado).toMatchObject({ ok: true, wamid: "true-wamid-provider-object-001" });
    expect(typeof resultado.wamid).toBe("string");
  });

  it("não fabrica wamid quando o WAHA responde 2xx sem id e marca o resultado como incerto", async () => {
    const requisitar = vi.fn<typeof fetch>().mockResolvedValue(resposta({}, 200));
    vi.stubGlobal("fetch", requisitar);
    const cliente = new WahaCliente({ baseUrl: "https://waha.teste.example", sessaoPadrao: "casanova" });

    const resultado = await cliente.enviarTexto("5565000000001", "mensagem");

    expect(resultado).toMatchObject({
      ok: false,
      chatId: "5565000000001@c.us",
      incerto: true,
    });
    expect(resultado.wamid).toBeUndefined();
    expect(resultado.erro).toMatch(/não devolveu o identificador/i);
  });

  it("transforma timeout do fetch em resultado incerto para impedir reenvio cego", async () => {
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async (entrada) => {
      if (String(entrada).endsWith("/api/startTyping")) return resposta({}, 200);
      throw new Error("timeout do WAHA de teste");
    });
    vi.stubGlobal("fetch", requisitar);
    const cliente = new WahaCliente({ baseUrl: "https://waha.teste.example", sessaoPadrao: "casanova" });

    const resultado = await cliente.enviarTexto("5565000000001", "mensagem");

    expect(resultado).toMatchObject({
      ok: false,
      chatId: "5565000000001@c.us",
      incerto: true,
      erro: "timeout do WAHA de teste",
    });
  });

  it("preserva erro confirmado do provider sem marcar incerteza", async () => {
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async (entrada) => {
      if (String(entrada).endsWith("/api/startTyping")) return resposta({}, 200);
      return resposta({ error: "número rejeitado no teste" }, 422);
    });
    vi.stubGlobal("fetch", requisitar);
    const cliente = new WahaCliente({ baseUrl: "https://waha.teste.example", sessaoPadrao: "casanova" });

    const resultado = await cliente.enviarTexto("5565000000001", "mensagem");

    expect(resultado).toEqual({
      ok: false,
      chatId: "5565000000001@c.us",
      erro: "número rejeitado no teste",
    });
    expect(resultado.incerto).toBeUndefined();
  });
});
