import { RegistrosMemoria } from "@plataforma/db";
import { afterEach, describe, expect, it } from "vitest";
import { MotorAutomacoesObra, ROTINAS, TIPOS_AUTOMACAO } from "./automacoes-obra.ts";
import {
  cidadesConhecidas,
  classificarDia,
  climaDasObras,
  coordenadasDe,
  definirProvedorClima,
  descricaoTempo,
  type FetchLike,
  melhorJanela,
  montarPrevisao,
  normalizarCidade,
  pendenciasClima,
  ServicoClima,
  servicoSensivel,
  urlPrevisao,
} from "./clima-obra.ts";

const NOW = new Date("2026-12-15T12:00:00Z");

function resposta(chuva: number[], prob: number[] = chuva.map(() => 70)) {
  const n = chuva.length;
  return {
    latitude: -14.62,
    longitude: -57.49,
    timezone: "America/Cuiaba",
    daily: {
      time: chuva.map((_, i) => `2026-12-${String(16 + i).padStart(2, "0")}`),
      precipitation_sum: chuva,
      precipitation_probability_max: prob.slice(0, n),
      weather_code: chuva.map((c) => (c > 5 ? 80 : 1)),
      temperature_2m_max: Array.from({ length: n }, () => 33.4),
      temperature_2m_min: Array.from({ length: n }, () => 22.1),
      wind_speed_10m_max: Array.from({ length: n }, () => 12),
    },
  };
}

function fakeFetch(dados: unknown, status = 200): FetchLike & { chamadas: number } {
  const f = async () => {
    (f as unknown as { chamadas: number }).chamadas++;
    return { ok: status >= 200 && status < 300, status, json: async () => dados };
  };
  return Object.assign(f, { chamadas: 0 }) as FetchLike & { chamadas: number };
}

afterEach(() => definirProvedorClima(null));

describe("clima-obra: coordenadas e normalização", () => {
  it("normaliza acentos, caixa e pontuação", () => {
    expect(normalizarCidade("  Tangará  da Serra ")).toBe("tangara da serra");
    expect(normalizarCidade("Mirassol d'Oeste")).toBe("mirassol d oeste");
  });
  it("resolve cidades de MT sem acento e capitais", () => {
    expect(coordenadasDe("tangara da serra", "mt")).toEqual({ latitude: -14.6231, longitude: -57.4894 });
    expect(coordenadasDe("Cuiabá", "MT")).not.toBeNull();
    expect(coordenadasDe("Goiânia", "GO")).not.toBeNull();
  });
  it("não confunde cidade com UF errada nem desconhecida", () => {
    expect(coordenadasDe("Tangará da Serra", "SP")).toBeNull();
    expect(coordenadasDe("Atlântida", "MT")).toBeNull();
  });
  it("expõe catálogo de cidades", () => {
    const c = cidadesConhecidas();
    expect(c.length).toBeGreaterThanOrEqual(25);
    expect(c.filter((x) => x.uf === "MT").length).toBeGreaterThanOrEqual(20);
  });
});

describe("clima-obra: classificação de risco e serviços", () => {
  it("classifica chuva, probabilidade e vento", () => {
    expect(classificarDia(0, 10, 5)).toBe("baixo");
    expect(classificarDia(6, 30, 5)).toBe("atencao");
    expect(classificarDia(1, 65, 5)).toBe("atencao");
    expect(classificarDia(25, 40, 5)).toBe("alto");
    expect(classificarDia(12, 85, 5)).toBe("alto");
    expect(classificarDia(0, 5, 75)).toBe("alto");
    expect(classificarDia(0, 5, 55)).toBe("atencao");
    expect(classificarDia(Number.NaN, null, null)).toBe("baixo");
  });
  it("descreve códigos de tempo", () => {
    expect(descricaoTempo(0)).toBe("Céu limpo");
    expect(descricaoTempo(95)).toBe("Tempestade");
    expect(descricaoTempo(123)).toBe("Condição variável");
    expect(descricaoTempo(null)).toBe("Sem informação");
  });
  it("monta URL Open-Meteo com fuso de MT", () => {
    const u = urlPrevisao({ latitude: -14.6231, longitude: -57.4894 }, 7);
    expect(u).toContain("api.open-meteo.com/v1/forecast");
    expect(u).toContain("timezone=America%2FCuiaba");
    expect(u).toContain("forecast_days=7");
    expect(urlPrevisao({ latitude: 1, longitude: 2 }, 99)).toContain("forecast_days=16");
  });
  it("calcula melhor janela para serviços com dias necessários", () => {
    const p = montarPrevisao(
      "Tangará da Serra",
      "MT",
      { latitude: -14.6, longitude: -57.4 },
      resposta([8, 0, 0, 6, 0, 0]),
      NOW.toISOString(),
    );
    expect(melhorJanela("concretagem", p.dias)).toEqual({ inicio: "2026-12-17", fim: "2026-12-17" });
    expect(melhorJanela("terraplenagem", p.dias)).toEqual({ inicio: "2026-12-17", fim: "2026-12-18" });
    expect(melhorJanela("inexistente", p.dias)).toBeNull();
    expect(servicoSensivel("cobertura")?.diasNecessarios).toBe(2);
  });
});

describe("clima-obra: montagem e serviço com cache", () => {
  it("monta resumo da semana", () => {
    const p = montarPrevisao(
      "Tangará da Serra",
      "MT",
      { latitude: -14.6, longitude: -57.4 },
      resposta([30, 0, 7, 0, 0, 0, 0]),
      NOW.toISOString(),
    );
    expect(p.disponivel).toBe(true);
    expect(p.dias).toHaveLength(7);
    expect(p.resumo.chuvaSemanaMm).toBe(37);
    expect(p.resumo.diasRiscoAlto).toBe(1);
    expect(p.resumo.diasAtencao).toBe(1);
    expect(p.resumo.primeiraChuvaEm).toBe("2026-12-16");
    expect(p.dias[0]?.descricao).toBe("Pancadas fracas");
  });
  it("usa cache dentro do TTL e renova após expirar", async () => {
    let t = NOW.getTime();
    const f = fakeFetch(resposta([0, 0, 0, 0, 0, 0, 0]));
    const s = new ServicoClima({ fetchImpl: f, agora: () => new Date(t) });
    const a = await s.previsao("Tangará da Serra", "MT");
    const b = await s.previsao("Tangará da Serra", "MT");
    expect(a.fonte).toBe("open-meteo");
    expect(b.fonte).toBe("cache");
    expect(f.chamadas).toBe(1);
    t += 31 * 60_000;
    const c = await s.previsao("Tangará da Serra", "MT");
    expect(c.fonte).toBe("open-meteo");
    expect(f.chamadas).toBe(2);
  });
  it("cidade desconhecida não chama a rede", async () => {
    const f = fakeFetch({});
    const s = new ServicoClima({ fetchImpl: f });
    const p = await s.previsao("Atlântida", "MT");
    expect(p.disponivel).toBe(false);
    expect(p.motivo).toContain("coordenadas");
    expect(f.chamadas).toBe(0);
  });
  it("repetirá em erro 5xx e degrada sem lançar", async () => {
    const f = fakeFetch({}, 503);
    const s = new ServicoClima({ fetchImpl: f, tentativas: 2 });
    const p = await s.previsao("Cuiabá", "MT");
    expect(p.disponivel).toBe(false);
    expect(p.motivo).toContain("503");
    expect(f.chamadas).toBe(2);
  });
  it("não repete em 404 e trata resposta inválida", async () => {
    const f = fakeFetch({}, 404);
    const s = new ServicoClima({ fetchImpl: f });
    expect((await s.previsao("Cuiabá", "MT")).disponivel).toBe(false);
    expect(f.chamadas).toBe(1);
    const g = fakeFetch({ daily: { time: [] } });
    const s2 = new ServicoClima({ fetchImpl: g });
    const p = await s2.previsao("Cuiabá", "MT");
    expect(p.disponivel).toBe(false);
  });
  it("mantém previsão antiga quando a nova falha", async () => {
    let t = NOW.getTime();
    let falhar = false;
    const f = (async () => {
      if (falhar) throw new Error("rede caiu");
      return { ok: true, status: 200, json: async () => resposta([0, 0, 0, 0, 0, 0, 0]) };
    }) as FetchLike;
    const s = new ServicoClima({ fetchImpl: f, agora: () => new Date(t), tentativas: 1 });
    await s.previsao("Cuiabá", "MT");
    t += 60 * 60_000;
    falhar = true;
    const p = await s.previsao("Cuiabá", "MT");
    expect(p.fonte).toBe("cache");
    expect(p.disponivel).toBe(true);
    expect(p.motivo).toContain("rede caiu");
  });
});

describe("clima-obra: obras e pendências", () => {
  it("calcula risco por obra com cidades repetidas em cache", async () => {
    const f = fakeFetch(resposta([30, 0, 0, 0, 0, 0, 0]));
    const s = new ServicoClima({ fetchImpl: f });
    const r = await climaDasObras(
      [
        { id: "2", nome: "B", cidade: "Tangará da Serra", uf: "MT", status: "em_andamento" },
        { id: "1", nome: "A", cidade: "Tangara da Serra", uf: "mt", status: "planejada" },
      ],
      s,
    );
    expect(r.map((x) => x.id)).toEqual(["1", "2"]);
    expect(r[0]?.riscoObra).toBe("alto");
    expect(f.chamadas).toBe(1);
  });
  it("gera pendências só para obras ativas e chuva ≥5 mm", () => {
    const dias = montarPrevisao(
      "Tangará da Serra",
      "MT",
      { latitude: -14.6, longitude: -57.4 },
      resposta([60, 8, 25, 0, 0, 0, 0]),
      NOW.toISOString(),
    ).dias;
    const previsao = montarPrevisao(
      "Tangará da Serra",
      "MT",
      { latitude: -14.6, longitude: -57.4 },
      resposta([60, 8, 25, 0, 0, 0, 0]),
      NOW.toISOString(),
    );
    const obra = (status: string) => ({
      id: `o-${status}`,
      nome: `Obra ${status}`,
      cidade: "x",
      uf: "MT",
      status,
      previsao,
      proximos3Dias: dias.slice(0, 3),
      riscoObra: "alto" as const,
    });
    const p = pendenciasClima([obra("em_andamento"), obra("concluida"), obra("entregue")], "2026-12-15");
    expect(p).toHaveLength(3);
    expect(p.map((x) => x.severidade)).toEqual(["critica", "info", "atencao"]);
    expect(p[0]?.chave).toBe("clima:o-em_andamento:2026-12-16");
  });
});

describe("clima-obra: rotina automática", () => {
  const TENANT = "00000000-0000-4000-8000-0000000000a1";
  const EMPRESA = "00000000-0000-4000-8000-0000000000b1";

  it("existe com permissão de planejamento e sem provedor não abre pendência", async () => {
    const def = ROTINAS.find((r) => r.id === "chuva_prevista_obra");
    expect(def?.permissao).toBe("construtora.planejar");
    expect(def?.risco).toBe("leitura");
    const repo = new RegistrosMemoria();
    const motor = new MotorAutomacoesObra(repo, { agora: () => NOW });
    const r = await motor.executar(TENANT, EMPRESA, "chuva_prevista_obra", { ator: "t", manual: true });
    expect(r.executada).toBe(true);
    expect((await motor.pendencias(TENANT, EMPRESA, { status: "aberta" })).length).toBe(0);
  });

  it("abre pendência idempotente e resolve quando a chuva some", async () => {
    const repo = new RegistrosMemoria();
    await repo.transacao(TENANT, (tx) =>
      tx.salvar("obra", "OB-1", EMPRESA, {
        id: "OB-1",
        empresaId: EMPRESA,
        codigo: "OB-1",
        nome: "Residencial Teste",
        tipo: "casa_venda",
        status: "em_andamento",
        endereco: { logradouro: "Rua 1", numero: "10", bairro: "Centro", cidade: "Tangará da Serra", uf: "MT" },
        clientePessoaId: null,
        inicioPrevisto: "2026-10-01",
        fimPrevisto: "2027-10-01",
        responsavelTecnico: { nome: "Eng", registro: "MT-1" },
        areaConstruidaM2: 100,
        inicioReal: null,
        fimReal: null,
        entregueEm: null,
        historicoStatus: [],
        autor: "t",
        atualizadaEm: NOW.toISOString(),
      }),
    );
    let chuva = [40, 0, 0, 0, 0, 0, 0];
    const servico = new ServicoClima({
      fetchImpl: (async () => ({ ok: true, status: 200, json: async () => resposta(chuva) })) as FetchLike,
    });
    definirProvedorClima(servico);
    const motor = new MotorAutomacoesObra(repo, { agora: () => NOW });
    await motor.executar(TENANT, EMPRESA, "chuva_prevista_obra", { ator: "t", manual: true });
    const abertas = await motor.pendencias(TENANT, EMPRESA, { status: "aberta" });
    expect(abertas.map((p) => p.chave)).toContain("clima:OB-1:2026-12-16");
    await motor.executar(TENANT, EMPRESA, "chuva_prevista_obra", { ator: "t", manual: true });
    const pend = await repo.transacao(TENANT, (tx) =>
      tx.listar<{ chave: string; ocorrencias?: number }>(TIPOS_AUTOMACAO.pendencia, EMPRESA),
    );
    expect(pend.filter((p: { chave: string }) => p.chave === "clima:OB-1:2026-12-16")).toHaveLength(1);
    chuva = [0, 0, 0, 0, 0, 0, 0];
    servico.limparCache();
    await motor.executar(TENANT, EMPRESA, "chuva_prevista_obra", { ator: "t", manual: true });
    expect(await motor.pendencias(TENANT, EMPRESA, { status: "aberta" })).toHaveLength(0);
  });
});
