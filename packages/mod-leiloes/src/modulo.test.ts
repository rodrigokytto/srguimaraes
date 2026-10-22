import { readFileSync } from "node:fs";
import { BarramentoMemoria, type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { calcularCustos, riscos } from "./analise.ts";
import { detalhesDaDescricao, lerListaCaixa, numeroBR, tipoDaDescricao } from "./caixa.ts";
import { conciliar, dadosDaListaCaixa, dadosDaPlanilha } from "./importador.ts";
import { criarModuloLeiloes, EVENTOS_LEILOES } from "./index.ts";
import { Localidades } from "./localidades.ts";
import { RepositorioMemoriaLeiloes } from "./repositorio.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const OUTRO = "00000000-0000-4000-8000-000000000099";
const amostra = readFileSync(new URL("../dados/amostra-caixa-MT.csv", import.meta.url));
const localidades = Localidades.doArquivo();

function montar(inicio = new Date("2026-10-21T09:00:00Z")) {
  let agora = inicio;
  let n = 0;
  let arquivo: Uint8Array = amostra;
  const urls: string[] = [];
  const repo = new RepositorioMemoriaLeiloes();
  const leiloes = criarModuloLeiloes({
    repositorio: repo,
    agora: () => agora,
    gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
    localidades,
    baixar: async (url) => {
      urls.push(url);
      return arquivo;
    },
    encomendas: async () => [
      { id: "e1", rotulo: "Encomenda CA-ENC-1", cidades: ["Várzea Grande"], tipos: ["casa"], precoMax: 300_000 },
    ],
  });
  const eventos = new BarramentoMemoria();
  const recebidos: string[] = [];
  for (const tipo of Object.values(EVENTOS_LEILOES)) eventos.assinar(tipo, async (e) => void recebidos.push(e.tipo));
  leiloes.modulo.iniciar?.({ db: null, eventos, servicos: new RegistroServicos() });
  const ctx = (tenantId: string | null, permissoes: string[]): ContextoPlataforma => ({
    tenantId,
    usuarioId: "u1",
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
  });
  const chamador = criarChamador(leiloes.router);
  return {
    repo,
    leiloes,
    urls,
    recebidos,
    avancar: (dias: number) => {
      agora = new Date(agora.getTime() + dias * 86_400_000);
    },
    trocarArquivo: (a: Uint8Array | string) => {
      arquivo = typeof a === "string" ? new TextEncoder().encode(a) : a;
    },
    equipe: chamador(ctx(TENANT, ["*"])),
    outro: chamador(ctx(OUTRO, ["*"])),
    leitor: chamador(ctx(TENANT, ["leiloes.ler"])),
    anonimo: chamador(ctx(null, [])),
  };
}

describe("lista oficial da Caixa", () => {
  it("lê o arquivo em latin1 com a data de geração e todas as linhas", () => {
    const l = lerListaCaixa(amostra);
    expect(l.dataGeracao).toBe("20/10/2026");
    expect(l.linhas.length).toBeGreaterThan(100);
    expect(l.erros).toEqual([]);
    const p = l.linhas[0]!;
    expect(p.uf).toBe("MT");
    expect(p.preco).toBeGreaterThan(1000);
    expect(p.link).toMatch(/^https:\/\/venda-imoveis\.caixa\.gov\.br\//);
  });

  it("converte número brasileiro e tira tipo, área e quartos da descrição", () => {
    expect(numeroBR("233.554,23")).toBe(233554.23);
    expect(numeroBR("")).toBeNull();
    expect(tipoDaDescricao("Apartamento, 45.00 de área privativa")).toBe("apartamento");
    expect(tipoDaDescricao("Terreno, 0.00 de área total")).toBe("terreno");
    const d = detalhesDaDescricao(
      "Casa, 56.84 de área total, 56.84 de área privativa, 200.00 de área do terreno, 2 qto(s), 1 vaga(s) de garagem.",
    );
    expect(d).toMatchObject({ areaPrivativa: 56.84, areaTerreno: 200, quartos: 2, vagas: 1 });
  });

  it("acha o município no IBGE com região e mesorregião", () => {
    const { dados } = dadosDaListaCaixa(amostra, localidades);
    const semIbge = dados.filter((d) => !d.codigoIbge);
    expect(semIbge.length).toBe(0);
    const vg = dados.find((d) => d.cidade === "Várzea Grande");
    expect(vg).toMatchObject({ uf: "MT", regiao: "Centro-Oeste" });
    expect(vg?.mesorregiao).toBeTruthy();
    expect(localidades.achar("DF", "TAGUATINGA").cidade).toBe("Brasília");
  });
});

describe("custo total e risco", () => {
  const base = dadosDaListaCaixa(amostra, localidades).dados[0]!;
  const o = {
    ...base,
    id: "x",
    tenantId: TENANT,
    ativo: true,
    primeiraVezEm: new Date(),
    atualizadoEm: new Date(),
    saiuEm: null,
    historicoPreco: [],
  };

  it("venda direta não paga comissão de leiloeiro; leilão paga", () => {
    const venda = calcularCustos({ ...o, preco: 100_000, avaliacao: 200_000, modalidade: "venda_direta" });
    expect(venda.comissao).toBe(0);
    expect(venda.total).toBe(100_000 + 2_000 + 1_500);
    expect(venda.margem).toBe(200_000 - 103_500);
    const leilao = calcularCustos(
      { ...o, preco: 100_000, avaliacao: 200_000, modalidade: "leilao_sfi" },
      { itbiPct: 3, debitosEstimados: 5_000 },
    );
    expect(leilao.comissao).toBe(5_000);
    expect(leilao.total).toBe(100_000 + 3_000 + 1_500 + 5_000 + 5_000);
  });

  it("aponta ocupação não informada e leilão judicial como risco", () => {
    expect(riscos({ ...o, ocupado: null }).some((r) => /Ocupação não informada/.test(r.texto))).toBe(true);
    expect(riscos({ ...o, modalidade: "leilao_judicial" }).some((r) => r.nivel === "alto")).toBe(true);
  });
});

describe("conciliação entre importações", () => {
  it("cria, atualiza com histórico de preço e encerra o que saiu da lista", () => {
    const agora = new Date("2026-10-21T09:00:00Z");
    let n = 0;
    const gerarId = () => `id-${++n}`;
    const { dados } = dadosDaListaCaixa(amostra, localidades);
    const r1 = conciliar([], dados, { tenantId: TENANT, fonte: "caixa", agora, gerarId, completa: true });
    expect(r1.importacao.novos).toBe(dados.length);
    const depois = new Date("2026-10-22T09:00:00Z");
    const mudados = dados.slice(1).map((d, i) => (i === 0 ? { ...d, preco: d.preco - 10_000 } : d));
    const r2 = conciliar(r1.novas, mudados, {
      tenantId: TENANT,
      fonte: "caixa",
      agora: depois,
      gerarId,
      completa: true,
    });
    expect(r2.importacao).toMatchObject({ novos: 0, atualizados: 1, baixaramPreco: 1, sairam: 1 });
    const baixou = r2.alteradas.find((o) => o.codigoFonte === mudados[0]!.codigoFonte)!;
    expect(baixou.historicoPreco.map((h) => h.preco)).toEqual([mudados[0]!.preco + 10_000, mudados[0]!.preco]);
    expect(r2.alteradas.find((o) => o.codigoFonte === dados[0]!.codigoFonte)).toMatchObject({
      ativo: false,
      saiuEm: depois,
    });
  });

  it("lê planilha de leiloeiro com cabeçalho livre", () => {
    const csv =
      "Código;UF;Município;Bairro;Tipo;Lance mínimo;Avaliação;Data leilão;Ocupado;Link\nJ-1;MT;Tangará da Serra;Centro;Casa;150.000,00;300.000,00;10/11/2026;Não;https://exemplo.leiloeiro/lote/1\n;MT;;;;;;;;";
    const r = dadosDaPlanilha(csv, "judicial", localidades);
    expect(r.dados).toHaveLength(1);
    expect(r.dados[0]).toMatchObject({
      codigoFonte: "J-1",
      cidade: "Tangará da Serra",
      preco: 150_000,
      avaliacao: 300_000,
      descontoPct: 50,
      modalidade: "leilao_judicial",
      ocupado: false,
      tipo: "casa",
    });
    expect(r.dados[0]!.dataLeilao?.toISOString().slice(0, 10)).toBe("2026-11-10");
    expect(r.erros).toHaveLength(1);
  });
});

describe("módulo de leilões", () => {
  it("exige tenant e permissão", async () => {
    const m = montar();
    await expect(m.anonimo.admin.painel()).rejects.toThrow(/Tenant/);
    await expect(m.leitor.admin.importarCaixa({})).rejects.toThrow(/Permissão/);
  });

  it("importa a lista nacional, busca por região, UF, mesorregião e cidade e isola o tenant", async () => {
    const m = montar();
    const r = await m.equipe.admin.importarCaixa({});
    expect(m.urls[0]).toContain("Lista_imoveis_geral.csv");
    expect(r.importacao.novos).toBeGreaterThan(100);
    expect(m.recebidos).toContain(EVENTOS_LEILOES.importacaoConcluida);

    const painel = await m.equipe.admin.painel();
    expect(painel.totalAtivas).toBe(r.importacao.novos);
    expect(painel.porRegiao[0]?.nome).toBe("Centro-Oeste");
    expect(painel.destaques.length).toBeGreaterThan(0);

    const loc = await m.equipe.admin.localidades({ uf: "MT" });
    expect(loc.ufs.find((u) => u.uf === "MT")?.total).toBe(r.importacao.novos);
    expect(loc.cidades.length).toBe(142);
    const meso = loc.mesorregioes[0]!.nome;

    const porMeso = await m.equipe.admin.buscar({ mesorregioes: [meso] });
    expect(porMeso.total).toBe(loc.mesorregioes[0]!.total);
    const vg = await m.equipe.admin.buscar({ cidades: ["varzea grande"], tipos: ["casa"], ordem: "menor_preco" });
    expect(vg.itens.every((i) => i.cidade === "Várzea Grande" && i.tipo === "casa")).toBe(true);
    expect(vg.itens.map((i) => i.preco)).toEqual([...vg.itens.map((i) => i.preco)].sort((a, b) => a - b));
    const comDesconto = await m.equipe.admin.buscar({ ufs: ["MT"], descontoMin: 40, aceitaFinanciamento: true });
    expect(comDesconto.itens.every((i) => (i.descontoPct ?? 0) >= 40 && i.aceitaFinanciamento)).toBe(true);

    const regional = await m.equipe.admin.regional({ nivel: "cidade", filtros: { ufs: ["MT"] } });
    expect(regional.grupos.reduce((a, g) => a + g.total, 0)).toBe(r.importacao.novos);

    expect((await m.outro.admin.painel()).totalAtivas).toBe(0);
  });

  it("detalhe traz custo com parâmetros, checklist, comparativo e encomendas compatíveis", async () => {
    const m = montar();
    await m.equipe.admin.importarCaixa({});
    const vg = await m.equipe.admin.buscar({ cidades: ["Várzea Grande"], tipos: ["casa"], precoMax: 250_000 });
    const id = vg.itens[0]!.id;
    const d = await m.equipe.admin.detalhe({ id, parametros: { reformaPct: 10 } });
    expect(d.oportunidade.custos.reforma).toBe(Math.round(d.oportunidade.preco * 0.1));
    expect(d.checklist.length).toBeGreaterThan(5);
    expect(d.comparativo.mesmaCidadeETipo).toBeGreaterThan(0);
    expect(d.encomendasCompativeis.map((e) => e.id)).toEqual(["e1"]);

    await m.equipe.admin.acompanhamentos.salvar({
      oportunidadeId: id,
      situacao: "em_analise",
      checklist: { matricula: true },
      parametros: { debitosEstimados: 3000 },
      nota: "Ver com o cliente",
    });
    const d2 = await m.equipe.admin.detalhe({ id });
    expect(d2.acompanhamento?.situacao).toBe("em_analise");
    expect(d2.oportunidade.custos.debitos).toBe(3000);
    expect((await m.equipe.admin.acompanhamentos.listar())[0]?.oportunidade?.id).toBe(id);
  });

  it("busca salva vira alerta quando entra imóvel novo ou baixa o preço", async () => {
    const m = montar();
    await m.equipe.admin.importarCaixa({});
    const b = await m.equipe.admin.buscas.salvar({
      nome: "Casas em Várzea Grande",
      filtros: { cidades: ["Várzea Grande"], tipos: ["casa"] },
    });
    expect((await m.equipe.admin.buscas.alertas())[0]?.novidades).toBe(0);

    m.avancar(1);
    const texto = new TextDecoder("latin1").decode(amostra);
    const linha = texto.split(/\r?\n/).find((l) => /VARZEA GRANDE/.test(l) && /;Casa,/.test(l))!;
    const codigo = linha.split(";")[0]!.trim();
    const nova = linha.replace(codigo, "9999999999999");
    m.trocarArquivo(new TextEncoder().encode(`${texto.trimEnd()}\n${nova}\n`));
    const r = await m.leiloes.http.radarDiario(TENANT);
    expect(r.importacao.novos).toBe(1);
    expect(r.alertas).toEqual([{ busca: "Casas em Várzea Grande", novidades: 1 }]);
    expect(m.recebidos).toContain(EVENTOS_LEILOES.alertaBusca);
    // A primeira carga não conta como "nova": só o imóvel que entrou depois.
    expect((await m.equipe.admin.painel()).resumo.novos7Dias).toBe(1);
    expect((await m.equipe.admin.buscar({ novosDias: 7 })).total).toBe(1);

    await m.equipe.admin.buscas.visto({ id: b.id });
    expect((await m.equipe.admin.buscas.alertas())[0]?.novidades).toBe(0);
  });

  it("cadastro manual e exportação em CSV", async () => {
    const m = montar();
    const c = await m.equipe.admin.cadastrar({
      fonte: "judicial",
      uf: "MT",
      cidade: "Tangará da Serra",
      tipo: "casa",
      preco: 180_000,
      avaliacao: 320_000,
      modalidade: "leilao_judicial",
      dataLeilao: new Date("2026-11-20"),
    });
    expect(c.importacao.novos).toBe(1);
    const d = await m.equipe.admin.detalhe({ id: c.id! });
    expect(d.oportunidade).toMatchObject({ cidade: "Tangará da Serra", descontoPct: 43.8, regiao: "Centro-Oeste" });
    expect(d.oportunidade.custos.comissao).toBe(9_000);
    const csv = await m.equipe.admin.exportar({ fontes: ["judicial"] });
    expect(csv.total).toBe(1);
    expect(csv.conteudo).toContain("Tangará da Serra");
    expect(csv.conteudo.startsWith("﻿Código;")).toBe(true);
  });

  it("importa a lista enviada como arquivo e encerra só na UF do arquivo", async () => {
    const m = montar();
    await m.equipe.admin.cadastrar({
      fonte: "caixa",
      codigoFonte: "SP-1",
      uf: "SP",
      cidade: "Campinas",
      tipo: "apartamento",
      preco: 200_000,
      modalidade: "venda_direta",
    });
    const r = await m.equipe.admin.importarArquivo({
      formato: "caixa",
      conteudoBase64: Buffer.from(amostra).toString("base64"),
    });
    expect(r.importacao.sairam).toBe(0);
    expect((await m.equipe.admin.buscar({ ufs: ["SP"] })).total).toBe(1);
  });
});
