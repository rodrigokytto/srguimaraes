import { readFileSync } from "node:fs";
import { BarramentoMemoria, type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { afterEach, describe, expect, it, vi } from "vitest";
import { baixarPadrao } from "./baixar.ts";
import { lerJurosBcb, parcelaPrice, URL_JUROS_BCB } from "./bcb.ts";
import { lerDetalheCaixa, URL_DETALHE_CAIXA } from "./caixa-detalhe.ts";
import { criarModuloLeiloes } from "./index.ts";
import { Localidades } from "./localidades.ts";
import { RepositorioMemoriaLeiloes } from "./repositorio.ts";
import { lerImoveisUniao, lerPaginaUniao, normalizarImovelUniao } from "./uniao.ts";

const fixture = (n: string) => readFileSync(new URL(`../dados/fixtures/${n}`, import.meta.url), "utf8");
const localidades = Localidades.doArquivo();
const TENANT = "00000000-0000-4000-8000-000000000001";

describe("juros do Banco Central (Olinda)", () => {
  it("resume por modalidade só o mês mais recente, com a taxa da Caixa", () => {
    const j = lerJurosBcb(fixture("juros-bcb-2026-09.json"))!;
    expect(j.anoMes).toBe("2026-09");
    const tr = j.modalidades.find((m) => m.regime === "reguladas" && m.indexador === "TR")!;
    expect(tr).toMatchObject({ bancos: 3, menorAoAno: 7.98, caixaAoAno: 7.98, medianaAoAno: 9.66 });
    const pre = j.modalidades.find((m) => m.regime === "mercado" && m.indexador === "prefixado")!;
    expect(pre.menores.map((m) => m.banco)).toEqual([
      "CAIXA ECONOMICA FEDERAL",
      "BCO XP S.A.",
      "BCO SANTANDER (BRASIL) S.A.",
    ]);
    expect(lerJurosBcb({ value: [] })).toBeNull();
  });

  it("monta a URL filtrando imobiliário e calcula a parcela Price", () => {
    expect(decodeURIComponent(URL_JUROS_BCB("2026-09"))).toContain("anoMes eq '2026-09'");
    expect(parcelaPrice(200_000, 0, 100)).toBe(2000);
    const p = parcelaPrice(200_000, 10.94, 360);
    expect(p).toBeGreaterThan(1700);
    expect(p).toBeLessThan(1900);
  });
});

describe("detalhe do imóvel na Caixa", () => {
  it("lê matrícula, comarca, leilões, edital e regras de despesa", () => {
    const d = lerDetalheCaixa(fixture("detalhe-caixa-leilao.html"));
    expect(d).toMatchObject({
      codigo: "8787708511655",
      avaliacao: 222_000,
      matriculas: ["18444"],
      comarca: "AGUA BOA-MT",
      oficio: "01",
      inscricaoImobiliaria: "12915231",
      averbacaoLeiloesNegativos: "Não se aplica",
      edital: "0052/0226 - CPA/RE",
      leiloeiro: "JONAS GABRIEL ANTUNES MOREIRA",
      aceitaFgts: true,
      regraCondominio: "Sob responsabilidade do comprador.",
      cep: "78635-000",
      linkMatricula: "https://venda-imoveis.caixa.gov.br/editais/matricula/MT/8787708511655.pdf",
    });
    expect(d.leiloes).toEqual([
      { ordem: 1, data: new Date("2026-11-30T13:00:00Z"), valorMinimo: 222_000 },
      { ordem: 2, data: new Date("2026-12-04T13:00:00Z"), valorMinimo: 179_462.76 },
    ]);
    expect(URL_DETALHE_CAIXA("878770851165-5")).toMatch(/hdnimovel=8787708511655$/);
  });
});

describe("imóveis da União (SPU)", () => {
  it("normaliza leilão com data da sessão e descarta vendidos", () => {
    const p = lerPaginaUniao(fixture("uniao-leilao.json"));
    const [leilao, vendido] = p.content!;
    const d = normalizarImovelUniao(leilao!, localidades)!;
    expect(d).toMatchObject({
      fonte: "uniao",
      codigoFonte: "3208",
      uf: "AL",
      cidade: "Maceió",
      tipo: "casa",
      preco: 590_000,
      modalidade: "leilao_publico",
      ocupado: true,
      link: "https://imoveis.vendasgov.serpro.gov.br/imovel/3208/894",
    });
    expect(d.codigoIbge).toBe(2704302);
    expect(d.dataLeilao).toEqual(new Date("2026-11-04T13:00:00Z"));
    expect(normalizarImovelUniao(vendido!, localidades)).toBeNull();
    expect(lerPaginaUniao("")).toEqual({ content: [], totalPages: 0, number: 0 });
  });

  it("percorre as salas e registra erro sem derrubar o lote", async () => {
    const r = await lerImoveisUniao(async (url) => {
      if (url.includes("sala=concorrencia")) throw new Error("A fonte respondeu 503");
      return url.includes("sala=leilao") ? fixture("uniao-leilao.json") : "";
    }, localidades);
    expect(r.dados.map((d) => d.codigoFonte)).toEqual(["3208"]);
    expect(r.erros).toEqual(["concorrencia página 1: A fonte respondeu 503"]);
  });
});

describe("atualizar todas as fontes", () => {
  function montar(falharCaixa: boolean) {
    const amostra = readFileSync(new URL("../dados/amostra-caixa-MT.csv", import.meta.url));
    let n = 0;
    const urls: string[] = [];
    const leiloes = criarModuloLeiloes({
      repositorio: new RepositorioMemoriaLeiloes(),
      agora: () => new Date("2026-10-21T09:00:00Z"),
      gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
      localidades,
      baixar: async (url) => {
        urls.push(url);
        if (url.includes("Lista_imoveis")) {
          if (falharCaixa) throw new Error("A fonte respondeu 403");
          return amostra;
        }
        if (url.includes("olinda.bcb")) return new TextEncoder().encode(fixture("juros-bcb-2026-09.json"));
        if (url.includes("detalhe-imovel")) return new TextEncoder().encode(fixture("detalhe-caixa-leilao.html"));
        return new TextEncoder().encode(url.includes("sala=leilao") ? fixture("uniao-leilao.json") : "");
      },
    });
    const eventos = new BarramentoMemoria();
    leiloes.modulo.iniciar?.({ db: null, eventos, servicos: new RegistroServicos() });
    const ctx: ContextoPlataforma = {
      tenantId: TENANT,
      usuarioId: "u1",
      permissoes: new Set(["*"]),
      db: null,
      eventos,
      servicos: new RegistroServicos(),
    };
    return { api: criarChamador(leiloes.router)(ctx), urls };
  }

  it("roda Caixa e União, e a falha de uma não impede a outra", async () => {
    const { api } = montar(true);
    const r = await api.admin.atualizarTodas();
    expect(r.resultados.map((x) => [x.fonte, x.ok])).toEqual([
      ["caixa", false],
      ["uniao", true],
    ]);
    expect(r.resultados[0]!.erro).toContain("403");
    const busca = await api.admin.buscar({ fontes: ["uniao"] });
    expect(busca.total).toBe(1);
  });

  it("expõe juros e o detalhe oficial da Caixa", async () => {
    const { api, urls } = montar(false);
    await api.admin.atualizarTodas();
    const j = await api.admin.juros();
    expect(j.juros?.anoMes).toBe("2026-09");
    await api.admin.juros();
    expect(urls.filter((u) => u.includes("olinda")).length).toBe(2);
    const caixa = await api.admin.buscar({ fontes: ["caixa"], porPagina: 1 });
    const det = await api.admin.detalheFonte({ id: caixa.itens[0]!.id });
    expect(det.disponivel).toBe(true);
    expect(det.detalhe?.comarca).toBe("AGUA BOA-MT");
    const uniao = await api.admin.buscar({ fontes: ["uniao"] });
    expect((await api.admin.detalheFonte({ id: uniao.itens[0]!.id })).disponivel).toBe(false);
  });
});

describe("download da lista da Caixa", () => {
  afterEach(() => vi.unstubAllGlobals());
  const URL_LISTA = "https://venda-imoveis.caixa.gov.br/listaweb/Lista_imoveis_geral.csv";
  const bloqueio = (cookie: string) =>
    new Response("<html><body><script>x()</script>Request unsuccessful. Incapsula incident</body></html>", {
      headers: { "content-type": "text/html", "set-cookie": `${cookie}; path=/` },
    });

  it("visita a página de download, guarda os cookies e tenta de novo quando vem página anti-robô", async () => {
    const chamadas: { url: string; cookie: string | null; referer: string | null }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      const h = new Headers(init.headers);
      chamadas.push({ url, cookie: h.get("cookie"), referer: h.get("referer") });
      if (url.includes("download-lista"))
        return new Response("<html>ok</html>", { headers: { "set-cookie": "ASPSESSION=abc; path=/" } });
      return chamadas.length === 1 ? bloqueio("visid=1") : new Response("\n Lista de Imóveis da Caixa;;");
    });
    const corpo = await baixarPadrao(URL_LISTA);
    expect(new TextDecoder().decode(corpo)).toContain("Lista de Im");
    expect(chamadas).toHaveLength(3);
    expect(chamadas[2]).toEqual({
      url: URL_LISTA,
      cookie: "visid=1; ASPSESSION=abc",
      referer: "https://venda-imoveis.caixa.gov.br/sistema/download-lista.asp",
    });
  });

  it("explica o bloqueio com o começo da resposta quando a segunda tentativa também falha", async () => {
    vi.stubGlobal("fetch", async () => bloqueio("visid=2"));
    await expect(baixarPadrao(URL_LISTA)).rejects.toThrow(/anti-robô.*Request unsuccessful/);
  });

  it("mostra código e tipo quando a fonte responde erro", async () => {
    vi.stubGlobal(
      "fetch",
      async () => new Response("Forbidden", { status: 403, headers: { "content-type": "text/plain" } }),
    );
    await expect(baixarPadrao("https://olinda.bcb.gov.br/x")).rejects.toThrow("respondeu 403 (text/plain)");
  });
});
