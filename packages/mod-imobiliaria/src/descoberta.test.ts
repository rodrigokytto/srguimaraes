import { describe, expect, it } from "vitest";
import { imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { descobrirImoveis } from "./descoberta.ts";

const site = siteGuimaraes();
const modelo = imoveisDemonstracao().find((i) => i.tipo === "casa")!;
const escopo = { tenantId: site.tenantId, empresaId: site.empresaId };
const acervo = [400000, 500000, 600000].map((precoVenda, n) => ({
  ...modelo,
  ...escopo,
  id: `casa-${n}`,
  codigo: `CA${100 + n}`,
  slug: `casa-${n}`,
  status: "publicado" as const,
  bairro: "Bairro fictício",
  precoVenda,
  areaConstruida: 100 + n * 20,
  finalidades: ["venda" as const],
  quartos: 3,
  caracteristicas: ["Piscina"],
}));

describe("descoberta explicável", () => {
  it("respeita orçamento e mostra critérios sem pontuação de probabilidade", async () => {
    const r = await descobrirImoveis(
      acervo,
      { finalidade: "venda", precoMax: 500000, quartosMin: 3, objetivo: "menor_preco" },
      escopo,
    );
    expect(r.total).toBe(2);
    expect(r.selecao.map((i) => i.codigo)).toEqual(["CA100", "CA101"]);
    expect(r.selecao[0]?.motivos.join(" ")).toContain("orçamento");
    expect(r.origem).toBe("regra");
  });
  it("não usa reserva, vendido ou outra empresa, nem os envia ao modelo", async () => {
    const dados = [
      ...acervo,
      { ...acervo[0]!, codigo: "SEGREDO", empresaId: "outra" },
      { ...acervo[0]!, codigo: "RESERVA", status: "reservado" as const },
    ];
    let prompt = "";
    const r = await descobrirImoveis(dados, { finalidade: "venda", objetivo: "equilibrio" }, escopo, async (p) => {
      prompt = p;
      return JSON.stringify({ ordem: ["CA102", "CA101", "CA100"] });
    });
    expect(prompt).not.toContain("SEGREDO");
    expect(prompt).not.toContain("RESERVA");
    expect(r.origem).toBe("ia");
    expect(r.selecao[0]?.codigo).toBe("CA102");
  });
  it("recusa códigos inventados ou repetidos pelo modelo", async () => {
    for (const ordem of [
      ["CA100", "CA100", "CA102"],
      ["INVENTADO", "CA101", "CA102"],
    ]) {
      const r = await descobrirImoveis(acervo, { finalidade: "venda", objetivo: "equilibrio" }, escopo, async () =>
        JSON.stringify({ ordem }),
      );
      expect(r.origem).toBe("regra");
      expect(r.selecao).toHaveLength(3);
    }
  });
  it("propõe relaxar um critério explicitamente, sem ampliar orçamento", async () => {
    const r = await descobrirImoveis(
      acervo,
      { finalidade: "venda", precoMax: 450000, bairros: ["Outro bairro fictício"], objetivo: "equilibrio" },
      escopo,
    );
    expect(r.total).toBe(0);
    expect(r.selecao).toEqual([]);
    expect(r.alternativas[0]?.total).toBe(1);
    expect(r.alternativas[0]?.filtros.precoMax).toBe(450000);
    expect(r.alternativas[0]?.rotulo).toContain("bairro");
  });
  it("falha de IA mantém a seleção determinística e não inventa resposta", async () => {
    const r = await descobrirImoveis(acervo, { finalidade: "venda", objetivo: "equilibrio" }, escopo, async () => {
      throw Error("indisponível");
    });
    expect(r.origem).toBe("regra");
    expect(r.selecao[0]?.codigo).toBe("CA100");
  });
});

it("aceita JSON delimitado do modelo sem aceitar prosa adicional", async () => {
  const r = await descobrirImoveis(
    acervo,
    { finalidade: "venda", objetivo: "equilibrio" },
    escopo,
    async () => "```json\n" + JSON.stringify({ ordem: ["CA102", "CA101", "CA100"] }) + "\n```",
  );
  expect(r.origem).toBe("ia");
  const invalida = await descobrirImoveis(
    acervo,
    { finalidade: "venda", objetivo: "equilibrio" },
    escopo,
    async () => "Texto adicional " + JSON.stringify({ ordem: ["CA102", "CA101", "CA100"] }),
  );
  expect(invalida.origem).toBe("regra");
});
