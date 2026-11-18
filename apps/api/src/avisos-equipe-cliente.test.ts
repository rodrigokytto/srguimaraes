import { RegistrosMemoria } from "@plataforma/db";
import { entradaAvisos } from "@plataforma/mod-leiloes";
import { afterEach, describe, expect, it, vi } from "vitest";
import { criarServicoAvisos } from "./avisos-equipe.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const EMPRESA = "00000000-0000-4000-8000-000000000011";
const OUTRA_EMPRESA = "00000000-0000-4000-8000-000000000099";

afterEach(() => vi.unstubAllGlobals());

async function cenario() {
  const requisitar = vi.fn<typeof fetch>().mockImplementation(
    async (url) =>
      new Response(JSON.stringify(String(url).endsWith("/api/sendText") ? { id: "recibo-cliente-ficticio" } : {}), {
        status: 201,
        headers: { "content-type": "application/json" },
      }),
  );
  vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new Error("Nenhuma rede externa em teste")));
  const servico = criarServicoAvisos({
    repositorio: new RegistrosMemoria(),
    segredo: "segredo-ficticio-de-teste-com-tamanho",
    env: {},
    requisitar,
  });
  await servico.servico.salvar(
    TENANT,
    EMPRESA,
    entradaAvisos.parse({
      emails: [],
      whatsapp: [],
      smtp: null,
      waha: { url: "https://waha.exemplo.com.br", sessao: "casanova", chave: "chave-ficticia-cifrada" },
    }),
    "gestor-ficticio",
  );
  return { ...servico, requisitar };
}

describe("WhatsApp ao cliente pela configuração cifrada da empresa", () => {
  it("envio manual não liga avisos diários nem depende deles; usa o transporte seguro injetado", async () => {
    const s = await cenario();
    expect((await s.servico.consultar(TENANT, EMPRESA)).ligado).toBe(false);
    const envio = await s.enviarWhatsAppCliente(TENANT, EMPRESA, "5565000000001", "Mensagem fictícia");
    expect(envio).toEqual({ ok: true, wamid: "recibo-cliente-ficticio" });
    const chamada = s.requisitar.mock.calls.find(([url]) => String(url).endsWith("/api/sendText"));
    expect(chamada?.[0]).toBe("https://waha.exemplo.com.br/api/sendText");
    const headers = chamada?.[1]?.headers as Record<string, string> | undefined;
    expect(headers?.["X-Api-Key"]).toBe("chave-ficticia-cifrada");
    expect(JSON.parse(String(chamada?.[1]?.body)).session).toBe("casanova");
    expect((await s.servico.consultar(TENANT, EMPRESA)).ligado).toBe(false);
    expect(await s.notificador.canais({ tenant: TENANT, empresa: EMPRESA })).toEqual([]);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("não reaproveita o cofre ou o canal de outra empresa ou tenant", async () => {
    const s = await cenario();
    await expect(s.enviarWhatsAppCliente(TENANT, OUTRA_EMPRESA, "5565000000001", "Mensagem fictícia")).rejects.toThrow(
      /Configure.*WAHA/i,
    );
    await expect(
      s.enviarWhatsAppCliente("00000000-0000-4000-8000-000000000002", EMPRESA, "5565000000001", "Mensagem fictícia"),
    ).rejects.toThrow(/Configure.*WAHA/i);
    expect(s.requisitar).not.toHaveBeenCalled();
  });
});
