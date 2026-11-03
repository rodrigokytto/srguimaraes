import { describe, expect, it } from "vitest";
import { cruzarGrafos } from "./grafo-demanda";

describe("cruzamento territorial da demanda", () => {
  it("une municípios e preserva empresas homônimas", () => {
    const r = cruzarGrafos(
      {
        nos: [
          { id: "cidade:tga", rotulo: "Tangará da Serra", tipo: "cidade" },
          { id: "empresa:a", rotulo: "Teste", tipo: "empresa" },
        ],
        arestas: [],
      },
      {
        nos: [
          { id: "cidade:origem", rotulo: "TANGARA DA SERRA", tipo: "cidade" },
          { id: "empresa:a", rotulo: "Teste", tipo: "empresa" },
        ],
        arestas: [{ origem: "empresa:a", destino: "cidade:origem", relacao: "situada em" }],
      },
    );
    expect(r.nos.filter((n) => n.tipo === "cidade")).toHaveLength(1);
    expect(r.nos.filter((n) => n.tipo === "empresa")).toHaveLength(2);
    expect(r.arestas[0]?.para).toBe("cidade:tga");
  });
  it("limita desenho sem arestas penduradas e informa omissões", () => {
    const r = cruzarGrafos(
      {
        nos: [
          { id: "a", rotulo: "a", tipo: "demanda" },
          { id: "b", rotulo: "b", tipo: "cidade" },
        ],
        arestas: [{ de: "a", para: "b", tipo: "procura" }],
      },
      null,
      1,
    );
    expect(r.omitidos).toBe(1);
    expect(r.arestas).toHaveLength(0);
  });
});
