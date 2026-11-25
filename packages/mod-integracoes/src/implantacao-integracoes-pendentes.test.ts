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
  it("em produção, listar não marca como validada o que não foi verificado", async () => {
    const repo = new RegistrosMemoria();
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify([{ id: 5107958, nome: "Tangará da Serra" }])));
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      requisitar: fetcher,
      modoProducao: true,
    });
    const lista = await m.router.createCaller(contexto()).listar({ site: "casanova" });
    const sinc = lista.find((i) => i.id === "sincronizacao-interna");
    expect(sinc?.estado).toBe("pendente");
    expect(sinc?.detalhe).toContain("sem verificação");
    expect(lista.find((i) => i.id === "ia")?.estado).toBe("configurada");
  });

  it("status da sincronização é só leitura: não cria registros", async () => {
    const repo = new RegistrosMemoria();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
    });
    const status = await m.router.createCaller(contexto()).sincronizacaoSistemas.status({ site: "casanova" });
    expect(status.totalEventosTrafegados).toBe(0);
    expect(await repo.transacao(T, (tx) => tx.listar("copia_segura_sistemas", E))).toHaveLength(0);
  });

  it("sincronizar e simular não gravam pessoas nem valores de exemplo", async () => {
    const repo = new RegistrosMemoria();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
    });
    const api = m.router.createCaller(contexto());
    for (const r of [
      await api.sincronizacaoSistemas.sincronizar({ site: "casanova", sistema: "ambos" }),
      await api.sincronizacaoSistemas.simular({ site: "casanova", sistema: "beneficiarios" }),
    ]) {
      expect(r.ok).toBe(false);
      expect(r.eventosEmitidos).toHaveLength(0);
      expect(r.aviso).toBeTruthy();
    }
    expect(await repo.transacao(T, (tx) => tx.listar("copia_segura_sistemas", E))).toHaveLength(0);
  });

  it("procedimento coletas.ativarTodas e metricas habilitam e reportam 100% dos coletores ativos", async () => {
    const repo = new RegistrosMemoria();
    const m = criarModuloIntegracoes({
      repositorio: repo,
      resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      coletoresAdicionais: [
        { id: "suprimentos_todimo", nome: "Todimo MT", grupo: "publica", executar: async () => 20 },
        { id: "suprimentos_bigolin", nome: "Bigolin TGA", grupo: "publica", executar: async () => 15 },
      ],
    });

    const api = m.router.createCaller(contexto());
    const res = await api.coletas.ativarTodas({ site: "casanova", confirmado: true });
    expect(res.habilitados.length).toBeGreaterThanOrEqual(2);

    const metricas = await api.coletas.metricas({ site: "casanova" });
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
      resolverEmpresa: async () => ({ id: E, nome: "Casa Nova Imóveis" }),
      pendenciasFiscal: () => [],
      feedValido: async () => true,
      iaConfigurada: true,
      agora: () => agora,
    });

    const api = m.router.createCaller(contexto());
    const enriquecida = await api.prospeccao.enriquecer({ site: "casanova", cnpj: "11.222.333/0001-81" });
    expect(enriquecida.cnpj).toBe("11222333000181");
    expect(enriquecida.segmento).toContain("Agronegócio");
    expect(enriquecida.scoreAfinidade).toBeGreaterThanOrEqual(90);
    expect(enriquecida.faixaCapital).toContain("Superior a R$ 1.000.000");
  });
});
