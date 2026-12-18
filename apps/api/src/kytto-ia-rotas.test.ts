import { RegistrosMemoria } from "@plataforma/db";
import { configurarRepositorioKyttoIaDetalhamento } from "@plataforma/mod-construtora";
import fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarConstrutoraAvancadaRotas } from "./construtora-avancada-rotas.ts";

const T1 = "00000000-0000-4000-8000-000000000001";
const E1 = "00000000-0000-4000-8000-0000000000e1";

const sessaoEngenharia: Sessao = {
  tenantId: T1,
  empresaId: E1,
  usuarioId: "rodrigo.goncalves@kytto.com.br",
  permissoes: ["*", "construtora.ler", "construtora.orcar", "construtora.planejar"],
  site: "guimaraes",
  expiraEm: Date.now() + 3_600_000,
};

async function montarApp() {
  const repo = new RegistrosMemoria();
  configurarRepositorioKyttoIaDetalhamento(repo);

  const app = fastify();
  await registrarConstrutoraAvancadaRotas(app, async (req) => {
    const auth = req.headers.authorization;
    if (auth === "Bearer token-valido") return sessaoEngenharia;
    return null;
  });
  return app;
}

describe("Rotas Fastify KyttoIA - Importação de Projetos, Detalhamento e Cotações", () => {
  it("GET /api/construtora/kytto-ia/predefinidos - deve retornar lista de projetos prontos para homologação", async () => {
    const app = await montarApp();
    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/kytto-ia/predefinidos",
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.projetos.length).toBeGreaterThanOrEqual(3);
    expect(body.projetos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ nome: expect.stringContaining("Residencial Tarumã") }),
        expect.objectContaining({ nome: expect.stringContaining("Casa Popular"), areaConstruidaM2: 48 }),
      ]),
    );
  });

  it("POST /api/construtora/kytto-ia/importar-detalhar - deve processar memorial/IFC, detalhar insumos e cotar fretes", async () => {
    const app = await montarApp();
    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/kytto-ia/importar-detalhar",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        nomeProjeto: "Residencial Tarumã - Casa 15 Tangará",
        areaConstruidaM2: 140.0,
        cidadeDestino: "Tangará da Serra",
        ufDestino: "MT",
        padraoConstrucao: "padrao",
        formatoArquivo: "IFC",
        nomeArquivoOrigem: "Taruma_Casa15_BIM.ifc",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.projeto).toBeDefined();
    expect(body.projeto.id).toMatch(/^KYTTO-PROJ-/);
    expect(body.projeto.itens.length).toBeGreaterThanOrEqual(12);
    expect(body.projeto.resumoFinanceiro.totalGeralCentavos).toBeGreaterThan(0);
  });

  it("POST /api/construtora/kytto-ia/ajustar-marca-modelo - deve recalcular insumo ao trocar de marca", async () => {
    const app = await montarApp();

    // 1. Importa projeto
    const importRes = await app.inject({
      method: "POST",
      url: "/api/construtora/kytto-ia/importar-detalhar",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        nomeProjeto: "Sobrado Teste",
        areaConstruidaM2: 200.0,
      },
    });
    const { projeto } = JSON.parse(importRes.body);
    const itemAlvo = projeto.itens[0];
    const novaOpcao = itemAlvo.opcoesDisponiveis[1];

    // 2. Ajusta marca/modelo
    const ajusteRes = await app.inject({
      method: "POST",
      url: "/api/construtora/kytto-ia/ajustar-marca-modelo",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        projetoId: projeto.id,
        itemId: itemAlvo.id,
        novaOpcaoId: novaOpcao.id,
      },
    });

    expect(ajusteRes.statusCode).toBe(200);
    const body = JSON.parse(ajusteRes.body);
    expect(body.ok).toBe(true);
    const itemAtualizado = body.projeto.itens.find((i: any) => i.id === itemAlvo.id);
    expect(itemAtualizado.marcaAtual).toBe(novaOpcao.marca);
    expect(itemAtualizado.modeloAtual).toBe(novaOpcao.modelo);
  });

  it("POST /api/construtora/kytto-ia/aplicar-padrao-global - deve trocar padrão de todos os insumos da obra", async () => {
    const app = await montarApp();

    const importRes = await app.inject({
      method: "POST",
      url: "/api/construtora/kytto-ia/importar-detalhar",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        nomeProjeto: "Casa Padrao",
        areaConstruidaM2: 120.0,
        padraoConstrucao: "padrao",
      },
    });
    const { projeto } = JSON.parse(importRes.body);

    const padraoRes = await app.inject({
      method: "POST",
      url: "/api/construtora/kytto-ia/aplicar-padrao-global",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        projetoId: projeto.id,
        novoPadrao: "premium",
      },
    });

    expect(padraoRes.statusCode).toBe(200);
    const body = JSON.parse(padraoRes.body);
    expect(body.ok).toBe(true);
    expect(body.projeto.padraoConstrucao).toBe("premium");
  });

  it("POST /api/construtora/kytto-ia/gerar-requisicoes - deve gerar requisições de compras para suprimentos", async () => {
    const app = await montarApp();

    const importRes = await app.inject({
      method: "POST",
      url: "/api/construtora/kytto-ia/importar-detalhar",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        nomeProjeto: "Residencial Florais",
        areaConstruidaM2: 160.0,
      },
    });
    const { projeto } = JSON.parse(importRes.body);

    const reqRes = await app.inject({
      method: "POST",
      url: "/api/construtora/kytto-ia/gerar-requisicoes",
      headers: { authorization: "Bearer token-valido" },
      payload: {
        projetoId: projeto.id,
        itensIds: [projeto.itens[0].id, projeto.itens[1].id],
      },
    });

    expect(reqRes.statusCode).toBe(200);
    const body = JSON.parse(reqRes.body);
    expect(body.ok).toBe(true);
    expect(body.totalRequisicoesCriadas).toBe(2);
  });
});
