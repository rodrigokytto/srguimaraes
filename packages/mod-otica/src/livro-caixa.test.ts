import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloOtica, ReceitasMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const T2 = "00000000-0000-4000-8000-000000000002";
const E = "00000000-0000-4000-8000-0000000000e1";
const TUDO = [
  "otica.ler",
  "otica.vender",
  "otica.estoque",
  "otica.os",
  "otica.receita.ler",
  "otica.receita.gravar",
  "otica.receita.conferir",
];
const olho = { esferico: -1.25, cilindrico: -0.5, eixo: 90, adicao: null, dnp: 31.5, altura: null };

function montar() {
  const relogio = { agora: new Date("2026-11-20T12:00:00Z") };
  const repositorio = new RegistrosMemoria();
  const m = criarModuloOtica({
    repositorio,
    receitas: new ReceitasMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Óticas" }),
    agora: () => relogio.agora,
  });
  const chamar = (p: string[] = TUDO, tenantId = T) =>
    m.router.createCaller({
      tenantId,
      usuarioId: "usuario-teste",
      permissoes: new Set(p),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  return { m, chamar, relogio, repositorio };
}
const responsavel = { nome: "Técnico Sintético", registro: "CRTO-MT 0000" };

describe("livro de registro de receitas no repositório real, com SHA-256 encadeado", () => {
  it("escritura por referência à receita isolada, numera em sequência e detecta adulteração", async () => {
    const { m, chamar, repositorio } = montar();
    const op = chamar();
    const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja", cidade: "Cuiabá" });
    const p1 = faker.string.uuid();
    const p2 = faker.string.uuid();
    const receita = (pessoaId: string, origem?: "foto_ia") =>
      op.receitas.gravar({
        pessoaId,
        lojaId: loja.id,
        dataExame: "2026-11-01",
        profissional: { nome: faker.person.fullName(), registro: "CRM-MT 0000" },
        olhoDireito: olho,
        olhoEsquerdo: olho,
        origem,
      });
    const r1 = await receita(p1);
    const r2 = await receita(p2);
    const l1 = await op.livro.registrar({ receitaId: r1.id, pessoaId: p1, responsavelTecnico: responsavel });
    const l2 = await op.livro.registrar({ receitaId: r2.id, pessoaId: p2, responsavelTecnico: responsavel });
    expect([l1.numeroOrdem, l2.numeroOrdem]).toEqual([1, 2]);
    expect(l1.hashSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(l2.hashAnterior).toBe(l1.hashSha256);
    // Nada de grau ou nome no registro genérico: só referência e hash.
    expect(JSON.stringify(l2)).not.toMatch(/esferico|cilindrico|Sintético Paciente/);
    await expect(
      op.livro.registrar({ receitaId: r1.id, pessoaId: p1, responsavelTecnico: responsavel }),
    ).rejects.toThrow("já está escriturada");
    await expect(
      op.livro.registrar({ receitaId: r1.id, pessoaId: p2, responsavelTecnico: responsavel }),
    ).rejects.toThrow("não encontrada");
    // Receita lida pela foto sem conferência não entra no livro.
    const foto = await receita(p1, "foto_ia");
    await expect(
      op.livro.registrar({ receitaId: foto.id, pessoaId: p1, responsavelTecnico: responsavel }),
    ).rejects.toThrow("conferência do optometrista");

    expect(await op.livro.verificar()).toEqual({ integro: true, lancamentos: 2, divergencias: [] });
    // Outra instância do módulo, mesmo repositório: o livro persiste (não fica na memória do serviço).
    expect((await chamar([...TUDO], T).livro.listar()).map((l) => l.numeroOrdem)).toEqual([1, 2]);
    expect(await chamar(TUDO, T2).livro.listar()).toEqual([]);

    // Adulteração direta do registro: a verificação aponta.
    await repositorio.transacao(T, async (tx) => {
      const alvo = await tx.obter<typeof l1>("livro_receita", l1.id, E);
      await tx.salvar("livro_receita", l1.id, E, { ...alvo!, dataEntrada: "2020-01-01" });
    });
    const v = await op.livro.verificar();
    expect(v.integro).toBe(false);
    expect(v.divergencias).toEqual([{ numeroOrdem: 1, motivo: "Hash não confere com a receita gravada." }]);
    // Ler para escriturar e verificar deixa trilha.
    expect((await m.receitas.repo.acessos(T, E)).filter((a) => a.acao === "ler").length).toBeGreaterThanOrEqual(4);
    await expect(chamar(["otica.ler"]).livro.listar()).rejects.toThrow("otica.receita.ler");
  });
});

describe("caixa com fechamento cego pelas vendas gravadas", () => {
  it("esperado vem das vendas pagas na loja durante o turno; o operador só informa o contado", async () => {
    const { chamar, relogio } = montar();
    const op = chamar();
    const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja", cidade: "Cuiabá" });
    const outra = await op.lojas.salvar({ codigo: "OT-02", nome: "Loja 2", cidade: "Cuiabá" });
    const p = await op.produtos.salvar({
      codigo: "ARM-1",
      descricao: "Armação",
      marca: "Teste",
      tipo: "armacao",
      precoVendaCentavos: 20000,
      custoCentavos: 5000,
    });
    for (const l of [loja, outra])
      await op.estoque.movimentar({
        lojaId: l.id,
        produtoId: p.id,
        tipo: "entrada",
        quantidade: 9,
        referencia: "NF 1",
      });
    const vender = async (lojaId: string, forma: "dinheiro" | "pix", chave: string) => {
      const v = await op.vendas.registrar({
        chave,
        lojaId,
        pessoaId: faker.string.uuid(),
        itens: [{ produtoId: p.id, quantidade: 1 }],
        formaPagamento: forma,
      });
      return v.status === "paga" ? v : op.vendas.pagar({ id: v.id });
    };
    // Venda paga antes da abertura não entra.
    await vender(loja.id, "dinheiro", "venda-antes-0001");
    relogio.agora = new Date("2026-11-20T13:00:00Z");
    const caixa = await op.caixa.abrir({ lojaId: loja.id, saldoAberturaCentavos: 10000 });
    await expect(op.caixa.abrir({ lojaId: loja.id, saldoAberturaCentavos: 0 })).rejects.toThrow(
      "Já há um caixa aberto",
    );
    relogio.agora = new Date("2026-11-20T14:00:00Z");
    await vender(loja.id, "dinheiro", "venda-dinheiro-01");
    await vender(loja.id, "pix", "venda-pix-000001");
    await vender(outra.id, "dinheiro", "venda-outra-loja");
    const cancelada = await vender(loja.id, "dinheiro", "venda-cancelada1");
    await op.vendas.devolver({ id: cancelada.id, motivo: "Devolução do cliente" });
    // Aberto: a lista não mostra esperado (fechamento cego).
    expect((await op.caixa.listar({ lojaId: loja.id }))[0]?.fechamento).toBeNull();
    relogio.agora = new Date("2026-11-20T18:00:00Z");
    const fechado = await op.caixa.fechar({ caixaId: caixa.id, dinheiroContadoCentavos: 29000 });
    expect(fechado.fechamento).toMatchObject({
      vendasConsideradas: 2,
      esperado: { dinheiro: 20000, pix: 20000, dinheiroNaGaveta: 30000, totalVendas: 40000 },
      diferencaCentavos: -1000,
      situacao: "falta",
    });
    expect(fechado.fechamento?.hashSha256).toMatch(/^[0-9a-f]{64}$/);
    await expect(op.caixa.fechar({ caixaId: caixa.id, dinheiroContadoCentavos: 1 })).rejects.toThrow("já foi fechado");
    // O contrato não aceita totais informados por quem fecha.
    await expect(
      op.caixa.fechar({ caixaId: caixa.id, dinheiroContadoCentavos: 1, totalVendasSistema: { dinheiro: 1 } } as never),
    ).rejects.toThrow();
    await expect(chamar(TUDO, T2).caixa.fechar({ caixaId: caixa.id, dinheiroContadoCentavos: 0 })).rejects.toThrow(
      "Caixa não encontrado",
    );
    await expect(chamar(["otica.ler"]).caixa.listar()).rejects.toThrow("otica.vender");
  });
});
