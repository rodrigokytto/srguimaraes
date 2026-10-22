import { describe, expect, it } from "vitest";
import { AVISO_DESCONTO, analisarOportunidade, calcularDesconto, grupoDoTipo } from "./analise.ts";

const base = {
  preco: 120_000,
  valorAvaliacao: 240_000,
  descontoFonte: 50,
  tipo: "Casa",
  areaPrivativa: 80,
  areaTotal: 90,
  areaTerreno: 250,
  financiamento: true,
  modalidade: "Venda Direta Online",
  situacaoLista: "na_lista" as const,
};

describe("análise da oportunidade", () => {
  it("calcula desconto sobre a avaliação com uma casa decimal", () => {
    expect(calcularDesconto(95_500.5, 150_000)).toBe(36.3);
    expect(calcularDesconto(100, null)).toBeNull();
    expect(calcularDesconto(null, 100)).toBeNull();
  });

  it("explica cada ponto da nota e avisa que desconto não é promessa de retorno", () => {
    const a = analisarOportunidade(base);
    expect(a.descontoPct).toBe(50);
    expect(a.origemDesconto).toBe("calculado");
    expect(a.precoM2).toBe(1500);
    expect(a.tipoArea).toBe("privativa");
    expect(a.nota).toBe(a.motivos.reduce((t, m) => t + m.pontos, 0));
    expect(a.nota).toBe(60);
    expect(a.prioridade).toBe("alta");
    expect(a.motivos.map((m) => m.texto)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/Desconto de 50% sobre a avaliação/),
        expect.stringMatching(/Sem amostra suficiente no acervo/),
        expect.stringMatching(/Aceita financiamento/),
        expect.stringMatching(/sem disputa de lances/),
      ]),
    );
    expect(a.aviso).toBe(AVISO_DESCONTO);
    expect(AVISO_DESCONTO).toMatch(/não é promessa de retorno/);
  });

  it("compara o R$/m² com a mediana do bairro quando há referência", () => {
    const abaixo = analisarOportunidade(base, { medianaM2: 2500, amostra: 6 });
    expect(abaixo.mercado).toEqual({ medianaM2: 2500, amostra: 6, diferencaPct: -40 });
    expect(abaixo.motivos.some((m) => m.pontos === 25 && /40% abaixo da mediana do bairro/.test(m.texto))).toBe(true);
    const acima = analisarOportunidade(base, { medianaM2: 1000, amostra: 5 });
    expect(acima.motivos.some((m) => m.pontos === -10 && /avaliação alta/.test(m.texto))).toBe(true);
  });

  it("terreno usa a área do terreno; sem área não calcula R$/m² e diz por quê", () => {
    expect(analisarOportunidade({ ...base, tipo: "Terreno" }).precoM2).toBe(480);
    const sem = analisarOportunidade({ ...base, areaPrivativa: null, areaTotal: null });
    expect(sem.precoM2).toBeNull();
    expect(sem.motivos.some((m) => /Sem área informada/.test(m.texto))).toBe(true);
  });

  it("usa o desconto da fonte quando falta avaliação e aponta divergência", () => {
    expect(analisarOportunidade({ ...base, valorAvaliacao: null }).origemDesconto).toBe("fonte");
    const div = analisarOportunidade({ ...base, descontoFonte: 30 });
    expect(div.motivos.some((m) => /difere do calculado/.test(m.texto))).toBe(true);
  });

  it("item que saiu da lista fica com nota zero e motivo explícito", () => {
    const a = analisarOportunidade({ ...base, situacaoLista: "saiu_da_lista" });
    expect(a.nota).toBe(0);
    expect(a.prioridade).toBe("baixa");
    expect(a.motivos[0]?.texto).toMatch(/Saiu da lista/);
  });

  it("agrupa tipos como o acervo", () => {
    expect(grupoDoTipo("Apartamento")).toBe("apartamentos");
    expect(grupoDoTipo("Sobrado")).toBe("casas");
    expect(grupoDoTipo("Loja")).toBeNull();
  });
});
