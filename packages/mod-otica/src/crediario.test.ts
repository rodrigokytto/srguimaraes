import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS } from "@plataforma/mod-core";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloOtica, ReceitasMemoria, type ResumoBiroOtica } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const T2 = "00000000-0000-4000-8000-000000000002";
const E = "00000000-0000-4000-8000-0000000000e1";
const OPERACAO = ["otica.ler", "otica.vender", "otica.estoque", "otica.os"];

function montar(opcoes: { biro?: ResumoBiroOtica; consentidos?: string[]; relogio?: { agora: Date } } = {}) {
  const relogio = opcoes.relogio ?? { agora: new Date("2026-03-10T15:00:00Z") };
  const servicos = new RegistroServicos();
  const consultasBiro: string[] = [];
  servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, {
    possuiBase: async (_t: string, pessoa: string, finalidade: string) =>
      finalidade === "analise_credito" && (opcoes.consentidos ?? []).includes(pessoa),
  });
  const m = criarModuloOtica({
    repositorio: new RegistrosMemoria(),
    receitas: new ReceitasMemoria(),
    resolverEmpresa: async () => ({ id: E, nome: "Óticas" }),
    agora: () => relogio.agora,
    consultarBiro: opcoes.biro
      ? async (_t, pessoa) => {
          consultasBiro.push(pessoa);
          return opcoes.biro!;
        }
      : undefined,
  });
  const chamar = (p: string[], tenantId = T) =>
    m.router.createCaller({
      tenantId,
      usuarioId: "usuario-teste",
      permissoes: new Set(p),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos,
    });
  return { m, chamar, relogio, consultasBiro };
}

async function vendaCrediario(chamar: ReturnType<typeof montar>["chamar"], pessoaId: string, parcelas: number) {
  const op = chamar(OPERACAO);
  const loja = await op.lojas.salvar({ codigo: `OT-${faker.string.alphanumeric(4)}`, nome: "Loja", cidade: "Cuiabá" });
  const p = await op.produtos.salvar({
    codigo: `ARM-${faker.string.alphanumeric(5)}`,
    descricao: "Armação",
    marca: "Teste",
    tipo: "armacao",
    precoVendaCentavos: 60000,
    custoCentavos: 20000,
  });
  await op.estoque.movimentar({ lojaId: loja.id, produtoId: p.id, tipo: "entrada", quantidade: 5, referencia: "NF 1" });
  return op.vendas.registrar({
    chave: `venda-${faker.string.alphanumeric(10)}`,
    lojaId: loja.id,
    pessoaId,
    itens: [{ produtoId: p.id, quantidade: 1 }],
    formaPagamento: "crediario",
    parcelas,
  });
}

describe("crediário da ótica: análise pelo histórico gravado e birô com consentimento", () => {
  it("sem histórico e sem birô: análise manual, rotulada como só histórico; nenhum score do chamador", async () => {
    const { chamar } = montar();
    const r = await chamar(OPERACAO).crediario.analisar({
      pessoaId: faker.string.uuid(),
      valorCentavos: 60000,
      parcelas: 3,
    });
    expect(r).toMatchObject({ origem: "historico", regra: "regra", decisao: "analise_manual", biro: null });
    expect(r.motivos.join(" ")).toContain("Sem birô de crédito ligado");
    // O contrato não aceita score informado por quem chama.
    await expect(
      chamar(OPERACAO).crediario.analisar({
        pessoaId: faker.string.uuid(),
        valorCentavos: 60000,
        parcelas: 3,
        scoreMesaCredito: 750,
      } as never),
    ).rejects.toThrow();
  });

  it("parcelas pagas em dia aprovam; vencida em aberto reprova; atraso grave pede entrada", async () => {
    const relogio = { agora: new Date("2026-01-05T15:00:00Z") };
    const { chamar } = montar({ relogio });
    const bom = faker.string.uuid();
    const atrasado = faker.string.uuid();
    const devedor = faker.string.uuid();
    const vBom = await vendaCrediario(chamar, bom, 3);
    const vAtrasado = await vendaCrediario(chamar, atrasado, 3);
    await vendaCrediario(chamar, devedor, 3);
    relogio.agora = new Date("2026-05-20T15:00:00Z");
    const op = chamar(OPERACAO);
    for (const [n, pagoEm] of [
      [1, "2026-02-05"],
      [2, "2026-03-04"],
      [3, "2026-04-05"],
    ] as const)
      await op.crediario.registrarPagamento({ vendaId: vBom.id, parcela: n, pagoEm });
    await op.crediario.registrarPagamento({ vendaId: vAtrasado.id, parcela: 1, pagoEm: "2026-03-20" });
    await op.crediario.registrarPagamento({ vendaId: vAtrasado.id, parcela: 2, pagoEm: "2026-03-20" });
    await op.crediario.registrarPagamento({ vendaId: vAtrasado.id, parcela: 3, pagoEm: "2026-04-05" });
    await expect(
      op.crediario.registrarPagamento({ vendaId: vBom.id, parcela: 1, pagoEm: "2026-02-05" }),
    ).rejects.toThrow("já baixada");
    await expect(
      op.crediario.registrarPagamento({ vendaId: vBom.id, parcela: 4, pagoEm: "2026-02-05" }),
    ).rejects.toThrow("3 parcela");

    const pedido = { valorCentavos: 50000, parcelas: 3 };
    const rBom = await op.crediario.analisar({ pessoaId: bom, ...pedido });
    expect(rBom.decisao).toBe("aprovado");
    expect(rBom.historico).toMatchObject({ parcelasPagasEmDia: 3, parcelasPagasComAtraso: 0, comprasCrediario: 1 });

    const rAtrasado = await op.crediario.analisar({ pessoaId: atrasado, ...pedido });
    expect(rAtrasado.decisao).toBe("aprovado_com_entrada");
    expect(rAtrasado.historico.maiorAtrasoDias).toBe(43);
    expect(rAtrasado.entradaMinimaCentavos).toBe(15000);
    // Com entrada de 30% ou mais, aprova.
    expect((await op.crediario.analisar({ pessoaId: atrasado, ...pedido, entradaCentavos: 15000 })).decisao).toBe(
      "aprovado",
    );

    const rDevedor = await op.crediario.analisar({ pessoaId: devedor, ...pedido });
    expect(rDevedor.decisao).toBe("reprovado");
    expect(rDevedor.historico.parcelasVencidasEmAberto).toBe(3);
    expect(rDevedor.motivos[0]).toContain("vencida(s) em aberto");

    // Renda declarada: parcela acima de 25% reprova, com o motivo.
    const rRenda = await op.crediario.analisar({ pessoaId: bom, ...pedido, rendaMensalCentavos: 50000 });
    expect(rRenda.decisao).toBe("reprovado");
    expect(rRenda.motivos.join(" ")).toContain("limite 25%");

    // Outro tenant não vê o histórico.
    expect((await chamar(OPERACAO, T2).crediario.analisar({ pessoaId: bom, ...pedido })).historico.compras).toBe(0);
  });

  it("birô só com consentimento analise_credito; pendência no birô reprova", async () => {
    const biro: ResumoBiroOtica = {
      fornecedor: "Birô de teste",
      score: 640,
      faixa: "C",
      pendencias: 2,
      valorPendenciasCentavos: 120000,
      consultadoEm: "2026-03-10T15:00:00.000Z",
    };
    const consentiu = faker.string.uuid();
    const semConsentimento = faker.string.uuid();
    const { chamar, consultasBiro } = montar({ biro, consentidos: [consentiu] });
    const op = chamar(OPERACAO);
    const sem = await op.crediario.analisar({ pessoaId: semConsentimento, valorCentavos: 40000, parcelas: 2 });
    expect(sem.origem).toBe("historico");
    expect(sem.motivos.join(" ")).toContain("falta o consentimento");
    expect(consultasBiro).toEqual([]);
    const com = await op.crediario.analisar({ pessoaId: consentiu, valorCentavos: 40000, parcelas: 2 });
    expect(consultasBiro).toEqual([consentiu]);
    expect(com).toMatchObject({ origem: "historico_e_biro", decisao: "reprovado", biro: { score: 640 } });
    expect(com.motivos.join(" ")).toContain("2 pendência(s)");
  });

  it("exige otica.vender", async () => {
    const { chamar } = montar();
    await expect(
      chamar(["otica.ler"]).crediario.analisar({ pessoaId: faker.string.uuid(), valorCentavos: 100, parcelas: 1 }),
    ).rejects.toThrow("otica.vender");
  });
});
