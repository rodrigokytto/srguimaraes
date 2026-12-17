import { describe, expect, it } from "vitest";
import { auditarCoerencia } from "./extracao-projeto-ia.ts";

const linha = (descricao: string, unidade: string, quantidade: number) => ({
  codigo: "",
  descricao,
  unidade,
  quantidade,
});

describe("auditarCoerencia (planta baixa → quantitativos)", () => {
  it("aponta aço e telhado abaixo da faixa e aceita pisos dentro da perda", () => {
    const itens = [
      linha("Aço CA-50 10,0 mm", "kg", 1272),
      linha("Aço CA-60 4,2 mm", "kg", 636),
      linha("Telha termoacústica PIR 30 mm", "m²", 198),
      linha("Porcelanato retificado 90x90 cm", "m²", 380),
    ];
    const d = auditarCoerencia(itens, 360);
    expect(d.map((x) => x.descricao)).toContain("Aço CA-50 10,0 mm");
    expect(d.map((x) => x.descricao)).toContain("Telha termoacústica PIR 30 mm");
    expect(d.map((x) => x.descricao)).not.toContain("Porcelanato retificado 90x90 cm");
  });
  it("não aponta nada quando as quantidades estão na faixa", () => {
    const itens = [
      linha("Concreto usinado fck 30 MPa", "m³", 180),
      linha("Bloco cerâmico vedação 9x19x39 cm", "milheiro", 12),
    ];
    expect(auditarCoerencia(itens, 360)).toEqual([]);
  });
  it("sem área não audita", () => {
    expect(auditarCoerencia([linha("Aço CA-50", "kg", 1)], 0)).toEqual([]);
  });
});

import { afterEach, vi } from "vitest";
import { extrairProjetoComIa } from "./extracao-projeto-ia.ts";

afterEach(() => vi.unstubAllGlobals());

describe("revisão de coerência pela IA", () => {
  it("reenvia o pedido de revisão e aplica a quantidade corrigida", async () => {
    const base = {
      tipoImovel: "Casa",
      areaConstruidaM2: 120,
      numeroPavimentos: 1,
      padrao: "medio_padrao",
      resumoProjeto: "Casa de 120 m²",
      observacoes: [],
    };
    const corpos: string[] = [];
    const chamada = vi.fn(async (_u: string, init: RequestInit) => {
      const corpo = String(init.body);
      corpos.push(corpo);
      const extra = Array.from({ length: 59 }, (_, k) => ({
        descricao: `Material extra ${k}`,
        unidade: "un",
        quantidade: 10,
      }));
      const itens =
        corpos.length === 1
          ? [{ descricao: "Concreto usinado fck 25 MPa", unidade: "m³", quantidade: 5 }, ...extra]
          : [
              {
                descricao: "Concreto usinado fck 25 MPa",
                unidade: "m³",
                quantidade: 48,
                observacao: "fundações + laje",
              },
            ];
      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...base, itens }) }] } }] }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", chamada);
    const r = await extrairProjetoComIa({
      apiKey: "k",
      nomeProjeto: "Casa",
      arquivos: [{ nome: "p.pdf", tipoMime: "application/pdf", base64: Buffer.from("%PDF-1.4 x").toString("base64") }],
    });
    expect(chamada).toHaveBeenCalledTimes(2);
    expect(corpos[1]).toContain("REVISÃO DE COERÊNCIA");
    expect(r.itens.find((i) => i.descricao.startsWith("Concreto"))?.quantidade).toBe(48);
    expect(r.itensCorrigidosCoerencia).toBe(1);
  });
});

describe("padrão coerente com a área", () => {
  it("MCMV nunca acima de 80 m²: casa de 360 m² vira alto padrão", async () => {
    const resposta = {
      tipoImovel: "Casa",
      areaConstruidaM2: 360,
      numeroPavimentos: 2,
      padrao: "mcmv",
      resumoProjeto: "Casa de 360 m²",
      itens: [{ descricao: "Concreto usinado fck 30 MPa", unidade: "m³", quantidade: 180 }],
      observacoes: [],
    };
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(resposta) }] } }] }), {
            status: 200,
          }),
      ),
    );
    const r = await extrairProjetoComIa({
      apiKey: "k",
      nomeProjeto: "Casa",
      arquivos: [{ nome: "p.pdf", tipoMime: "application/pdf", base64: Buffer.from("%PDF-1.4 x").toString("base64") }],
    });
    expect(r.padrao).toBe("alto_padrao");
  });
});

describe("lista curta é completada", () => {
  it("faz segunda passagem e soma insumos das etapas faltantes", async () => {
    const base = {
      tipoImovel: "Casa",
      areaConstruidaM2: 200,
      numeroPavimentos: 2,
      padrao: "alto_padrao",
      resumoProjeto: "Casa 200 m²",
      observacoes: [],
    };
    const curta = [{ descricao: "Concreto usinado fck 30 MPa", unidade: "m³", quantidade: 100, etapa: "Estrutura" }];
    const completa = Array.from({ length: 90 }, (_, k) => ({
      descricao: `Insumo distinto numero ${k} tipo ${k % 7}`,
      unidade: "un",
      quantidade: 10,
      etapa: "Elétrica",
    }));
    const chamada = vi.fn(async (_u: string, init: RequestInit) => {
      const corpo = String(init.body);
      const itens = corpo.includes("COMPLEMENTO DA LISTA") ? completa : curta;
      return new Response(
        JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ ...base, itens }) }] } }] }),
        { status: 200 },
      );
    });
    vi.stubGlobal("fetch", chamada);
    const r = await extrairProjetoComIa({
      apiKey: "k",
      nomeProjeto: "Casa",
      arquivos: [{ nome: "p.pdf", tipoMime: "application/pdf", base64: Buffer.from("%PDF-1.4 x").toString("base64") }],
    });
    expect(chamada).toHaveBeenCalledTimes(2);
    expect(r.itens.length).toBeGreaterThanOrEqual(90);
  });
});
