import { expect, it } from "vitest";
import type { Roteiro } from "./estudio-modelo.ts";
import { cronogramaCenas } from "./estudio-tempos.ts";

it("reserva quatro segundos da marca e distribui quadros sem lacunas ou deriva", () => {
  for (const duracao of [20, 23, 47, 120]) {
    const p = {
      duracao,
      edicao: { acabamento: "cinema" },
      cenas: [{ ritmo: "destaque" }, { ritmo: "breve" }, {}],
    } as Roteiro;
    const t = cronogramaCenas(p);
    expect(t[0]!.inicio).toBe(0);
    expect(t.at(-1)!.fim).toBe(duracao - 4);
    expect(t[0]!.duracao).toBeGreaterThan(t[2]!.duracao);
    expect(t[2]!.duracao).toBeGreaterThan(t[1]!.duracao);
    expect(t[1]!.inicio).toBe(t[0]!.fim);
    expect(t[2]!.inicio).toBe(t[1]!.fim);
  }
});
it("mantém edições anteriores com cenas de mesmo peso", () => {
  expect(cronogramaCenas({ duracao: 23, cenas: [{}, {}, {}] } as Roteiro).map((t) => t.duracao)).toEqual([
    6.333333333333333, 6.333333333333333, 6.333333333333333,
  ]);
  expect(cronogramaCenas({ duracao: 20, cenas: [] } as unknown as Roteiro)).toEqual([]);
});

it("voltar à edição de referência restaura ritmo uniforme sem apagar a direção Cinema", () => {
  const p = {
    duracao: 20,
    edicao: { acabamento: "referencia" as const },
    cenas: [{ ritmo: "breve" as const }, { ritmo: "destaque" as const }],
  };
  expect(cronogramaCenas(p).map((t) => t.duracao)).toEqual([8, 8]);
  expect(cronogramaCenas({ ...p, edicao: { acabamento: "cinema" } }).map((t) => t.duracao)).toEqual([4, 12]);
});
