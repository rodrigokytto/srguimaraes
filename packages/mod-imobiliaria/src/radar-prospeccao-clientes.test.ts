import { describe, expect, it } from "vitest";
import { MotorProspeccaoClientesIa } from "./radar-prospeccao-clientes.ts";

const acervoSimulado = [
  { id: "imob-01", codigo: "CN-101", titulo: "Casa fictícia", tipo: "casa", precoVenda: 1200000, bairro: "Centro" },
];

// Desde 26/11/2026 o radar não traz pessoas escritas no código.
describe("Radar de prospecção sem pessoas inventadas", () => {
  it("não devolve prospects quando não há cadastro", () => {
    const res = MotorProspeccaoClientesIa.buscarEQualificar({}, acervoSimulado);
    expect(res.totalPotenciaisDisponiveis).toBe(0);
    expect(res.clientes).toEqual([]);
  });

  it("grafo e evento de um id antigo de exemplo não existem mais", () => {
    expect(MotorProspeccaoClientesIa.gerarGrafoCliente("pot-001", acervoSimulado)).toBeNull();
    expect(MotorProspeccaoClientesIa.sincronizarPorEventoInterno("pot-001", acervoSimulado)).toBeNull();
  });
});
