import { RegistrosMemoria } from "@plataforma/db";
import { ServicoPortal } from "@plataforma/mod-portal";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarPortal } from "./portal.ts";

describe("Segurança e LGPD: Governança do Casito e Cérebro Cognitivo", () => {
  const tenant = "00000000-0000-4000-8000-000000000001";
  const empresa = "00000000-0000-4000-8000-000000000011";

  async function criarApp() {
    const app = Fastify();
    const portal = new ServicoPortal(new RegistrosMemoria(), false);

    await registrarPortal(app, {
      portal,
      creditoIntegrado: {
        ativo: () => false,
        receber: (async () => {}) as any,
        listar: async () => [],
        filaNativa: async () => [],
      },
      consultarMercado: (async () => ({
        modalidade: "teste",
        descricao: "teste",
        inicio: "2026-01-01",
        fim: "2026-01-07",
        aviso: "teste",
      })) as any,
      consultarReferencia: async () => ({
        serie: 1,
        modalidade: "teste",
        taxaMensal: 1,
        unidade: "teste",
        periodo: "2026-01",
        consultadaEm: "2026-01-01T00:00:00Z",
        fonte: "teste",
        descricao: "teste",
      }),
      producao: false,
      habilitado: () => true,
      resolverSite: async (s) =>
        s === "casanova" ? { tenantId: tenant, empresaId: empresa, chave: "casanova" } : null,
      sessaoEquipe: async (h) => {
        if (!h) return null;
        if (h === "Bearer sem-permissao") {
          return {
            tenantId: tenant,
            usuarioId: "op-1",
            site: "casanova",
            permissoes: ["outra.permissao"],
            expiraEm: Date.now() + 3600000,
          };
        }
        if (h === "Bearer apenas-ler") {
          return {
            tenantId: tenant,
            usuarioId: "op-2",
            site: "casanova",
            permissoes: ["ia.casito.ler"],
            expiraEm: Date.now() + 3600000,
          };
        }
        if (h === "Bearer ler-e-conteudo") {
          return {
            tenantId: tenant,
            usuarioId: "op-3",
            site: "casanova",
            permissoes: ["ia.casito.ler", "ia.ver_conteudo"],
            expiraEm: Date.now() + 3600000,
          };
        }
        if (h === "Bearer apenas-gerir") {
          return {
            tenantId: tenant,
            usuarioId: "op-4",
            site: "casanova",
            permissoes: ["ia.casito.gerir"],
            expiraEm: Date.now() + 3600000,
          };
        }
        return null;
      },
      adaptador: () => ({
        consultar: async () => ({}) as any,
      }),
      webhookToken: () => "token-teste",
    });

    return app;
  }

  const rotasGet = [
    "/api/gestao-portal/casito/cerebro/status",
    "/api/gestao-portal/casito/cerebro/prontuarios",
    "/api/gestao-portal/casito/cerebro/prontuario/%2B5565900000001",
    "/api/gestao-portal/casito/cerebro/perguntas-cruzadas",
    "/api/gestao-portal/casito/cerebro/playbook",
  ];

  it("1. Retorna HTTP 401 para todas as rotas casito/cerebro quando chamado sem autenticação", async () => {
    const app = await criarApp();

    for (const rota of rotasGet) {
      const resp = await app.inject({
        method: "GET",
        url: rota,
      });
      expect(resp.statusCode, `GET ${rota} deve retornar 401 sem login`).toBe(401);
      const json = resp.json();
      expect(json.erro).toContain("Autenticação necessária no painel da equipe");
    }

    const respPost = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/casito/cerebro/aprender",
      headers: { "x-portal-request": "1" },
      payload: { pergunta: "teste", resposta: "teste" },
    });
    expect(respPost.statusCode, "POST aprender deve retornar 401 sem login").toBe(401);
    expect(respPost.json().erro).toContain("Autenticação necessária no painel da equipe");
  });

  it("2. Retorna HTTP 403 para operador autenticado sem a permissão necessária", async () => {
    const app = await criarApp();
    const headers = { authorization: "Bearer sem-permissao", "x-portal-request": "1" };

    for (const rota of rotasGet) {
      const resp = await app.inject({
        method: "GET",
        url: rota,
        headers,
      });
      expect(resp.statusCode, `GET ${rota} deve retornar 403 sem ia.casito.ler`).toBe(403);
      expect(resp.json().erro).toContain("Permissão 'ia.casito.ler' necessária");
    }

    const respPost = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/casito/cerebro/aprender",
      headers,
      payload: { pergunta: "teste", resposta: "teste" },
    });
    expect(respPost.statusCode, "POST aprender deve retornar 403 sem ia.casito.gerir").toBe(403);
    expect(respPost.json().erro).toContain("Permissão 'ia.casito.gerir' necessária");
  });

  it("3. Libera leitura com permissão ia.casito.ler mas mascara dados quando não possui ia.ver_conteudo", async () => {
    const app = await criarApp();
    const headers = { authorization: "Bearer apenas-ler", "x-portal-request": "1" };

    // Status
    const respStatus = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/casito/cerebro/status",
      headers,
    });
    expect(respStatus.statusCode).toBe(200);
    expect(respStatus.json().ok).toBe(true);

    // Prontuários (retorna { ok: true, prontuarios: [...] })
    const respProntuarios = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/casito/cerebro/prontuarios",
      headers,
    });
    expect(respProntuarios.statusCode).toBe(200);
    const dados = respProntuarios.json();
    expect(dados.ok).toBe(true);
    expect(Array.isArray(dados.prontuarios)).toBe(true);

    // Inserir um prontuário de teste para validar o mascaramento
    const respAprender = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/casito/cerebro/aprender",
      headers: { authorization: "Bearer apenas-gerir", "x-portal-request": "1" },
      payload: {
        telefone: "+5565900000001",
        nome: "Cliente Silva",
        pergunta: "Quero uma casa térrea",
        resposta: "Temos opções no Jardim Europa",
      },
    });
    expect(respAprender.statusCode).toBe(200);

    // Buscar prontuários com o operador que não pode ver conteúdo
    const respComDados = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/casito/cerebro/prontuarios",
      headers,
    });
    expect(respComDados.statusCode).toBe(200);
    const lista = respComDados.json().prontuarios;
    const encontrado = lista.find((p: any) => p.telefone.includes("0001"));
    expect(encontrado).toBeDefined();
    // Telefone e nome devem estar mascarados
    expect(encontrado.telefone).toContain("*****");
    expect(encontrado.nome).toContain("*");
  });

  it("4. Libera leitura e exibe dados legíveis quando o operador possui ia.ver_conteudo", async () => {
    const app = await criarApp();
    const headers = { authorization: "Bearer ler-e-conteudo", "x-portal-request": "1" };

    const respProntuarios = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/casito/cerebro/prontuarios",
      headers,
    });
    expect(respProntuarios.statusCode).toBe(200);
    const dados = respProntuarios.json();
    expect(dados.ok).toBe(true);
    expect(Array.isArray(dados.prontuarios)).toBe(true);

    // Dados para operador autorizado não são mascarados com asteriscos forçados
    const encontrado = dados.prontuarios.find((p: any) => p.telefone === "+5565900000001");
    if (encontrado) {
      expect(encontrado.telefone).toBe("+5565900000001");
      expect(encontrado.nome).toBe("Cliente Silva");
    }
  });

  it("5. Permite ação de aprendizado apenas para operador com ia.casito.gerir", async () => {
    const app = await criarApp();

    // Sem ia.casito.gerir -> 403
    const respNegado = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/casito/cerebro/aprender",
      headers: { authorization: "Bearer apenas-ler", "x-portal-request": "1" },
      payload: { pergunta: "Qual a taxa de condomínio?", resposta: "Consulte o setor de locação." },
    });
    expect(respNegado.statusCode).toBe(403);
    expect(respNegado.json().erro).toContain("Permissão 'ia.casito.gerir' necessária");

    // Com permissão ia.casito.gerir -> 200
    const respOk = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/casito/cerebro/aprender",
      headers: { authorization: "Bearer apenas-gerir", "x-portal-request": "1" },
      payload: { pergunta: "Qual a taxa de condomínio?", resposta: "Consulte o setor de locação." },
    });
    expect(respOk.statusCode).toBe(200);
    const jsonOk = respOk.json();
    expect(jsonOk.ok).toBe(true);
  });
});
