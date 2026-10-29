import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { CATALOGO_SUGERIDO } from "./catalogo-sugerido.ts";
import { camposDa, nomeDeSegredoValido, urlWeb, validarValores } from "./configuracoes.ts";
import { criarModuloIntegracoes } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const site = "teste";
function criar(requisitar: typeof fetch = vi.fn()) {
  const m = criarModuloIntegracoes({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Teste" }),
    pendenciasFiscal: () => ["Sem credencial"],
    feedValido: async () => true,
    iaConfigurada: false,
    requisitar,
    agora: () => new Date("2026-10-28T14:00:00Z"),
  });
  const ctx = (permissoes = ["*"]) => ({
    tenantId: T,
    usuarioId: "operador-teste",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  return { m, api: m.router.createCaller(ctx()), leitura: m.router.createCaller(ctx(["integracoes.ler"])) };
}
const base = { ligada: false, valores: { ambiente: "teste" }, personalizacao: {}, passosConcluidos: [], notas: "" };

describe("segredos nunca entram na configuração", () => {
  it("aceita nome de segredo e recusa o que parece chave", () => {
    expect(nomeDeSegredoValido("casanova-rdstation-token")).toBe(true);
    // Chave falsa montada em partes para o gitleaks não confundir com chave real.
    expect(nomeDeSegredoValido(["sk", "live", "51HxQ2bLkdj39dkf02kdmQpZ"].join("_"))).toBe(false);
    expect(nomeDeSegredoValido("EAAGm0PX4ZCpsBAKZCZBy7L3Kp")).toBe(false);
    expect(nomeDeSegredoValido("senha com espaço")).toBe(false);
  });
  it("valida tipo, obrigatório e campo desconhecido", () => {
    const campos = camposDa("whatsapp");
    const erros = validarValores(campos, {
      ambiente: "teste",
      urlBase: "http://inseguro",
      segredo: "abc123def456ghi789jkl012",
      extra: "x",
    });
    expect(erros.join(" ")).toMatch(/HTTPS/);
    expect(erros.join(" ")).toMatch(/Phone number ID.*obrigatório/);
    expect(erros.join(" ")).toMatch(/nunca a chave/);
    expect(erros.join(" ")).toMatch(/Campo desconhecido: extra/);
  });
});

describe("links do cartão", () => {
  it("documentação e repositório só aceitam http ou https", () => {
    expect(urlWeb.safeParse("https://github.com/dono/projeto").success).toBe(true);
    expect(urlWeb.safeParse("javascript:alert(1)").success).toBe(false);
    expect(urlWeb.safeParse("data:text/html,oi").success).toBe(false);
  });
});

describe("integração editável por empresa", () => {
  it("personaliza o cartão, guarda só a diferença e restaura o catálogo", async () => {
    const { api } = criar();
    const d = await api.configuracao({ site, id: "rdstation" });
    expect(d.versao).toBe(0);
    await api.salvarConfiguracao({
      site,
      id: "rdstation",
      versao: 0,
      ...base,
      personalizacao: {
        nome: "RD Station da Casa Nova",
        categoria: d.integracao.categoria,
        pendencias: ["Pedir token ao marketing"],
      },
      passosConcluidos: ["Pedir token ao marketing"],
      notas: "Falar com a agência",
    });
    const item = (await api.listar({ site })).find((i) => i.id === "rdstation")!;
    expect(item.nome).toBe("RD Station da Casa Nova");
    expect(item.personalizada).toBe(true);
    expect(item.pendencias).toEqual(["Pedir token ao marketing"]);
    const depois = await api.configuracao({ site, id: "rdstation" });
    expect(depois.historico[0]).toMatchObject({ acao: "configurada", autor: "operador-teste" });
    expect(depois.historico[0]!.campos).toContain("nome");
    expect(depois.historico[0]!.campos).not.toContain("categoria");
    await api.restaurarPadrao({ site, id: "rdstation", confirmado: true });
    const restaurado = (await api.listar({ site })).find((i) => i.id === "rdstation")!;
    expect(restaurado.nome).toBe(d.padrao.nome);
    expect(restaurado.personalizada).toBe(false);
  });

  it("só fica configurada quando ligada com os obrigatórios, e recusa versão antiga", async () => {
    const { api } = criar();
    await expect(
      api.salvarConfiguracao({ site, id: "google-reviews", versao: 0, ...base, ligada: true }),
    ).rejects.toThrow(/Place ID/);
    await api.salvarConfiguracao({
      site,
      id: "google-reviews",
      versao: 0,
      ...base,
      ligada: true,
      valores: { ambiente: "producao", placeId: "ChIJ-teste", segredo: "casanova-google-places" },
    });
    expect((await api.listar({ site })).find((i) => i.id === "google-reviews")?.estado).toBe("configurada");
    await expect(api.salvarConfiguracao({ site, id: "google-reviews", versao: 0, ...base })).rejects.toThrow(
      /Outra pessoa/,
    );
  });

  it("teste sem conector é conferência local e nunca vira validada", async () => {
    const fetcher = vi.fn<typeof fetch>();
    const { api } = criar(fetcher);
    const r = await api.testarConexao({ site, id: "rdstation" });
    expect(r.estado).toBe("local");
    expect(fetcher).not.toHaveBeenCalled();
    expect((await api.listar({ site })).find((i) => i.id === "rdstation")?.estado).toBe("pendente");
  });

  it("leitura não edita, não testa e não adiciona", async () => {
    const { leitura } = criar();
    expect((await leitura.configuracao({ site, id: "ibge" })).integracao.id).toBe("ibge");
    await expect(leitura.salvarConfiguracao({ site, id: "ibge", versao: 0, ...base })).rejects.toThrow();
    await expect(leitura.testarConexao({ site, id: "ibge" })).rejects.toThrow();
    await expect(leitura.adicionar({ site, modelo: "brasilapi" })).rejects.toThrow();
  });
});

describe("adicionar integrações do catálogo público", () => {
  it("todo modelo tem repositório no GitHub e licença permitida", () => {
    for (const m of CATALOGO_SUGERIDO) {
      expect(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC"], m.modelo).toContain(m.licenca);
      expect(m.referenciasGit.length, m.modelo).toBeGreaterThan(0);
      for (const u of m.referenciasGit) expect(u, m.modelo).toMatch(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/);
      if (m.testePublico) expect(m.testePublico.url).toMatch(/^https:\/\//);
    }
    expect(new Set(CATALOGO_SUGERIDO.map((m) => m.modelo)).size).toBe(CATALOGO_SUGERIDO.length);
  });

  it("adiciona do catálogo, testa com a URL fixa e arquiva", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response(JSON.stringify({ code: 1, name: "BCO DO BRASIL S.A." })));
    const { api } = criar(fetcher);
    const { id } = await api.adicionar({ site, modelo: "brasilapi" });
    expect((await api.listar({ site })).find((i) => i.id === id)).toMatchObject({
      propria: true,
      licenca: "MIT",
      estado: "pendente",
    });
    await expect(api.adicionar({ site, modelo: "brasilapi" })).rejects.toThrow(/já foi adicionada/);
    expect((await api.modelos({ site })).find((m) => m.modelo === "brasilapi")?.adicionada).toBe(true);
    const r = await api.testarConexao({ site, id });
    expect(r.estado).toBe("validada");
    expect(fetcher.mock.calls[0]?.[0]).toBe(CATALOGO_SUGERIDO.find((m) => m.modelo === "brasilapi")!.testePublico!.url);
    expect(fetcher.mock.calls[0]?.[1]?.redirect).toBe("error");
    expect((await api.listar({ site })).find((i) => i.id === id)?.estado).toBe("validada");
    await api.arquivar({ site, id, confirmado: true });
    expect((await api.listar({ site })).some((i) => i.id === id)).toBe(false);
    await expect(api.arquivar({ site, id: "ibge", confirmado: true })).rejects.toThrow(/Só integrações adicionadas/);
  });

  it("integração própria exige repositório do GitHub e campos do formulário", async () => {
    const { api } = criar();
    await expect(
      api.adicionar({
        site,
        manual: {
          nome: "Portal X",
          categoria: "Portais",
          capacidade: "Publica anúncios",
          referenciasGit: ["https://gitlab.com/x/y"],
        },
      }),
    ).rejects.toThrow(/github/);
    const { id } = await api.adicionar({
      site,
      manual: {
        nome: "Portal X",
        categoria: "Portais",
        capacidade: "Publica anúncios",
        referenciasGit: ["https://github.com/dono/portal-x"],
      },
    });
    expect(id).toBe("p-portal-x");
    const d = await api.configuracao({ site, id });
    expect(d.integracao.pendencias.join(" ")).toMatch(/licença/);
    await expect(api.adicionar({ site })).rejects.toThrow(/Escolha/);
  });
});
