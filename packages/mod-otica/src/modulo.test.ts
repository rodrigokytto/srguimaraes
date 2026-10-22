import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloOtica } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-000000000011";
const E2 = "00000000-0000-4000-8000-000000000012";
function montar() {
  const eventos = new BarramentoMemoria();
  const modulo = criarModuloOtica({
    repositorio: new RegistrosMemoria(),
    resolverEmpresa: async (_tenant, site) =>
      site === "outra" ? { id: E2, nome: "Outra ótica" } : { id: E, nome: "Ótica teste" },
    agora: () => new Date("2026-10-21T15:00:00Z"),
  });
  const chamar = criarChamador(modulo.router);
  const ctx = {
    tenantId: T,
    usuarioId: "u-1",
    permissoes: new Set(["*"]),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
  };
  return { chamar: () => chamar(ctx), eventos, modulo };
}
describe("Módulo de ótica", () => {
  it("baixa estoque uma vez quando a venda é confirmada duas vezes", async () => {
    const { chamar, eventos } = montar();
    const p = await chamar().catalogo.salvar({
      site: "teste",
      dados: {
        lojaId: "loja-1",
        sku: "A-1",
        nome: "Armação teste",
        categoria: "armacao",
        precoVenda: 300,
        precoCusto: 100,
        estoqueMinimo: 1,
      },
    });
    await chamar().estoque.movimentar({
      site: "teste",
      produtoId: p.id,
      lojaId: "loja-1",
      tipo: "entrada",
      quantidade: 2,
      referencia: "nf-1",
    });
    await chamar().estoque.movimentar({
      site: "teste",
      produtoId: p.id,
      lojaId: "loja-1",
      tipo: "entrada",
      quantidade: 2,
      referencia: "nf-1",
    });
    const v = await chamar().vendas.criar({
      site: "teste",
      lojaId: "loja-1",
      itens: [{ produtoId: p.id, quantidade: 1, precoUnitario: 300 }],
    });
    await chamar().vendas.confirmar({ site: "teste", vendaId: v.id });
    await chamar().vendas.confirmar({ site: "teste", vendaId: v.id });
    const resumo = await chamar().resumo({ site: "teste" });
    expect(resumo.produtos[0]?.estoque).toBe(1);
    expect(resumo.vendasConfirmadas).toBe(1);
    expect(eventos.historico.filter((e) => e.tipo === "otica.venda.confirmada")).toHaveLength(1);
  });

  it("não permite operar o registro de outra empresa no mesmo tenant", async () => {
    const { chamar } = montar();
    const produto = await chamar().catalogo.salvar({
      site: "teste",
      dados: { lojaId: "loja-1", sku: "A-2", nome: "Produto", categoria: "armacao", precoVenda: 10, precoCusto: 5 },
    });
    await expect(
      chamar().estoque.movimentar({
        site: "outra",
        produtoId: produto.id,
        lojaId: "loja-1",
        tipo: "entrada",
        quantidade: 1,
        referencia: "nf-2",
      }),
    ).rejects.toThrow(/Produto não encontrado/);
    await expect(chamar().catalogo.salvar({ site: "outra", dados: { ...produto, id: produto.id } })).rejects.toThrow(
      /outra empresa/,
    );
  });
  it("não expõe o payload da receita no resumo operacional", async () => {
    const { chamar, modulo } = montar();
    const criada = await chamar().receitas.registrar({
      site: "teste",
      lojaId: "loja-1",
      pessoaId: "p-1",
      dataReceita: "2026-10-21",
      dadosProtegidos: "grau-restrito",
    });
    const resumo = await chamar().receitas.resumo({ site: "teste" });
    expect(resumo[0]).not.toHaveProperty("dadosProtegidos");
    const detalhe = await chamar().receitas.detalhe({ site: "teste", receitaId: criada.id });
    expect(detalhe.dadosProtegidos).toBe("grau-restrito");
    expect(modulo.modulo.ferramentas?.map((f) => f.nome)).toEqual(["otica_buscar_catalogo", "otica_status_os"]);
  });
});
