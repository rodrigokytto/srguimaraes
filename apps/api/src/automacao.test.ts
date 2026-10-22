import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { montarAutomacao } from "./automacao.ts";

type Config = Parameters<typeof montarAutomacao>[0];
const tenantId = "00000000-0000-4000-8000-000000000001",
  empresaId = "00000000-0000-4000-8000-000000000002";
function configurar(analista?: Config["analista"]): Config {
  return {
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: empresaId, nome: "Empresa de teste" }),
    analista,
    dados: {
      cerebro: {
        consultar: async () => ({
          nos: [{ rotulo: "Nome privado de teste" }],
          arestas: [],
          totalNos: 1,
          totalArestas: 0,
          qualidade: { isolados: 1, orfas: 0, baixaConfianca: 0, rejeitados: 0, origemCompleta: true },
        }),
      },
    } as unknown as Config["dados"],
    fiscal: {
      router: {
        createCaller: () => ({
          resumo: async () => ({
            recibos: [{ estado: "rascunho", pagador: { nome: "Pagador privado de teste" } }],
            notas: [],
            pendenciasNfse: ["Certificado pendente"],
            ambienteFiscal: "homologacao",
          }),
        }),
      },
    } as unknown as Config["fiscal"],
    integracoes: {
      coletas: { executarAdicionais: vi.fn(async () => []) },
      verificarPublica: vi.fn(async () => ({ estado: "validada" })),
      diagnosticar: async () => ({
        origem: "configuracoes_e_verificacoes",
        consultaExternaExecutada: false,
        resumo: { total: 1, falhas: 0, pendentes: 0, semResponsavel: 1 },
        prioridades: [{ id: "ibge", estado: "configurada", motivos: ["Verificação pendente"] }],
      }),
      listar: async () => [{ id: "ibge", estado: "validada", verificadaEm: "2026-10-21T12:00:00Z", pendencias: [] }],
    } as unknown as Config["integracoes"],
    imobiliaria: {} as Config["imobiliaria"],
  };
}
const ctx = {
  tenantId,
  empresaId,
  site: "teste",
  ator: "teste",
  permissoes: ["dados.ler", "integracoes.verificar", "integracoes.ler", "fiscal.ler", "ia.usar"],
};
describe("Analista verificável", () => {
  it("usa somente indicadores agregados, cita as fontes e não executa recomendações", async () => {
    const analisar = vi.fn(async (_tenant: string, _prompt: string) => ({
      texto: "Há uma entidade sem relação [grafo]. Confira a origem.",
      modeloId: "modelo-teste",
      provedorId: "proprio",
    }));
    const config = configurar(analisar);
    const a = montarAutomacao(config);
    const j = await a.motor.enfileirar(ctx, "analista_diretoria", "teste-analise");
    for (let i = 0; i < 4; i++) await a.motor.processarUma(tenantId, empresaId);
    const final = await a.motor.obter(tenantId, empresaId, j.id);
    expect(final?.estado).toBe("concluida");
    expect(analisar).toHaveBeenCalledTimes(1);
    expect(config.integracoes.verificarPublica).not.toHaveBeenCalled();
    expect(final?.resultados.conexoes).toMatchObject({
      origem: "configuracoes_e_verificacoes",
      consultaExternaExecutada: false,
    });
    const prompt = analisar.mock.calls[0]?.[1];
    expect(prompt).toContain('"entidades":1');
    expect(prompt).not.toContain("Nome privado de teste");
    expect(prompt).not.toContain("Pagador privado de teste");
    expect(final?.resultados.sintese).toMatchObject({
      provedor: "proprio",
      efeitosExecutados: false,
      fontes: ["grafo", "integracoes", "documentos"],
    });
  });
  it("sem modelo configurado, não simula uma análise nem enfileira o analista", async () => {
    const a = montarAutomacao(configurar());
    expect(a.motor.catalogo().find((f) => f.id === "analista_diretoria")?.pendencia).toContain("modelo");
    await expect(a.motor.enfileirar(ctx, "analista_diretoria", "teste-sem-modelo")).rejects.toThrow("modelo");
  });
});

it("sentinela consulta fontes pelo controle central sem contornar desabilitação ou rotina diária", async () => {
  const config = configurar();
  const a = montarAutomacao(config);
  const j = await a.motor.enfileirar(ctx, "sentinela_integracoes", "teste-controle-coletas");
  for (let i = 0; i < 3; i++) await a.motor.processarUma(tenantId, empresaId);
  expect((await a.motor.obter(tenantId, empresaId, j.id))?.estado).toBe("concluida");
  expect(config.integracoes.coletas.executarAdicionais).toHaveBeenCalledWith(tenantId, empresaId, ["ibge", "bcb"]);
  expect(config.integracoes.verificarPublica).not.toHaveBeenCalled();
});

it("painel consulta só áreas permitidas, isola falha e não chama modelo", async () => {
  const analista = vi.fn();
  const mercado = vi.fn(async () => ({
    anuncios: 12,
    referenciasExternas: 3,
    sinaisParaRevisao: 0,
    fontesComFalha: 1,
    semComparaveis: 4,
  }));
  const financeiro = vi.fn(async () => {
    throw Error("Sentinela privada de erro");
  });
  const otica = vi.fn();
  const a = montarAutomacao({ ...configurar(analista), fontesEspecialistas: { mercado, financeiro, otica } });
  const caller = (permissoes: string[]) =>
    a.router.createCaller({
      tenantId,
      usuarioId: "teste",
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  await expect(caller(["integracoes.ler"]).prioridades({ site: "teste" })).rejects.toThrow();
  const r = await caller(["automacao.ler", "integracoes.ler", "portal.financeiro"]).prioridades({ site: "teste" });
  expect(r.areas.map((a) => a.area)).toEqual(["financeiro", "mercado"]);
  expect(r.areas[0]?.estado).toBe("indisponivel");
  expect(JSON.stringify(r)).not.toContain("Sentinela privada");
  expect(mercado).toHaveBeenCalledWith(tenantId, empresaId);
  expect(otica).not.toHaveBeenCalled();
  expect(analista).not.toHaveBeenCalled();
});
