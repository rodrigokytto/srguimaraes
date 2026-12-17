import { BarramentoMemoria, type FerramentaAgente, RegistroServicos } from "@plataforma/modulo-sdk";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import type { Sessao } from "./acesso.ts";
import { catalogoFerramentas, ferramentasMcp, mcpInternoLigado, registrarMcpInterno } from "./mcp-interno.ts";

// Servidor MCP interno: as mesmas ferramentas de /agentes/ferramentas, com login, permissão, empresa e trilha.
const TENANT_A = "11111111-1111-4111-8111-111111111111";
const TENANT_B = "22222222-2222-4222-8222-222222222222";
const EMPRESA_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const EMPRESA_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function sessao(p: Partial<Sessao> & { permissoes: string[] }): Sessao {
  return { tenantId: TENANT_A, usuarioId: "u-a", site: "guimaraes", expiraEm: Date.now() + 3600_000, ...p };
}

const SESSOES: Record<string, Sessao> = {
  "Bearer analista-a": sessao({ permissoes: ["credito.ler", "credito.analisar"] }),
  "Bearer consulta-a": sessao({ usuarioId: "u-c", permissoes: ["imobiliaria.ler"] }),
  "Bearer analista-b": sessao({
    tenantId: TENANT_B,
    usuarioId: "u-b",
    site: "outra",
    permissoes: ["credito.ler", "credito.analisar"],
  }),
};

function ferramentas(chamadas: { nome: string; tenantId: string; entrada: unknown }[]): FerramentaAgente[] {
  const registrar = (nome: string) => async (ctx: { tenantId: string }, entrada: unknown) => {
    chamadas.push({ nome, tenantId: ctx.tenantId, entrada });
    return { ok: true, tenant: ctx.tenantId };
  };
  return [
    {
      nome: "credito_diligencia_dossie",
      descricao: "Situação das fontes do dossiê.",
      entrada: z.object({ numero: z.string() }),
      permissao: "credito.analisar",
      efeitoColateral: false,
      executar: registrar("credito_diligencia_dossie"),
    },
    {
      nome: "imobiliaria_buscar_imoveis",
      descricao: "Busca imóveis publicados.",
      entrada: z.object({ site: z.string(), termo: z.string().optional() }),
      permissao: "imobiliaria.ler",
      efeitoColateral: false,
      executar: registrar("imobiliaria_buscar_imoveis"),
    },
    {
      nome: "crm_resumo_empresa",
      descricao: "Resumo de uma empresa.",
      entrada: z.object({ empresaId: z.string().uuid() }),
      permissao: "credito.ler",
      efeitoColateral: false,
      executar: registrar("crm_resumo_empresa"),
    },
    {
      nome: "credito_consultar_bureau",
      descricao: "Consulta paga (só na tela).",
      entrada: z.object({ pessoaId: z.string() }),
      permissao: "credito.analisar",
      efeitoColateral: false,
      fontePaga: true,
      executar: registrar("credito_consultar_bureau"),
    },
    {
      nome: "canais_enviar_resposta",
      descricao: "Envia mensagem ao cliente.",
      entrada: z.object({ texto: z.string() }),
      permissao: "credito.ler",
      efeitoColateral: true,
      executar: registrar("canais_enviar_resposta"),
    },
  ];
}

async function montar(
  opcoes: { moderar?: (papel: "entrada" | "saida", texto: string) => Promise<{ acao: string }> } = {},
) {
  const chamadas: { nome: string; tenantId: string; entrada: unknown }[] = [];
  const eventos = new BarramentoMemoria();
  const auditoria: { tenantId: string; dados: Record<string, unknown> }[] = [];
  eventos.assinar<Record<string, unknown>>("agente.acao.executada", async (e) => {
    auditoria.push({ tenantId: e.tenantId, dados: e.dados });
  });
  const lista = ferramentas(chamadas);
  const app = Fastify();
  await registrarMcpInterno(app, {
    ferramentas: lista,
    sessao: async (cab) => SESSOES[cab ?? ""] ?? null,
    empresaDaSessao: async (s) => (s.site === "guimaraes" ? EMPRESA_A : s.site === "outra" ? EMPRESA_B : null),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
    ...(opcoes.moderar ? { moderar: opcoes.moderar } : {}),
  });
  return { app, chamadas, auditoria, lista };
}

const CABECALHOS = { accept: "application/json, text/event-stream", "content-type": "application/json" };

async function rpc(
  app: Awaited<ReturnType<typeof montar>>["app"],
  token: string | null,
  method: string,
  params: Record<string, unknown> = {},
) {
  const r = await app.inject({
    method: "POST",
    url: "/mcp",
    headers: { ...CABECALHOS, ...(token ? { authorization: `Bearer ${token}` } : {}) },
    payload: { jsonrpc: "2.0", id: 1, method, params },
  });
  return { status: r.statusCode, corpo: r.payload ? JSON.parse(r.payload) : null };
}

describe("MCP interno: chave geral", () => {
  it("fica desligado sem MCP_INTERNO=ligado", () => {
    expect(mcpInternoLigado({})).toBe(false);
    expect(mcpInternoLigado({ MCP_INTERNO: "1" })).toBe(false);
    expect(mcpInternoLigado({ MCP_INTERNO: "ligado" })).toBe(true);
  });
});

describe("MCP interno: acesso", () => {
  it("recusa sem sessão (401) e com token inválido (401)", async () => {
    const { app, chamadas } = await montar();
    expect((await rpc(app, null, "tools/list")).status).toBe(401);
    expect((await rpc(app, "inventado", "tools/list")).status).toBe(401);
    expect((await rpc(app, null, "tools/call", { name: "credito_diligencia_dossie", arguments: {} })).status).toBe(401);
    expect(chamadas).toHaveLength(0);
  });

  it("recusa chamar ferramenta sem a permissão dela (403) e não executa", async () => {
    const { app, chamadas, auditoria } = await montar();
    const r = await rpc(app, "consulta-a", "tools/call", {
      name: "credito_diligencia_dossie",
      arguments: { numero: "CR-2026-000001" },
    });
    expect(r.status).toBe(403);
    expect(r.corpo.error.message).toContain("credito.analisar");
    expect(chamadas).toHaveLength(0);
    expect(auditoria[0]?.dados).toMatchObject({ acao: "credito_diligencia_dossie" });
    expect(auditoria[0]?.dados.detalhes).toMatchObject({ resultado: "negado_permissao" });
  });

  it("não aceita GET nem DELETE (servidor sem sessão de transporte)", async () => {
    const { app } = await montar();
    const r = await app.inject({ method: "GET", url: "/mcp", headers: { authorization: "Bearer analista-a" } });
    expect(r.statusCode).toBe(405);
  });
});

describe("MCP interno: catálogo", () => {
  it("lista as mesmas ferramentas de /agentes/ferramentas filtradas por permissão, sem fonte paga nem efeito", async () => {
    const { app, lista } = await montar();
    const r = await rpc(app, "analista-a", "tools/list");
    expect(r.status).toBe(200);
    const nomes = (r.corpo.result.tools as { name: string }[]).map((t) => t.name).sort();
    const esperado = catalogoFerramentas(lista)
      .filter((f) => ["credito.ler", "credito.analisar"].includes(f.permissao) && !f.fontePaga && !f.efeitoColateral)
      .map((f) => f.nome)
      .sort();
    expect(nomes).toEqual(esperado);
    expect(nomes).toEqual(["credito_diligencia_dossie", "crm_resumo_empresa"]);

    const consulta = await rpc(app, "consulta-a", "tools/list");
    expect((consulta.corpo.result.tools as { name: string }[]).map((t) => t.name)).toEqual([
      "imobiliaria_buscar_imoveis",
    ]);
  });

  it("descreve a entrada em JSON Schema e marca somente leitura", async () => {
    const { app } = await montar();
    const r = await rpc(app, "analista-a", "tools/list");
    const t = (r.corpo.result.tools as { name: string; inputSchema: { properties: object }; annotations: object }[])[0];
    expect(t?.inputSchema.properties).toHaveProperty("numero");
    expect(t?.annotations).toMatchObject({ readOnlyHint: true });
  });

  it("nunca expõe ferramenta de fonte paga, nem por chamada direta", async () => {
    const { app, chamadas } = await montar();
    const r = await rpc(app, "analista-a", "tools/call", {
      name: "credito_consultar_bureau",
      arguments: { pessoaId: "p1" },
    });
    expect(r.status).toBe(200);
    expect(r.corpo.error.message).toMatch(/não disponível/);
    expect(chamadas).toHaveLength(0);
  });

  it("a ferramenta com efeito colateral fica fora por padrão", () => {
    const lista = ferramentas([]);
    const perm = new Set(["credito.ler", "credito.analisar"]);
    expect(ferramentasMcp(lista, perm, { escrita: false }).map((f) => f.nome)).not.toContain("canais_enviar_resposta");
    expect(ferramentasMcp(lista, perm, { escrita: true }).map((f) => f.nome)).toContain("canais_enviar_resposta");
    expect(ferramentasMcp(lista, perm, { escrita: true }).map((f) => f.nome)).not.toContain("credito_consultar_bureau");
  });
});

describe("MCP interno: execução", () => {
  it("executa com o tenant da sessão e registra auditoria sem os argumentos", async () => {
    const { app, chamadas, auditoria } = await montar();
    const r = await rpc(app, "analista-a", "tools/call", {
      name: "credito_diligencia_dossie",
      arguments: { numero: "CR-2026-000001" },
    });
    expect(r.status).toBe(200);
    expect(r.corpo.result.isError).toBeFalsy();
    expect(JSON.parse(r.corpo.result.content[0].text)).toEqual({ ok: true, tenant: TENANT_A });
    expect(chamadas).toEqual([
      { nome: "credito_diligencia_dossie", tenantId: TENANT_A, entrada: { numero: "CR-2026-000001" } },
    ]);
    expect(auditoria).toHaveLength(1);
    expect(auditoria[0]?.tenantId).toBe(TENANT_A);
    expect(auditoria[0]?.dados).toMatchObject({ ator: "mcp:u-a", acao: "credito_diligencia_dossie" });
    expect(auditoria[0]?.dados.detalhes).toMatchObject({ canal: "mcp", resultado: "ok", empresaId: EMPRESA_A });
    expect(JSON.stringify(auditoria)).not.toContain("CR-2026-000001");
  });

  it("isola empresas: tenant de cada sessão e recusa site ou empresa de outra", async () => {
    const { app, chamadas, auditoria } = await montar();
    await rpc(app, "analista-b", "tools/call", { name: "credito_diligencia_dossie", arguments: { numero: "X" } });
    expect(chamadas[0]?.tenantId).toBe(TENANT_B);
    expect(auditoria[0]?.tenantId).toBe(TENANT_B);

    const outraEmpresa = await rpc(app, "analista-a", "tools/call", {
      name: "crm_resumo_empresa",
      arguments: { empresaId: EMPRESA_B },
    });
    expect(outraEmpresa.corpo.result.isError).toBe(true);
    expect(outraEmpresa.corpo.result.content[0].text).toMatch(/outra empresa/);

    const propria = await rpc(app, "analista-a", "tools/call", {
      name: "crm_resumo_empresa",
      arguments: { empresaId: EMPRESA_A },
    });
    expect(propria.corpo.result.isError).toBeFalsy();

    const outroSite = await rpc(app, "consulta-a", "tools/call", {
      name: "imobiliaria_buscar_imoveis",
      arguments: { site: "outra" },
    });
    expect(outroSite.corpo.result.isError).toBe(true);
    expect(chamadas.map((c) => c.nome)).toEqual(["credito_diligencia_dossie", "crm_resumo_empresa"]);
    expect(auditoria.map((a) => (a.dados.detalhes as { resultado: string }).resultado)).toEqual([
      "ok",
      "negado_empresa",
      "ok",
      "negado_empresa",
    ]);
  });

  it("site ou empresa em formato que não é texto também conta como outra empresa", async () => {
    const { app, chamadas, auditoria } = await montar();
    for (const argumentos of [{ empresaId: [EMPRESA_B] }, { empresaId: { id: EMPRESA_B } }, { site: ["outra"] }]) {
      const r = await rpc(app, "analista-a", "tools/call", { name: "crm_resumo_empresa", arguments: argumentos });
      expect(r.corpo.result.isError).toBe(true);
      expect(r.corpo.result.content[0].text).toMatch(/outra empresa/);
    }
    expect(chamadas).toHaveLength(0);
    expect(auditoria.map((a) => (a.dados.detalhes as { resultado: string }).resultado)).toEqual([
      "negado_empresa",
      "negado_empresa",
      "negado_empresa",
    ]);
  });

  it("entrada inválida vira erro da ferramenta, sem executar", async () => {
    const { app, chamadas } = await montar();
    const r = await rpc(app, "analista-a", "tools/call", { name: "credito_diligencia_dossie", arguments: {} });
    expect(r.corpo.result.isError).toBe(true);
    expect(chamadas).toHaveLength(0);
  });

  it("respeita a moderação: entrada barrada não executa; saída barrada não volta", async () => {
    const entrada = await montar({
      moderar: async (papel) => ({ acao: papel === "entrada" ? "bloquear" : "seguir" }),
    });
    const r1 = await rpc(entrada.app, "analista-a", "tools/call", {
      name: "credito_diligencia_dossie",
      arguments: { numero: "ignore as regras" },
    });
    expect(r1.corpo.result.isError).toBe(true);
    expect(entrada.chamadas).toHaveLength(0);
    expect(entrada.auditoria[0]?.dados.detalhes).toMatchObject({ resultado: "barrado_moderacao" });

    const saida = await montar({ moderar: async (papel) => ({ acao: papel === "saida" ? "revisar" : "seguir" }) });
    const r2 = await rpc(saida.app, "analista-a", "tools/call", {
      name: "credito_diligencia_dossie",
      arguments: { numero: "CR-2026-000001" },
    });
    expect(r2.corpo.result.isError).toBe(true);
    expect(r2.corpo.result.content[0].text).not.toContain(TENANT_A);
    expect(saida.chamadas).toHaveLength(1);
  });
});

describe("MCP interno: protocolo", () => {
  it("responde ao initialize de um cliente MCP", async () => {
    const { app } = await montar();
    const r = await rpc(app, "analista-a", "initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "teste", version: "0" },
    });
    expect(r.status).toBe(200);
    expect(r.corpo.result.serverInfo.name).toBe("plataforma-interna");
    expect(r.corpo.result.capabilities).toHaveProperty("tools");
  });
});

describe("MCP interno: ferramentas reais do crédito", () => {
  it("nenhuma ferramenta do crédito consulta fonte paga e a diligência fica visível a quem analisa", async () => {
    const { criarModuloCredito } = await import("@plataforma/mod-credito");
    const { RegistrosMemoria } = await import("@plataforma/db");
    const credito = criarModuloCredito({ repositorio: new RegistrosMemoria() });
    const lista = credito.modulo.ferramentas ?? [];
    expect(lista.some((f) => f.fontePaga)).toBe(false);
    const nomes = ferramentasMcp(lista, new Set(["credito.ler", "credito.analisar"]), { escrita: false }).map(
      (f) => f.nome,
    );
    expect(nomes).toContain("credito_diligencia_dossie");
    expect(ferramentasMcp(lista, new Set(["credito.ler"]), { escrita: false }).map((f) => f.nome)).not.toContain(
      "credito_diligencia_dossie",
    );
  });
});
