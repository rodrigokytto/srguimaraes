import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloConstrutora, empresaConstrutoraPadrao } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001",
  A = "00000000-0000-4000-8000-000000000011",
  B = "00000000-0000-4000-8000-000000000012";
function preparar() {
  const eventos = new BarramentoMemoria();
  const m = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async (_t, s) => ({ id: s === "empresa-a" ? A : B, nome: "Empresa fictícia" }),
  });
  const chamar = criarChamador(m.router)({
    tenantId: T,
    usuarioId: "equipe-ficticia",
    permissoes: new Set(["*"]),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
  });
  return { chamar, eventos };
}
describe("Correções da integração da construtora", () => {
  it("mantém a construtora separada por tenant e da empresa imobiliária", () => {
    expect(empresaConstrutoraPadrao(T)).toBe(empresaConstrutoraPadrao(T));
    expect(empresaConstrutoraPadrao(T)).not.toBe(A);
    expect(empresaConstrutoraPadrao(T)).not.toBe(empresaConstrutoraPadrao(B));
    expect(empresaConstrutoraPadrao(T)).toMatch(/^[0-9a-f-]{36}$/);
  });
  it("impede vincular etapa e compra de outra empresa no mesmo tenant", async () => {
    const { chamar } = preparar();
    const obra = await chamar.obras.criar({
      site: "empresa-a",
      nome: "Obra fictícia",
      tipo: "encomenda",
      custoPrevisto: 100,
    });
    await expect(
      chamar.etapas.criar({ site: "empresa-b", obraId: obra.id, nome: "Fundação fictícia", ordem: 1, previsto: 50 }),
    ).rejects.toThrow();
    await expect(
      chamar.compras.registrar({
        site: "empresa-b",
        obraId: obra.id,
        fornecedor: "Fornecedor fictício",
        descricao: "Material fictício",
        valor: 10,
      }),
    ).rejects.toThrow();
  });
  it("não emite novamente evento de aprovação e acumula custos das medições", async () => {
    const { chamar, eventos } = preparar();
    const obra = await chamar.obras.criar({
      site: "empresa-a",
      nome: "Obra fictícia",
      tipo: "encomenda",
      custoPrevisto: 100,
    });
    const etapa = await chamar.etapas.criar({
      site: "empresa-a",
      obraId: obra.id,
      nome: "Fundação fictícia",
      ordem: 1,
      previsto: 100,
    });
    for (const percentual of [30, 60]) {
      const m = await chamar.medicoes.enviar({
        site: "empresa-a",
        obraId: obra.id,
        etapaId: etapa.id,
        percentual,
        valor: 30,
      });
      await chamar.medicoes.aprovar({ site: "empresa-a", medicaoId: m.id });
      await chamar.medicoes.aprovar({ site: "empresa-a", medicaoId: m.id });
    }
    const r = await chamar.obras.resumo({ site: "empresa-a" });
    expect(r.etapas[0]?.realizado).toBe(60);
    expect(r.custoRealizado).toBe(60);
    expect(eventos.historico.filter((e) => e.tipo === "construtora.medicao.aprovada")).toHaveLength(2);
  });
});
