import { describe, expect, it, vi } from "vitest";
import { CerebroIA, type EventoChamada, type RegistroUso } from "./cerebro.ts";
import { MemoriaAprendizados } from "./memoria.ts";

function montar(limite = false) {
  const usos: RegistroUso[] = [],
    eventos: EventoChamada[] = [];
  const cerebro = new CerebroIA({
    provedores: [{ id: "gcp", nome: "GCP", tipo: "vertex", segredoRef: "projeto/regiao", ativo: true }],
    rotas: [
      {
        tarefa: "leitura_documentos",
        instrucoes: "",
        principal: { provedorId: "gcp", modeloId: "modelo" },
        exigeAprovacao: true,
      },
    ],
    memoria: new MemoriaAprendizados(),
    precos: { modelo: { entradaPorMilhao: 100, saidaPorMilhao: 200 } },
    resolverModelo: async () => {
      throw Error("não deve receber conteúdo");
    },
    gastoNoMes: async () => 0,
    limiteEmpresa: async () => (limite ? "Limite" : null),
    registrarUso: async (r) => {
      usos.push(r);
    },
    observar: async (r) => {
      eventos.push(r);
    },
  });
  return { cerebro, usos, eventos };
}
const pedido = {
  tenantId: "t-ficticio",
  empresaId: "e-ficticia",
  tarefa: "leitura_documentos",
  modeloId: "modelo",
  tipo: "vertex" as const,
  destino: "projeto/regiao",
};
describe("leitura privada com governança", () => {
  it("contabiliza tokens e custo por empresa sem guardar conteúdo ou resultado", async () => {
    const { cerebro, usos, eventos } = montar();
    const valor = "CONTEUDO-PRIVADO-FICTICIO";
    expect(await cerebro.executarPrivado(pedido, async () => ({ valor, tokensEntrada: 1000, tokensSaida: 500 }))).toBe(
      valor,
    );
    expect(usos[0]).toMatchObject({ empresaId: "e-ficticia", custoExatoCentavos: 0.2, sucesso: true });
    expect(JSON.stringify({ usos, eventos })).not.toContain(valor);
    expect(eventos[0]?.entrada).toContain("conteúdo não registrado");
  });
  it("bloqueia limite e destino/modelo divergentes antes de chamar o leitor", async () => {
    const executar = vi.fn(async () => ({ valor: "ficticio", tokensEntrada: 1, tokensSaida: 1 }));
    await expect(montar(true).cerebro.executarPrivado(pedido, executar)).rejects.toThrow("orçamento");
    await expect(montar().cerebro.executarPrivado({ ...pedido, destino: "outro/projeto" }, executar)).rejects.toThrow(
      "destino",
    );
    await expect(montar().cerebro.executarPrivado({ ...pedido, modeloId: "outro" }, executar)).rejects.toThrow(
      "modelo",
    );
    expect(executar).not.toHaveBeenCalled();
  });
  it("não propaga conteúdo privado de erros ao histórico", async () => {
    const { cerebro, usos } = montar();
    await expect(
      cerebro.executarPrivado(pedido, async () => {
        throw Error("DOCUMENTO-PRIVADO-FICTICIO");
      }),
    ).rejects.toThrow("conteúdo não foi registrado");
    expect(JSON.stringify(usos)).not.toContain("DOCUMENTO-PRIVADO-FICTICIO");
    expect(usos[0]?.sucesso).toBe(false);
  });
});
