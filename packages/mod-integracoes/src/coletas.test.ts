import { RegistrosMemoria } from "@plataforma/db";
import { expect, it, vi } from "vitest";
import { ControleColetas } from "./coletas.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
it("alteração exige confirmação, persiste por empresa e registra auditoria", async () => {
  const r = new RegistrosMemoria(),
    c = new ControleColetas(r, [{ id: "kcf", nome: "KCF", grupo: "mercado" }]);
  await expect(c.alterar(T, E, "kcf", false, "equipe", false)).rejects.toThrow();
  await c.alterar(T, E, "kcf", false, "equipe", true);
  expect(await c.habilitado(T, E, "kcf")).toBe(false);
  expect(await c.habilitado(T, "outra", "kcf")).toBe(true);
  expect((await c.listar(T, E))[0]?.alteradoPor).toBe("equipe");
  expect(await c.historico(T, E)).toHaveLength(1);
  await expect(c.alterar(T, E, "inexistente", true, "equipe", true)).rejects.toThrow();
});
it("agente extra respeita desativação, roda uma vez no dia mesmo com solicitações concorrentes", async () => {
  const executar = vi.fn().mockResolvedValue(142);
  const c = new ControleColetas(new RegistrosMemoria(), [{ id: "ibge", nome: "IBGE", grupo: "publica", executar }]);
  await c.alterar(T, E, "ibge", false, "equipe", true);
  await c.executarAdicionais(T, E);
  expect(executar).not.toHaveBeenCalled();
  await c.alterar(T, E, "ibge", true, "equipe", true);
  await Promise.all([c.executarAdicionais(T, E), c.executarAdicionais(T, E)]);
  expect(executar).toHaveBeenCalledTimes(1);
  expect((await c.listar(T, E))[0]?.ultimaExecucao?.estado).toBe("concluida");
});
it("radar de mercado usa o mesmo controle persistido e reabilita sem apagar histórico", async () => {
  const { RadarMercado } = await import("@plataforma/mod-leiloes");
  const repo = new RegistrosMemoria(),
    buscar = vi.fn().mockResolvedValue([]),
    controle = new ControleColetas(repo, [{ id: "kcf", nome: "KCF", grupo: "mercado" }]);
  const radar = new RadarMercado({ repositorio: repo, fontes: [{ id: "kcf", nome: "KCF", coletar: buscar }] });
  await controle.alterar(T, E, "kcf", false, "administrador", true);
  await radar.coletar(T, E);
  expect(buscar).not.toHaveBeenCalled();
  await controle.alterar(T, E, "kcf", true, "administrador", true);
  await radar.coletar(T, E);
  expect(buscar).toHaveBeenCalledTimes(1);
  expect(await controle.historico(T, E)).toHaveLength(2);
}, 15000);

it("falha permite nova tentativa no mesmo dia e a conclusão impede uma terceira coleta", async () => {
  const executar = vi.fn().mockRejectedValueOnce(Error("falha privada")).mockResolvedValueOnce(142);
  const c = new ControleColetas(new RegistrosMemoria(), [{ id: "ibge", nome: "IBGE", grupo: "publica", executar }]);
  await c.executarAdicionais(T, E);
  const falha = (await c.listar(T, E))[0]?.ultimaExecucao;
  expect(falha?.estado).toBe("falha");
  expect(falha?.detalhe).not.toContain("privada");
  await c.executarAdicionais(T, E);
  await c.executarAdicionais(T, E);
  expect(executar).toHaveBeenCalledTimes(2);
  expect((await c.listar(T, E))[0]?.ultimaExecucao?.recebidos).toBe(142);
});

it("fonte pendente não pode ser habilitada ou executada, mesmo com callback", async () => {
  const executar = vi.fn();
  const c = new ControleColetas(new RegistrosMemoria(), [
    {
      id: "nota_mt",
      nome: "Nota MT",
      grupo: "publica",
      disponivel: false,
      motivoIndisponivel: "Acesso autorizado pendente",
      executar,
    },
  ]);
  expect(await c.habilitado(T, E, "nota_mt")).toBe(false);
  await expect(c.alterar(T, E, "nota_mt", true, "equipe", true)).rejects.toThrow("pendente");
  await c.executarAdicionais(T, E);
  expect(executar).not.toHaveBeenCalled();
  expect((await c.listar(T, E))[0]).toMatchObject({
    habilitado: false,
    disponivel: false,
    motivoIndisponivel: "Acesso autorizado pendente",
  });
});
it("coletor novo pode exigir habilitação explícita sem mudar o padrão dos existentes", async () => {
  const executar = vi.fn().mockResolvedValue(2);
  const c = new ControleColetas(new RegistrosMemoria(), [
    { id: "novo", nome: "Novo", grupo: "publica", habilitadoPorPadrao: false, executar },
  ]);
  await c.executarAdicionais(T, E);
  expect(executar).not.toHaveBeenCalled();
  await c.alterar(T, E, "novo", true, "equipe", true);
  await c.executarAdicionais(T, E);
  expect(executar).toHaveBeenCalledOnce();
});

it("saúde distingue configuração habilitada de dados atuais e preserva última coleta válida", async () => {
  const repo = new RegistrosMemoria();
  const agora = new Date("2026-10-24T15:00:00Z");
  await repo.transacao(T, async (tx) => {
    for (const [id, estado, em] of [
      ["antiga", "concluida", "2026-10-22T10:00:00Z"],
      ["falha", "falha", "2026-10-24T10:00:00Z"],
    ] as const)
      await tx.salvar("coletor_execucao", id, E, {
        id,
        fonte: "ibge",
        estado,
        iniciadaEm: em,
        concluidaEm: em,
        recebidos: 3,
      });
  });
  const c = new ControleColetas(repo, [{ id: "ibge", nome: "IBGE", grupo: "publica" }], () => agora);
  const fonte = (await c.listar(T, E))[0]!;
  expect(fonte.saude).toBe("falha");
  expect(fonte.ultimaColetaValida?.iniciadaEm).toBe("2026-10-22T10:00:00Z");
  expect(fonte.dadosDesatualizados).toBe(true);
  expect(fonte.rotina).not.toContain("06:20");
  await c.alterar(T, E, "ibge", false, "equipe", true);
  expect((await c.listar(T, E))[0]?.saude).toBe("desabilitada");
});
it("fonte nunca executada não é considerada saudável; coleta antiga exige atenção", async () => {
  const agora = new Date("2026-10-24T15:00:00Z");
  const repo = new RegistrosMemoria();
  const c = new ControleColetas(repo, [{ id: "ibge", nome: "IBGE", grupo: "publica" }], () => agora);
  expect((await c.listar(T, E))[0]?.saude).toBe("sem_execucao");
  await repo.transacao(T, (tx) =>
    tx.salvar("coletor_execucao", "antiga", E, {
      id: "antiga",
      fonte: "ibge",
      estado: "concluida",
      iniciadaEm: "2026-10-22T10:00:00Z",
      concluidaEm: "2026-10-22T10:00:00Z",
      recebidos: 0,
    }),
  );
  expect((await c.listar(T, E))[0]?.saude).toBe("desatualizada");
});

it("contagem inválida não vira coleta concluída", async () => {
  const executar = vi.fn().mockResolvedValue(-1);
  const c = new ControleColetas(new RegistrosMemoria(), [{ id: "ibge", nome: "IBGE", grupo: "publica", executar }]);
  await c.executarAdicionais(T, E);
  expect((await c.listar(T, E))[0]?.ultimaExecucao).toMatchObject({ estado: "falha", recebidos: 0 });
});

it("persiste Retry-After por empresa e fonte inclusive ao mudar o dia", async () => {
  const { ErroColetaAdiada } = await import("./coletas.ts");
  let agora = new Date("2026-10-24T23:00:00-04:00");
  const executar = vi
    .fn()
    .mockRejectedValueOnce(new ErroColetaAdiada("2026-10-25T02:00:00-04:00"))
    .mockResolvedValue(1);
  const c = new ControleColetas(
    new RegistrosMemoria(),
    [{ id: "loja", nome: "Loja", grupo: "publica", executar }],
    () => agora,
  );
  await c.executarAdicionais(T, E);
  agora = new Date("2026-10-25T01:00:00-04:00");
  await c.executarAdicionais(T, E);
  expect(executar).toHaveBeenCalledTimes(1);
  agora = new Date("2026-10-25T02:01:00-04:00");
  await c.executarAdicionais(T, E);
  expect(executar).toHaveBeenCalledTimes(2);
});

it("leitura do catálogo usa uma transação e conserva decisões e isolamento por empresa", async () => {
  const repo = new RegistrosMemoria();
  const controle = new ControleColetas(repo, [
    { id: "a", nome: "A", grupo: "mercado" },
    { id: "b", nome: "B", grupo: "publica", habilitadoPorPadrao: false },
    { id: "pendente", nome: "Pendente", grupo: "publica", disponivel: false },
  ]);
  await controle.alterar(T, E, "a", false, "equipe", true);
  await controle.alterar(T, E, "b", true, "equipe", true);
  const transacoes = vi.spyOn(repo, "transacao");
  expect(await controle.habilitados(T, E)).toEqual(
    new Map([
      ["a", false],
      ["b", true],
      ["pendente", false],
    ]),
  );
  expect(transacoes).toHaveBeenCalledTimes(1);
  expect(await controle.habilitados(T, "outra")).toEqual(
    new Map([
      ["a", true],
      ["b", false],
      ["pendente", false],
    ]),
  );
  expect(await controle.habilitados("00000000-0000-4000-8000-000000000099", E)).toEqual(
    new Map([
      ["a", true],
      ["b", false],
      ["pendente", false],
    ]),
  );
  expect(await controle.historico(T, E)).toHaveLength(2);
});

it("listar estados da integração não calcula comparáveis nem consulta anúncios", async () => {
  const { criarModuloIntegracoes } = await import("./index.ts");
  const { RadarMercado } = await import("@plataforma/mod-leiloes");
  const analise = vi
    .spyOn(RadarMercado.prototype, "consultar")
    .mockRejectedValue(Error("Análise não pertence à leitura de estados"));
  const referencias = vi
    .spyOn(RadarMercado.prototype, "referencias")
    .mockRejectedValue(Error("Anúncios não pertencem à leitura de estados"));
  try {
    const m = criarModuloIntegracoes({
      repositorio: new RegistrosMemoria(),
      resolverEmpresa: async () => ({ id: E, nome: "Empresa fictícia" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: false,
      fontesMercado: [{ id: "fonte", nome: "Fonte", coletar: vi.fn() }],
    });
    const lista = await m.coletas.listar(T, E);
    expect(lista.find((c) => c.id === "fonte")).toMatchObject({ habilitado: true, ultimaExecucao: null });
    expect(analise).not.toHaveBeenCalled();
    expect(referencias).not.toHaveBeenCalled();
  } finally {
    analise.mockRestore();
    referencias.mockRestore();
  }
});
