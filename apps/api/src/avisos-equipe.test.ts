import { RegistrosMemoria } from "@plataforma/db";
import { entradaAvisos } from "@plataforma/mod-leiloes";
import { describe, expect, it, vi } from "vitest";
import {
  criarCofre,
  criarServicoAvisos,
  enderecoWahaPermitido,
  removerDadosPessoaisTextoAlerta,
} from "./avisos-equipe.ts";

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

  it("remove dados pessoais de qualquer texto de alerta operacional", () => {
    const texto = removerDadosPessoaisTextoAlerta(
      "Pedido LGPD-001 · Titular: João da Silva · CPF 000.000.001-91 · joao@cliente.com.br · +55 (65) 99988-7766",
    );
    expect(texto).not.toContain("João da Silva");
    expect(texto).not.toContain("000.000.001-91");
    expect(texto).not.toContain("joao@cliente.com.br");
    expect(texto).not.toContain("99988-7766");
  });

  it("marca alerta como 'entregue' somente quando o WAHA confirma HTTP 2xx e 'falhou' quando WAHA falha", async () => {
    let wahaStatus = 201;
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async () => resposta({}, wahaStatus));
    const repositorio = new RegistrosMemoria();
    const s = criarServicoAvisos({ repositorio, segredo: SEGREDO, env: {}, requisitar });
    await s.servico.salvar(T, E, config(), "gestor");
    await s.servico.ligar(T, E, true, "gestor");

    // 1. WAHA responde 201 -> entregue
    const { alerta: alertaOk } = await s.alertas.registrarPedidoLgpd(T, E, {
      id: "lgpd-1",
      protocolo: "LGPD-2026-0001",
      titularNome: "João Titular",
      titularCpf: "000.000.001-91",
      titularEmail: "joao@exemplo.com.br",
      tipoDireito: "AcessoDados",
      artigoLgpd: "Art. 18, II",
      justificativa: "Consulta",
      dataSolicitacao: "18/11/2026",
      prazoLegalDias: 15,
      status: "em_analise_dpo",
      parecerDpo: "Em análise",
      hashCertificado: "SHA256:123",
    });
    expect(alertaOk).not.toBeNull();
    expect(alertaOk!.statusEntrega).toBe("entregue");
    expect(alertaOk!.entregueEm).not.toBeNull();
    expect(alertaOk!.destinatarios).toEqual(["5565•••••0001"]);

    // 2. WAHA responde 502 -> falhou
    wahaStatus = 502;
    const { alerta: alertaFalha } = await s.alertas.registrarPedidoLgpd(T, E, {
      id: "lgpd-2",
      protocolo: "LGPD-2026-0002",
      titularNome: "Maria Titular",
      titularCpf: "000.000.001-91",
      titularEmail: "maria@exemplo.com.br",
      tipoDireito: "Portabilidade",
      artigoLgpd: "Art. 18, V",
      justificativa: "Portabilidade",
      dataSolicitacao: "18/11/2026",
      prazoLegalDias: 15,
      status: "em_analise_dpo",
      parecerDpo: "Em análise",
      hashCertificado: "SHA256:456",
    });
    expect(alertaFalha).not.toBeNull();
    expect(alertaFalha!.statusEntrega).toBe("falhou");
    expect(alertaFalha!.entregueEm).toBeNull();
  });

  it("avalia fontes reais (Certificado A1 do cofre fiscal, índices em banco e pedidos LGPD em banco) sem dados pessoais", async () => {
    const corposEnviados: string[] = [];
    const requisitar = vi.fn<typeof fetch>().mockImplementation(async (_u, init) => {
      if (init?.body) corposEnviados.push(String(init.body));
      return resposta({}, 200);
    });
    const repositorio = new RegistrosMemoria();
    const expiraEm12Dias = new Date(Date.now() + 12 * 86_400_000).toISOString();

    const s = criarServicoAvisos({
      repositorio,
      segredo: SEGREDO,
      env: {},
      requisitar,
      situacaoCertificado: async () => ({
        situacao: "vencendo",
        origem: "plataforma",
        utilizavel: true,
        certificado: {
          titular: "GUIMARÃES IMOBILIARIA LTDA",
          documentoTitular: "31.442.890/0001-92",
          emissor: "AC SOLUTI Multipla v5",
          validoAte: expiraEm12Dias,
          diasParaVencer: 12,
        },
      }),
    });

    await s.servico.salvar(T, E, config(), "gestor");
    await s.servico.ligar(T, E, true, "gestor");

    // 1. Gravar índice INCC em banco acima do limiar padrão (0.5%)
    await s.alertas.gravarIndiceIncc(T, E, {
      referencia: "11/2026",
      variacaoMensalPct: 1.85,
      acumulado12mPct: 6.4,
      fonte: "BACEN SGS 189",
    });

    // 2. Gravar pedido LGPD em banco (com dados do titular no banco, que NÃO podem ir para a mensagem)
    await repositorio.transacao(T, (tx) =>
      tx.salvar("lgpd_pedidos_titular", "lgpd-901", E, {
        id: "lgpd-901",
        protocolo: "LGPD-2026-0901",
        titularNome: "Maria Exemplo",
        titularCpf: "000.000.001-91",
        titularEmail: "maria@cliente.com.br",
        tipoDireito: "Portabilidade",
        artigoLgpd: "Art. 18, V",
        justificativa: "Solicitação de portabilidade",
        dataSolicitacao: "18/11/2026",
        prazoLegalDias: 15,
        status: "em_analise_dpo",
        parecerDpo: "Em análise",
        hashCertificado: "SHA256:901",
      }),
    );

    const avaliacao = await s.servico.avaliarAlertas(T, E, "gestor");
    expect(avaliacao.fontes.certificadoA1.situacao).toBe("vencendo");
    expect(avaliacao.fontes.certificadoA1.diasParaVencer).toBeGreaterThanOrEqual(11);
    expect(avaliacao.fontes.indicesConstrucao.incc?.variacaoMensalPct).toBe(1.85);
    expect(avaliacao.fontes.pedidosLgpd.emAnalise).toBe(1);
    expect(avaliacao.fontes.pedidosLgpd.protocolosEmAnalise[0]?.protocolo).toBe("LGPD-2026-0901");
    expect(avaliacao.disparados).toHaveLength(3);
    expect(avaliacao.disparados.every((a) => a.statusEntrega === "entregue")).toBe(true);

    // Garantir que nenhuma mensagem enviada ao WAHA contém nome, CPF ou e-mail do titular LGPD
    const todasMensagens = corposEnviados.join("\n");
    expect(todasMensagens).toContain("LGPD-2026-0901");
    expect(todasMensagens).not.toContain("Maria Exemplo");
    expect(todasMensagens).not.toContain("000.000.001-91");
    expect(todasMensagens).not.toContain("maria@cliente.com.br");

    const ultimos = await s.servico.ultimosAlertas(T, E, 5);
    expect(ultimos.itens).toHaveLength(3);

    // 3. Deliberar pedido LGPD pelo DPO atualiza status em banco e zera pedidos em análise
    const deliberado = await s.alertas.deliberarPedidoLgpd(T, E, "lgpd-901", {
      status: "atendido",
      parecerDpo: "Solicitação atendida integralmente pelo DPO com entrega do relatório assinado.",
      deliberadoPor: "dpo@guimaraes.com.br",
    });
    expect(deliberado.pedido).not.toBeNull();
    expect(deliberado.pedido?.status).toBe("atendido");
    expect(deliberado.avaliacao.fontes.pedidosLgpd.emAnalise).toBe(0);
  });
});

it("credenciais globais valem só para a empresa vinculada e fixam a sessão", async () => {
  const requisitar = vi.fn<typeof fetch>().mockResolvedValue(resposta({ status: "WORKING" }));
  const s = criarServicoAvisos({
    repositorio: new RegistrosMemoria(),
    segredo: SEGREDO,
    env: { WAHA_URL: "https://waha.exemplo.com.br", WAHA_CHAVE: "chave-global", WAHA_SESSAO: "guimaraes" },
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
  expect((await s.servico.consultar(T, E)).waha?.sessao).toBe("guimaraes");
  await s.servico.waha(T, E, "status");
  expect(String(requisitar.mock.calls[0]?.[0])).toContain("/sessions/guimaraes");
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
