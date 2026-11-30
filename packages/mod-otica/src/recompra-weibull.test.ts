import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { NOME_SERVICO_CONSENTIMENTOS } from "@plataforma/mod-core";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { somarDias } from "./datas.ts";
import {
  AMOSTRAS_MINIMAS_WEIBULL,
  ajustarWeibull,
  type CompraCliente,
  criarModuloOtica,
  modeloDeRecompra,
  preverRecompra,
  ReceitasMemoria,
} from "./index.ts";

/** Amostra determinística de uma Weibull(β, η) pelos quantis (i − 0,5)/n. */
const amostraWeibull = (beta: number, eta: number, n: number) =>
  Array.from({ length: n }, (_, i) => eta * (-Math.log(1 - (i + 0.5) / n)) ** (1 / beta));

/** Clientes com duas compras separadas pelos intervalos dados (um intervalo por cliente). */
const comprasComIntervalos = (intervalos: number[], inicio = "2022-01-10"): CompraCliente[] =>
  intervalos.flatMap((d, i) => {
    const pessoaId = `p${String(i).padStart(4, "0")}`;
    return [
      { pessoaId, lojaId: "L1", criadaEm: `${inicio}T15:00:00Z`, status: "paga" as const, totalCentavos: 50000 },
      {
        pessoaId,
        lojaId: "L1",
        criadaEm: `${somarDias(inicio, Math.round(d))}T15:00:00Z`,
        status: "paga" as const,
        totalCentavos: 50000,
      },
    ];
  });

describe("Weibull da recompra por máxima verossimilhança", () => {
  it("recupera forma e escala de uma amostra conhecida", () => {
    for (const [beta, eta] of [
      [2.8, 540],
      [1.5, 700],
      [4, 400],
    ] as const) {
      const r = ajustarWeibull(amostraWeibull(beta, eta, 400));
      expect(r).not.toBeNull();
      expect(Math.abs(r!.beta - beta) / beta).toBeLessThan(0.05);
      expect(Math.abs(r!.eta - eta) / eta).toBeLessThan(0.03);
    }
    expect(ajustarWeibull([300, 300, 300])).toBeNull();
    expect(ajustarWeibull([300])).toBeNull();
  });

  it("modelo vem dos intervalos gravados; abaixo do mínimo de amostras, regra simples rotulada", () => {
    const poucas = comprasComIntervalos(amostraWeibull(2.5, 500, AMOSTRAS_MINIMAS_WEIBULL - 1));
    const regra = modeloDeRecompra(poucas);
    expect(regra).toMatchObject({ origem: "regra", amostras: AMOSTRAS_MINIMAS_WEIBULL - 1 });
    expect(regra.descricao).toContain("Regra simples");

    const amostra = amostraWeibull(2.5, 500, 120);
    const muitas = comprasComIntervalos(amostra);
    // Cancelada e intervalos curtos (complemento da compra) não entram.
    muitas.push(
      { pessoaId: "x", lojaId: "L1", criadaEm: "2023-01-01T15:00:00Z", status: "paga", totalCentavos: 1 },
      { pessoaId: "x", lojaId: "L1", criadaEm: "2023-01-20T15:00:00Z", status: "paga", totalCentavos: 1 },
      { pessoaId: "x", lojaId: "L1", criadaEm: "2024-01-20T15:00:00Z", status: "cancelada", totalCentavos: 1 },
    );
    const mle = modeloDeRecompra(muitas);
    expect(mle.origem).toBe("mle");
    if (mle.origem !== "mle") return;
    // Intervalos abaixo de 60 dias são complemento da compra, não recompra.
    expect(mle.amostras).toBe(amostra.filter((d) => Math.round(d) >= 60).length);
    expect(mle.beta).toBeGreaterThan(2.3);
    expect(mle.beta).toBeLessThan(2.7);
    expect(Math.abs(mle.eta - 500)).toBeLessThan(20);

    // A previsão muda com o modelo ajustado (forma e escala da empresa, não do cliente).
    const hoje = "2026-01-10";
    const umCliente = comprasComIntervalos([400], "2024-06-01");
    const [comRegra] = preverRecompra({ hoje, compras: umCliente, modelo: regra });
    const [comMle] = preverRecompra({ hoje, compras: umCliente, modelo: mle });
    expect(comRegra?.intervaloTipicoDias).toBe(400);
    expect(comMle?.intervaloTipicoDias).toBe(mle.eta);
    expect(comMle?.probabilidade).not.toBe(comRegra?.probabilidade);
  });

  it("procedimento devolve o modelo e mantém o consentimento de marketing próprio", async () => {
    const E = "00000000-0000-4000-8000-0000000000e1";
    const T = "00000000-0000-4000-8000-000000000001";
    const consentidos = new Set<string>();
    const servicos = new RegistroServicos();
    servicos.registrar(NOME_SERVICO_CONSENTIMENTOS, {
      possuiBase: async (_t: string, p: string, f: string) => f === "marketing_proprio" && consentidos.has(p),
    });
    const relogio = { agora: new Date("2025-01-10T15:00:00Z") };
    const m = criarModuloOtica({
      repositorio: new RegistrosMemoria(),
      receitas: new ReceitasMemoria(),
      resolverEmpresa: async () => ({ id: E, nome: "Óticas" }),
      agora: () => relogio.agora,
    });
    const op = m.router.createCaller({
      tenantId: T,
      usuarioId: "u",
      permissoes: new Set(["otica.ler", "otica.vender", "otica.estoque"]),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos,
    });
    const loja = await op.lojas.salvar({ codigo: "OT-01", nome: "Loja", cidade: "Cuiabá" });
    const p = await op.produtos.salvar({
      codigo: "ARM-1",
      descricao: "Armação",
      marca: "Teste",
      tipo: "armacao",
      precoVendaCentavos: 10000,
      custoCentavos: 1000,
    });
    await op.estoque.movimentar({
      lojaId: loja.id,
      produtoId: p.id,
      tipo: "entrada",
      quantidade: 50,
      referencia: "NF 1",
    });
    const pessoas = [faker.string.uuid(), faker.string.uuid()];
    consentidos.add(pessoas[0]!);
    for (const [i, pessoaId] of pessoas.entries())
      await op.vendas.registrar({
        chave: `venda-weibull-${i}`,
        lojaId: loja.id,
        pessoaId,
        itens: [{ produtoId: p.id, quantidade: 1 }],
        formaPagamento: "pix",
      });
    relogio.agora = new Date("2026-06-10T15:00:00Z");
    const r = await op.recompra.previsao();
    expect(r.modelo).toMatchObject({ origem: "regra", amostras: 0 });
    expect(r.itens.map((i) => i.pessoaId)).toEqual([pessoas[0]]);
    expect(r.bloqueadosSemConsentimento).toBe(1);
  });
});
