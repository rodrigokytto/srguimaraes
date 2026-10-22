import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import { fonteCaixa } from "./caixa.ts";
import { RepositorioOportunidadesMemoria } from "./repositorio.ts";
import { ServicoOportunidades } from "./servico.ts";

const T = "00000000-0000-4000-8000-0000000000a1";
const E = "00000000-0000-4000-8000-0000000000b1";
const ctx = { tenantId: T, empresaId: E, ator: "analista-1" };
const fixture = new Uint8Array(readFileSync(new URL("./fixtures/Lista_imoveis_MT.csv", import.meta.url)));
const CAB =
  "Lista de Imóveis da Caixa;\nData de geração: 21/10/2026;\nN° do imóvel;UF;Cidade;Bairro;Endereço;Preço;Valor de avaliação;Desconto;Financiamento;Descrição;Modalidade de venda;Link de acesso";
const linha = (chave: string, preco: string, modalidade = "Venda Direta Online", uf = "MT", cidade = "CUIABA") =>
  `${chave};${uf};${cidade};JARDIM FICTICIO;RUA EXEMPLO;${preco};240.000,00;0;Sim;Casa, 70.00 de área privativa, 2 qto(s).;${modalidade};`;
const csv = (...linhas: string[]) => new Uint8Array(Buffer.from([CAB, ...linhas].join("\r\n"), "latin1"));

let relogio: number;
let servico: ServicoOportunidades;
beforeEach(() => {
  relogio = Date.parse("2026-10-21T10:00:00Z");
  servico = new ServicoOportunidades(new RepositorioOportunidadesMemoria(), [fonteCaixa], undefined, () => {
    relogio += 1000;
    return new Date(relogio);
  });
});

describe("importação", () => {
  it("registra o lote com contagens e erros por linha", async () => {
    const { lote, novosIds } = await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    expect(lote).toMatchObject({
      fonte: "caixa",
      arquivo: "Lista_imoveis_MT.csv",
      dataGeracao: "2026-10-20",
      lidos: 4,
      novos: 4,
      totalErros: 2,
      situacao: "concluido_com_erros",
      repetido: false,
      importadoPor: "analista-1",
    });
    expect(lote.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(novosIds).toHaveLength(4);
    expect(lote.erros.map((e) => e.motivo).join(" ")).toMatch(/Preço inválido/);
  });

  it("reimportar o mesmo arquivo não duplica nem gera histórico", async () => {
    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    const { lote } = await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    expect(lote).toMatchObject({ novos: 0, alterados: 0, inalterados: 4, sairam: 0, repetido: true });
    const r = await servico.listar(ctx, { situacao: "todas" });
    expect(r.total).toBe(4);
    expect(r.itens.every((o) => o.historico.length === 0)).toBe(true);
    expect(await servico.lotes(ctx)).toHaveLength(2);
  });

  it("mudança de preço e de modalidade entra no histórico com valor anterior e data", async () => {
    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", csv(linha("9000000000001", "120.000,00")));
    const { lote } = await servico.importar(
      ctx,
      "caixa",
      "Lista_imoveis_MT.csv",
      csv(linha("9000000000001", "110.000,00", "Leilão SFI - Edital Único")),
    );
    expect(lote.alterados).toBe(1);
    const [o] = (await servico.listar(ctx)).itens;
    expect(o?.preco).toBe(110000);
    expect(o?.historico).toEqual([
      { em: lote.importadoEm, loteId: lote.id, campo: "preco", anterior: 120000, novo: 110000 },
      {
        em: lote.importadoEm,
        loteId: lote.id,
        campo: "modalidade",
        anterior: "Venda Direta Online",
        novo: "Leilão SFI - Edital Único",
      },
    ]);
  });

  it("item ausente na nova lista da mesma UF vira 'saiu da lista' com data; outra UF não é afetada", async () => {
    await servico.importar(
      ctx,
      "caixa",
      "Lista_imoveis_MT.csv",
      csv(linha("9000000000001", "1.000,00"), linha("9000000000002", "2.000,00")),
    );
    await servico.importar(
      ctx,
      "caixa",
      "Lista_imoveis_GO.csv",
      csv(linha("9000000000009", "1.000,00", "Venda Online", "GO", "GOIANIA")),
    );
    const { lote } = await servico.importar(
      ctx,
      "caixa",
      "Lista_imoveis_MT.csv",
      csv(linha("9000000000001", "1.000,00")),
    );
    expect(lote.sairam).toBe(1);
    const todos = (await servico.listar(ctx, { situacao: "todas" })).itens;
    const saiu = todos.find((o) => o.chave === "9000000000002");
    expect(saiu).toMatchObject({ situacaoLista: "saiu_da_lista", saiuEm: lote.importadoEm });
    expect(saiu?.historico.at(-1)).toMatchObject({ campo: "situacao", anterior: "na_lista", novo: "saiu_da_lista" });
    expect(todos.find((o) => o.chave === "9000000000009")?.situacaoLista).toBe("na_lista");
    expect((await servico.listar(ctx)).total).toBe(2);

    const volta = await servico.importar(
      ctx,
      "caixa",
      "Lista_imoveis_MT.csv",
      csv(linha("9000000000001", "1.000,00"), linha("9000000000002", "2.000,00")),
    );
    expect(volta.lote.voltaram).toBe(1);
    const voltou = (await servico.listar(ctx)).itens.find((o) => o.chave === "9000000000002");
    expect(voltou).toMatchObject({ situacaoLista: "na_lista", saiuEm: null });
  });

  it("arquivo que não é da fonte falha sem apagar nada da lista", async () => {
    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    const { lote } = await servico.importar(
      ctx,
      "caixa",
      "Lista_imoveis_MT.csv",
      new Uint8Array(Buffer.from("a;b\n1;2")),
    );
    expect(lote.situacao).toBe("falhou");
    expect(lote.sairam).toBe(0);
    expect((await servico.listar(ctx)).total).toBe(4);
  });
});

describe("lista, filtros e ordenação", () => {
  it("filtra por cidade sem acento, desconto mínimo e ordena por nota", async () => {
    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    const cuiaba = await servico.listar(ctx, { cidades: ["Cuiabá"] });
    expect(cuiaba.itens.map((o) => o.chave).sort()).toEqual(["1000000000001", "1000000000005"]);
    const desconto = await servico.listar(ctx, { descontoMin: 40 });
    expect(desconto.itens.map((o) => o.chave).sort()).toEqual(["1000000000001", "1000000000003"]);
    const todas = await servico.listar(ctx, { ordem: "nota" });
    const notas = todas.itens.map((o) => o.calculo.nota);
    expect(notas).toEqual([...notas].sort((a, b) => b - a));
    expect(todas.opcoes.ufs).toEqual(["MT"]);
  });

  it("usa a referência de mercado do serviço declarado", async () => {
    const comMercado = new ServicoOportunidades(
      new RepositorioOportunidadesMemoria(),
      [fonteCaixa],
      async () => (c) =>
        c.bairro === "JARDIM FICTICIO" && c.grupo === "casas" ? { medianaM2: 3000, amostra: 8 } : null,
    );
    await comMercado.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    const o = (await comMercado.listar(ctx)).itens.find((i) => i.chave === "1000000000001");
    expect(o?.calculo.mercado).toMatchObject({ medianaM2: 3000, diferencaPct: -43 });
  });
});

describe("análise humana e due diligence", () => {
  it("segue as transições, exige motivo e checklist, e registra auditoria", async () => {
    const { novosIds } = await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    const id = novosIds[0]!;
    await expect(servico.alterarStatus(ctx, id, "proposta")).rejects.toThrow(/Não é possível passar/);
    await servico.alterarStatus(ctx, id, "em_analise");
    await expect(servico.alterarStatus(ctx, id, "proposta")).rejects.toThrow(/Matrícula/);
    await servico.atualizarChecklist(ctx, id, "matricula", {
      situacao: "ok",
      responsavel: "Jurídico",
      anotacao: "Sem ônus",
    });
    await servico.atualizarChecklist(ctx, id, "edital", { situacao: "atencao" });
    await servico.definirResponsavel(ctx, id, "Corretor A");
    await servico.anotar(ctx, id, "Visitar na sexta.");
    await servico.adicionarItemChecklist(ctx, id, "Consulta de processos do ex-mutuário");
    const proposta = await servico.alterarStatus(ctx, id, "proposta");
    expect(proposta.analise.status).toBe("proposta");
    await expect(servico.alterarStatus(ctx, id, "arrematada")).rejects.toThrow(/pendentes/);
    await expect(servico.alterarStatus(ctx, id, "descartada")).rejects.toThrow(/motivo/);
    await servico.alterarStatus(ctx, id, "descartada", "Ocupado, com ação judicial");

    const detalhe = await servico.obter(ctx, id);
    const a = detalhe?.oportunidade.analise;
    expect(a).toMatchObject({
      status: "descartada",
      responsavel: "Corretor A",
      motivoDescarte: "Ocupado, com ação judicial",
    });
    expect(a?.checklist.find((c) => c.id === "matricula")).toMatchObject({
      situacao: "ok",
      responsavel: "Jurídico",
      anotacao: "Sem ônus",
      atualizadoPor: "analista-1",
    });
    expect(a?.checklist).toHaveLength(7);
    expect(a?.anotacoes[0]).toMatchObject({ autor: "analista-1", texto: "Visitar na sexta." });
    expect(detalhe?.auditoria.map((e) => e.acao)).toEqual([
      "status",
      "status",
      "checklist",
      "anotacao",
      "responsavel",
      "checklist",
      "checklist",
      "status",
    ]);
    expect(detalhe?.auditoria.every((e) => e.ator === "analista-1")).toBe(true);
  });

  it("reimportação preserva a análise humana", async () => {
    const { novosIds } = await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    await servico.alterarStatus(ctx, novosIds[0]!, "em_analise");
    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    expect((await servico.obter(ctx, novosIds[0]!))?.oportunidade.analise.status).toBe("em_analise");
  });
});

describe("critérios salvos e alertas", () => {
  it("itens novos que batem com o critério viram alerta até serem marcados como vistos", async () => {
    const c = await servico.salvarCriterio(ctx, {
      nome: "Casas em Cuiabá até 200 mil",
      ufs: ["MT"],
      cidades: ["Cuiabá"],
      tipos: ["Casa"],
      modalidades: [],
      precoMin: null,
      precoMax: 200_000,
      descontoMin: 30,
    });
    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    let [r] = await servico.criteriosComAlertas(ctx);
    expect(r?.alertas.map((o) => o.chave)).toEqual(["1000000000001"]);

    // Outro usuário não vê o critério de quem criou.
    expect(await servico.criteriosComAlertas({ ...ctx, ator: "outra-pessoa" })).toEqual([]);

    await servico.marcarAlertasVistos(ctx, c.id);
    [r] = await servico.criteriosComAlertas(ctx);
    expect(r?.alertas).toEqual([]);

    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", csv(linha("9000000000077", "150.000,00")));
    [r] = await servico.criteriosComAlertas(ctx);
    expect(r?.alertas.map((o) => o.chave)).toEqual(["9000000000077"]);

    // Item já em análise deixa de ser alerta.
    await servico.alterarStatus(ctx, r!.alertas[0]!.id, "em_analise");
    [r] = await servico.criteriosComAlertas(ctx);
    expect(r?.alertas).toEqual([]);

    expect(await servico.removerCriterio({ ...ctx, ator: "outra-pessoa" }, c.id)).toBe(false);
    expect(await servico.removerCriterio(ctx, c.id)).toBe(true);
  });
});

describe("isolamento", () => {
  it("tenant e empresa diferentes não enxergam as oportunidades", async () => {
    await servico.importar(ctx, "caixa", "Lista_imoveis_MT.csv", fixture);
    expect((await servico.listar({ ...ctx, tenantId: "00000000-0000-4000-8000-0000000000a2" })).total).toBe(0);
    expect((await servico.listar({ ...ctx, empresaId: "00000000-0000-4000-8000-0000000000b2" })).total).toBe(0);
  });
});
