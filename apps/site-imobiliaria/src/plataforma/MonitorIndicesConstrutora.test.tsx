import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MonitorIndicesConstrutora, textoCartaoIndice } from "./MonitorIndicesConstrutora";

describe("MonitorIndicesConstrutora", () => {
  it("sem leitura gravada mostra 'Sem carga' e nenhum valor", () => {
    const t = textoCartaoIndice({
      indice: "CUB-MT",
      rotulo: "CUB-MT (Sinduscon-MT)",
      situacao: "sem_carga",
      ultima: null,
      acumulado12mPct: null,
      mesesFaltando12m: [],
      mensagem: "Sem carga: informe o valor do mês com a URL da publicação.",
    });
    expect(t.valor).toBe("Sem carga");
    expect(t.detalhe).not.toMatch(/R\$/);
  });

  it("com leitura gravada mostra valor, referência e fonte", () => {
    const t = textoCartaoIndice({
      indice: "INCC",
      rotulo: "INCC (FGV) — SGS 192",
      situacao: "com_carga",
      ultima: {
        indice: "INCC",
        referencia: "2026-10",
        valor: 0.45,
        unidade: "%_mes",
        fonte: "Banco Central do Brasil — SGS série 192",
        fonteUrl: "https://api.bcb.gov.br/dados/serie/bcdata.sgs.192/dados?formato=json",
        serieSgs: 192,
        consultadoEm: "2026-11-28T12:00:00.000Z",
        registradoPor: "SGS/BCB (consulta automática)",
      },
      acumulado12mPct: null,
      mesesFaltando12m: ["2026-01"],
    });
    expect(t.valor).toContain("0,45%");
    expect(t.detalhe).toContain("Ref. 2026-10");
    expect(t.detalhe).toContain("faltam 1 mês");
    expect(t.detalhe).toContain("SGS série 192");
  });

  it("renderiza no servidor sem dado fixo", () => {
    const html = renderToString(<MonitorIndicesConstrutora />);
    expect(html).toContain("Atualizar INCC e IPCA");
    expect(html).not.toMatch(/2\.?684|2\.?894|1\.?742/);
  });
});
