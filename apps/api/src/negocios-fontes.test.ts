import { describe, expect, it } from "vitest";
import { sinaisCarteira, sinaisConstrutora } from "./negocios-fontes.ts";

const pessoa = "00000000-0000-4000-8000-000000000021";
const pedido = (id: string) => ({
  id,
  protocolo: id,
  tipo: "encomenda" as const,
  status: "novo" as const,
  imovelId: null,
  responsavelId: null,
  atualizadoEm: "2026-10-26T12:00:00Z",
  criadoEm: "2026-10-26T12:00:00Z",
  procura: {
    criteriosHash: "perfil-ficticio",
    textoLivre: false,
    cidade: "Tangará da Serra",
    bairros: ["Centro"],
    tipos: ["casa" as const],
    finalidade: "venda" as const,
    precoMin: undefined,
    precoMax: 300000,
    quartosMin: 2,
    areaMin: undefined,
  },
  anuncio: null,
  compativeis: [],
});
describe("Sinais comerciais derivados de fatos", () => {
  it("não inventa compradores distintos para pedidos sem identidade ou duplicados da mesma pessoa", () => {
    const carteira = { parcial: false, pedidos: [pedido("a"), pedido("b"), pedido("c")], imoveis: [] };
    const r = sinaisCarteira(
      carteira,
      new Map([
        ["a", pessoa],
        ["b", pessoa],
      ]),
      "2026-10-26T15:00:00Z",
    );
    expect(r.flatMap((f) => f.sinais).filter((s) => s.frente === "captar_demanda")).toHaveLength(0);
    const r2 = sinaisCarteira(
      carteira,
      new Map([
        ["a", pessoa],
        ["b", "00000000-0000-4000-8000-000000000022"],
      ]),
      "2026-10-26T15:00:00Z",
    );
    expect(r2.flatMap((f) => f.sinais).find((s) => s.frente === "captar_demanda")?.clientesDistintos).toBe(2);
  });
  it("não cria captação quando o estoque atende à procura", () => {
    const r = sinaisCarteira(
      {
        parcial: false,
        pedidos: [
          { ...pedido("a"), compativeis: ["imovel"] },
          { ...pedido("b"), compativeis: ["imovel"] },
        ],
        imoveis: [],
      },
      new Map([
        ["a", pessoa],
        ["b", "00000000-0000-4000-8000-000000000022"],
      ]),
      "2026-10-26T15:00:00Z",
    );
    expect(r.flatMap((f) => f.sinais).some((s) => s.frente === "captar_demanda")).toBe(false);
  });
  it("fonte pública indisponível não é tratada como mercado vazio", () => {
    const r = sinaisConstrutora({
      empresa: { id: pessoa, nome: "Construtora fictícia" },
      exemplo: false,
      observadoEm: "2026-10-26T15:00:00Z",
      obras: [],
      unidades: [],
      propostas: [],
      operacao: [],
      sinais: {
        fontes: [{ id: "pncp", estado: "falha", coletadoEm: null, parcial: false, desatualizada: true }],
        editais: [],
        projetos: [],
      },
    } as unknown as Parameters<typeof sinaisConstrutora>[0]);
    expect(r.find((f) => f.id === "construtora_pncp")?.disponivel).toBe(false);
  });
  it("referência diária de projeto usa início do dia em MT e preserva data realmente futura", () => {
    for (const referencia of ["2026-11-03", "2026-11-04"]) {
      const r = sinaisConstrutora({
        empresa: { id: pessoa, nome: "Construtora fictícia" },
        exemplo: false,
        observadoEm: "2026-11-03T04:10:00Z",
        obras: [],
        unidades: [],
        propostas: [],
        operacao: [],
        projetosPrivados: [
          {
            id: pessoa,
            nome: "Projeto fictício",
            origem: "proprio",
            etapa: "planejamento",
            cidade: "Tangará da Serra",
            fonteUrl: "https://example.com/projeto",
            referencia,
            revisao: 1,
          },
        ],
        sinais: { fontes: [], editais: [], projetos: [] },
      } as unknown as Parameters<typeof sinaisConstrutora>[0]);
      const sinal = r.find((f) => f.id === "construtora_projetos_privados")!.sinais[0]!;
      expect(sinal.observadoEm).toBe(`${referencia}T04:00:00.000Z`);
      expect(Date.parse(sinal.observadoEm) <= Date.parse("2026-11-03T04:10:00Z")).toBe(referencia === "2026-11-03");
    }
  });
});
