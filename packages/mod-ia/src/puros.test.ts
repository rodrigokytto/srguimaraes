import { describe, expect, it } from "vitest";
import { exportarDotprompt, importarDotprompt } from "./dotprompt.ts";
import { mascararPII, trechoSeguro } from "./mascara.ts";
import { lerPrometheus, quantilHistograma, somar } from "./prometheus.ts";
import { lerCatalogoModelos } from "./saude.ts";
import { Rastreador } from "./telemetria.ts";
import { AgregadorUso, BALDES_MS, quantilBaldes } from "./uso.ts";

describe("máscara de dado pessoal", () => {
  it("troca CPF, CNPJ, telefone, e-mail e cartão por rótulos", () => {
    const t = mascararPII(
      "CPF 123.456.789-09, CNPJ 12.345.678/0001-95, fone (65) 99876-5432, mail fulano.teste@exemplo.com.br, cartão 4111 1111 1111 1111",
    );
    expect(t).toBe("CPF [cpf], CNPJ [cnpj], fone [telefone], mail [e-mail], cartão [cartão]");
  });
  it("preserva anos, valores e quantidades", () => {
    expect(mascararPII("Apartamento de 2026 com 3 quartos por R$ 450.000 em 12 parcelas")).toBe(
      "Apartamento de 2026 com 3 quartos por R$ 450.000 em 12 parcelas",
    );
  });
  it("corta trechos longos depois de mascarar", () => {
    expect(trechoSeguro("a".repeat(20), 10)).toBe(`${"a".repeat(10)}…`);
  });
});

describe("métricas Prometheus", () => {
  const texto = `
# HELP vllm:num_requests_waiting fila
vllm:num_requests_waiting{model_name="qwen"} 3
vllm:num_requests_running{model_name="qwen"} 2
vllm:time_to_first_token_seconds_bucket{le="0.1"} 50
vllm:time_to_first_token_seconds_bucket{le="0.5"} 90
vllm:time_to_first_token_seconds_bucket{le="1.0"} 100
vllm:time_to_first_token_seconds_bucket{le="+Inf"} 100
DCGM_FI_DEV_GPU_TEMP{gpu="0",modelName="NVIDIA L4"} 61
`;
  it("lê amostras com rótulos e soma séries", () => {
    const a = lerPrometheus(texto);
    expect(somar(a, "vllm:num_requests_waiting")).toBe(3);
    expect(a.find((x) => x.nome === "DCGM_FI_DEV_GPU_TEMP")?.rotulos.modelName).toBe("NVIDIA L4");
  });
  it("calcula quantis do histograma como o histogram_quantile", () => {
    const a = lerPrometheus(texto);
    expect(quantilHistograma(a, "vllm:time_to_first_token_seconds", 0.5)).toBeCloseTo(0.1, 5);
    expect(quantilHistograma(a, "vllm:time_to_first_token_seconds", 0.95)).toBeCloseTo(0.75, 5);
  });
});

describe("dotprompt", () => {
  it("exporta e importa sem perder campos", () => {
    const doc = {
      modelo: "proprio/qwen3.5-9b",
      parametros: { temperatura: 0.2, maxTokensSaida: 800 },
      formatoSaida: "json" as const,
      esquema: '{"type":"object"}',
      tarefa: "atendimento_whatsapp",
      versao: 3,
      texto: "Você atende clientes do grupo.\nSeja breve.",
    };
    const texto = exportarDotprompt(doc);
    expect(texto).toContain("temperature: 0.2");
    expect(importarDotprompt(texto)).toEqual(doc);
  });
  it("texto sem cabeçalho vira só corpo", () => {
    expect(importarDotprompt("Só a instrução.")).toEqual({ parametros: {}, texto: "Só a instrução." });
  });
  it("recusa esquema que não é JSON", () => {
    expect(() => importarDotprompt("---\noutput:\n  schema: {quebrado\n---\nx")).toThrow();
  });
});

describe("catálogo de modelos", () => {
  it("lê o TSV ignorando comentários", () => {
    const l = lerCatalogoModelos("# uso\tmodelo\nllm\tQwen/Qwen3.5-9B\tabc\tApache-2.0\tPrincipal\t-\n");
    expect(l).toEqual([
      {
        uso: "llm",
        modelo: "Qwen/Qwen3.5-9B",
        revisao: "abc",
        licencaPesos: "Apache-2.0",
        papel: "Principal",
        tratamento: "",
      },
    ]);
  });
});

describe("uso agregado", () => {
  const T = "00000000-0000-4000-8000-000000000001";
  const base = {
    tenantId: T,
    tarefa: "copiloto",
    provedorId: "proprio",
    modeloId: "qwen",
    tokensEntrada: 100,
    tokensSaida: 50,
    custoCentavos: 10,
    sucesso: true,
    usouReserva: false,
  };
  it("quantil dos baldes interpola dentro do balde", () => {
    const b = BALDES_MS.map(() => 0);
    b[3] = 10; // 500–1000 ms
    expect(quantilBaldes(b, 0.5)).toBe(750);
    expect(
      quantilBaldes(
        BALDES_MS.map(() => 0),
        0.5,
      ),
    ).toBeNull();
  });
  it("soma produção, ignora teste, alerta a 80% e lista reserva das 24 h", async () => {
    const agora = Date.parse("2026-10-21T12:00:00Z");
    const u = new AgregadorUso({ agora: () => agora });
    await u.registrar({ ...base, ms: 400 });
    await u.registrar({
      ...base,
      ms: 3000,
      usouReserva: true,
      motivoReserva: "proprio/qwen: tempo esgotado",
      provedorId: "vertex",
    });
    await u.registrar({ ...base, ms: 100, sucesso: false, erro: "x", custoCentavos: 0 });
    await u.registrar({ ...base, ms: 100, teste: true, custoCentavos: 999 });
    const r = await u.resumo(T, {
      dias: 7,
      limites: [{ tipo: "provedor", id: "proprio", nome: "Próprio", limiteMensalCentavos: 12 }],
    });
    expect(r.periodo.chamadas).toBe(3);
    expect(r.periodo.custoCentavos).toBe(20);
    expect(r.periodo.taxaErro).toBeCloseTo(1 / 3);
    expect(r.limites[0]).toMatchObject({ gastoCentavos: 10, alerta: "atencao" });
    expect(r.reserva24h).toEqual([expect.objectContaining({ motivo: "proprio/qwen: tempo esgotado" })]);
    expect(r.porModelo.find((m) => m.modelo === "proprio/qwen")?.serie.at(-1)?.chamadas).toBe(2);
    expect(await u.gastoNoMes(T, "proprio")).toBe(10);
  });
});

describe("rastros", () => {
  it("monta a árvore e resume tokens e custo por execução", () => {
    let t = 1000;
    const r = new Rastreador({ agora: () => (t += 10) });
    const raiz = r.iniciar({ tenantId: "t", nome: "coordenador", tipo: "agente" });
    const filho = r.iniciar({
      tenantId: "t",
      nome: "chat qwen",
      tipo: "modelo",
      contexto: raiz.contexto,
      entrada: "meu e-mail é a@b.com",
    });
    filho.encerrar({
      atributos: { "gen_ai.usage.input_tokens": 10, "gen_ai.usage.output_tokens": 5, "plataforma.custo_centavos": 2 },
    });
    r.registrar({
      tenantId: "t",
      traceId: raiz.span.traceId,
      paiId: raiz.span.spanId,
      nome: "buscar imóveis",
      tipo: "ferramenta",
      inicio: 1035,
      fim: 1040,
      atributos: {},
    });
    raiz.encerrar();
    const [exec] = r.execucoes("t");
    expect(exec).toMatchObject({
      nome: "coordenador",
      spans: 3,
      tokensEntrada: 10,
      tokensSaida: 5,
      custoCentavos: 2,
      status: "ok",
    });
    const arvore = r.arvore("t", raiz.span.traceId);
    expect(arvore).toHaveLength(1);
    expect(arvore[0]!.filhos.map((f) => f.nome)).toEqual(["chat qwen", "buscar imóveis"]);
    expect(arvore[0]!.filhos[0]!.entrada).toBe("meu e-mail é [e-mail]");
    expect(r.execucoes("outro")).toEqual([]);
  });
  it("buffer circular descarta os mais antigos", () => {
    const r = new Rastreador({ capacidade: 2 });
    for (let i = 0; i < 3; i++) r.iniciar({ tenantId: "t", nome: `s${i}`, tipo: "tarefa" }).encerrar();
    expect(
      r
        .execucoes("t")
        .map((e) => e.nome)
        .sort(),
    ).toEqual(["s1", "s2"]);
  });
});
