import { RegistrosMemoria } from "@plataforma/db";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import {
  automacoesConstrutoraHabilitadas,
  criarMotorAutomacoes,
  iniciarAgendadorAutomacoes,
  registrarConstrutoraAutomacoesRotas,
  rodarCicloAutomacoes,
} from "./construtora-automacoes-rotas.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8000-0000000000b1";
const sessoes: Record<string, Sessao> = {
  "Bearer eng": {
    tenantId: TENANT,
    usuarioId: "u-eng",
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
    permissoes: [
      "construtora.ler",
      "construtora.orcar",
      "construtora.planejar",
      "construtora.diario",
      "construtora.medir",
      "construtora.aprovar_medicao",
    ],
  },
  "Bearer mestre": {
    tenantId: TENANT,
    usuarioId: "u-mestre",
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
    permissoes: ["construtora.ler", "construtora.diario", "construtora.medir"],
  },
  "Bearer sem": {
    tenantId: TENANT,
    usuarioId: "u-sem",
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
    permissoes: ["crm.comercial.ler"],
  },
  "Bearer admin": {
    tenantId: TENANT,
    usuarioId: "u-admin",
    site: "guimaraes",
    expiraEm: Date.now() + 60_000,
    permissoes: ["*"],
  },
};
const H = (who = "eng") => ({ authorization: `Bearer ${who}` });

async function montar(opcoes: { escrita?: boolean } = {}) {
  const repo = new RegistrosMemoria();
  const agora = () => new Date("2026-12-15T12:00:00Z");
  const motor = criarMotorAutomacoes(repo, agora);
  await repo.transacao(TENANT, (tx) =>
    tx.salvar("obra", "OB-1", EMPRESA, {
      id: "OB-1",
      empresaId: EMPRESA,
      nome: "Residencial Guimarães Prime",
      codigo: "OB-01",
      status: "em_andamento",
      inicioPrevisto: "2026-11-01",
      fimPrevisto: "2026-12-01",
      inicioReal: "2026-11-01",
      responsavelTecnico: { nome: "Eng", registro: "CREA-MT 1" },
      historicoStatus: [],
    }),
  );
  const app = Fastify();
  const anterior = { token: process.env.AGENDADOR_TOKEN, agendador: process.env.CONSTRUTORA_AUTOMACOES_AGENDADOR };
  Object.assign(process.env, { AGENDADOR_TOKEN: "tok-agendador", CONSTRUTORA_AUTOMACOES_AGENDADOR: "1" });
  await registrarConstrutoraAutomacoesRotas(app, {
    sessao: async (c) => (c ? (sessoes[c] ?? null) : null),
    repositorio: repo,
    motor,
    agora,
    resolverEmpresa: () => EMPRESA,
    resolverSite: async (site) => (site === "guimaraes" ? { tenantId: TENANT } : null),
    mcpEscritaHabilitada: () => opcoes.escrita === true,
  });
  return {
    app,
    repo,
    motor,
    restaurar: () => {
      for (const [k, v] of [
        ["AGENDADOR_TOKEN", anterior.token],
        ["CONSTRUTORA_AUTOMACOES_AGENDADOR", anterior.agendador],
      ] as const) {
        if (v === undefined) delete process.env[k];
        else process.env[k] = v;
      }
    },
  };
}

let ctx: Awaited<ReturnType<typeof montar>>;
let app: FastifyInstance;
afterEach(async () => {
  await app?.close();
  ctx?.restaurar();
});

describe("HTTP: autenticação e leitura", () => {
  beforeEach(async () => {
    ctx = await montar();
    app = ctx.app;
  });

  it("401 sem sessão, 403 sem permissão, 200 com permissão", async () => {
    expect((await app.inject({ method: "GET", url: "/api/construtora/automacoes" })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "GET", url: "/api/construtora/automacoes", headers: H("sem") })).statusCode,
    ).toBe(403);
    const r = await app.inject({ method: "GET", url: "/api/construtora/automacoes", headers: H() });
    expect(r.statusCode).toBe(200);
    const b = r.json();
    expect(b.ok).toBe(true);
    expect(b.rotinas).toHaveLength(20);
    expect(b.resumo.habilitadas).toBe(20);
  });

  it("executa uma rotina e expõe pendência, histórico e status", async () => {
    const ex = await app.inject({
      method: "POST",
      url: "/api/construtora/automacoes/obra_prazo_vencido/executar",
      headers: H(),
      payload: {},
    });
    expect(ex.statusCode).toBe(200);
    expect(ex.json()).toMatchObject({ ok: true, executada: true, status: "ok", pendencias: 1, criticas: 1 });
    const pend = (
      await app.inject({
        method: "GET",
        url: "/api/construtora/automacoes/pendencias?severidade=critica",
        headers: H(),
      })
    ).json();
    expect(pend).toMatchObject({ total: 1, criticas: 1 });
    expect(pend.pendencias[0].obraNome).toBe("Residencial Guimarães Prime");
    const hist = (
      await app.inject({
        method: "GET",
        url: "/api/construtora/automacoes/historico?rotinaId=obra_prazo_vencido",
        headers: H(),
      })
    ).json();
    expect(hist.execucoes).toHaveLength(1);
    expect(hist.execucoes[0]).toMatchObject({ origem: "manual", ator: "u-eng", status: "ok" });
    const st = (await app.inject({ method: "GET", url: "/api/construtora/automacoes", headers: H() })).json();
    expect(st.resumo).toMatchObject({ execucoes24h: 1, ok24h: 1, taxaSucesso24h: 100 });
    expect(st.rotinas.find((r: { id: string }) => r.id === "obra_prazo_vencido").saude).toBe("ok");
  });

  it("rotina de recebível exige construtora.vender; mestre recebe 403", async () => {
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/automacoes/recebivel_vencido/executar",
      headers: H("mestre"),
      payload: {},
    });
    expect(r.statusCode).toBe(403);
    expect(r.json().erro).toContain("construtora.vender");
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/construtora/automacoes/recebivel_vencido/executar",
          headers: H("admin"),
          payload: {},
        })
      ).statusCode,
    ).toBe(200);
  });

  it("rotina inexistente é 404 e parâmetros inválidos são 400", async () => {
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/construtora/automacoes/nao_existe/executar",
          headers: H(),
          payload: {},
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/construtora/automacoes/pendencias?severidade=grave",
          headers: H(),
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (await app.inject({ method: "GET", url: "/api/construtora/automacoes/historico?limite=9999", headers: H() }))
        .statusCode,
    ).toBe(400);
  });

  it("execução com chave de idempotência registra o ator com a chave", async () => {
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/automacoes/diario_obra_pendente/executar",
      headers: H(),
      payload: { chaveIdempotencia: "lote-2026-12-15-abc", modo: "simulado" },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ status: "simulado", executada: true });
    expect(r.json().execucao.ator).toBe("u-eng#lote-2026-12-15-abc");
  });

  it("PATCH configura habilitada, modo e intervalo; valida intervalo mínimo", async () => {
    const off = await app.inject({
      method: "PATCH",
      url: "/api/construtora/automacoes/boletim_executivo_semanal",
      headers: H(),
      payload: { habilitada: false, modo: "simulado" },
    });
    expect(off.statusCode).toBe(200);
    expect(off.json().config).toMatchObject({ habilitada: false, modo: "simulado", atualizadoPor: "u-eng" });
    const invalido = await app.inject({
      method: "PATCH",
      url: "/api/construtora/automacoes/boletim_executivo_semanal",
      headers: H(),
      payload: { intervaloMin: 5 },
    });
    expect(invalido.statusCode).toBe(400);
    expect(invalido.json().erro).toContain("Intervalo mínimo");
    const vazio = await app.inject({
      method: "PATCH",
      url: "/api/construtora/automacoes/boletim_executivo_semanal",
      headers: H(),
      payload: {},
    });
    expect(vazio.statusCode).toBe(400);
    const ok = await app.inject({
      method: "PATCH",
      url: "/api/construtora/automacoes/boletim_executivo_semanal",
      headers: H(),
      payload: { habilitada: true, intervaloMin: 2880 },
    });
    expect(ok.json().config).toMatchObject({ habilitada: true, modo: "simulado", intervaloMin: 2880 });
  });

  it("tick roda tudo e boletins ficam disponíveis", async () => {
    const t = (
      await app.inject({ method: "POST", url: "/api/construtora/automacoes/tick", headers: H(), payload: {} })
    ).json();
    expect(t.ok).toBe(true);
    expect(t.executadas).toBe(20);
    const b = (await app.inject({ method: "GET", url: "/api/construtora/automacoes/boletins", headers: H() })).json();
    expect(b.boletins).toHaveLength(1);
    expect(b.boletins[0]).toMatchObject({ obras: 1, obrasPrazoVencido: 1 });
  });
});

describe("agendador externo", () => {
  beforeEach(async () => {
    ctx = await montar();
    app = ctx.app;
  });

  it("exige token correto, site válido e roda o ciclo", async () => {
    const semToken = await app.inject({ method: "POST", url: "/api/construtora/automacoes/agendar", payload: {} });
    expect(semToken.statusCode).toBe(401);
    const errado = await app.inject({
      method: "POST",
      url: "/api/construtora/automacoes/agendar",
      headers: { "x-agendador-token": "errado" },
      payload: {},
    });
    expect(errado.statusCode).toBe(401);
    const site = await app.inject({
      method: "POST",
      url: "/api/construtora/automacoes/agendar",
      headers: { "x-agendador-token": "tok-agendador" },
      payload: { site: "inexistente" },
    });
    expect(site.statusCode).toBe(404);
    const ok = await app.inject({
      method: "POST",
      url: "/api/construtora/automacoes/agendar",
      headers: { "x-agendador-token": "tok-agendador" },
      payload: { site: "guimaraes" },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().resumo[0]).toMatchObject({ tenantId: TENANT, empresaId: EMPRESA, executadas: 20, erros: 0 });
  });

  it("agendador desabilitado responde 409", async () => {
    process.env.CONSTRUTORA_AUTOMACOES_AGENDADOR = "0";
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/automacoes/agendar",
      headers: { "x-agendador-token": "tok-agendador" },
      payload: {},
    });
    expect(r.statusCode).toBe(409);
  });

  it("ciclo em processo e iniciarAgendadorAutomacoes respeitam limite e habilitado", async () => {
    const resumo = await rodarCicloAutomacoes(ctx.motor, [{ tenantId: TENANT, empresaId: EMPRESA }]);
    expect(resumo[0]?.executadas).toBe(20);
    const desligado = iniciarAgendadorAutomacoes(ctx.motor, async () => [], {
      habilitado: () => false,
      log: () => undefined,
    });
    await desligado.rodar();
    desligado.parar();
  });
});

describe("MCP da Construtora", () => {
  const chamar = (body: unknown, who = "eng") =>
    app.inject({ method: "POST", url: "/api/construtora/mcp", headers: H(who), payload: body as never });

  it("401 sem sessão e 405 em GET", async () => {
    ctx = await montar();
    app = ctx.app;
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/construtora/mcp",
          payload: { jsonrpc: "2.0", id: 1, method: "ping" },
        })
      ).statusCode,
    ).toBe(401);
    expect((await app.inject({ method: "GET", url: "/api/construtora/mcp", headers: H() })).statusCode).toBe(405);
  });

  it("initialize, ping, listar somente leitura e chamar pendências", async () => {
    ctx = await montar();
    app = ctx.app;
    const init = (await chamar({ jsonrpc: "2.0", id: 1, method: "initialize" })).json();
    expect(init.result.serverInfo.name).toBe("guimaraes-construtora-mcp");
    expect(init.result.capabilities.tools).toBeDefined();
    expect((await chamar({ jsonrpc: "2.0", id: 2, method: "ping" })).json().result).toEqual({});
    const lista = (await chamar({ jsonrpc: "2.0", id: 3, method: "tools/list" })).json();
    const nomes = lista.result.tools.map((t: { name: string }) => t.name);
    expect(nomes).toEqual([
      "rotinas.listar",
      "automacoes.status",
      "automacoes.pendencias",
      "automacoes.historico",
      "automacoes.boletins",
    ]);
    expect(lista.result.tools[0].annotations.readOnlyHint).toBe(true);
    expect(lista.result.tools[0].inputSchema.type).toBe("object");
    await ctx.motor.executar(TENANT, EMPRESA, "obra_prazo_vencido");
    const pend = (
      await chamar({
        jsonrpc: "2.0",
        id: 4,
        method: "tools/call",
        params: { name: "automacoes.pendencias", arguments: { limite: 5 } },
      })
    ).json();
    expect(pend.result.isError).toBeFalsy();
    expect(JSON.parse(pend.result.content[0].text)).toHaveLength(1);
    const rot = (
      await chamar({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "rotinas.listar", arguments: {} } })
    ).json();
    expect(JSON.parse(rot.result.content[0].text)).toHaveLength(20);
  });

  it("escrita desabilitada esconde e recusa automacoes.executar", async () => {
    ctx = await montar();
    app = ctx.app;
    const r = (
      await chamar({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: {
          name: "automacoes.executar",
          arguments: { rotinaId: "obra_prazo_vencido", chaveIdempotencia: "abc12345" },
        },
      })
    ).json();
    expect(r.result.isError).toBe(true);
    expect(r.result.content[0].text).toContain("desabilitada");
  });

  it("escrita habilitada executa com permissão, valida argumentos e respeita permissões", async () => {
    ctx = await montar({ escrita: true });
    app = ctx.app;
    const lista = (await chamar({ jsonrpc: "2.0", id: 1, method: "tools/list" })).json();
    expect(lista.result.tools.map((t: { name: string }) => t.name)).toContain("automacoes.executar");
    const exec = lista.result.tools.find((t: { name: string }) => t.name === "automacoes.executar");
    expect(exec.annotations.readOnlyHint).toBe(false);
    expect(exec.annotations.idempotentHint).toBe(true);
    const ok = (
      await chamar({
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "automacoes.executar",
          arguments: { rotinaId: "obra_prazo_vencido", chaveIdempotencia: "abc12345" },
        },
      })
    ).json();
    expect(ok.result.isError).toBeFalsy();
    expect(JSON.parse(ok.result.content[0].text)).toMatchObject({ status: "ok", pendencias: 1 });
    const invalido = (
      await chamar({
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: { name: "automacoes.executar", arguments: { rotinaId: "obra_prazo_vencido" } },
      })
    ).json();
    expect(invalido.result.isError).toBe(true);
    const semPermissao = (
      await chamar(
        {
          jsonrpc: "2.0",
          id: 4,
          method: "tools/call",
          params: {
            name: "automacoes.executar",
            arguments: { rotinaId: "recebivel_vencido", chaveIdempotencia: "abc12345" },
          },
        },
        "mestre",
      )
    ).json();
    expect(semPermissao.result.isError).toBe(true);
    expect(semPermissao.result.content[0].text).toContain("construtora.vender");
  });

  it("erros JSON-RPC: método desconhecido, requisição inválida e ferramenta inexistente", async () => {
    ctx = await montar();
    app = ctx.app;
    const m = (await chamar({ jsonrpc: "2.0", id: 9, method: "resources/list" })).json();
    expect(m.error.code).toBe(-32601);
    const inv = (await chamar({ jsonrpc: "1.0", id: 1, method: "ping" })).json();
    expect(inv.error.code).toBe(-32600);
    const t = (
      await chamar({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "sql.executar", arguments: {} } })
    ).json();
    expect(t.result.isError).toBe(true);
  });
});

describe("trava de site: automações somente Guimarães", () => {
  it("habilita por padrão (guimaraes) e desliga em outros sites", () => {
    expect(automacoesConstrutoraHabilitadas({} as NodeJS.ProcessEnv)).toBe(true);
    expect(automacoesConstrutoraHabilitadas({ IMOB_SITE_PADRAO: "guimaraes" } as NodeJS.ProcessEnv)).toBe(true);
    expect(automacoesConstrutoraHabilitadas({ IMOB_SITE_PADRAO: "casanova" } as NodeJS.ProcessEnv)).toBe(false);
    expect(
      automacoesConstrutoraHabilitadas({
        IMOB_SITE_PADRAO: "gama",
        CONSTRUTORA_AUTOMACOES_SITES: "guimaraes",
      } as NodeJS.ProcessEnv),
    ).toBe(false);
  });
});
