import { describe, expect, it } from "vitest";
import { ordenarPendencias, pendenciasArbitragem, pendenciasEstoque, pendenciasFontes } from "./hoje-pendencias";

const em = "2026-11-01T12:00:00Z";
const item = (estado: "recente" | "vencida" | "alterado" | "sem_conferencia", id = estado) => ({
  id,
  codigo: `TE-${id}`,
  titulo: "Terreno fictício",
  conferencia: { estado, em: null, fonte: null },
  pendencias: [],
});
describe("Hoje: decisões com evidência", () => {
  it("não inventa vencimento para imóvel nunca conferido e omite confirmação recente", () => {
    const r = pendenciasEstoque([item("recente"), item("vencida"), item("alterado"), item("sem_conferencia")]);
    expect(r).toHaveLength(3);
    expect(r.find((x) => x.id === "estoque:sem_conferencia")?.motivo).toContain("Sem conferência");
    expect(r.find((x) => x.id === "estoque:vencida")?.motivo).toContain("vencida");
    expect(r.every((x) => x.href.includes("imovel="))).toBe(true);
  });
  it("falha conserva último sucesso, sem execução não vira zero ou falha e fonte pausada não exige coleta", () => {
    const r = pendenciasFontes(
      [
        {
          id: "falhou",
          nome: "Fonte A",
          modo: "coleta_diaria",
          habilitado: true,
          ultima: { estado: "falha", iniciadaEm: em },
          sucesso: { estado: "concluida", iniciadaEm: "2026-10-31T12:00:00Z" },
        },
        { id: "nunca", nome: "Fonte B", modo: "coleta_diaria", habilitado: true },
        { id: "pausa", nome: "Fonte C", modo: "coleta_diaria", habilitado: false },
        { id: "manual", nome: "Manual", modo: "importacao_autorizada", habilitado: true },
      ],
      em,
    );
    expect(r.map((x) => x.id)).toEqual(["fonte:falhou", "fonte:nunca"]);
    expect(r[0]?.evidencia).toContain("31/10/2026");
    expect(r[1]?.motivo).toContain("Sem coleta registrada");
  });
  it("datas futuras e inválidas exigem revisão sem inventar idade", () => {
    for (const data of ["inválida", "2027-01-01T12:00:00Z"])
      expect(
        pendenciasFontes(
          [
            {
              id: "f",
              nome: "F",
              modo: "coleta_diaria",
              habilitado: true,
              ultima: { estado: "concluida", iniciadaEm: data },
            },
          ],
          em,
        )[0]?.motivo,
      ).toContain("Data");
  });
  it("coleta recente vazia não é erro e execução demorada não é conclusão", () => {
    const r = pendenciasFontes(
      [
        {
          id: "ok",
          nome: "OK",
          modo: "coleta_diaria",
          habilitado: true,
          ultima: { estado: "concluida", iniciadaEm: em, recebidos: 0 },
        },
        {
          id: "lenta",
          nome: "Lenta",
          modo: "coleta_diaria",
          habilitado: true,
          ultima: { estado: "executando", iniciadaEm: "2026-11-01T11:00:00Z" },
        },
      ],
      em,
    );
    expect(r).toHaveLength(1);
    expect(r[0]?.motivo).toContain("conferência");
  });
  it("ordenação determinística prioriza impacto e não modifica a entrada", () => {
    const itens = pendenciasEstoque([item("sem_conferencia"), item("vencida")]);
    const copia = structuredClone(itens);
    expect(ordenarPendencias(itens)[0]?.id).toBe("estoque:vencida");
    expect(itens).toEqual(copia);
  });
  it("pendências de arbitragem identificam oportunidades com desconto significativo sem inventar dados", () => {
    const anuncios = [
      { id: "c1", titulo: "Casa Normal 1", bairro: "Tarumã", preco: 400000, area: 100, tipo: "casa" }, // 4000/m²
      { id: "c2", titulo: "Casa Normal 2", bairro: "Tarumã", preco: 420000, area: 100, tipo: "casa" }, // 4200/m² -> mediana 4100
      { id: "c3", titulo: "Casa Oportunidade", bairro: "Tarumã", preco: 250000, area: 100, tipo: "casa" }, // 2500/m² -> 39% desconto
    ];
    const res = pendenciasArbitragem(anuncios, 5);
    expect(res).toHaveLength(1);
    expect(res[0]?.id).toBe("arbitragem:c3");
    expect(res[0]?.categoria).toBe("arbitragem");
    expect(res[0]?.motivo).toContain("250.000");
    expect(res[0]?.evidencia).toContain("Tarumã");
  });
});
