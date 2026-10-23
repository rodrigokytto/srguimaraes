import { readFileSync } from "node:fs";
import { BarramentoMemoria, type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { calcularCustos, riscos } from "./analise.ts";
import { detalhesDaDescricao, lerListaCaixa, numeroBR, tipoDaDescricao } from "./caixa.ts";
import { simularParcela } from "./fontes/bcb.ts";
import { lerDetalheCaixa } from "./fontes/caixa-detalhe.ts";
import { normalizarUniao } from "./fontes/uniao.ts";
import { conciliar, dadosDaListaCaixa, dadosDaPlanilha } from "./importador.ts";
import { criarModuloLeiloes, EVENTOS_LEILOES } from "./index.ts";
import { Localidades } from "./localidades.ts";
import { RepositorioMemoriaLeiloes } from "./repositorio.ts";
import { xlsxParaTexto } from "./xlsx.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const OUTRO = "00000000-0000-4000-8000-000000000099";
const amostra = readFileSync(new URL("../dados/amostra-caixa-MT.csv", import.meta.url));
const localidades = Localidades.doArquivo();
const ler = (n: string) => readFileSync(new URL(`../dados/${n}`, import.meta.url));
const codificar = (t: string) => new TextEncoder().encode(t);

/** Respostas das fontes públicas nos testes (nada sai para a internet). */
function respostaDaFonte(url: string, listaCaixa: Uint8Array): Uint8Array {
  if (url.includes("/listaweb/")) return listaCaixa;
  if (url.includes("detalhe-imovel.asp")) return ler("amostra-caixa-detalhe-leilao.html");
  if (url.includes("/api/public/imoveis?"))
    return url.includes("sala=leilao") ? ler("amostra-uniao-lista.json") : new Uint8Array();
  if (url.includes("/api/public/imoveis/")) return ler("amostra-uniao-imovel.json");
  if (url.includes("olinda.bcb.gov.br")) return ler("amostra-juros-bcb-bancos.json");
  if (url.includes("bcdata.sgs.20772")) return codificar('[{"data":"01/08/2026","valor":"14.24"}]');
  if (url.includes("bcdata.sgs.20773")) return codificar('[{"data":"01/08/2026","valor":"10.91"}]');
  throw new Error(`URL inesperada no teste: ${url}`);
}

function montar(inicio = new Date("2026-10-21T09:00:00Z")) {
  let agora = inicio;
  let n = 0;
  let arquivo: Uint8Array = amostra;
  let feeds: Record<string, string> = {};
  const urls: string[] = [];
  const repo = new RepositorioMemoriaLeiloes();
  const leiloes = criarModuloLeiloes({
    repositorio: repo,
    agora: () => agora,
    gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
    localidades,
    baixar: async (url) => {
      urls.push(url);
      if (feeds[url] !== undefined) return codificar(feeds[url]!);
      return respostaDaFonte(url, arquivo);
    },
    nomeUsuario: async (_t, id) => (id === "u1" ? "Ana Analista" : null),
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
    usarFeeds: (f: Record<string, string>) => {
      feeds = f;
    },
    trocarArquivo: (a: Uint8Array | string) => {
      arquivo = typeof a === "string" ? new TextEncoder().encode(a) : a;
    },
    equipe: chamador(ctx(TENANT, ["*"])),
    colega: chamador({ ...ctx(TENANT, ["*"]), usuarioId: "u2" }),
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
    const r3 = conciliar([...r1.novas.map((o) => r2.alteradas.find((x) => x.id === o.id) ?? o)], dados, {
      tenantId: TENANT,
      fonte: "caixa",
      agora: depois,
      gerarId,
      completa: true,
    });
    expect(r3.importacao.voltaram).toBe(1);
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

    await m.equipe.admin.analise.abrir({ oportunidadeId: id });
    await m.equipe.admin.analise.situacao({ oportunidadeId: id, situacao: "em_analise" });
    await m.equipe.admin.analise.custos({ oportunidadeId: id, parametros: { debitosEstimados: 3000 } });
    const d2 = await m.equipe.admin.detalhe({ id });
    expect(d2.acompanhamento?.situacao).toBe("em_analise");
    expect(d2.oportunidade.custos.debitos).toBe(3000);
    expect(d2.transicoes.map((t) => t.situacao)).toContain("proposta");
    expect(d2.auditoria.map((a) => a.acao)).toEqual(["custos", "situacao", "abrir"]);
    expect((await m.equipe.admin.acompanhamentos.listar())[0]?.oportunidade?.id).toBe(id);
  });

  it("análise com regras de due diligence, responsável, anotações e auditoria", async () => {
    const m = montar();
    await m.equipe.admin.importarCaixa({});
    const id = (await m.equipe.admin.buscar({ porPagina: 1 })).itens[0]!.id;
    const op = { oportunidadeId: id };
    await m.equipe.admin.analise.abrir(op);
    await expect(m.equipe.admin.analise.situacao({ ...op, situacao: "arrematado" })).rejects.toThrow(
      /Não é possível passar/,
    );
    await expect(m.equipe.admin.analise.situacao({ ...op, situacao: "descartado" })).rejects.toThrow(
      /motivo do descarte/,
    );
    await m.equipe.admin.analise.situacao({ ...op, situacao: "em_analise" });
    await expect(m.equipe.admin.analise.situacao({ ...op, situacao: "proposta" })).rejects.toThrow(
      /Antes da proposta, confira/,
    );
    await m.equipe.admin.analise.checklist({ ...op, chave: "matricula", situacao: "ok", responsavel: "Ana" });
    await m.equipe.admin.analise.checklist({ ...op, chave: "edital", situacao: "ok" });
    await expect(m.equipe.admin.analise.checklist({ ...op, chave: "edital", situacao: "ok" })).rejects.toThrow(
      /Nada mudou/,
    );
    await m.equipe.admin.analise.situacao({ ...op, situacao: "proposta" });
    await expect(m.equipe.admin.analise.situacao({ ...op, situacao: "arrematado" })).rejects.toThrow(/itens pendentes/);
    await m.equipe.admin.analise.adicionarItem({ ...op, texto: "Conferir vaga de garagem no condomínio" });
    await m.equipe.admin.analise.responsavel({ ...op, responsavel: "Ana" });
    await m.equipe.admin.analise.anotar({ ...op, texto: "Cliente da encomenda CA-ENC-1 gostou." });
    const lista = (await m.equipe.admin.acompanhamentos.listar())[0]!;
    expect(lista).toMatchObject({ situacao: "proposta", responsavel: "Ana", nomeSituacao: "Proposta / lance" });
    expect(lista.checklist).toHaveLength(10);
    expect(lista.pendentes).toBe(8);
    for (const c of lista.checklist.filter((x) => x.situacao === "pendente"))
      await m.equipe.admin.analise.checklist({ ...op, chave: c.chave, situacao: "nao_se_aplica" });
    await m.equipe.admin.analise.situacao({ ...op, situacao: "arrematado" });
    const trilha = await m.equipe.admin.analise.auditoria(op);
    expect(trilha[0]).toMatchObject({ acao: "situacao", ator: "Ana Analista" });
    expect(trilha.length).toBeGreaterThan(15);
    expect(m.recebidos).toContain(EVENTOS_LEILOES.analiseSituacao);
    await expect(m.leitor.admin.analise.abrir(op)).rejects.toThrow(/Permissão/);
    const naFila = await m.equipe.admin.buscar({ analise: ["arrematado"] });
    expect(naFila.itens.map((i) => i.id)).toEqual([id]);
    expect(naFila.itens[0]).toMatchObject({ analise: "arrematado", nomeAnalise: "Arrematado" });
    const fora = await m.equipe.admin.buscar({ analise: ["fora"], porPagina: 1 });
    expect(fora.total).toBe(naFila.naFila ? (await m.equipe.admin.buscar({})).total - 1 : 0);
    const d = await m.equipe.admin.detalhe({ id });
    const soma = d.motivosNota.reduce((x, y) => x + y.pontos, 0);
    expect(Math.abs(Math.max(0, Math.min(100, Math.round(soma))) - d.oportunidade.pontuacao)).toBeLessThanOrEqual(1);
    expect(d.motivosNota.some((x) => /Desconto de/.test(x.texto))).toBe(true);
  });

  it("ferramentas dos agentes: novas fora da fila e resumo sem inventar dado", async () => {
    const m = montar();
    await m.equipe.admin.importarCaixa({});
    m.avancar(1);
    const texto = new TextDecoder("latin1").decode(amostra);
    const linha = texto.split(/\r?\n/).find((l) => /;Casa,/.test(l))!;
    m.trocarArquivo(
      new TextEncoder().encode(`${texto.trimEnd()}\n${linha.replace(linha.split(";")[0]!.trim(), "8888888888888")}\n`),
    );
    await m.equipe.admin.importarCaixa({});
    const ferramentas = m.leiloes.modulo.ferramentas!;
    const ctx = {
      tenantId: TENANT,
      usuarioId: "u1",
      permissoes: new Set(["leiloes.ler"]),
      db: null,
      eventos: null as never,
      servicos: null as never,
    };
    const novas = (await ferramentas.find((f) => f.nome === "oportunidades_listar_novas")!.executar(ctx, {})) as {
      total: number;
      itens: { id: string; codigoFonte: string; texto: string }[];
    };
    expect(novas.total).toBe(1);
    expect(novas.itens[0]!.codigoFonte).toBe("8888888888888");
    expect(novas.itens[0]!.texto).toMatch(/não é promessa de retorno/);
    const r = (await ferramentas
      .find((f) => f.nome === "oportunidades_resumir")!
      .executar(ctx, { id: novas.itens[0]!.id })) as { analise: string };
    expect(r.analise).toBe("fora da fila de análise");
  });

  it("busca salva pessoal só aparece para quem criou; lote repetido é avisado", async () => {
    const m = montar();
    const r1 = await m.equipe.admin.importarCaixa({});
    expect(r1.importacao.hash).toMatch(/^[0-9a-f]{64}$/);
    const r2 = await m.equipe.admin.importarCaixa({});
    expect(r2.importacao.erros[0]).toMatch(/idêntico/);
    await m.equipe.admin.buscas.salvar({ nome: "Minha busca", filtros: { ufs: ["MT"] }, escopo: "pessoal" });
    expect(await m.equipe.admin.buscas.listar()).toHaveLength(1);
    expect(await m.colega.admin.buscas.listar()).toHaveLength(0);
    expect(await m.colega.admin.buscas.alertas()).toHaveLength(0);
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
    expect(r.resultados.find((x) => x.fonte === "caixa")?.importacao?.novos).toBe(1);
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

describe("painel não espera fonte externa lenta", () => {
  it("abre com a última taxa conhecida quando o Banco Central demora e atualiza depois", async () => {
    let liberar: (() => void) | null = null;
    const leiloes = criarModuloLeiloes({
      repositorio: new RepositorioMemoriaLeiloes(),
      agora: () => new Date("2026-10-21T09:00:00Z"),
      localidades,
      esperaFontesMs: 30,
      baixar: (url) =>
        url.includes("bcdata.sgs")
          ? new Promise<Uint8Array>((ok) => {
              liberar = () => ok(respostaDaFonte(url, amostra));
            })
          : Promise.resolve(respostaDaFonte(url, amostra)),
    });
    const ctx = {
      tenantId: TENANT,
      usuarioId: "u1",
      permissoes: new Set(["leiloes.ler"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    } as unknown as ContextoPlataforma;
    const chamar = criarChamador(leiloes.router)(ctx);
    const inicio = Date.now();
    const painel = await chamar.admin.painel();
    expect(Date.now() - inicio).toBeLessThan(1_000);
    expect(painel.taxas).toBeNull();
    expect(liberar).not.toBeNull();
  });
});

describe("outras fontes", () => {
  const agora = new Date("2026-10-21T09:00:00Z");

  it("lê a página do imóvel na Caixa: matrícula, FGTS, despesas, edital, leiloeiro e datas", () => {
    const leilao = lerDetalheCaixa(ler("amostra-caixa-detalhe-leilao.html").toString("utf8"), agora);
    expect(leilao).toMatchObject({
      matriculas: ["18444"],
      comarca: "AGUA BOA-MT",
      aceitaFgts: true,
      despesasCondominio: "Sob responsabilidade do comprador.",
      leiloeiro: "LEILOEIRA DE TESTE",
      precoSegundoLeilao: 179462.76,
    });
    expect(leilao.edital).toContain("0052/0226");
    expect(leilao.primeiroLeilao?.toISOString()).toBe("2026-11-30T13:00:00.000Z");
    expect(leilao.segundoLeilao?.toISOString()).toBe("2026-12-04T13:00:00.000Z");
    expect(leilao.linkMatricula).toBe("https://venda-imoveis.caixa.gov.br/editais/matricula/MT/8787708511655.pdf");
    expect(leilao.linkEdital).toMatch(/\/editais\/EL00520226CPARE\.PDF$/);

    const venda = lerDetalheCaixa(ler("amostra-caixa-detalhe-venda.html").toString("utf8"), agora);
    expect(venda.financiamento).toMatch(/somente SBPE/);
    expect(venda.despesasCondominio).toMatch(/10%/);
    expect(venda.observacoes.join(" ")).toMatch(/averbados/);
    expect(venda.primeiroLeilao).toBeNull();
  });

  it("normaliza imóvel da União sem copiar dados de comprador", () => {
    const lista = JSON.parse(ler("amostra-uniao-lista.json").toString("utf8"));
    const det = JSON.parse(ler("amostra-uniao-imovel.json").toString("utf8"));
    const o = normalizarUniao(lista.content[0], det, localidades, agora)!;
    expect(o).toMatchObject({
      fonte: "uniao",
      uf: "AL",
      cidade: "Maceió",
      tipo: "casa",
      modalidade: "leilao_publico",
      preco: 590000,
      areaPrivativa: 240,
      areaTerreno: 290.75,
      aceitaFinanciamento: false,
    });
    expect(o.link).toBe("https://imoveis.economia.gov.br/imovel/3208/894");
    expect(o.detalhes.edital).toBe("SPU/AL 018/2026");
    expect(o.detalhes.linkEdital).toMatch(/^https:\/\/imoveis\.economia\.gov\.br\/api\/public\/editais\//);
    expect(JSON.stringify(o)).not.toMatch(/Comprador|cpfCnpj/i);
  });

  it("simula a parcela com a taxa do Banco Central", () => {
    const s = simularParcela(300_000, 20, 420, 12);
    expect(s.financiado).toBe(240_000);
    expect(s.entrada).toBe(60_000);
    expect(s.taxaAm).toBeCloseTo(0.95, 2);
    expect(Math.abs(s.sacPrimeira - (240_000 / 420 + 240_000 * (1.12 ** (1 / 12) - 1)))).toBeLessThanOrEqual(1);
    expect(s.price).toBeLessThan(s.sacPrimeira);
    expect(Math.abs(s.rendaMinima - s.sacPrimeira / 0.3)).toBeLessThanOrEqual(2);
  });

  it("lê planilha .xlsx do leiloeiro", () => {
    const folha = `<worksheet><sheetData>
      <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c><c r="E1" t="s"><v>4</v></c></row>
      <row r="2"><c r="A2" t="inlineStr"><is><t>L-7</t></is></c><c r="B2" t="s"><v>5</v></c><c r="C2" t="s"><v>6</v></c><c r="D2"><v>210000</v></c><c r="E2"><v>46337</v></c></row>
    </sheetData></worksheet>`;
    const textos = ["codigo", "uf", "cidade", "preco", "data_leilao", "MT", "Sinop"];
    const compartilhadas = `<sst>${textos.map((t) => `<si><t>${t}</t></si>`).join("")}</sst>`;
    const xlsx = zipSync({
      "xl/worksheets/sheet1.xml": strToU8(folha),
      "xl/sharedStrings.xml": strToU8(compartilhadas),
    });
    const r = dadosDaPlanilha(xlsxParaTexto(xlsx), "judicial", localidades);
    expect(r.dados[0]).toMatchObject({
      codigoFonte: "L-7",
      cidade: "Sinop",
      uf: "MT",
      preco: 210000,
      modalidade: "leilao_judicial",
    });
    expect(r.dados[0]!.dataLeilao?.toISOString().slice(0, 10)).toBe("2026-11-11");
  });

  it("coletores complementares respeitam a seleção da central sem executar outras fontes", async () => {
    const m = montar();
    expect(await m.leiloes.http.radarComplementar(TENANT, "parceiros")).toBe(0);
    expect(await m.leiloes.http.radarComplementar(TENANT, "detalhes")).toBe(0);
    expect(m.urls).toEqual([]);
    expect(await m.leiloes.http.radarComplementar(TENANT, "bcb")).toBeGreaterThan(0);
    expect(m.urls.length).toBeGreaterThan(0);
    expect(m.urls.every((url) => url.includes("bcb.gov.br"))).toBe(true);
  });

  it("radar diário junta Caixa, União, parceiros e Banco Central; o detalhe lê a página da fonte", async () => {
    const m = montar();
    const csv =
      "codigo;uf;cidade;tipo;preco;avaliacao;link\nP1;MT;Tangará da Serra;casa;150000;250000;https://parceiro.exemplo/lote/1\nP2;MT;Sinop;terreno;90000;;https://parceiro.exemplo/lote/2";
    const json = JSON.stringify([
      { codigo: "J1", uf: "MT", cidade: "Cuiabá", tipo: "apartamento", preco: 200000, financiamento: true },
    ]);
    const respostas: Record<string, string> = {
      "https://parceiro.exemplo/feed.csv": csv,
      "https://banco.exemplo/feed.json": json,
    };
    const fCsv = await m.equipe.admin.fontesExternas.salvar({
      nome: "Leiloeiro Exemplo",
      origem: "judicial",
      url: "https://parceiro.exemplo/feed.csv",
      formato: "csv",
    });
    await m.equipe.admin.fontesExternas.salvar({
      nome: "Banco Exemplo",
      origem: "banco",
      url: "https://banco.exemplo/feed.json",
      formato: "json",
    });
    m.usarFeeds(respostas);

    const r = await m.leiloes.http.radarDiario(TENANT);
    const porFonte = Object.fromEntries(r.resultados.map((x) => [x.fonte, x]));
    expect(porFonte.caixa?.ok).toBe(true);
    expect(porFonte.uniao?.importacao?.novos).toBe(3);
    expect(porFonte["parceiro: Leiloeiro Exemplo"]?.importacao?.novos).toBe(2);
    expect(porFonte["parceiro: Banco Exemplo"]?.importacao?.novos).toBe(1);
    expect(porFonte.bcb?.mensagem).toContain("14.24");

    const painel = await m.equipe.admin.painel();
    expect(painel.porFonte.map((f) => f.valor).sort()).toEqual(["banco", "caixa", "judicial", "uniao"]);
    expect(painel.taxas?.mercadoAa).toBe(14.24);
    // Primeira carga de cada fonte não vira "novidade".
    expect(painel.resumo.novos7Dias).toBe(0);

    // Parceiro que tira um lote do feed: só aquele lote sai, nada de outra fonte.
    respostas["https://parceiro.exemplo/feed.csv"] = csv.split("\n").slice(0, 2).join("\n");
    const c = await m.equipe.admin.fontesExternas.coletar({ id: fCsv.id });
    expect(c.importacao).toMatchObject({ sairam: 1, rotulo: "Leiloeiro Exemplo" });
    expect((await m.equipe.admin.fontesExternas.listar()).find((f) => f.id === fCsv.id)?.ultimoResultado).toMatch(
      /1 lidos/,
    );

    const leilao = await m.equipe.admin.buscar({ fontes: ["caixa"], modalidades: ["leilao_sfi"], porPagina: 1 });
    const d = await m.equipe.admin.detalhe({ id: leilao.itens[0]!.id });
    expect(d.oportunidade.detalhes?.leiloeiro).toBe("LEILOEIRA DE TESTE");
    expect(d.oportunidade.aceitaFgts).toBe(true);
    expect(d.oportunidade.resumo.dataLeilao).toBeTruthy();
    expect(m.urls.some((u) => u.includes("detalhe-imovel.asp"))).toBe(true);

    const fin = await m.equipe.admin.buscar({ fontes: ["caixa"], aceitaFinanciamento: true, porPagina: 1 });
    const df = await m.equipe.admin.detalhe({ id: fin.itens[0]!.id });
    expect(df.financiamento?.simulacao.taxaAa).toBe(14.24);
    expect(df.financiamento?.porBanco?.anoMes).toBe("2026-09");
    expect(df.financiamento?.porBanco?.modalidades.some((x) => x.caixaAoAno !== null)).toBe(true);
    expect(df.financiamento?.simulacaoCaixa?.taxaAa).toBeGreaterThan(0);
    expect(porFonte["bcb-bancos"]?.ok).toBe(true);

    const grandes = await m.equipe.admin.buscar({ populacaoMin: 500_000 });
    expect(grandes.itens.every((i) => (i.populacao ?? 0) >= 500_000)).toBe(true);
    expect(grandes.total).toBeGreaterThan(0);
  });
});
