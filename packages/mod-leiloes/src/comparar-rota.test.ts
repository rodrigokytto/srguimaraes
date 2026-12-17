import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloLeiloes } from "./index.ts";
import { type AnuncioMercado, RadarMercado } from "./mercado.ts";
import { RepositorioMemoriaLeiloes } from "./repositorio.ts";

const T = "00000000-0000-4000-8000-000000000001";
const EMP = "00000000-0000-4000-8000-000000000011";
const agora = new Date("2026-10-23T10:00:00Z");
const codificar = (t: string) => new TextEncoder().encode(t);
const sidra = JSON.stringify([
  { V: "Valor", D1C: "UF", D2C: "Variável", D3C: "Mês" },
  { V: "2137.17", D1C: "51", D1N: "Mato Grosso", D2C: "48", D3C: "202609" },
  { V: "7.70", D1C: "51", D1N: "Mato Grosso", D2C: "1198", D3C: "202609" },
]);
let n = 0;
const anuncio = (p: Partial<AnuncioMercado>): AnuncioMercado => ({
  id: `x${++n}`,
  fonte: "kcf",
  referencia: `k${n}`,
  titulo: `Casa ${n}`,
  url: `https://www.exemplo.com.br/imovel/${n}`,
  cidade: "Tangará da Serra",
  uf: "MT",
  bairro: "Centro",
  tipo: "casa",
  operacao: "venda",
  preco: 400_000,
  area: 100,
  baseArea: "construida",
  observadoEm: agora.toISOString(),
  quartos: 3,
  banheiros: 2,
  vagas: 2,
  ...p,
});

function montar(permissoes: string[] = ["*"]) {
  const radar = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    agora: () => agora,
    fontes: [
      {
        id: "kcf",
        nome: "KCF",
        coletar: async () => [anuncio({ preco: 380_000 }), anuncio({ preco: 400_000 }), anuncio({ preco: 420_000 })],
      },
    ],
  });
  const acervo = [
    anuncio({
      id: "imovel-1",
      fonte: "acervo",
      referencia: "imovel-1:venda",
      titulo: "CA2615 · Casa no Centro",
      preco: 500_000,
      anunciadoDesde: "2026-09-23T10:00:00Z",
      iptuAnual: 1_200,
    }),
  ];
  const leiloes = criarModuloLeiloes({
    repositorio: new RepositorioMemoriaLeiloes(),
    agora: () => agora,
    mercado: radar,
    resolverEmpresaMercado: async () => ({ id: EMP }),
    anunciosProprios: async () => acervo,
    baixar: async (url) => {
      if (url.includes("bcdata.sgs.20772")) return codificar('[{"data":"01/09/2026","valor":"11.50"}]');
      if (url.includes("bcdata.sgs.20773")) return codificar('[{"data":"01/09/2026","valor":"9.10"}]');
      if (url.includes("apisidra.ibge.gov.br")) return codificar(sidra);
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  const ctx: ContextoPlataforma = {
    tenantId: T,
    usuarioId: "u1",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
  return { radar, leiloes, chamador: criarChamador(leiloes.router)(ctx), ctx };
}

describe("rota leiloes.mercado.comparar", () => {
  it("imóvel: compara o acervo atual com o radar, com juros e SINAPI na referência", async () => {
    const { radar, chamador } = montar();
    await radar.coletar(T, EMP);
    const r = await chamador.mercado.comparar({ site: "guimaraes", alvo: { tipo: "imovel", id: "imovel-1" } });
    if (r.tipo !== "imovel") throw Error("tipo inesperado");
    expect(r.encontrado).toBe(true);
    const o = r.operacoes[0]!;
    expect(o.faixa).toMatchObject({ n: 3, mediana: 4000, escopo: "bairro" });
    expect(o.posicao).toBe("acima");
    expect(o.alvo.custos.mensal.parcela).toBeGreaterThan(0);
    expect(o.alvo.custos.mensal.iptu).toBe(100);
    expect(r.referencias.find((x) => x.id === "sinapi")).toMatchObject({ referencia: "09/2026" });
    expect(r.referencias.find((x) => x.id === "financiamento")?.valor).toMatch(/11,5% a\.a\./);
    expect(r.atualizacao.find((e) => e.fonte === "kcf")?.estado).toBe("concluida");
    expect(r.aviso).toMatch(/Não comprova valor de venda/);
  });
  it("bairro e região; imóvel fora do acervo publicado não é encontrado", async () => {
    const { radar, chamador } = montar();
    await radar.coletar(T, EMP);
    const b = await chamador.mercado.comparar({ site: "guimaraes", alvo: { tipo: "bairro", bairro: "Centro" } });
    if (b.tipo !== "bairro") throw Error("tipo inesperado");
    expect(b.bairro.grupos[0]).toMatchObject({ tipo: "casa", operacao: "venda", nossos: 1, mercado: 3 });
    expect(b.bairro.grupos[0]!.evolucao).toHaveLength(1);
    const reg = await chamador.mercado.comparar({ site: "guimaraes", alvo: { tipo: "regiao" } });
    if (reg.tipo !== "regiao") throw Error("tipo inesperado");
    expect(reg.regiao.totalMercado).toBe(3);
    const nada = await chamador.mercado.comparar({ site: "guimaraes", alvo: { tipo: "imovel", id: "outro" } });
    expect(nada).toMatchObject({ tipo: "imovel", encontrado: false, operacoes: [] });
  });
  it("exige integracoes.ler e a ferramenta de agente devolve só números e textos", async () => {
    const { chamador: semPermissao } = montar(["leiloes.ler"]);
    await expect(semPermissao.mercado.comparar({ site: "guimaraes", alvo: { tipo: "regiao" } })).rejects.toThrow();
    const { radar, leiloes, ctx } = montar();
    await radar.coletar(T, EMP);
    const f = leiloes.modulo.ferramentas!.find((x) => x.nome === "mercado_comparar")!;
    const saida = JSON.stringify(
      await f.executar({ ...ctx, tenantId: T }, { site: "guimaraes", alvo: { tipo: "imovel", id: "imovel-1" } }),
    );
    expect(saida).not.toMatch(/https?:\/\//);
    expect(saida).toMatch(/acima da mediana/);
  });
});

it("Sentinela exige leitura, limita filtros e não permite coletar com permissão de leitura", async () => {
  const leitor = montar(["integracoes.ler"]).chamador;
  expect((await leitor.mercado.sentinela({ site: "guimaraes" })).total).toBe(0);
  await expect(leitor.mercado.coletar({ site: "guimaraes" })).rejects.toThrow();
  await expect(montar([]).chamador.mercado.sentinela({ site: "guimaraes" })).rejects.toThrow();
  await expect(leitor.mercado.sentinela({ site: "guimaraes", dias: 61 })).rejects.toThrow();
});
