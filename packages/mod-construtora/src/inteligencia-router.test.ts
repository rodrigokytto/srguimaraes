import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloConstrutora, SinapiMemoria } from "./index.ts";

const A = "00000000-0000-4000-8000-000000000001",
  B = "00000000-0000-4000-8000-000000000002";
const ctx = (tenantId = A, permissoes = ["construtora.ler"]): ContextoPlataforma => ({
  tenantId,
  usuarioId: "equipe",
  permissoes: new Set(permissoes),
  db: null,
  eventos: new BarramentoMemoria(),
  servicos: new RegistroServicos(),
});
const montar = (mercado = vi.fn(async () => null)) => ({
  mercado,
  modulo: criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (tenant) => ({ id: tenant, nome: "Construtora" }),
    mercado,
  }),
});

describe("acesso à inteligência da construtora", () => {
  it("nega leitura sem permissão antes de consultar qualquer fonte", async () => {
    const { modulo, mercado } = montar();
    await expect(modulo.router.createCaller(ctx(A, [])).inteligencia({ site: "guimaraes" })).rejects.toThrow(
      "construtora.ler",
    );
    expect(mercado).not.toHaveBeenCalled();
  });
  it("resolve empresa no servidor, isola portfólio e propaga tenant ao serviço declarado", async () => {
    const { modulo, mercado } = montar();
    const admin = modulo.router.createCaller(ctx(A, ["*"]));
    await admin.obras.salvar({
      codigo: "OB-A",
      nome: "Obra privada",
      tipo: "casa_venda",
      endereco: { logradouro: "Rua Exemplo", numero: "1", bairro: "Centro", cidade: "Tangará da Serra", uf: "MT" },
      inicioPrevisto: "2026-01-01",
      fimPrevisto: "2027-01-01",
      responsavelTecnico: { nome: "Responsável fictício", registro: "REG-TESTE" },
    });
    const a = await admin.inteligencia({ site: "guimaraes" });
    const b = await modulo.router.createCaller(ctx(B)).inteligencia({ site: "guimaraes" });
    expect(a.obras.map((o) => o.codigo)).toEqual(["OB-A"]);
    expect(a.operacao).toHaveLength(1);
    const somenteLeitura = await modulo.router.createCaller(ctx(A)).inteligencia({ site: "guimaraes" });
    expect(somenteLeitura.obras).toHaveLength(1);
    expect(somenteLeitura.operacao).toEqual([]);
    expect(somenteLeitura.grafo.nos.some((n) => n.id.startsWith("operacao:"))).toBe(false);
    expect(b.obras).toEqual([]);
    expect(mercado.mock.calls.map((c) => (c as unknown as [ContextoPlataforma])[0].tenantId)).toEqual([A, B, A]);
    await expect(admin.inteligencia({ site: "guimaraes", empresaId: B } as never)).rejects.toThrow();
  });
  it("ferramenta é somente leitura e verifica permissão por conta própria", async () => {
    const { modulo } = montar();
    const f = modulo.modulo.ferramentas!.find((f) => f.nome === "construtora_inteligencia_territorial")!;
    expect(f.efeitoColateral).toBe(false);
    await expect(
      f.executar(ctx(A, []) as ContextoPlataforma & { tenantId: string }, { site: "guimaraes" }),
    ).rejects.toThrow("construtora.ler");
  });
  it("gera parecer executivo com IA para tomadores de decisão da construtora", { timeout: 60000 }, async () => {
    const { modulo } = montar();
    const leitor = modulo.router.createCaller(ctx(A));
    const parecer = await leitor.parecerIa({ foco: "compras", cidade: "Tangará da Serra" });
    expect(parecer.sucesso).toBe(true);
    expect(parecer.texto).toMatch(/tangará|tangara|mato grosso|Guimarães|parecer|engenharia/i);
    expect(parecer.foco).toBe("compras");
  });
});
it("dossiês privados protegem custos, validam vínculo e entram no grafo sem consultar outra empresa", async () => {
  const { modulo } = montar();
  const admin = modulo.router.createCaller(ctx(A, ["*"]));
  const entrada = {
    nome: "Projeto fictício",
    cidade: "Tangará da Serra",
    empresaFonte: "Empresa fictícia",
    origem: "proprio" as const,
    etapa: "Em estudo",
    fonteUrl: "https://example.com/projeto",
    referencia: "2026-01-01",
  };
  const p = await admin.projetosPrivados.salvar(entrada);
  await expect(admin.projetosPrivados.salvar({ ...entrada, obraId: B })).rejects.toThrow(/Obra/);
  const d = await admin.projetosPrivados.documento({
    projetoId: p.id,
    documento: {
      titulo: "Orçamento fictício",
      tipo: "orcamento",
      url: "https://example.com/privado.pdf",
      versao: "1",
      referencia: "2026-01-01",
      conferido: true,
    },
  });
  await admin.projetosPrivados.custo({
    projetoId: p.id,
    custo: {
      descricao: "Estrutura",
      natureza: "orcamento",
      valorCentavos: 123456,
      referencia: "2026-01-01",
      documentoId: d.documentos[0]!.id,
      confirmado: true,
    },
  });
  const leitura = modulo.router.createCaller(ctx(A));
  const r = await leitura.inteligencia({ site: "guimaraes" });
  expect(r.projetosPrivados).toHaveLength(1);
  expect(r.grafo.nos.some((n) => n.tipo === "projeto_privado")).toBe(true);
  expect(JSON.stringify(r)).not.toContain("privado.pdf");
  expect(r.grafo.nos.some((n) => n.tipo === "custo_projeto")).toBe(false);
  const completo = await admin.inteligencia({ site: "guimaraes" });
  expect(completo.grafo.nos.some((n) => n.tipo === "custo_projeto")).toBe(true);
  expect((await modulo.router.createCaller(ctx(B)).projetosPrivados.listar()).length).toBe(0);
  await expect(leitura.projetosPrivados.salvar(entrada)).rejects.toThrow("construtora.planejar");
  const planejador = modulo.router.createCaller(ctx(A, ["construtora.planejar"]));
  await expect(
    planejador.projetosPrivados.documento({
      projetoId: p.id,
      documento: {
        titulo: "Custo",
        tipo: "orcamento",
        url: "https://example.com/outro",
        versao: "1",
        referencia: "2026-01-01",
        conferido: false,
      },
    }),
  ).rejects.toThrow("construtora.orcar");
  await admin.projetosPrivados.importarReferencias({ confirmado: true });
  const observado = (await admin.projetosPrivados.listar()).find((x) => x.origem === "observado")!;
  await expect(
    admin.projetosPrivados.salvar({ ...entrada, id: observado.id, revisao: observado.revisao }),
  ).resolves.toBeTruthy();
});

it("vínculo de terreno exige planejamento, projeção atual e revisão; não aceita campos privados", async () => {
  const terreno = {
    id: "00000000-0000-4000-8000-000000000010",
    site: "guimaraes",
    codigo: "T10",
    titulo: "Terreno fictício",
    cidade: "Tangará da Serra",
    bairro: "Centro",
    slug: "terreno-ficticio",
    areaTerreno: 300,
    precoVenda: 150000,
    atualizadoEm: null,
  };
  const m = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    terrenos: async (c, site) => (c.tenantId === A && site === "guimaraes" ? [terreno] : []),
  });
  const a = m.router.createCaller(ctx(A, ["*"]));
  const p = await a.projetosPrivados.salvar({
    nome: "Projeto fictício terreno",
    cidade: terreno.cidade,
    empresaFonte: "Fonte fictícia",
    origem: "proprio",
    etapa: "Estudo",
    fonteUrl: "https://example.com/projeto",
    referencia: "2026-01-01",
  });
  const entrada = {
    site: "guimaraes",
    projetoId: p.id,
    revisao: p.revisao,
    terrenoId: terreno.id,
    justificativa: "Estudo explícito pela equipe",
  };
  await expect(m.router.createCaller(ctx(A)).projetosPrivados.vincularTerreno(entrada)).rejects.toThrow(
    "construtora.planejar",
  );
  await expect(a.projetosPrivados.vincularTerreno({ ...entrada, site: "outro-site" })).rejects.toThrow(/projeção/);
  const v = await a.projetosPrivados.vincularTerreno(entrada);
  expect(v.terrenoVinculo?.terreno).toEqual(terreno);
  const d = await a.inteligencia({ site: "guimaraes" });
  expect(d.terrenos).toEqual([terreno]);
  expect(d.grafo.nos.some((n) => n.id === `terreno:guimaraes:${terreno.id}`)).toBe(true);
  expect(d.grafo.arestas.find((l) => l.relacao === "terreno vinculado pela equipe")?.evidencia).toMatchObject({
    estado: "observada",
    motivo: expect.stringContaining(entrada.justificativa),
  });
  await expect(a.projetosPrivados.vincularTerreno(entrada)).rejects.toThrow(/atualizado/);
  const b = m.router.createCaller(ctx(B, ["*"]));
  expect((await b.inteligencia({ site: "guimaraes" })).terrenos).toEqual([]);
  await expect(b.projetosPrivados.historicoTerreno({ projetoId: p.id })).rejects.toThrow();
  expect(JSON.stringify(d.terrenos)).not.toMatch(/proprietario|cpf|telefone|endereco/);
});

it("distingue projeção indisponível de acervo vazio sem apagar projetos", async () => {
  const m = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    terrenos: async () => {
      throw Error("Fonte local indisponível");
    },
  });
  const a = m.router.createCaller(ctx(A, ["*"]));
  await a.projetosPrivados.salvar({
    nome: "Projeto preservado",
    cidade: "Tangará da Serra",
    empresaFonte: "Fonte fictícia",
    origem: "proprio",
    etapa: "Estudo",
    fonteUrl: "https://example.com/projeto",
    referencia: "2026-01-01",
  });
  const d = await a.inteligencia({ site: "guimaraes" });
  expect(d.terrenosEstado).toBe("indisponivel");
  expect(d.terrenos).toEqual([]);
  expect(d.projetosPrivados).toHaveLength(1);
});

it("filtro de cidade não transforma terreno vinculado de outra cidade em referência histórica", async () => {
  let precoVenda = 100000;
  const terreno = {
    id: "00000000-0000-4000-8000-000000000021",
    site: "guimaraes",
    codigo: "T21",
    titulo: "Terreno fictício fora do recorte",
    cidade: "Nova Olímpia",
    bairro: "Centro",
    slug: "terreno-fora-recorte",
    areaTerreno: 300,
    atualizadoEm: "2026-01-01T00:00:00.000Z",
  };
  const m = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (t) => ({ id: t, nome: "Construtora" }),
    terrenos: async () => [{ ...terreno, precoVenda }],
  });
  const a = m.router.createCaller(ctx(A, ["*"]));
  const p = await a.projetosPrivados.salvar({
    nome: "Projeto de Tangará",
    cidade: "Tangará da Serra",
    empresaFonte: "Fonte fictícia",
    origem: "proprio",
    etapa: "Estudo",
    fonteUrl: "https://example.com/projeto",
    referencia: "2026-01-01",
  });
  await a.projetosPrivados.vincularTerreno({
    site: "guimaraes",
    projetoId: p.id,
    revisao: p.revisao,
    terrenoId: terreno.id,
    justificativa: "Estudo intermunicipal explícito",
  });
  precoVenda = 150000;
  const d = await a.inteligencia({ site: "guimaraes", cidade: "Tangará da Serra" });
  expect(d.terrenos).toEqual([]);
  const no = d.grafo.nos.find((n) => n.id === `terreno:guimaraes:${terreno.id}`)!;
  expect(no.link).toBe("/imovel/terreno-fora-recorte");
  expect(no.campos?.find((c) => c.nome === "Preço pedido de venda")?.valor).toContain("150.000");
  expect(no.detalhe).not.toContain("fora da projeção");
  expect(d.projetosPrivados[0]?.terrenoVinculo?.terreno?.precoVenda).toBe(100000);
});
