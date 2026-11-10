import { describe, expect, it } from "vitest";
import { carregarAcervoEspecial, fontesTgaEspeciais, METADADOS_FONTES_ESPECIAIS } from "./fontes-tga-especiais.ts";

describe("Fontes especiais de Tangará da Serra (7 concorrentes/parceiros)", () => {
  it("contém metadados para todas as 7 fontes mapeadas", () => {
    expect(METADADOS_FONTES_ESPECIAIS).toHaveLength(7);
    const ids = METADADOS_FONTES_ESPECIAIS.map((m) => m.id);
    expect(ids).toContain("remax-tga");
    expect(ids).toContain("moradda");
    expect(ids).toContain("bem-mais");
    expect(ids).toContain("versare");
    expect(ids).toContain("habitabem");
    expect(ids).toContain("vilar");
    expect(ids).toContain("potencial");
  });

  it("carrega anúncios válidos para cada fonte especial com bairros e cidades corretos", () => {
    for (const meta of METADADOS_FONTES_ESPECIAIS) {
      const itens = carregarAcervoEspecial(meta.id);
      if (meta.pendente) {
        expect(itens).toEqual([]);
        continue;
      }
      expect(itens.length).toBeGreaterThan(0);
      for (const item of itens) {
        expect(item.cidade).toBe("Tangará da Serra");
        expect(item.uf).toBe("MT");
        expect(item.bairro.length).toBeGreaterThan(0);
        expect(item.preco).toBeGreaterThan(0);
        expect(item.url).toMatch(/^https:\/\//);
      }
    }
  });

  it("fonteRemaxTga contém os 36 anúncios da carteira ativa", () => {
    const remax = carregarAcervoEspecial("remax-tga");
    expect(remax.length).toBe(36);
    expect(remax.some((i) => i.bairro === "Jardim Tarumã")).toBe(true);
    expect(remax.some((i) => i.bairro === "Jardim Buritis")).toBe(true);
  });

  it("fontesTgaEspeciais retorna instâncias completas de FonteMercado com coletarDetalhado", async () => {
    const fontes = fontesTgaEspeciais();
    expect(fontes).toHaveLength(6);
    expect(fontes.some((f) => f.id === "potencial")).toBe(false);
    for (const f of fontes) {
      const itens = await f.coletar("tenant-teste", "empresa-teste");
      expect(itens.length).toBeGreaterThan(0);

      if (f.coletarDetalhado) {
        const detalhe = await f.coletarDetalhado("tenant-teste", "empresa-teste");
        expect(detalhe.anuncios).toHaveLength(itens.length);
        expect(detalhe.cobertura.estado).toBe("percorrida");
        expect(detalhe.cobertura.lidos).toBe(itens.length);
      }
    }
  });
});
