import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ROTULO_SITUACAO_CND, SuprimentosFiscaisMt } from "./SuprimentosFiscaisMt";

describe("SuprimentosFiscaisMt", () => {
  it("renderiza sem situação fixa de CND nem alíquota inventada", () => {
    const html = renderToString(<SuprimentosFiscaisMt />);
    expect(html).toContain("Registrar CND estadual");
    expect(html).toContain("Nenhuma certidão registrada");
    expect(html).toContain("Nenhuma alíquota gravada");
    expect(html).not.toMatch(/REGULAR|VÁLIDA|17%/);
  });

  it("rótulos de situação cobrem válida, a vencer, vencida e não registrada", () => {
    expect(Object.keys(ROTULO_SITUACAO_CND).sort()).toEqual(["a_vencer", "nao_registrada", "valida", "vencida"]);
  });
});
