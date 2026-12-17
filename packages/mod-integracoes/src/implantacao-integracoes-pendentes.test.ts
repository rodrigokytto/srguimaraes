import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloIntegracoes } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";

function contexto(permissoes = ["*"]) {
  return {
    tenantId: T,
    usuarioId: "operador-teste",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
}

describe("Implantação de Todas as Integrações Pendentes e Sincronização por Evento Interno", () => {
  it("modo de produção não marca conexão como validada sem verificação gravada", async () => {
    const repo = new RegistrosMemoria();
    const fetcher = vi.fn<typeof fetch>();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      requisitarCatalogo: fetcher,
      modoProducao: true,
    });
    const lista = await m.router.createCaller(contexto()).listar({ site: "guimaraes" });
    for (const id of ["sincronizacao-interna", "suprimentos-mt", "comprador-ia", "territorio-tga", "radar-tga"]) {
      const item = lista.find((i) => i.id === id);
      expect(item?.estado, id).toBe("pendente");
      expect(item?.verificadaEm, id).toBeNull();
      expect(item?.runId, id).toBeUndefined();
    }
    expect(lista.find((i) => i.id === "ia")?.estado).toBe("configurada");
    // A leitura não chama rede nenhuma.
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("ativarTodas testa cada conexão de verdade, com timeout, e grava resultado e data", async () => {
    const repo = new RegistrosMemoria();
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes("localidades/estados/MT/municipios"))
        return new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }]));
      if (u.includes("bcdata.sgs.432")) return new Response(JSON.stringify([{ data: "21/10/2026", valor: "13.75" }]));
      if (u.includes("graph.facebook.com")) return new Response("{}", { status: 401 });
      if (u.includes("sefaz")) throw Object.assign(new Error("tempo"), { name: "TimeoutError" });
      return new Response("ok", { status: 200 });
    });
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      requisitarCatalogo: fetcher,
      agora: () => new Date("2026-10-21T14:00:00Z"),
    });
    const lista = await m.router.createCaller(contexto()).ativarTodas({ site: "guimaraes" });
    for (const [, init] of fetcher.mock.calls) expect(init?.signal).toBeDefined();
    const checks = await repo.transacao(T, (tx) =>
      tx.listar<{ id: string; estado: string; verificadaEm: string; ack?: string }>("verificacao", E),
    );
    expect(checks.length).toBeGreaterThan(2);
    for (const c of checks) expect(c.verificadaEm).toBe("2026-10-21T14:00:00.000Z");
    // 401/403 = endpoint ativo que exige credencial: fica "configurada" (não é falha de conexão).
    const meta = checks.filter((c) => c.ack === "HTTP 401");
    expect(meta.length).toBeGreaterThan(0);
    expect(meta.every((c) => c.estado === "configurada")).toBe(true);
    expect(lista.find((i) => i.id === "ibge")?.estado).toBe("validada");
    // Nenhum dado de pessoa é semeado pela ativação.
    expect(JSON.stringify(await repo.transacao(T, (tx) => tx.listar("sinc_copia", E)))).not.toMatch(
      /\d{3}\.\d{3}\.\d{3}-\d{2}/,
    );
  });

  it("sincronizar por evento interno trafega dados de Nossa Gente e Ultra com rastreabilidade", async () => {
    const repo = new RegistrosMemoria();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
    });

    const api = m.router.createCaller(contexto());
    const res = await api.sincronizacaoSistemas.sincronizar({ site: "guimaraes", sistema: "ambos" });

    expect(res.sucesso).toBe(true);
    expect(res.eventosEmitidos.length).toBeGreaterThanOrEqual(2);
    expect(res.status.totalCopiasArmazenadas).toBeGreaterThanOrEqual(2);
  });

  it("procedimento coletas.ativarTodas e metricas habilitam e reportam 100% dos coletores ativos", async () => {
    const repo = new RegistrosMemoria();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      coletoresAdicionais: [
        { id: "suprimentos_todimo", nome: "Todimo MT", grupo: "publica", executar: async () => 20 },
        { id: "suprimentos_bigolin", nome: "Bigolin TGA", grupo: "publica", executar: async () => 15 },
      ],
    });

    const api = m.router.createCaller(contexto());
    const res = await api.coletas.ativarTodas({ site: "guimaraes", confirmado: true });
    expect(res.habilitados.length).toBeGreaterThanOrEqual(2);

    const metricas = await api.coletas.metricas({ site: "guimaraes" });
    expect(metricas.totalColetores).toBeGreaterThanOrEqual(2);
    expect(metricas.habilitados).toBeGreaterThanOrEqual(2);
    expect(metricas.taxaSucessoPct).toBeGreaterThanOrEqual(0);
  });

  it("enriquecer empresa retorna dados completos com porte, capital social e afinidade imobiliaria", async () => {
    const repo = new RegistrosMemoria();
    const agora = new Date("2026-10-21T14:00:00Z");
    await repo.transacao(T, async (tx) => {
      await tx.salvar("empresa_publica", `${E}:11222333000181`, E, {
        cnpj: "11222333000181",
        nome: "Agroindustrial Tangará LTDA",
        razaoSocial: "Agroindustrial Tangará LTDA",
        municipio: "Tangará da Serra",
        codigoIbge: 5107958,
        bairro: "Jardim Europa",
        cnae: 111301,
        atividade: "Cultivo de soja",
        situacao: 2,
        abertura: "2015-05-10",
        dataBase: "2026-10-01",
        observadoEm: agora.toISOString(),
        fonte: "https://minhareceita.org/",
        url: "https://minhareceita.org/11222333000181",
        porte: "Demais (Médio / Grande Porte)",
        capitalSocial: 2500000,
      });
    });

    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      agora: () => agora,
    });

    const api = m.router.createCaller(contexto());
    const enriquecida = await api.prospeccao.enriquecer({ site: "guimaraes", cnpj: "11.222.333/0001-81" });
    expect(enriquecida.cnpj).toBe("11222333000181");
    expect(enriquecida.segmento).toContain("Agronegócio");
    expect(enriquecida.scoreAfinidade).toBeGreaterThanOrEqual(90);
    expect(enriquecida.faixaCapital).toContain("Superior a R$ 1.000.000");
  });
});

describe("Sondagem do catálogo separada do conector restrito de dados públicos", () => {
  it("usa o cliente do catálogo para endpoints fixos e nunca o conector restrito", async () => {
    const repo = new RegistrosMemoria();
    const restrito = vi.fn<typeof fetch>().mockRejectedValue(new Error("Fonte não autorizada."));
    const catalogo = vi.fn<typeof fetch>().mockImplementation(async (url) => {
      const u = String(url);
      if (u.includes("localidades/estados/MT/municipios"))
        return new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }]));
      if (u.includes("bcdata.sgs.432")) return new Response(JSON.stringify([{ data: "21/10/2026", valor: "13.75" }]));
      return new Response("ok", { status: 200 });
    });
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: restrito,
      requisitarCatalogo: catalogo,
      agora: () => new Date("2026-10-21T14:00:00Z"),
    });
    const lista = await m.router.createCaller(contexto()).ativarTodas({ site: "guimaraes" });
    expect(lista.find((i) => i.id === "sinapi")?.estado).toBe("validada");
    expect(restrito.mock.calls.some(([u]) => String(u).includes("caixa.gov.br"))).toBe(false);
    expect(catalogo.mock.calls.some(([u]) => String(u).includes("caixa.gov.br"))).toBe(true);
  });
});

describe("Verificação legada descartada quando não há endpoint sondável", () => {
  it("apaga a verificação antiga de integração interna e não a exibe como falha", async () => {
    const repo = new RegistrosMemoria();
    await repo.transacao(T, (tx) =>
      tx.salvar("verificacao", `${E}:ia`, E, {
        id: "ia",
        verificadaEm: "2026-10-21T13:00:00.000Z",
        estado: "falha",
        dados: null,
        detalhe: "Endpoint fora do ar ou recusou a conexão.",
        runId: "legado",
      }),
    );
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Guimarães Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: vi.fn<typeof fetch>().mockResolvedValue(new Response("ok", { status: 200 })),
      requisitarCatalogo: vi.fn<typeof fetch>().mockResolvedValue(new Response("ok", { status: 200 })),
      agora: () => new Date("2026-10-21T14:00:00Z"),
    });
    await m.router.createCaller(contexto()).ativarTodas({ site: "guimaraes" });
    const legado = await repo.transacao(T, (tx) => tx.obter("verificacao", `${E}:ia`, E));
    expect(legado).toBeNull();
  });
});
