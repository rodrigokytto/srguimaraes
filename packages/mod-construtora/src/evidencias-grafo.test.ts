import { expect, it } from "vitest";
import { chaveLigacao, evidenciarLigacoes } from "./evidencias-grafo.ts";

it("não transforma relação sem origem ou data em confirmação", () => {
  const r = evidenciarLigacoes([{ origem: "a", destino: "b", relacao: "mesmo município" }], new Map());
  expect(r[0]?.evidencia).toMatchObject({
    estado: "nao_conferida",
    motivo: "mesmo município",
    fonte: null,
    atualizadoEm: null,
  });
});
it("preserva evidência específica da relação e separa coleta de atualização", () => {
  const e = {
    estado: "conferida" as const,
    motivo: "Documento conferido pela equipe",
    fonte: "Cadastro documental",
    url: "https://example.com/doc",
    referencia: "2026-10-01",
    atualizadoEm: "2026-10-02T00:00:00Z",
    coletadoEm: null,
  };
  const r = evidenciarLigacoes(
    [{ origem: "p", destino: "d", relacao: "documento" }],
    new Map([[chaveLigacao({ origem: "p", destino: "d", relacao: "documento" }), e]]),
  );
  expect(r[0]?.evidencia).toEqual(e);
});
it("não propaga conferência de um documento para todas as relações do projeto", () => {
  const e = {
    estado: "observada" as const,
    motivo: "Fonte declarou a empresa",
    fonte: "Fonte externa",
    url: null,
    referencia: null,
    atualizadoEm: null,
    coletadoEm: "2026-10-30T00:00:00Z",
  };
  const r = evidenciarLigacoes(
    [{ origem: "p", destino: "empresa", relacao: "empresa declarada" }],
    new Map([[chaveLigacao({ origem: "p", destino: "empresa", relacao: "empresa declarada" }), e]]),
  );
  expect(r[0]?.evidencia.estado).toBe("observada");
  expect(r[0]?.evidencia.atualizadoEm).toBeNull();
});

it("a mesma origem não transfere conferência entre duas relações", () => {
  const a = { origem: "p", destino: "d", relacao: "documento" };
  const b = { origem: "p", destino: "d", relacao: "aprovação legal" };
  const r = evidenciarLigacoes(
    [a, b],
    new Map([
      [
        chaveLigacao(a),
        {
          estado: "conferida",
          motivo: "Referência conferida",
          fonte: "Equipe",
          url: null,
          referencia: null,
          atualizadoEm: null,
          coletadoEm: null,
        },
      ],
    ]),
  );
  expect(r[0]?.evidencia.estado).toBe("conferida");
  expect(r[1]?.evidencia.estado).toBe("nao_conferida");
});
