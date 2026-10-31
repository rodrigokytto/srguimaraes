import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { FONTES_TERRITORIO, interpretarTerritorio, TerritorioTga } from "./territorio-tga.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
const agora = new Date("2026-10-27T12:00:00Z");
const serie = (id: string, valor = "100", periodo = "2026", local = "5107958") => [
  {
    id,
    variavel: "Indicador público",
    unidade: "Pessoas",
    resultados: [{ series: [{ localidade: { id: local }, serie: { [periodo]: valor } }] }],
  },
];
describe("território agregado TGA", () => {
  it("rejeita município diferente, período futuro, suprimido e valores inválidos", () => {
    expect(interpretarTerritorio("populacao", serie("9324"), agora)).toMatchObject({
      indicadores: [{ valor: 100, periodo: "2026" }],
    });
    for (const dados of [serie("9324", "100", "2027"), serie("9324", "-"), serie("9324", "100", "2026", "outro")])
      expect(() => interpretarTerritorio("populacao", dados, agora)).toThrow();
  });
  it("consulta salva sem fazer rede e isola tenant e empresa", async () => {
    const buscar = vi.fn<typeof fetch>();
    const t = new TerritorioTga(new RegistrosMemoria(), buscar, () => agora);
    const r = await t.consultar(T, E);
    expect(r.camadas.every((c) => c.dados === null)).toBe(true);
    expect(buscar).not.toHaveBeenCalled();
  });
  it("preserva a última camada válida e registra falha sem expor resposta externa", async () => {
    let falhar = false;
    const buscar = vi.fn(async (url: string) => {
      if (falhar) return new Response("informação externa que não deve ser salva", { status: 503 });
      if (url === FONTES_TERRITORIO.sinapi_mt)
        return Response.json(
          ["48", "2119", "2120", "1196", "1198"].map((id) => ({
            id,
            variavel: "SINAPI fictício",
            unidade: ["1196", "1198"].includes(id) ? "%" : "Reais",
            resultados: [
              {
                series: [
                  {
                    localidade: { id: "51", nivel: { id: "N3" } },
                    serie: { "202609": id === "48" ? "2000" : id === "2119" ? "1200" : id === "2120" ? "800" : "1" },
                  },
                ],
              },
            ],
          })),
        );
      if (url === FONTES_TERRITORIO.municipio) return Response.json({ id: 5107958, nome: "Tangará da Serra" });
      if (url === FONTES_TERRITORIO.distritos)
        return Response.json([{ id: 1, nome: "Distrito", municipio: { id: 5107958 } }]);
      if (url === FONTES_TERRITORIO.populacao) return Response.json(serie("9324"));
      if (url === FONTES_TERRITORIO.censo)
        return Response.json(["93", "6318", "614"].flatMap((id) => serie(id, "100", "2022")));
      return Response.json({
        type: "FeatureCollection",
        features: [
          {
            properties: { codarea: "5107958" },
            geometry: {
              type: "Polygon",
              coordinates: [
                [
                  [-58, -15],
                  [-57, -15],
                  [-57, -14],
                  [-58, -15],
                ],
              ],
            },
          },
        ],
      });
    }) as typeof fetch;
    const t = new TerritorioTga(new RegistrosMemoria(), buscar, () => agora);
    expect(await t.atualizar(T, E)).toBe(6);
    expect((await t.consultar(T, E)).camadas.every((c) => c.estado === "atualizada")).toBe(true);
    expect((await t.consultar(T, "outra")).camadas.every((c) => c.dados === null)).toBe(true);
    falhar = true;
    await expect(t.atualizar(T, E)).rejects.toThrow();
    const r = await t.consultar(T, E);
    expect(r.camadas[0]?.dados).not.toBeNull();
    expect(r.camadas[0]?.estado).toBe("falha");
    expect(JSON.stringify(r)).not.toContain("informação externa");
  });
});
