import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { type AnuncioMercado, analisarAnuncios, RadarMercado } from "./mercado.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const agora = () => new Date("2026-10-22T14:00:00Z");
const item = (id: string, preco = 200000, fonte = "acervo"): AnuncioMercado => ({
  id,
  fonte,
  referencia: id,
  titulo: `Imóvel teste ${id}`,
  url: `https://example.com/imovel/${id}`,
  cidade: "Tangará da Serra",
  uf: "MT",
  bairro: "Centro",
  tipo: "casa",
  operacao: "venda",
  preco,
  area: 100,
  baseArea: "construida",
  observadoEm: agora().toISOString(),
});
describe("Radar regional", () => {
  it("compara mediana de pares recentes sem misturar operação, município, área ou fonte de leilão", () => {
    const a = item("externo", 150000, "parceiro");
    const refs = [
      item("a"),
      item("b", 210000),
      item("c", 220000),
      { ...item("aluguel", 1000), operacao: "locacao" as const },
      { ...item("cidade"), cidade: "Denise" },
      { ...item("terreno"), baseArea: "terreno" as const },
      { ...item("antigo"), observadoEm: "2026-01-01T00:00:00Z" },
    ];
    const r = analisarAnuncios([a, ...refs], agora());
    expect(r.find((x) => x.anuncio.id === "externo")).toMatchObject({
      amostra: 3,
      medianaM2: 2100,
      diferencaPct: -28.6,
      oportunidade: true,
    });
  });
  it("não transforma amostra insuficiente em estimativa nem inclui o próprio anúncio", () => {
    expect(
      analisarAnuncios([item("x", 100000, "parceiro"), item("a"), item("a"), item("b", 210000)], agora())[0],
    ).toMatchObject({ amostra: 2, medianaM2: null, oportunidade: false });
  });
  it("não apresenta anúncio antigo como oportunidade", () => {
    expect(
      analisarAnuncios(
        [{ ...item("x", 100000, "parceiro"), observadoEm: "2026-01-01T00:00:00Z" }, item("a"), item("b"), item("c")],
        agora(),
      )[0]?.oportunidade,
    ).toBe(false);
  });
  it("coleta no máximo uma vez por dia local e isola empresas; leitura não coleta", async () => {
    const coletar = vi.fn().mockResolvedValue([item("a")]);
    const r = new RadarMercado({
      repositorio: new RegistrosMemoria(),
      fontes: [{ id: "acervo", nome: "Próprio", coletar }],
      agora,
    });
    await r.consultar(T, E);
    expect(coletar).not.toHaveBeenCalled();
    await Promise.all([r.coletar(T, E), r.coletar(T, E)]);
    expect(coletar).toHaveBeenCalledTimes(1);
    expect((await r.consultar(T, E)).anuncios).toHaveLength(1);
    expect((await r.consultar(T, "outra")).anuncios).toHaveLength(0);
  });
  it("preserva histórico de preço e rejeita dados pessoais e lotes inválidos antes de gravar", async () => {
    const r = new RadarMercado({ repositorio: new RegistrosMemoria(), fontes: [], agora });
    await r.importar(T, E, "parceiro", [item("a", 200000, "parceiro")], "equipe");
    await r.importar(T, E, "parceiro", [item("a", 180000, "parceiro")], "equipe");
    expect((await r.consultar(T, E)).anuncios[0]?.historico.map((x) => x.preco)).toEqual([200000, 180000]);
    await expect(r.importar(T, E, "parceiro", [{ ...item("b"), telefone: "proibido" }], "equipe")).rejects.toThrow();
    expect((await r.consultar(T, E)).anuncios).toHaveLength(1);
  });
  it("falha da fonte não apaga resultado anterior e permite nova tentativa", async () => {
    let falha = false;
    let dia = new Date("2026-10-22T14:00:00Z");
    const coletar = vi.fn(async () => {
      if (falha) throw Error("credencial privada nunca exposta");
      return [item("a")];
    });
    const r = new RadarMercado({
      repositorio: new RegistrosMemoria(),
      fontes: [{ id: "acervo", nome: "Acervo", coletar }],
      agora: () => dia,
    });
    await r.coletar(T, E);
    dia = new Date("2026-10-23T14:00:00Z");
    falha = true;
    await r.coletar(T, E);
    const v = await r.consultar(T, E);
    expect(v.anuncios).toHaveLength(1);
    expect(JSON.stringify(v)).not.toContain("credencial privada");
    falha = false;
    await r.coletar(T, E);
    expect(coletar).toHaveBeenCalledTimes(3);
  });
});
it("data diária usa Cuiabá, preserva ausentes sem compará-los e recupera projeção", async () => {
  let momento = new Date("2026-10-22T23:30:00Z"),
    lista = [item("a")];
  const coletar = vi.fn(async () => lista),
    projetar = vi.fn().mockRejectedValueOnce(Error("sem grafo")).mockResolvedValue(undefined);
  const r = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    fontes: [{ id: "acervo", nome: "Acervo", coletar }],
    agora: () => momento,
    projetar,
  });
  await r.coletar(T, E);
  momento = new Date("2026-10-23T01:00:00Z");
  await r.coletar(T, E);
  expect(coletar).toHaveBeenCalledTimes(1);
  expect((await r.consultar(T, E)).grafo?.estado).toBe("sincronizado");
  momento = new Date("2026-10-23T12:00:00Z");
  lista = [];
  await r.coletar(T, E);
  const dados = await r.consultar(T, E);
  expect(dados.anuncios).toHaveLength(1);
  expect(dados.analises).toHaveLength(0);
  expect(dados.naoReobservados).toBe(1);
});
it("distingue queda observada de oportunidade por comparação", async () => {
  let momento = agora();
  const r = new RadarMercado({ repositorio: new RegistrosMemoria(), fontes: [], agora: () => momento });
  await r.importar(T, E, "parceiro", [item("queda", 200000, "parceiro")], "equipe");
  momento = new Date(+momento + 1000);
  await r.importar(T, E, "parceiro", [item("queda", 180000, "parceiro")], "equipe");
  const a = (await r.consultar(T, E)).analises[0];
  expect(a?.quedaPrecoPct).toBe(-10);
  expect(a?.oportunidade).toBe(false);
});
it("sinaliza possíveis republicações da mesma fonte e não infla amostra com assinaturas iguais", () => {
  const externos = [item("ex1", 100000, "parceiro"), item("ex2", 100000, "parceiro")];
  const analises = analisarAnuncios([...externos, item("a", 200000), item("b", 210000), item("c", 220000)], agora());
  expect(analises[0]?.possiveisDuplicados).toContain("parceiro:ex2");
  expect(analises[0]?.oportunidade).toBe(false);
  const repetidos = analisarAnuncios(
    [item("externo", 100000, "parceiro"), item("a", 200000), item("b", 200000), item("c", 200000)],
    agora(),
  );
  expect(repetidos[0]).toMatchObject({ amostra: 1, medianaM2: null, oportunidade: false });
});
it("coleta grava o índice diário do m² só com anúncios de terceiros e devolve os ativos com histórico", async () => {
  const repositorio = new RegistrosMemoria();
  const externos = [item("e1", 300000, "kcf"), item("e2", 320000, "kcf"), item("e3", 340000, "kcf")];
  const radar = new RadarMercado({
    repositorio,
    agora,
    fontes: [
      { id: "kcf", nome: "KCF", coletar: async () => externos },
      { id: "acervo", nome: "Acervo", coletar: async () => [item("n1", 999000)] },
    ],
  });
  await radar.coletar(T, E);
  const indices = await radar.indices(T, E);
  expect(indices).toHaveLength(1);
  expect(indices[0]!.dia).toBe("2026-10-22");
  const centro = indices[0]!.itens.find((l) => l.bairro === "Centro" && l.tipo === "casa");
  expect(centro).toMatchObject({ n: 3, mediana: 3200 });
  const ativos = await radar.ativos(T, E);
  expect(ativos.anuncios).toHaveLength(4);
  expect(ativos.anuncios.find((a) => a.referencia === "e1")).toMatchObject({ primeiraVezEm: agora().toISOString() });
  expect(ativos.execucoes.map((e) => [e.fonte, e.estado]).sort()).toEqual([
    ["acervo", "concluida"],
    ["kcf", "concluida"],
  ]);
  // Outra empresa não vê o índice.
  expect(await radar.indices(T, "00000000-0000-4000-8000-000000000099")).toEqual([]);
});

it("saúde das fontes isola empresa e tenant e não devolve anúncios nem dispara coleta", async () => {
  const repo = new RegistrosMemoria();
  const coletar = vi.fn(async () => [item("publico", 200000, "teste")]);
  const radar = new RadarMercado({
    repositorio: repo,
    fontes: [{ id: "teste", nome: "Fonte de teste", coletar }],
    agora,
  });
  await radar.coletar(T, E);
  coletar.mockClear();
  const saude = await radar.saude(T, E);
  expect(saude.fontes[0]).toMatchObject({
    id: "teste",
    ultima: { estado: "concluida", recebidos: 1 },
    sucesso: { estado: "concluida" },
  });
  expect(saude).not.toHaveProperty("anuncios");
  expect(JSON.stringify(saude)).not.toContain("example.com/imovel");
  expect((await radar.saude(T, "outra")).fontes[0]?.ultima).toBeUndefined();
  expect((await radar.saude("00000000-0000-4000-8000-000000000099", E)).fontes[0]?.ultima).toBeUndefined();
  expect(coletar).not.toHaveBeenCalled();
});

it("diagnóstico diferencia coletor desabilitado de importação manual sem expor seu autor", async () => {
  const repo = new RegistrosMemoria();
  const radar = new RadarMercado({
    repositorio: repo,
    fontes: [{ id: "teste", nome: "Teste", coletar: async () => [] }],
    habilitado: async () => false,
    agora,
  });
  await radar.importar(T, E, "parceiro", [item("parceiro", 200000, "parceiro")], "autor-ficticio-privado");
  const d = await radar.saude(T, E);
  expect(d.fontes[0]?.habilitado).toBe(false);
  expect(d.fontes.find((f) => f.id === "parceiro")?.sucesso?.recebidos).toBe(1);
  expect(JSON.stringify(d)).not.toContain("autor-ficticio-privado");
});

describe("Prioridade regional explicável", () => {
  const pares = () => [200000, 205000, 210000, 215000, 220000].map((p, n) => item(`ref-${n}`, p));
  it("reserva vermelho à venda externa recente e consistente, com validade de 24 horas", () => {
    const r = analisarAnuncios([item("externo", 150000, "parceiro"), ...pares()], agora())[0]!;
    expect(r.alerta).toMatchObject({
      nivel: "vermelho",
      avaliadoEm: agora().toISOString(),
      validoAte: "2026-10-23T14:00:00.000Z",
    });
    expect(r.alerta.motivo).toContain("revisão");
  });
  it("não promove amostra fraca, preço extremo, locação, dispersão, duplicidade ou data antiga", () => {
    const externo = item("externo", 150000, "parceiro");
    const casos = [
      [externo, ...pares().slice(0, 3)],
      [{ ...externo, preco: 1000 }, ...pares()],
      [externo, ...pares().map((p, i) => (i === 0 ? { ...p, preco: 50000 } : p))],
      [externo, ...pares().map((p, i) => (i === 0 ? { ...p, observadoEm: "2026-10-10T14:00:00Z" } : p))],
      [externo, { ...externo, id: "dup", referencia: "dup" }, ...pares()],
      [{ ...externo, observadoEm: "2026-10-23T14:00:00Z" }, ...pares()],
      [externo, ...pares()].map((p) => ({ ...p, operacao: "locacao" as const })),
    ];
    for (const anuncios of casos) expect(analisarAnuncios(anuncios, agora())[0]?.alerta.nivel).not.toBe("vermelho");
  });
});

it("não inventa prioridade arredondando um desconto menor que o limite nem agrupando bairro vazio", () => {
  const refs = [200000, 205000, 210000, 215000, 220000].map((p, n) => item(`ref-${n}`, p));
  // 24,96% é mostrado como -25%, mas não alcança o critério real de 25%.
  const oferta = item("externo", 157584, "parceiro");
  expect(analisarAnuncios([oferta, ...refs], agora())[0]?.alerta.nivel).not.toBe("vermelho");
  const semBairro = [item("externo", 150000, "parceiro"), ...refs].map((p) => ({ ...p, bairro: "   " }));
  expect(analisarAnuncios(semBairro, agora())[0]).toMatchObject({ oportunidade: false, amostra: 0 });
});

it("não conta a mesma página de evidência como cinco comparáveis", () => {
  const refs = [200000, 205000, 210000, 215000, 220000].map((preco, n) => ({
    ...item(`ref-${n}`, preco),
    url: "https://example.com/imovel/mesma-pagina",
  }));
  expect(analisarAnuncios([item("externo", 150000, "parceiro"), ...refs], agora())[0]).toMatchObject({
    amostra: 1,
    oportunidade: false,
  });
});

it("exclui a própria página da oferta mesmo quando reaparece com outra referência", () => {
  const oferta = item("externo", 150000, "parceiro");
  const refs = [200000, 205000, 210000, 215000, 220000].map((preco, n) => ({
    ...item(`ref-${n}`, preco),
    ...(n === 0 ? { url: oferta.url } : {}),
  }));
  expect(analisarAnuncios([oferta, ...refs], agora())[0]).toMatchObject({ amostra: 4, alerta: { nivel: "amarelo" } });
});

it("persiste cobertura parcial e não repete fonte concluída no mesmo dia", async () => {
  const cobertura = {
    estado: "parcial" as const,
    paginas: 2,
    descobertos: 3,
    lidos: 1,
    semDados: 0,
    falhas: 0,
    limite: 1,
  };
  const detalhado = vi.fn().mockResolvedValue({ anuncios: [item("a")], cobertura });
  const r = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    fontes: [{ id: "acervo", nome: "Teste", coletar: vi.fn(), coletarDetalhado: detalhado }],
    agora,
  });
  await r.coletar(T, E);
  await r.coletar(T, E);
  expect(detalhado).toHaveBeenCalledTimes(1);
  expect((await r.consultar(T, E)).execucoes[0]).toMatchObject({
    estado: "concluida",
    cobertura,
    detalhe: expect.stringContaining("parcial"),
  });
});

it("uma leitura parcial não retira do histórico anúncios que não conseguiu rever", async () => {
  let dia = new Date("2026-10-21T14:00:00Z"),
    parcial = false;
  const anuncios = () => [
    { ...item("a"), observadoEm: dia.toISOString() },
    ...(!parcial ? [{ ...item("b"), observadoEm: dia.toISOString() }] : []),
  ];
  const r = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    agora: () => dia,
    fontes: [
      {
        id: "acervo",
        nome: "Teste",
        coletar: async () => anuncios(),
        coletarDetalhado: async () => ({
          anuncios: anuncios(),
          cobertura: {
            estado: parcial ? "parcial" : "percorrida",
            paginas: 1,
            descobertos: 2,
            lidos: parcial ? 1 : 2,
            semDados: 0,
            falhas: 0,
            limite: 2,
          },
        }),
      },
    ],
  });
  await r.coletar(T, E);
  dia = new Date("2026-10-22T14:00:00Z");
  parcial = true;
  await r.coletar(T, E);
  const referencias = await r.referencias(T, E);
  expect(referencias.anuncios).toHaveLength(2);
  expect(referencias.ativos).toHaveLength(2);
  expect(referencias.naoReobservados).toBe(1);
});

it("saúde usa uma leitura de estados para muitas fontes e não dispara coleta ou fanout de transações", async () => {
  const coletar = vi.fn(),
    individual = vi.fn().mockRejectedValue(Error("leitura individual não esperada"));
  const fontes = Array.from({ length: 40 }, (_, i) => ({ id: `fonte_${i}`, nome: `Fonte ${i}`, coletar }));
  const estados = new Map(fontes.slice(0, -1).map((f, i) => [f.id, i % 2 === 0]));
  const lote = vi.fn().mockResolvedValue(estados);
  const radar = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    fontes,
    habilitado: individual,
    habilitados: lote,
  });
  const saude = await radar.saude(T, E);
  expect(lote).toHaveBeenCalledExactlyOnceWith(T, E);
  expect(individual).not.toHaveBeenCalled();
  expect(coletar).not.toHaveBeenCalled();
  expect(saude.fontes.find((f) => f.id === "fonte_0")?.habilitado).toBe(true);
  expect(saude.fontes.find((f) => f.id === "fonte_1")?.habilitado).toBe(false);
  expect(saude.fontes.find((f) => f.id === "fonte_39")?.habilitado).toBe(false);
  expect(saude.fontes.find((f) => f.id === "facebook")?.habilitado).toBe(true);
});

it("ativos preservam anúncios, histórico e catálogo sem executar análise de preços", async () => {
  const repo = new RegistrosMemoria(),
    radar = new RadarMercado({ repositorio: repo, fontes: [], agora });
  await radar.importar(T, E, "parceiro", [item("ativo", 200000, "parceiro")], "equipe");
  const esperado = await radar.consultar(T, E);
  const analise = vi.spyOn(radar, "consultar").mockRejectedValue(Error("Análise não deve rodar na leitura de ativos"));
  const ativos = await radar.ativos(T, E);
  expect(analise).not.toHaveBeenCalled();
  expect(ativos.anuncios).toEqual(esperado.analises.map((a) => a.anuncio));
  expect(ativos.fontes).toEqual(esperado.fontes);
  expect(ativos.anuncios[0]).toMatchObject({
    primeiraVezEm: agora().toISOString(),
    historico: [{ em: agora().toISOString(), preco: 200000 }],
  });
  expect((await radar.ativos(T, "00000000-0000-4000-8000-000000000099")).anuncios).toEqual([]);
});

it("Sentinela usa coleta persistida, pagina e isola empresas sem coletar ao consultar", async () => {
  let dia = new Date("2026-11-10T12:00:00Z"),
    preco = 200000,
    quantidade = 1;
  const coletar = vi.fn(async () =>
    Array.from({ length: quantidade }, (_, n) => ({ ...item(`s${n}`, preco, "kcf"), observadoEm: dia.toISOString() })),
  );
  const radar = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    fontes: [{ id: "kcf", nome: "Fonte de teste", coletar }],
    agora: () => dia,
  });
  await radar.coletar(T, E);
  expect((await radar.sentinela(T, E, { dias: 7, pagina: 0 })).total).toBe(0);
  dia = new Date("2026-11-11T12:00:00Z");
  preco = 180000;
  quantidade = 30;
  await radar.coletar(T, E);
  const r = await radar.sentinela(T, E, { dias: 7, pagina: 0 });
  expect(r.total).toBe(30);
  expect(r.alertas).toHaveLength(25);
  expect((await radar.sentinela(T, E, { dias: 7, pagina: 1 })).alertas).toHaveLength(5);
  expect((await radar.sentinela(T, E, { dias: 7, pagina: 0, tipo: "queda" })).total).toBe(1);
  expect((await radar.sentinela(T, E, { dias: 7, pagina: 0, fonte: "outra" })).total).toBe(0);
  expect((await radar.sentinela(T, "outra", { dias: 7, pagina: 0 })).total).toBe(0);
  expect((await radar.sentinela("00000000-0000-4000-8000-000000000099", E, { dias: 7, pagina: 0 })).total).toBe(0);
  await radar.coletar(T, E);
  expect(coletar).toHaveBeenCalledTimes(2);
  expect((await radar.sentinela(T, E, { dias: 7, pagina: 0 })).alertas).toEqual(r.alertas);
  dia = new Date("2026-11-12T12:00:00Z");
  coletar.mockRejectedValueOnce(new Error("falha de teste"));
  await radar.coletar(T, E);
  const falha = await radar.sentinela(T, E, { dias: 7, pagina: 0 });
  expect(falha.total).toBe(30);
  expect(falha.fontes.find((f) => f.id === "kcf")?.ultima?.estado).toBe("falha");
});
