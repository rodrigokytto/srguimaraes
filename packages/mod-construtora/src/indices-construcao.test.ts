import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import {
  calcularReajusteIndice,
  coletarSerieSgs,
  type LeituraIndice,
  ServicoIndicesConstrucao,
  urlSerieSgs,
} from "./indices-construcao.ts";
import { SinapiMemoria } from "./sinapi.ts";

const T = "00000000-0000-4000-8000-000000000001";
const T2 = "00000000-0000-4000-8000-000000000002";
const E = "00000000-0000-4000-8000-0000000000e1";
const E2 = "00000000-0000-4000-8000-0000000000e2";
const agora = () => new Date("2026-11-28T12:00:00Z");

/** Resposta do SGS no formato publicado pelo Banco Central. */
const respostaSgs = (linhas: [string, string][]) =>
  new Response(JSON.stringify(linhas.map(([data, valor]) => ({ data, valor }))), {
    status: 200,
    headers: { "content-type": "application/json" },
  });

const mesesSgs = (inicio: [number, number], valores: number[]): [string, string][] =>
  valores.map((v, i) => {
    const d = new Date(Date.UTC(inicio[0], inicio[1] - 1 + i, 1));
    return [`01/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`, v.toFixed(2)];
  });

describe("coleta do SGS do Banco Central", () => {
  it("monta a URL pública com a série e a data inicial dd/MM/aaaa", () => {
    expect(urlSerieSgs(192, new Date("2025-10-01T00:00:00Z"))).toBe(
      "https://api.bcb.gov.br/dados/serie/bcdata.sgs.192/dados?formato=json&dataInicial=01/10/2025",
    );
  });

  it("lê as variações mensais, grava fonte, série, referência e data da consulta", async () => {
    const buscar = vi.fn(async () =>
      respostaSgs([
        ["01/09/2026", "0.31"],
        ["01/10/2026", "0,45"],
      ]),
    );
    const leituras = await coletarSerieSgs("IPCA", {
      dataInicial: new Date("2026-09-01T00:00:00Z"),
      buscar,
      agora,
    });
    expect(buscar).toHaveBeenCalledWith(
      "https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados?formato=json&dataInicial=01/09/2026",
      expect.anything(),
    );
    expect(leituras).toHaveLength(2);
    expect(leituras[1]).toMatchObject({
      indice: "IPCA",
      serieSgs: 433,
      referencia: "2026-10",
      valor: 0.45,
      unidade: "%_mes",
      consultadoEm: "2026-11-28T12:00:00.000Z",
    });
    expect(leituras[1]?.fonteUrl).toContain("bcdata.sgs.433");
  });

  it("falha honesta quando o SGS responde erro ou formato inesperado", async () => {
    await expect(
      coletarSerieSgs("INCC", { dataInicial: new Date(), buscar: async () => new Response("x", { status: 503 }) }),
    ).rejects.toThrow(/503/);
    await expect(
      coletarSerieSgs("INCC", {
        dataInicial: new Date(),
        buscar: async () => new Response(JSON.stringify({ erro: 1 }), { status: 200 }),
      }),
    ).rejects.toThrow(/formato/);
  });
});

describe("reajuste só com índices gravados", () => {
  const leitura = (referencia: string, valor: number, indice: LeituraIndice["indice"] = "INCC"): LeituraIndice => ({
    indice,
    referencia,
    valor,
    unidade: indice === "CUB-MT" ? "R$/m2" : "%_mes",
    fonte: "teste",
    fonteUrl: "https://exemplo.invalid",
    consultadoEm: "2026-11-01T00:00:00.000Z",
    registradoPor: "teste",
  });

  it("multiplica as variações mensais depois do mês-base até o mês de reajuste", () => {
    const r = calcularReajusteIndice(
      [leitura("2026-07", 9), leitura("2026-08", 1), leitura("2026-09", 2), leitura("2026-10", 0.5)],
      { indice: "INCC", mesBase: "2026-07", mesReajuste: "2026-10", valorCentavos: 100_000 },
    );
    expect(r.calculado).toBe(true);
    if (!r.calculado) return;
    // 1,01 × 1,02 × 1,005 = 1,035351 (a variação do mês-base não entra)
    expect(r.fator).toBeCloseTo(1.035351, 6);
    expect(r.valorReajustadoCentavos).toBe(103_535);
    expect(r.leiturasUsadas.map((l) => l.referencia)).toEqual(["2026-08", "2026-09", "2026-10"]);
  });

  it("recusa calcular quando falta algum mês e diz quais faltam", () => {
    const r = calcularReajusteIndice([leitura("2026-08", 1), leitura("2026-10", 0.5)], {
      indice: "INCC",
      mesBase: "2026-07",
      mesReajuste: "2026-10",
      valorCentavos: 100_000,
    });
    expect(r).toMatchObject({ calculado: false, mesesFaltando: ["2026-09"] });
  });

  it("CUB-MT usa a razão entre os valores gravados do mês de reajuste e do mês-base", () => {
    const r = calcularReajusteIndice([leitura("2026-01", 2000, "CUB-MT"), leitura("2026-10", 2100, "CUB-MT")], {
      indice: "CUB-MT",
      mesBase: "2026-01",
      mesReajuste: "2026-10",
      valorCentavos: 50_000,
    });
    expect(r).toMatchObject({ calculado: true, valorReajustadoCentavos: 52_500 });
    expect(
      calcularReajusteIndice([leitura("2026-10", 2100, "CUB-MT")], {
        indice: "CUB-MT",
        mesBase: "2026-01",
        mesReajuste: "2026-10",
        valorCentavos: 50_000,
      }),
    ).toMatchObject({ calculado: false, mesesFaltando: ["2026-01"] });
  });
});

describe("serviço de índices por tenant e empresa", () => {
  it("sem nenhuma carga, o monitor diz 'sem carga' em todos os índices", async () => {
    const s = new ServicoIndicesConstrucao({ repositorio: new RegistrosMemoria(), agora });
    const m = await s.monitor(T, E);
    expect(m.indices.map((i) => [i.indice, i.situacao])).toEqual([
      ["INCC", "sem_carga"],
      ["IPCA", "sem_carga"],
      ["CUB-MT", "sem_carga"],
      ["SINAPI-MT", "sem_carga"],
    ]);
    expect(m.indices.every((i) => i.ultima === null)).toBe(true);
    expect(m.baseComposicoesSinapi).toEqual([]);
  });

  it("atualiza INCC e IPCA pelo SGS, grava cada leitura e calcula o acumulado de 12 meses", async () => {
    const repositorio = new RegistrosMemoria();
    const valores = [0.5, 0.4, 0.3, 0.2, 0.1, 0.6, 0.7, 0.8, 0.2, 0.3, 0.4, 0.5, 0.45];
    const buscar = vi.fn(async (url: string) =>
      url.includes("sgs.192") ? respostaSgs(mesesSgs([2025, 10], valores)) : new Response("fora", { status: 500 }),
    );
    const s = new ServicoIndicesConstrucao({ repositorio, buscar, agora });
    const r = await s.atualizarBcb(T, E);
    expect(r.find((x) => x.indice === "INCC")).toMatchObject({ serieSgs: 192, gravadas: 13 });
    expect(r.find((x) => x.indice === "IPCA")?.erro).toMatch(/500/);
    const urlChamada = buscar.mock.calls[0]?.[0] as string;
    expect(urlChamada).toContain("dataInicial=01/10/2025");

    const m = await s.monitor(T, E);
    const incc = m.indices.find((i) => i.indice === "INCC");
    expect(incc?.situacao).toBe("com_carga");
    expect(incc?.ultima).toMatchObject({ referencia: "2026-10", valor: 0.45, serieSgs: 192 });
    const esperado = (valores.slice(1).reduce((a, v) => a * (1 + v / 100), 1) - 1) * 100;
    expect(incc?.acumulado12mPct).toBeCloseTo(esperado, 6);
    expect(m.indices.find((i) => i.indice === "IPCA")?.situacao).toBe("sem_carga");

    // Isolamento: outra empresa do mesmo tenant e outro tenant não veem as leituras.
    expect((await s.leituras(T, E2)).length).toBe(0);
    expect((await s.leituras(T2, E)).length).toBe(0);
  });

  it("acumulado de 12 meses fica nulo e aponta os meses faltando quando a série tem buraco", async () => {
    const s = new ServicoIndicesConstrucao({
      repositorio: new RegistrosMemoria(),
      buscar: async () =>
        respostaSgs([
          ["01/09/2026", "0.31"],
          ["01/10/2026", "0.45"],
        ]),
      agora,
    });
    await s.atualizarBcb(T, E);
    const incc = (await s.monitor(T, E)).indices.find((i) => i.indice === "INCC");
    expect(incc?.acumulado12mPct).toBeNull();
    expect(incc?.mesesFaltando12m).toHaveLength(10);
  });

  it("grava carga mensal de CUB-MT e SINAPI-MT com fonte e URL, e calcula reajuste só com o que foi gravado", async () => {
    const s = new ServicoIndicesConstrucao({ repositorio: new RegistrosMemoria(), agora });
    await expect(
      s.registrarCarga(T, E, {
        indice: "CUB-MT",
        referencia: "2026-10",
        valor: 2100,
        fonte: "",
        fonteUrl: "nao-e-url",
        registradoPor: "u1",
      }),
    ).rejects.toThrow();
    await s.registrarCarga(T, E, {
      indice: "CUB-MT",
      referencia: "2026-01",
      valor: 2000,
      detalhe: "R8-N",
      fonte: "Sinduscon-MT",
      fonteUrl: "https://www.sinduscon-mt.com.br/cub",
      registradoPor: "u1",
    });
    await s.registrarCarga(T, E, {
      indice: "CUB-MT",
      referencia: "2026-10",
      valor: 2100,
      detalhe: "R8-N",
      fonte: "Sinduscon-MT",
      fonteUrl: "https://www.sinduscon-mt.com.br/cub",
      registradoPor: "u1",
    });
    await s.registrarCarga(T, E, {
      indice: "SINAPI-MT",
      referencia: "2026-10",
      valor: 1800.5,
      detalhe: "desonerado",
      fonte: "Caixa — SINAPI",
      fonteUrl: "https://www.caixa.gov.br/sinapi",
      registradoPor: "u1",
    });
    const m = await s.monitor(T, E);
    expect(m.indices.find((i) => i.indice === "CUB-MT")?.ultima).toMatchObject({
      referencia: "2026-10",
      valor: 2100,
      fonteUrl: "https://www.sinduscon-mt.com.br/cub",
      registradoPor: "u1",
    });
    expect(m.indices.find((i) => i.indice === "SINAPI-MT")?.situacao).toBe("com_carga");

    const r = await s.reajuste(T, E, {
      indice: "CUB-MT",
      mesBase: "2026-01",
      mesReajuste: "2026-10",
      valorCentavos: 10_000,
      detalhe: "R8-N",
    });
    expect(r).toMatchObject({ calculado: true, valorReajustadoCentavos: 10_500 });
    const semIncc = await s.reajuste(T, E, {
      indice: "INCC",
      mesBase: "2026-01",
      mesReajuste: "2026-03",
      valorCentavos: 10_000,
    });
    expect(semIncc).toMatchObject({ calculado: false, mesesFaltando: ["2026-02", "2026-03"] });
  });

  it("mostra as referências da base de composições SINAPI importada", async () => {
    const sinapi = new SinapiMemoria();
    await sinapi.importar(T, [
      {
        uf: "MT",
        mes: "2026-10",
        desoneracao: "desonerado",
        codigo: "87878",
        tipo: "composicao",
        descricao: "Chapisco",
        unidade: "m2",
        precoCentavos: 512,
      },
    ]);
    const s = new ServicoIndicesConstrucao({ repositorio: new RegistrosMemoria(), sinapi, agora });
    expect((await s.monitor(T, E)).baseComposicoesSinapi).toEqual([
      { uf: "MT", mes: "2026-10", desoneracao: "desonerado", quantidade: 1 },
    ]);
  });
});
