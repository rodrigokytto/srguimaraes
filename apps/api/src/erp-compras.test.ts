import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { calcularDigitoChaveNfe44, calcularDigitosCnpj } from "@plataforma/modulo-sdk";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { conferir3Way, registrarComprasErp } from "./erp-compras.ts";
import { ServicoEstoqueErp } from "./erp-estoque.ts";
import { ServicoEventosErp } from "./erp-eventos.ts";
import { resolverSiteErp, sessoesErp, TENANT_ERP } from "./erp-operacao-teste.ts";
import { ServicoTrilhaErp } from "./erp-trilha.ts";

/** CNPJ sintético válido (dígitos calculados). */
function cnpjSintetico() {
  const base = faker.string.numeric(12);
  return base + calcularDigitosCnpj(base);
}

/** Chave de NF-e modelo 55 sintética, com dígito verificador correto. */
function chaveNfe(cnpj: string, numero: number) {
  const base43 = `512611${cnpj}55001${String(numero).padStart(9, "0")}1${faker.string.numeric(8)}`;
  return base43 + calcularDigitoChaveNfe44(base43);
}

async function montar(repositorio: RepositorioRegistros = new RegistrosMemoria()) {
  const app = Fastify();
  const lancarRazao = vi.fn(async (..._: unknown[]): Promise<unknown> => ({}));
  const deps = {
    repositorio,
    resolverSite: resolverSiteErp,
    sessao: sessoesErp,
    agora: () => new Date("2026-11-29T15:00:00Z"),
    lancarRazao,
  };
  const trilha = new ServicoTrilhaErp(deps);
  const eventos = new ServicoEventosErp(deps);
  const estoque = new ServicoEstoqueErp(deps, trilha, eventos);
  await registrarComprasErp(app, deps, trilha, eventos, estoque);
  const produto = await estoque.salvarProduto(TENANT_ERP, "emp-a", "u", { codigo: "CIM", descricao: "Cimento" });
  const local = await estoque.salvarLocal(TENANT_ERP, "emp-a", "u", { nome: "Depósito" });
  return { app, lancarRazao, estoque, produto, local, eventos };
}

const h = { authorization: "Bearer fin" };
const adm = { authorization: "Bearer adm" };
const P = "/api/admin/erp/compras/pedidos";

async function pedidoAprovado(m: Awaited<ReturnType<typeof montar>>, cnpj: string) {
  const r = await m.app.inject({
    method: "POST",
    url: P,
    headers: h,
    payload: {
      fornecedor: { nome: faker.company.name(), cnpj },
      itens: [{ produtoId: m.produto.id, descricao: "Cimento", quantidade: 10, valorUnitarioCentavos: 4000 }],
      localEstoqueId: m.local.id,
    },
  });
  expect(r.statusCode).toBe(201);
  const id = r.json().pedido.id as string;
  expect((await m.app.inject({ method: "POST", url: `${P}/${id}/aprovar`, headers: h })).statusCode).toBe(200);
  return id;
}

describe("compras do ERP com recebimento e conferência 3-way", () => {
  it("exige sessão e permissão", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: P })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: P, payload: {} })).statusCode).toBe(401);
    expect((await app.inject({ url: P, headers: { authorization: "Bearer sem" } })).statusCode).toBe(403);
    expect(
      (await app.inject({ method: "POST", url: P, headers: { authorization: "Bearer leitor" }, payload: {} }))
        .statusCode,
    ).toBe(403);
  });

  it("recebimento conforme dá entrada no estoque, lança o título e não afirma autorização na SEFAZ", async () => {
    const m = await montar();
    const cnpj = cnpjSintetico();
    expect((await m.app.inject({ url: P, headers: h })).json().pedidos).toEqual([]);
    const cnpjInvalido = await m.app.inject({
      method: "POST",
      url: P,
      headers: h,
      payload: {
        fornecedor: { nome: "Fornecedor", cnpj: "11111111111111" },
        itens: [{ produtoId: m.produto.id, descricao: "x", quantidade: 1, valorUnitarioCentavos: 1 }],
        localEstoqueId: m.local.id,
      },
    });
    expect(cnpjInvalido.statusCode).toBe(400);
    const id = await pedidoAprovado(m, cnpj);
    const chaveRuim = await m.app.inject({
      method: "POST",
      url: `${P}/${id}/recebimentos`,
      headers: h,
      payload: {
        itens: [{ produtoId: m.produto.id, quantidadeRecebida: 10 }],
        nota: { chave: "1".repeat(44), emissao: "2026-11-28", valorTotalCentavos: 40000, itens: [] },
        vencimento: "2026-12-28",
      },
    });
    expect(chaveRuim.statusCode).toBe(400);
    const r = await m.app.inject({
      method: "POST",
      url: `${P}/${id}/recebimentos`,
      headers: h,
      payload: {
        itens: [{ produtoId: m.produto.id, quantidadeRecebida: 10 }],
        nota: {
          chave: chaveNfe(cnpj, 321),
          emissao: "2026-11-28",
          valorTotalCentavos: 40000,
          itens: [{ produtoId: m.produto.id, quantidade: 10, valorUnitarioCentavos: 4000 }],
        },
        vencimento: "2026-12-28",
      },
    });
    expect(r.statusCode).toBe(201);
    const pedido = r.json().pedido;
    expect(pedido.status).toBe("recebido");
    const rec = pedido.recebimentos[0];
    expect(rec.conferencia).toEqual({ resultado: "conforme", divergencias: [] });
    expect(rec.pagamento).toBe("titulo_lancado");
    expect(rec.nota).toMatchObject({ numero: "321", situacaoSefaz: "nao_consultada" });
    expect(JSON.stringify(pedido)).not.toContain("AUTORIZADA");
    expect(m.lancarRazao).toHaveBeenCalledWith(
      TENANT_ERP,
      "emp-a",
      expect.objectContaining({ tipo: "despesa", valor: 400, status: "pendente", vencimento: "2026-12-28" }),
    );
    const [prod] = await m.estoque.produtos(TENANT_ERP, "emp-a");
    expect(prod).toMatchObject({ saldoTotal: 10, custoMedioCentavos: 4000 });
    // Pedido recebido não é cancelado nem recebido de novo.
    expect(
      (await m.app.inject({ method: "POST", url: `${P}/${id}/cancelar`, headers: h, payload: { motivo: "teste" } }))
        .statusCode,
    ).toBe(409);
    const tipos = (await m.eventos.listar(TENANT_ERP, "emp-a")).map((e) => e.tipo);
    expect(tipos).toContain("erp.compra.recebida");
  });

  it("divergência bloqueia o pagamento até a administração liberar com justificativa", async () => {
    const m = await montar();
    const cnpj = cnpjSintetico();
    const id = await pedidoAprovado(m, cnpj);
    const r = await m.app.inject({
      method: "POST",
      url: `${P}/${id}/recebimentos`,
      headers: h,
      payload: {
        itens: [{ produtoId: m.produto.id, quantidadeRecebida: 8 }],
        nota: {
          chave: chaveNfe(cnpj, 900),
          emissao: "2026-11-28",
          valorTotalCentavos: 42000,
          itens: [{ produtoId: m.produto.id, quantidade: 10, valorUnitarioCentavos: 4200 }],
        },
        vencimento: "2026-12-28",
      },
    });
    const rec = r.json().pedido.recebimentos[0];
    expect(rec.conferencia.resultado).toBe("divergente");
    expect(rec.conferencia.divergencias.map((d: { tipo: string }) => d.tipo).sort()).toEqual([
      "preco",
      "quantidade_recebida",
    ]);
    expect(rec.pagamento).toBe("bloqueado");
    expect(m.lancarRazao).not.toHaveBeenCalled();
    const url = `${P}/${id}/recebimentos/${rec.id}/liberar`;
    expect(
      (await m.app.inject({ method: "POST", url, headers: h, payload: { justificativa: "Preço negociado" } }))
        .statusCode,
    ).toBe(403);
    const lib = await m.app.inject({
      method: "POST",
      url,
      headers: adm,
      payload: { justificativa: "Preço negociado" },
    });
    expect(lib.statusCode).toBe(200);
    expect(lib.json().pedido.recebimentos[0].pagamento).toBe("liberado");
    expect(m.lancarRazao).toHaveBeenCalledTimes(1);
    const [prod] = await m.estoque.produtos(TENANT_ERP, "emp-a");
    expect(prod?.saldoTotal).toBe(8);
  });

  it("se o razão e a gravação seguinte falham, o recebimento não fica como título lançado", async () => {
    const base = new RegistrosMemoria();
    let bancoFora = false;
    const repositorio: RepositorioRegistros = {
      modo: base.modo,
      transacao: (tenant, executar) =>
        bancoFora ? Promise.reject(new Error("banco fora do ar")) : base.transacao(tenant, executar),
    };
    const m = await montar(repositorio);
    m.lancarRazao.mockImplementation(async () => {
      bancoFora = true;
      throw new Error("razão fora do ar");
    });
    const cnpj = cnpjSintetico();
    const id = await pedidoAprovado(m, cnpj);
    const r = await m.app.inject({
      method: "POST",
      url: `${P}/${id}/recebimentos`,
      headers: h,
      payload: {
        itens: [{ produtoId: m.produto.id, quantidadeRecebida: 10 }],
        nota: {
          chave: chaveNfe(cnpj, 777),
          emissao: "2026-11-28",
          valorTotalCentavos: 40000,
          itens: [{ produtoId: m.produto.id, quantidade: 10, valorUnitarioCentavos: 4000 }],
        },
        vencimento: "2026-12-28",
      },
    });
    // Sem depender de uma segunda gravação: o estado pendente já foi gravado com o recebimento.
    expect(r.statusCode).toBe(201);
    expect(r.json().pedido.recebimentos[0].pagamento).toBe("razao_indisponivel");
    bancoFora = false;
    const pedido = (await m.app.inject({ url: `${P}/${id}`, headers: h })).json().pedido;
    expect(pedido.recebimentos[0].pagamento).toBe("razao_indisponivel");
  });

  it("isola pedidos por empresa", async () => {
    const m = await montar();
    const id = await pedidoAprovado(m, cnpjSintetico());
    const outra = { authorization: "Bearer outra" };
    expect((await m.app.inject({ url: P, headers: outra })).json().pedidos).toEqual([]);
    expect((await m.app.inject({ url: `${P}/${id}`, headers: outra })).statusCode).toBe(404);
    expect((await m.app.inject({ method: "POST", url: `${P}/${id}/aprovar`, headers: outra })).statusCode).toBe(404);
  });

  it("a mesma chave de NF-e não entra em duas empresas do tenant (nem duas vezes na mesma), sem listar pedidos", async () => {
    const repo = new RegistrosMemoria();
    const m = await montar(repo);
    const cnpj = cnpjSintetico();
    const chave = chaveNfe(cnpj, 77);
    const corpo = (produtoId: string) => ({
      itens: [{ produtoId, quantidadeRecebida: 10 }],
      nota: {
        chave,
        emissao: "2026-11-28",
        valorTotalCentavos: 40000,
        itens: [{ produtoId, quantidade: 10, valorUnitarioCentavos: 4000 }],
      },
      vencimento: "2026-12-28",
    });
    const idA = await pedidoAprovado(m, cnpj);
    const idA2 = await pedidoAprovado(m, cnpj);
    const outra = { authorization: "Bearer outra" };
    const prodB = await m.estoque.salvarProduto(TENANT_ERP, "emp-b", "u", { codigo: "CIM", descricao: "Cimento" });
    const localB = await m.estoque.salvarLocal(TENANT_ERP, "emp-b", "u", { nome: "Depósito" });
    const criadoB = await m.app.inject({
      method: "POST",
      url: P,
      headers: outra,
      payload: {
        fornecedor: { nome: faker.company.name(), cnpj },
        itens: [{ produtoId: prodB.id, descricao: "Cimento", quantidade: 10, valorUnitarioCentavos: 4000 }],
        localEstoqueId: localB.id,
      },
    });
    const idB = criadoB.json().pedido.id as string;
    await m.app.inject({ method: "POST", url: `${P}/${idB}/aprovar`, headers: outra });
    const receber = (id: string, headers: Record<string, string>, produtoId: string) =>
      m.app.inject({ method: "POST", url: `${P}/${id}/recebimentos`, headers, payload: corpo(produtoId) });
    expect((await receber(idA, h, m.produto.id)).statusCode).toBe(201);
    // A conferência é por índice da chave (leitura direta), não pela listagem dos pedidos.
    const original = repo.transacao.bind(repo);
    const tiposListados: string[] = [];
    vi.spyOn(repo, "transacao").mockImplementation((t, executar) =>
      original(t, (tx) =>
        executar({
          ...tx,
          listar: (tipo, empresa) => {
            tiposListados.push(tipo);
            return tx.listar(tipo, empresa);
          },
        }),
      ),
    );
    const naOutraEmpresa = await receber(idB, outra, prodB.id);
    expect(naOutraEmpresa.statusCode).toBe(409);
    expect(naOutraEmpresa.json().erro ?? naOutraEmpresa.body).toMatch(/já foi recebida/);
    // A recusa não vaza o pedido nem a empresa onde a nota entrou.
    expect(naOutraEmpresa.body).not.toContain(idA);
    expect(naOutraEmpresa.body).not.toContain("emp-a");
    expect((await receber(idA2, h, m.produto.id)).statusCode).toBe(409);
    expect(tiposListados).not.toContain("erp_compra_pedido");
    // Nada mudou no pedido recusado da outra empresa.
    expect((await m.app.inject({ url: `${P}/${idB}`, headers: outra })).json().pedido.status).toBe("aprovado");
  });

  it("conferir3Way aponta emitente diferente, item fora do pedido e total da nota", () => {
    const r = conferir3Way(
      {
        fornecedor: { nome: "F", cnpj: "11222333000181" },
        itens: [{ produtoId: "a", descricao: "a", quantidade: 1, valorUnitarioCentavos: 100 }],
      },
      [{ produtoId: "a", quantidadeRecebida: 1 }],
      {
        cnpjEmitente: "99999999000191",
        valorTotalCentavos: 999,
        itens: [
          { produtoId: "a", quantidade: 1, valorUnitarioCentavos: 100 },
          { produtoId: "b", quantidade: 2, valorUnitarioCentavos: 50 },
        ],
      },
    );
    expect(r.divergencias.map((d) => d.tipo).sort()).toEqual(["emitente", "item_fora_do_pedido", "total_nota"]);
  });
});
