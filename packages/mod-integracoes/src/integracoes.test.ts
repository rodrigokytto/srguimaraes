import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloIntegracoes, FONTES_PUBLICAS } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
function criar(
  requisitar: typeof fetch,
  agora = () => new Date("2026-10-21T14:00:00Z"),
  repositorio = new RegistrosMemoria(),
) {
  return criarModuloIntegracoes({
    repositorio,
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    pendenciasFiscal: () => ["Sem credencial"],
    feedValido: async () => true,
    iaConfigurada: false,
    requisitar,
    agora,
  });
}
describe("Integrações com estado verificável", () => {
  it("configuração não aparece como capacidade validada antes do teste", async () => {
    const m = criar(vi.fn());
    const lista = await m.listar(T, "teste");
    expect(lista.find((i) => i.id === "ibge")?.estado).toBe("configurada");
    expect(lista.find((i) => i.id === "nfse")?.estado).toBe("pendente");
    expect(lista.find((i) => i.id === "whatsapp")?.estado).toBe("pendente");
    expect(lista.find((i) => i.id === "vrsync")?.detalhe).toContain("não foram verificadas");
  });
  it("consulta somente URL oficial e usa cache sem inventar dados", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }])));
    const m = criar(fetcher);
    const a = await m.verificarPublica(T, E, "ibge");
    await m.verificarPublica(T, E, "ibge");
    expect(a.estado).toBe("validada");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0]?.[0]).toBe(FONTES_PUBLICAS.ibge.url);
    expect(fetcher.mock.calls[0]?.[1]?.redirect).toBe("error");
  });
  it("HTTP 200 com corpo inválido é falha, não integração ativa", async () => {
    const m = criar(
      vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify({ erro: "HTML ou contrato desconhecido" }))),
    );
    expect((await m.verificarPublica(T, E, "ibge")).estado).toBe("falha");
    expect((await m.listar(T, "teste")).find((i) => i.id === "ibge")?.estado).toBe("falha");
  });
  it("verificação vencida deixa de ser apresentada como validada", async () => {
    let momento = new Date("2026-10-21T14:00:00Z");
    const m = criar(
      vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify([{ data: "21/10/2026", valor: "14.00" }]))),
      () => momento,
    );
    await m.verificarPublica(T, E, "bcb");
    momento = new Date("2026-10-21T15:00:00Z");
    expect((await m.listar(T, "teste")).find((i) => i.id === "bcb")?.estado).toBe("configurada");
  });
  it("não expõe credenciais ou dados privados na listagem de requisitos", async () => {
    const dados = await criar(vi.fn()).listar(T, "teste");
    expect(JSON.stringify(dados)).not.toContain("authorization");
    expect(dados.find((i) => i.id === "otica")?.estado).toBe("pendente");
  });
  it("mantém a primeira onda GitHub como POC pendente, não como integração ativa", async () => {
    const dados = await criar(vi.fn()).listar(T, "teste");
    for (const id of ["pgvector", "pg-boss", "efi", "nfe-brasil-fiscal", "openfeature", "promptfoo"]) {
      const item = dados.find((i) => i.id === id);
      expect(item?.estado).toBe("pendente");
      expect(item?.referenciasGit.length).toBeGreaterThan(0);
      expect(item?.pendencias.length).toBeGreaterThan(0);
    }
  });
});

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
it("consulta de fonte é somente leitura e não dispara conexão externa", async () => {
  const fetcher = vi.fn<typeof fetch>();
  const m = criar(fetcher);
  expect(await m.router.createCaller(contexto()).fonte({ site: "teste", id: "ibge" })).toBeNull();
  expect(fetcher).not.toHaveBeenCalled();
});
it("verificação explícita de uma fonte ignora cache e preserva as outras", async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockImplementation(async () => new Response(JSON.stringify([{ id: 1, nome: "Teste" }])));
  const m = criar(fetcher),
    api = m.router.createCaller(contexto());
  await api.verificar({ site: "teste", id: "ibge" });
  await api.verificar({ site: "teste", id: "ibge" });
  expect(fetcher).toHaveBeenCalledTimes(2);
  expect(fetcher.mock.calls.every(([url]) => url === FONTES_PUBLICAS.ibge.url)).toBe(true);
});
it("atribui responsável por empresa e recusa conexão desconhecida e usuário sem permissão", async () => {
  const m = criar(vi.fn()),
    api = m.router.createCaller(contexto());
  await api.responsavel({ site: "teste", id: "ibge", nome: "Equipe de operações" });
  expect((await api.listar({ site: "teste" })).find((i) => i.id === "ibge")?.responsavel).toBe("Equipe de operações");
  const outra = m.router.createCaller({ ...contexto(), tenantId: "00000000-0000-4000-8000-000000000002" });
  expect((await outra.listar({ site: "teste" })).find((i) => i.id === "ibge")?.responsavel).toBeNull();
  await expect(api.responsavel({ site: "teste", id: "desconhecida", nome: "Equipe" })).rejects.toThrow();
  await expect(
    m.router.createCaller(contexto(["integracoes.ler"])).responsavel({ site: "teste", id: "ibge", nome: "Equipe" }),
  ).rejects.toThrow();
});
it("diagnóstico para agente é rastreável, sem responsáveis, rede ou gravações", async () => {
  const fetcher = vi.fn<typeof fetch>(),
    m = criar(fetcher);
  const api = m.router.createCaller(contexto());
  await api.responsavel({ site: "teste", id: "nfse", nome: "Pessoa Privada" });
  const ferramenta = m.modulo.ferramentas?.find((f) => f.nome === "integracoes_diagnosticar");
  expect(ferramenta?.efeitoColateral).toBe(false);
  const d = await ferramenta!.executar(contexto(), { site: "teste" });
  expect(JSON.stringify(d)).not.toContain("Pessoa Privada");
  expect(d).toMatchObject({ origem: "configuracoes_e_verificacoes", consultaExternaExecutada: false });
  expect(fetcher).not.toHaveBeenCalled();
  await expect(ferramenta!.executar(contexto([]), { site: "teste" })).rejects.toThrow();
});

it.each([
  ["04/11/2026", "data posterior"],
  ["31/02/2026", "data inválida"],
  ["01/10/2026", "mais de sete dias"],
])("recusa referência temporal inconsistente do Banco Central: %s", async (data, motivo) => {
  const m = criar(vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify([{ data, valor: "13.75" }]))));
  const r = await m.verificarPublica(T, E, "bcb");
  expect(r.estado).toBe("falha");
  expect(r.dados).toBeNull();
  expect(r.detalhe).toContain(motivo);
});

it("não reapresenta cache legado de data futura como validado nem dispara rede ao consultar", async () => {
  const repo = new RegistrosMemoria(),
    fetcher = vi.fn<typeof fetch>();
  await repo.transacao(T, (tx) =>
    tx.salvar("verificacao", `${E}:bcb`, E, {
      id: "bcb",
      verificadaEm: "2026-10-21T14:00:00Z",
      estado: "validada",
      dados: [{ data: "04/11/2026", valor: "13.75" }],
      detalhe: "Consulta legada validada",
    }),
  );
  const m = criar(fetcher, () => new Date("2026-10-21T14:00:00Z"), repo);
  const cache = await m.router.createCaller(contexto()).fonte({ site: "teste", id: "bcb" });
  expect(cache).toMatchObject({ estado: "falha", dados: null });
  expect((await m.listar(T, "teste")).find((i) => i.id === "bcb")?.estado).toBe("falha");
  expect((await m.verificarPublica(T, E, "bcb")).estado).toBe("falha");
  expect(fetcher).not.toHaveBeenCalled();
  expect((await repo.transacao(T, (tx) => tx.obter<{ estado: string }>("verificacao", `${E}:bcb`)))?.estado).toBe(
    "validada",
  );
});
it("radar e ferramenta exigem permissão e consulta não executa rede", async () => {
  const fetcher = vi.fn<typeof fetch>(),
    m = criar(fetcher);
  const leitura = m.router.createCaller(contexto(["integracoes.ler"]));
  expect((await leitura.mercado.consultar({ site: "teste" })).anuncios).toEqual([]);
  await expect(leitura.mercado.coletar({ site: "teste" })).rejects.toThrow();
  await expect(m.router.createCaller(contexto([])).mercado.consultar({ site: "teste" })).rejects.toThrow();
  const f = m.modulo.ferramentas!.find((f) => f.nome === "mercado_consultar_radar")!;
  expect(f.efeitoColateral).toBe(false);
  await expect(f.executar(contexto([]), { site: "teste" })).rejects.toThrow();
  await f.executar(contexto(["integracoes.ler"]), { site: "teste" });
  expect(fetcher).not.toHaveBeenCalled();
});
it("controle dos coletores exige administração, confirmação e empresa da sessão", async () => {
  const m = criar(vi.fn());
  const operador = m.router.createCaller(contexto(["integracoes.ler", "integracoes.verificar"]));
  await expect(
    operador.coletas.alterar({ site: "teste", id: "kcf", habilitado: false, confirmado: true }),
  ).rejects.toThrow();
  await expect(operador.coletas.executar({ site: "teste", confirmado: true })).rejects.toThrow();
});

it("Selic seleciona a referência vigente sem usar a taxa futura anunciada", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(
      JSON.stringify([
        { data: "22/10/2026", valor: "99.00" },
        { data: "20/10/2026", valor: "14.00" },
        { data: "21/10/2026", valor: "13.75" },
      ]),
    ),
  );
  const r = await criar(fetcher).verificarPublica(T, E, "bcb");
  expect(r.estado).toBe("validada");
  expect(r.dados).toEqual([{ data: "21/10/2026", valor: "13.75" }]);
  expect(r.detalhe).toContain("futura");
  expect(fetcher.mock.calls[0]?.[0]).toContain("ultimos/20");
});

it("Selic usa a janela oficial de 20 registros quando os sete últimos ainda não vigoram", async () => {
  const dados = Array.from({ length: 20 }, (_, n) => {
    const d = new Date(Date.UTC(2026, 9, 16 + n));
    return {
      data: `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`,
      valor: n > 8 ? "99.00" : "13.75",
    };
  });
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(dados)));
  const r = await criar(fetcher, () => new Date("2026-10-24T18:00:00Z")).verificarPublica(T, E, "bcb");
  expect(r.estado).toBe("validada");
  expect(r.dados).toEqual([{ data: "24/10/2026", valor: "13.75" }]);
  expect(fetcher.mock.calls[0]?.[0]).toContain("ultimos/20");
});

it("Selic não antecipa o dia seguinte quando UTC já virou mas Cuiabá ainda não", async () => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
    new Response(
      JSON.stringify([
        { data: "25/10/2026", valor: "99.00" },
        { data: "24/10/2026", valor: "13.75" },
      ]),
    ),
  );
  const r = await criar(fetcher, () => new Date("2026-10-25T01:00:00Z")).verificarPublica(T, E, "bcb");
  expect(r.dados).toEqual([{ data: "24/10/2026", valor: "13.75" }]);
});
it("prospecção exige permissão, habilitação e não coleta em consulta nem no agente", async () => {
  const f = vi.fn<typeof fetch>();
  const m = criarModuloIntegracoes({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    pendenciasFiscal: () => [],
    feedValido: async () => true,
    iaConfigurada: false,
    requisitarEmpresas: f,
  });
  const admin = m.router.createCaller(contexto());
  expect((await admin.prospeccao.consultar({ site: "teste" })).total).toBe(0);
  await expect(admin.prospeccao.coletar({ site: "teste", confirmado: true })).rejects.toThrow("Habilite");
  await expect(m.router.createCaller(contexto([])).prospeccao.consultar({ site: "teste" })).rejects.toThrow();
  const ferramenta = m.modulo.ferramentas!.find((f) => f.nome === "integracoes_empresas_tga")!;
  await expect(ferramenta.executar(contexto([]), { site: "teste" })).rejects.toThrow();
  await ferramenta.executar(contexto(), { site: "teste" });
  expect(f).not.toHaveBeenCalled();
});
it("rotina automática projeta somente empresas do escopo e permite pausar sem apagar histórico", async () => {
  const projetar = vi.fn(async () => {});
  const requisitarEmpresas = (async (u: string | URL | Request) =>
    String(u).endsWith("/updated")
      ? Response.json({ message: "2026-10" })
      : Response.json({ data: [] })) as typeof fetch;
  const m = criarModuloIntegracoes({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    pendenciasFiscal: () => [],
    feedValido: async () => true,
    iaConfigurada: false,
    requisitarEmpresas,
    projetarEmpresas: projetar,
    agora: () => new Date("2026-10-29T12:00:00Z"),
  });
  await m.coletas.alterar(T, E, "empresas_tga", true, "teste", true);
  await m.coletas.executarAdicionais(T, E, ["empresas_tga"]);
  expect(projetar).toHaveBeenCalledWith(T, E, []);
  await m.coletas.alterar(T, E, "empresas_tga", false, "teste", true);
  await m.coletas.executarAdicionais(T, E, ["empresas_tga"]);
  expect(projetar).toHaveBeenCalledTimes(1);
});

function rodadaParcial(projetar = vi.fn(async () => {})) {
  const requisitar = vi.fn<typeof fetch>().mockImplementation(async (u) => {
    if (String(u).endsWith("/updated")) return Response.json({ message: "2026-10" });
    if (String(u).includes("cursor=")) return new Response("nao-expor", { status: 429 });
    return Response.json({
      data: [
        {
          cnpj: "11222333000181",
          razao_social: "Empresa Fictícia de Teste LTDA",
          codigo_municipio_ibge: 5107958,
          municipio: "TANGARA DA SERRA",
          uf: "MT",
          cnae_fiscal: 4120400,
          cnae_fiscal_descricao: "Construção de edifícios",
          situacao_cadastral: 2,
          data_inicio_atividade: "2020-01-01",
          bairro: "CENTRO",
        },
      ],
      cursor: "pagina-seguinte",
    });
  });
  const m = criarModuloIntegracoes({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    pendenciasFiscal: () => [],
    feedValido: async () => true,
    iaConfigurada: false,
    requisitarEmpresas: requisitar,
    projetarEmpresas: projetar,
    agora: () => new Date("2026-10-30T12:00:00Z"),
  });
  return { m, requisitar, projetar };
}
it("projeta página válida mesmo após 429 e persiste espera no controle automático", async () => {
  const { m, requisitar, projetar } = rodadaParcial();
  await m.coletas.alterar(T, E, "empresas_tga", true, "teste", true);
  const resultado = await m.coletas.executarAdicionais(T, E, ["empresas_tga"]);
  expect(resultado).toEqual([{ id: "empresas_tga", executado: true, estado: "falha", recebidos: 1 }]);
  expect(projetar).toHaveBeenCalledOnce();
  expect(projetar.mock.calls[0]).toMatchObject([T, E, [{ cnpj: "11222333000181" }]]);
  const fonte = (await m.coletas.listar(T, E)).find((x) => x.id === "empresas_tga");
  expect(fonte?.ultimaExecucao).toMatchObject({ estado: "falha", recebidos: 1, retomarEm: "2026-10-31T12:00:00.000Z" });
  expect(fonte?.ultimaColetaValida).toBeNull();
  const chamadas = requisitar.mock.calls.length;
  await m.coletas.executarAdicionais(T, E, ["empresas_tga"]);
  expect(requisitar).toHaveBeenCalledTimes(chamadas);
  expect(projetar).toHaveBeenCalledOnce();
});
it.each([true, false])(
  "coleta manual parcial respeita dados.importar=%s e mantém a falha visível",
  async (podeProjetar) => {
    const { m, projetar } = rodadaParcial();
    await m.coletas.alterar(T, E, "empresas_tga", true, "teste", true);
    const permissoes = ["integracoes.ler", "integracoes.verificar", ...(podeProjetar ? ["dados.importar"] : [])];
    const api = m.router.createCaller(contexto(permissoes));
    await expect(api.prospeccao.coletar({ site: "teste", confirmado: true })).rejects.toThrow("não concluída");
    expect(projetar).toHaveBeenCalledTimes(podeProjetar ? 1 : 0);
    const salvo = await api.prospeccao.consultar({ site: "teste" });
    expect(salvo.totalColetado).toBe(1);
    expect(salvo.cobertura).toMatchObject({ estado: "falha", concluida: false, paginas: 1 });
    expect(salvo.cobertura.detalhe).toContain("HTTP 429");
  },
);
it("falha no grafo não perde o recuo da fonte nem declara a rodada concluída", async () => {
  const projetar = vi.fn(async () => {
    throw Error("falha-interna-nao-expor");
  });
  const { m } = rodadaParcial(projetar);
  await m.coletas.alterar(T, E, "empresas_tga", true, "teste", true);
  await m.coletas.executarAdicionais(T, E, ["empresas_tga"]);
  const fonte = (await m.coletas.listar(T, E)).find((x) => x.id === "empresas_tga");
  expect(projetar).toHaveBeenCalledOnce();
  expect(fonte?.ultimaExecucao).toMatchObject({ estado: "falha", recebidos: 1, retomarEm: "2026-10-31T12:00:00.000Z" });
  expect(JSON.stringify(fonte)).not.toContain("falha-interna-nao-expor");
});

it("coleta seletiva respeita fonte e permissão sem executar outros conectores", async () => {
  const arquivo = vi.fn(async () => []),
    outra = vi.fn(async () => []);
  const m = criarModuloIntegracoes({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    pendenciasFiscal: () => [],
    feedValido: async () => true,
    iaConfigurada: false,
    fontesMercado: [
      { id: "arquivo", nome: "Arquivo", coletar: arquivo },
      { id: "outra", nome: "Outra", coletar: outra },
    ],
  });
  await m.router.createCaller(contexto()).mercado.coletar({ site: "teste", fontes: ["arquivo"] });
  expect(arquivo).toHaveBeenCalledOnce();
  expect(outra).not.toHaveBeenCalled();
  await expect(
    m.router.createCaller(contexto(["integracoes.ler"])).mercado.coletar({ site: "teste", fontes: ["outra"] }),
  ).rejects.toThrow();
  expect(outra).not.toHaveBeenCalled();
  await expect(
    m.router.createCaller(contexto()).mercado.coletar({ site: "teste", fontes: ["inexistente"] }),
  ).rejects.toThrow("Fonte de mercado não cadastrada.");
});
