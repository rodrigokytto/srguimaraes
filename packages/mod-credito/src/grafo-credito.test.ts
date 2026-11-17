import { describe, expect, it } from "vitest";
import { montarFichaCredito360 } from "./ficha-credito-360.ts";
import { completarGrafoCredito, type GrafoBase } from "./grafo-credito.ts";

const T = "00000000-0000-4000-8000-0000000000aa";
const C = "00000000-0000-4000-8000-0000000000bb";
const F = "00000000-0000-4000-8000-0000000000cc";

describe("Grafo com a mesa de crédito", () => {
  it("liga pessoas do mesmo dossiê com o papel e acrescenta os assuntos da ficha", () => {
    const base: GrafoBase = {
      titularId: T,
      nos: [{ id: `p:${T}`, tipo: "titular", rotulo: "Titular", detalhe: null, tom: "neutro" }],
      ligacoes: [],
      contagem: { relacionamento: 0 },
      completo: false,
      geradoEm: "2026-11-16T12:00:00Z",
      avisos: [],
    };
    const ficha = montarFichaCredito360({
      pessoaId: T,
      dossies: [],
      fontesLigadas: new Set(["cadastro_receita"]),
      agora: new Date(),
    });
    const g = completarGrafoCredito(base, {
      dossies: [
        {
          id: "d1",
          numero: "CR-2026-000001",
          operacao: "financiamento_imobiliario",
          etapa: "analise",
          criadoEm: "2026-11-01T00:00:00Z",
          participantes: [
            { pessoaId: T, papel: "titular" },
            { pessoaId: C, papel: "conjuge" },
            { pessoaId: F, papel: "fiador" },
          ],
        },
        {
          id: "d2",
          numero: "CR-2026-000002",
          operacao: "locacao_fiador",
          etapa: "analise",
          criadoEm: "2026-11-02T00:00:00Z",
          participantes: [{ pessoaId: "outro", papel: "titular" }],
        },
      ],
      blocos: ficha.blocos,
      nomes: new Map([[C, "Cônjuge Fictícia"]]),
    });
    const pessoas = g.nos.filter((n) => n.tipo === "pessoa_relacionada");
    expect(pessoas.map((p) => p.rotulo).sort()).toEqual(["Cônjuge Fictícia", "Pessoa do dossiê"]);
    expect(g.ligacoes.filter((l) => l.categoria === "pessoa").map((l) => l.rotulo)).toContain(
      "cônjuge no dossiê CR-2026-000001",
    );
    expect(g.nos.some((n) => n.id === "p:outro")).toBe(false);
    expect(g.nos.filter((n) => n.tipo === "credito")).toHaveLength(8);
    expect(g.contagem.pessoa).toBe(2);
  });
});
