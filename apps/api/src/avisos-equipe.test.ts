import { RegistrosMemoria } from "@plataforma/db";
import { entradaAvisos } from "@plataforma/mod-leiloes";
import { describe, expect, it, vi } from "vitest";
import { criarCofre, criarServicoAvisos, enderecoWahaPermitido } from "./avisos-equipe.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const SEGREDO = "segredo-ficticio-de-teste-com-tamanho";
const config = (extra: Record<string, unknown> = {}) =>
  entradaAvisos.parse({
    emails: ["equipe@exemplo.com.br"],
    whatsapp: ["+55 (65) 90000-0001"],
    smtp: null,
    waha: { url: "https://waha.exemplo.com.br/", sessao: "default", chave: "chave-ficticia" },
    ...extra,
  });
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status });

describe("avisos à equipe configurados na plataforma", () => {
  it("cofre cifra e decifra; sem segredo não guarda senha", () => {
    const c = criarCofre(SEGREDO);
    const v = c.cifrar("senha");
    expect(v).not.toContain("senha");
    expect(c.decifrar(v)).toBe("senha");
    expect(criarCofre(undefined).disponivel).toBe(false);
    expect(() => criarCofre("curto").cifrar("x")).toThrow(/Cofre/);
  });

  it("WAHA só em HTTPS público", () => {
    expect(enderecoWahaPermitido("https://waha.exemplo.com.br")).toBe(true);
    expect(enderecoWahaPermitido("https://waha-abc-uc.a.run.app")).toBe(true);
    for (const u of [
      "http://waha.exemplo.com.br",
      "https://localhost:3000",
      "https://10.0.0.5",
      "https://169.254.169.254",
      "https://192.168.1.2",
      "https://metadata.google.internal",
      "https://[::1]",
    ])
      expect(enderecoWahaPermitido(u)).toBe(false);
  });

  it("salva sem expor segredo, mantém a chave guardada e começa desligado", async () => {
    const s = criarServicoAvisos({ repositorio: new RegistrosMemoria(), segredo: SEGREDO, env: {} });
    expect((await s.servico.consultar(T, E)).origem).toBe("vazia");
    const v = await s.servico.salvar(T, E, config(), "gestor");
    expect(v).toMatchObject({
      origem: "plataforma",
      ligado: false,
      whatsapp: ["5565900000001"],
      waha: { url: "https://waha.exemplo.com.br", chaveGuardada: true },
      canaisProntos: ["whatsapp"],
    });
    expect(JSON.stringify(v)).not.toContain("chave-ficticia");
    // Salvar de novo sem chave mantém a guardada.
    const v2 = await s.servico.salvar(
      T,
      E,
      config({ waha: { url: "https://waha.exemplo.com.br", sessao: "default" } }),
      "gestor",
    );
    expect(v2.waha?.chaveGuardada).toBe(true);
    // Desligado: a rotina não vê canal; ligado, vê.
    expect(await s.notificador.canais({ tenant: T, empresa: E })).toEqual([]);
    await s.servico.ligar(T, E, true, "gestor");
    expect(await s.notificador.canais({ tenant: T, empresa: E })).toEqual(["whatsapp"]);
    // Outra empresa não enxerga a configuração.
    expect((await s.servico.consultar(T, "00000000-0000-4000-8000-000000000099")).origem).toBe("vazia");
    // Rede interna é recusada já na entrada, antes de chegar ao serviço.
    expect(() => config({ waha: { url: "https://10.0.0.5", sessao: "default" } })).toThrow(/rede interna/);
    expect(() => config({ whatsapp: ["123"] })).toThrow();
  });

  it("teste envia mesmo desligado, pelo WAHA, com a chave decifrada", async () => {
    const requisitar = vi.fn<typeof fetch>().mockResolvedValue(resposta({}, 201));
    const s = criarServicoAvisos({ repositorio: new RegistrosMemoria(), segredo: SEGREDO, env: {}, requisitar });
    await s.servico.salvar(T, E, config(), "gestor");
    const r = await s.servico.testar(T, E, "gestor");
    expect(r).toEqual([{ canal: "whatsapp", ok: true, detalhe: "Enviado para 1 de 1 número(s) da equipe." }]);
    const [url, init] = requisitar.mock.calls[0]!;
    expect(url).toBe("https://waha.exemplo.com.br/api/sendText");
    expect((init!.headers as Record<string, string>)["x-api-key"]).toBe("chave-ficticia");
  });

  it("WAHA: status, QR para parear, iniciar cria a sessão que não existe e código por número", async () => {
    const chamadas: string[] = [];
    let estado = "SCAN_QR_CODE";
    const requisitar = (async (u: string | URL | Request, init?: RequestInit) => {
      const url = String(u),
        metodo = init?.method ?? "GET";
      chamadas.push(`${metodo} ${url.replace("https://waha.exemplo.com.br", "")}`);
      if (url.endsWith("/api/sessions/default") && metodo === "GET")
        return estado === "INEXISTENTE"
          ? resposta({}, 404)
          : resposta({ status: estado, me: estado === "WORKING" ? { id: "556590000001@c.us" } : null });
      if (url.endsWith("/api/default/auth/qr?format=image"))
        return resposta({ mimetype: "image/png", data: "iVBORw0KGgo=" });
      if (url.endsWith("/api/sessions/default/start")) return resposta({}, 404);
      if (url.endsWith("/api/sessions") && metodo === "POST") {
        estado = "STARTING";
        return resposta({ name: "default" }, 201);
      }
      if (url.endsWith("/auth/request-code")) return resposta({ code: "ABCD-EFGH" });
      return resposta({}, 500);
    }) as typeof fetch;
    const s = criarServicoAvisos({
      repositorio: new RegistrosMemoria(),
      segredo: SEGREDO,
      env: {},
      requisitar,
      esperar: async () => {},
    });
    await s.servico.salvar(T, E, config(), "gestor");
    const qr = await s.servico.waha(T, E, "qr");
    expect(qr).toMatchObject({ status: "SCAN_QR_CODE", qr: "data:image/png;base64,iVBORw0KGgo=" });
    expect((await s.servico.waha(T, E, "codigo", "5565900000001")).codigo).toBe("ABCD-EFGH");
    estado = "INEXISTENTE";
    expect((await s.servico.waha(T, E, "status")).status).toBe("INEXISTENTE");
    expect((await s.servico.waha(T, E, "iniciar")).status).toBe("STARTING");
    expect(chamadas).toContain("POST /api/sessions");
    estado = "WORKING";
    const ok = await s.servico.waha(T, E, "status");
    expect(ok).toMatchObject({ status: "WORKING", conectadoComo: "5565•••••0001" });
  });

  it("Gerar QR code com a sessão parada: inicia, espera ficar pronta e devolve o QR", async () => {
    let estado = "STOPPED";
    const chamadas: string[] = [];
    const requisitar = (async (u: string | URL | Request, init?: RequestInit) => {
      const url = String(u).replace("https://waha.exemplo.com.br", ""),
        metodo = init?.method ?? "GET";
      chamadas.push(`${metodo} ${url}`);
      if (url === "/api/sessions/default" && metodo === "GET") {
        const atual = estado;
        if (estado === "STARTING") estado = "SCAN_QR_CODE";
        return resposta({ status: atual });
      }
      if (url === "/api/sessions/default/start") {
        estado = "STARTING";
        return resposta({}, 201);
      }
      if (url === "/api/default/auth/qr?format=image") return resposta({ mimetype: "image/png", data: "QUJD" });
      return resposta({}, 500);
    }) as typeof fetch;
    const s = criarServicoAvisos({
      repositorio: new RegistrosMemoria(),
      segredo: SEGREDO,
      env: {},
      requisitar,
      esperar: async () => {},
    });
    await s.servico.salvar(T, E, config(), "gestor");
    const r = await s.servico.waha(T, E, "qr");
    expect(r).toMatchObject({ status: "SCAN_QR_CODE", qr: "data:image/png;base64,QUJD" });
    expect(chamadas).toContain("POST /api/sessions/default/start");
  });

  it("WAHA fora do ar: erro explicado em português", async () => {
    const requisitar = vi.fn<typeof fetch>().mockRejectedValue(new TypeError("fetch failed"));
    const s = criarServicoAvisos({ repositorio: new RegistrosMemoria(), segredo: SEGREDO, env: {}, requisitar });
    await s.servico.salvar(T, E, config(), "gestor");
    await expect(s.servico.waha(T, E, "status")).rejects.toThrow(/Não foi possível falar com o servidor WAHA/);
  });

  it("WAHA do servidor (Secret Manager) vale mesmo depois de salvar a tela sem chave", async () => {
    const s = criarServicoAvisos({
      repositorio: new RegistrosMemoria(),
      segredo: SEGREDO,
      escopoAmbiente: async () => ({ tenantId: T, empresaId: E }),
      env: { WAHA_URL: "https://waha.exemplo.com.br", WAHA_CHAVE: "k" },
    });
    expect((await s.servico.consultar(T, E)).waha).toMatchObject({ doServidor: true, chaveGuardada: true });
    const v = await s.servico.salvar(
      T,
      E,
      config({ waha: { url: "https://waha.exemplo.com.br", sessao: "default" } }),
      "gestor",
    );
    expect(v).toMatchObject({ origem: "plataforma", canaisProntos: ["whatsapp"], waha: { doServidor: true } });
  });

  it("sem configuração na tela vale o ambiente (MERCADO_AVISOS)", async () => {
    const s = criarServicoAvisos({
      repositorio: new RegistrosMemoria(),
      segredo: SEGREDO,
      escopoAmbiente: async () => ({ tenantId: T, empresaId: E }),
      env: {
        EQUIPE_WHATSAPP: "5565900000001",
        WAHA_URL: "https://waha.exemplo.com.br",
        WAHA_CHAVE: "k",
        MERCADO_AVISOS: "ligado",
      },
    });
    const v = await s.servico.consultar(T, E);
    expect(v).toMatchObject({ origem: "ambiente", ligado: true, canaisProntos: ["whatsapp"] });
    expect(await s.notificador.canais({ tenant: T, empresa: E })).toEqual(["whatsapp"]);
  });
});

it("credenciais globais valem só para a empresa vinculada e fixam a sessão", async () => {
  const requisitar = vi.fn<typeof fetch>().mockResolvedValue(resposta({ status: "WORKING" }));
  const s = criarServicoAvisos({
    repositorio: new RegistrosMemoria(),
    segredo: SEGREDO,
    env: { WAHA_URL: "https://waha.exemplo.com.br", WAHA_CHAVE: "chave-global", WAHA_SESSAO: "casanova" },
    escopoAmbiente: async () => ({ tenantId: T, empresaId: E }),
    requisitar,
  });
  expect((await s.servico.consultar("outro-tenant", E)).waha).toBeNull();
  expect((await s.servico.consultar(T, "outra-empresa")).waha).toBeNull();
  await s.servico.salvar(
    T,
    E,
    config({ waha: { url: "https://waha.exemplo.com.br", sessao: "outra-sessao" } }),
    "gestor",
  );
  expect((await s.servico.consultar(T, E)).waha?.sessao).toBe("casanova");
  await s.servico.waha(T, E, "status");
  expect(String(requisitar.mock.calls[0]?.[0])).toContain("/sessions/casanova");
  expect(await s.notificador.canais()).toEqual([]);
});
it("não leva chave guardada do WAHA para um novo domínio", async () => {
  const s = criarServicoAvisos({ repositorio: new RegistrosMemoria(), segredo: SEGREDO, env: {} });
  await s.servico.salvar(T, E, config(), "gestor");
  const v = await s.servico.salvar(
    T,
    E,
    config({ waha: { url: "https://outro.exemplo.com.br", sessao: "default" } }),
    "gestor",
  );
  expect(v.waha?.chaveGuardada).toBe(false);
});
