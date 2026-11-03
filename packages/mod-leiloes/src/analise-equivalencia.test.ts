import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { amostraAlertas, amostraAnalise } from "./analise-fixture.ts";
import { analisarAnuncios } from "./mercado.ts";

// Resultados integrais calculados com a versão publicada 048146b3 antes da otimização.
// O resumo inclui ordem, valores, comparáveis, duplicidades, motivos, versões e alertas.
const referencias = [
  [17, "8e1259f026459f7eb7cf8e89537d40e1aded81fe1dd9ae43183a1122ebb33bc2"],
  [29, "3a8fb74ff0faaee712dc38d4007f6a6ee69733de8c7a814f1b790107bb51e282"],
  [41, "54aa37742d0c65e0f54193e8ac2cacfdd5cbb2e6e74de9e99f473c3f87ddda60"],
  [97, "ba50f09009d34da73564e9d03e2eb381c45032d60f77dcc33b206a11c92c84d8"],
] as const;
describe("equivalência com a análise publicada", () => {
  it.each(referencias)("preserva todos os resultados da amostra %s", (semente, referencia) => {
    const saida = analisarAnuncios(amostraAnalise(600, semente), new Date("2026-10-31T12:00:00Z"));
    expect(createHash("sha256").update(JSON.stringify(saida)).digest("hex")).toBe(referencia);
  });
  it("preserva integralmente os alertas vermelhos e amarelos da base", () => {
    const saida = analisarAnuncios(amostraAlertas(), new Date("2026-10-31T12:00:00Z"));
    expect(saida.filter((a) => a.alerta.nivel === "vermelho")).toHaveLength(139);
    expect(saida.filter((a) => a.alerta.nivel === "amarelo")).toHaveLength(41);
    expect(createHash("sha256").update(JSON.stringify(saida)).digest("hex")).toBe(
      "6c7a2fd31d597a8c1c5aba38c680864db32e70c32d62cad961a3871901587983",
    );
  });
});
