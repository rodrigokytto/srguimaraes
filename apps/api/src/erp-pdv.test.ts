import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { ServicoEstoqueErp } from "./erp-estoque.ts";
import { ServicoEventosErp } from "./erp-eventos.ts";
import { resolverSiteErp, sessoesErp, TENANT_ERP } from "./erp-operacao-teste.ts";
import { type EmissorNfce, registrarPdvErp } from "./erp-pdv.ts";
import { ServicoTrilhaErp } from "./erp-trilha.ts";

async function montar(nfce: EmissorNfce | null = null) {
  const app = Fastify();
  const lancarRazao = vi.fn(async () => ({}));
  const base = new RegistrosMemoria();
  // Registra os tipos listados por inteiro, para provar que o detalhe filtra no banco.
  const listados: string[] = [];
  const repositorio: RegistrosMemoria = Object.assign(Object.create(base), {
    transacao: <T>(t: string, fn: Parameters<RegistrosMemoria["transacao"]>[1]) =>
      base.transacao(t, (tx) =>
        fn({
          ...tx,
          listar: (tipo, e) => {
            listados.push(tipo);
            return tx.listar(tipo, e);
          },
        }),
      ) as Promise<T>,
  });
  const deps = {
    repositorio,
    resolverSite: resolverSiteErp,
    sessao: sessoesErp,
    agora: () => new Date("2026-11-29T15:00:00Z"),
    lancarRazao,
    nfce,
  };
  const trilha = new ServicoTrilhaErp(deps);
  const eventos = new ServicoEventosErp(deps);
  const estoque = new ServicoEstoqueErp(deps, trilha, eventos);
  await registrarPdvErp(app, deps, trilha, eventos, estoque);
  return { app, lancarRazao, estoque, trilha, eventos, listados };
}

const h = { authorization: "Bearer fin" };
const P = "/api/admin/erp/pdv/caixas";

async function abrir(app: Awaited<ReturnType<typeof montar>>["app"], extra: Record<string, unknown> = {}) {
  const r = await app.inject({
    method: "POST",
    url: P,
    headers: h,
    payload: { lojaId: "loja-1", terminal: "T1", fundoCentavos: 10000, ...extra },
  });
  expect(r.statusCode).toBe(201);
  return r.json().caixa.id as string;
}

describe("PDV com caixa gravado", () => {
  it("exige sessão e permissão", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: P })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: P, payload: {} })).statusCode).toBe(401);
    expect((await app.inject({ url: P, headers: { authorization: "Bearer sem" } })).statusCode).toBe(403);
    const leitor = await app.inject({
      method: "POST",
      url: P,
      headers: { authorization: "Bearer leitor" },
      payload: { lojaId: "l", terminal: "t", fundoCentavos: 0 },
    });
    expect(leitor.statusCode).toBe(403);
  });

  it("abre, vende, faz sangria e suprimento, fecha às cegas e lança no razão", async () => {
    const { app, lancarRazao, eventos } = await montar();
    expect((await app.inject({ url: P, headers: h })).json().caixas).toEqual([]);
    const cx = await abrir(app);
    expect(
      (
        await app.inject({
          method: "POST",
          url: P,
          headers: h,
          payload: { lojaId: "loja-1", terminal: "T1", fundoCentavos: 0 },
        })
      ).statusCode,
    ).toBe(409);
    const venda = await app.inject({
      method: "POST",
      url: `${P}/${cx}/vendas`,
      headers: h,
      payload: {
        itens: [{ descricao: "Serviço avulso", quantidade: 2, valorUnitarioCentavos: 2500 }],
        pagamentos: [{ meio: "dinheiro", valorCentavos: 6000 }],
      },
    });
    expect(venda.statusCode).toBe(201);
    const v = venda.json().venda;
    expect(v).toMatchObject({ numero: 1, totalCentavos: 5000, trocoCentavos: 1000, razaoLancado: true });
    expect(v.nfce).toMatchObject({ status: "nao_configurada", chave: null, mensagem: "NFC-e não configurada." });
    expect(lancarRazao).toHaveBeenCalledWith(
      TENANT_ERP,
      "emp-a",
      expect.objectContaining({ chave: `pdv:${v.id}`, tipo: "receita", valor: 50, status: "pago" }),
    );
    await app.inject({
      method: "POST",
      url: `${P}/${cx}/vendas`,
      headers: h,
      payload: {
        itens: [{ descricao: "Item", quantidade: 1, valorUnitarioCentavos: 3000 }],
        pagamentos: [{ meio: "pix", valorCentavos: 3000 }],
      },
    });
    const sangriaDemais = await app.inject({
      method: "POST",
      url: `${P}/${cx}/sangria`,
      headers: h,
      payload: { valorCentavos: 999999, motivo: "Depósito" },
    });
    expect(sangriaDemais.statusCode).toBe(409);
    await app.inject({
      method: "POST",
      url: `${P}/${cx}/sangria`,
      headers: h,
      payload: { valorCentavos: 4000, motivo: "Cofre" },
    });
    const sup = await app.inject({
      method: "POST",
      url: `${P}/${cx}/suprimento`,
      headers: h,
      payload: { valorCentavos: 500, motivo: "Troco" },
    });
    // Fechamento cego: o esperado não aparece com o caixa aberto.
    expect(sup.json().caixa).not.toHaveProperty("esperadoDinheiroCentavos");
    // esperado = 10000 fundo + 5000 dinheiro líquido + 500 suprimento − 4000 sangria = 11500
    const semJustificativa = await app.inject({
      method: "POST",
      url: `${P}/${cx}/fechar`,
      headers: h,
      payload: { contadoCentavos: 11000 },
    });
    expect(semJustificativa.statusCode).toBe(422);
    const fechado = await app.inject({
      method: "POST",
      url: `${P}/${cx}/fechar`,
      headers: h,
      payload: { contadoCentavos: 11000, justificativa: "Troco dado a mais" },
    });
    expect(fechado.statusCode).toBe(200);
    expect(fechado.json().caixa).toMatchObject({
      status: "fechado",
      esperadoDinheiroCentavos: 11500,
      diferencaCentavos: -500,
      vendasPorMeio: { dinheiro: 5000, pix: 3000 },
    });
    expect(fechado.json().diferencaNoRazao).toBe(true);
    expect(lancarRazao).toHaveBeenCalledWith(
      TENANT_ERP,
      "emp-a",
      expect.objectContaining({ chave: `pdv:fechamento:${cx}`, tipo: "despesa", valor: 5 }),
    );
    const depois = await app.inject({
      method: "POST",
      url: `${P}/${cx}/vendas`,
      headers: h,
      payload: {
        itens: [{ descricao: "x", quantidade: 1, valorUnitarioCentavos: 100 }],
        pagamentos: [{ meio: "pix", valorCentavos: 100 }],
      },
    });
    expect(depois.statusCode).toBe(409);
    const tipos = (await eventos.listar(TENANT_ERP, "emp-a")).map((e) => e.tipo).sort();
    expect(tipos).toEqual(["erp.caixa.fechado", "erp.venda.registrada", "erp.venda.registrada"]);
  });

  it("venda de produto baixa o estoque do local do caixa e não deixa negativo", async () => {
    const { app, estoque } = await montar();
    const p = await estoque.salvarProduto(TENANT_ERP, "emp-a", "u", { codigo: "P1", descricao: "Produto 1" });
    const l = await estoque.salvarLocal(TENANT_ERP, "emp-a", "u", { nome: "Loja", tipo: "loja" });
    await estoque.movimentar(TENANT_ERP, "emp-a", "u", {
      produtoId: p.id,
      localId: l.id,
      tipo: "entrada",
      quantidade: 3,
      custoUnitarioCentavos: 700,
    });
    const cx = await abrir(app, { localEstoqueId: l.id });
    const vender = (q: number) =>
      app.inject({
        method: "POST",
        url: `${P}/${cx}/vendas`,
        headers: h,
        payload: {
          itens: [{ produtoId: p.id, descricao: "Produto 1", quantidade: q, valorUnitarioCentavos: 1500 }],
          pagamentos: [{ meio: "debito", valorCentavos: q * 1500 }],
        },
      });
    expect((await vender(2)).statusCode).toBe(201);
    expect((await vender(2)).statusCode).toBe(409);
    const [prod] = await estoque.produtos(TENANT_ERP, "emp-a");
    expect(prod?.saldoTotal).toBe(1);
  });

  it("chama o emissor de NFC-e injetado e guarda a resposta dele", async () => {
    const emitirNfce = vi.fn(async () => ({ status: "autorizada", chave: "3".repeat(44), numero: 7, serie: 1 }));
    const { app } = await montar({ emitirNfce });
    const cx = await abrir(app);
    const r = await app.inject({
      method: "POST",
      url: `${P}/${cx}/vendas`,
      headers: h,
      payload: {
        itens: [{ descricao: "x", quantidade: 1, valorUnitarioCentavos: 990 }],
        pagamentos: [{ meio: "pix", valorCentavos: 990 }],
      },
    });
    expect(emitirNfce).toHaveBeenCalledWith(expect.objectContaining({ totalCentavos: 990, empresaId: "emp-a" }));
    expect(r.json().venda.nfce).toMatchObject({ status: "autorizada", numero: 7 });
  });

  it("isola caixas por empresa", async () => {
    const { app } = await montar();
    const cx = await abrir(app);
    const outra = { authorization: "Bearer outra" };
    expect((await app.inject({ url: P, headers: outra })).json().caixas).toEqual([]);
    expect((await app.inject({ url: `${P}/${cx}`, headers: outra })).statusCode).toBe(404);
    const vendaOutra = await app.inject({
      method: "POST",
      url: `${P}/${cx}/vendas`,
      headers: outra,
      payload: {
        itens: [{ descricao: "x", quantidade: 1, valorUnitarioCentavos: 100 }],
        pagamentos: [{ meio: "pix", valorCentavos: 100 }],
      },
    });
    expect(vendaOutra.statusCode).toBe(404);
  });

  it("detalhe do caixa traz só as vendas e movimentos dele, filtrados no banco", async () => {
    const { app, listados } = await montar();
    const cx1 = await abrir(app);
    const cx2 = await abrir(app, { terminal: "T2" });
    const vender = (cx: string, valor: number) =>
      app.inject({
        method: "POST",
        url: `${P}/${cx}/vendas`,
        headers: h,
        payload: {
          itens: [{ descricao: "Item", quantidade: 1, valorUnitarioCentavos: valor }],
          pagamentos: [{ meio: "pix", valorCentavos: valor }],
        },
      });
    await vender(cx1, 100);
    await vender(cx2, 200);
    await vender(cx2, 300);
    await app.inject({
      method: "POST",
      url: `${P}/${cx2}/suprimento`,
      headers: h,
      payload: { valorCentavos: 500, motivo: "Troco" },
    });
    listados.length = 0;
    const d = (await app.inject({ url: `${P}/${cx2}`, headers: h })).json();
    expect(d.vendas.map((v: { totalCentavos: number }) => v.totalCentavos).sort()).toEqual([200, 300]);
    expect(d.movimentos.length).toBeGreaterThan(0);
    expect(d.movimentos.every((m: { caixaId: string }) => m.caixaId === cx2)).toBe(true);
    expect(listados).not.toContain("erp_pdv_venda");
    expect(listados).not.toContain("erp_pdv_movimento");
  });
});
