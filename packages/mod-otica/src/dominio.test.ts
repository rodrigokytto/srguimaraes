import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { somarMeses } from "./datas.ts";
import { reguaRecompra, ServicoOtica } from "./dominio.ts";

const T = "00000000-0000-4000-8000-000000000001";
const E = "00000000-0000-4000-8000-0000000000e1";
const agora = new Date("2026-10-21T15:00:00Z");

async function preparar() {
  const s = new ServicoOtica(new RegistrosMemoria(), () => agora);
  const loja = await s.salvarLoja(T, E, "teste", { codigo: "OT-01", nome: "Loja Centro", cidade: "Cuiabá" });
  const outra = await s.salvarLoja(T, E, "teste", { codigo: "OT-02", nome: "Loja Shopping", cidade: "Cuiabá" });
  const armacao = await s.salvarProduto(T, E, "teste", {
    codigo: "ARM-1",
    descricao: "Armação acetato",
    marca: "Teste",
    tipo: "armacao",
    precoVendaCentavos: 30000,
    custoCentavos: 12000,
  });
  const lente = await s.salvarProduto(T, E, "teste", {
    codigo: "LEN-1",
    descricao: "Lente monofocal",
    marca: "Teste",
    tipo: "lente",
    precoVendaCentavos: 15000,
    custoCentavos: 5000,
  });
  for (const p of [armacao, lente])
    await s.movimentar(T, E, "teste", {
      lojaId: loja.id,
      produtoId: p.id,
      tipo: "entrada",
      quantidade: 5,
      referencia: "NF 123",
    });
  return { s, loja, outra, armacao, lente };
}
const saldo = async (s: ServicoOtica, lojaId: string, produtoId: string) =>
  (await s.saldos(T, E, lojaId))[0]?.itens.find((i) => i.produtoId === produtoId)?.quantidade;

describe("estoque e vendas da ótica", () => {
  let c: Awaited<ReturnType<typeof preparar>>;
  beforeEach(async () => {
    c = await preparar();
  });
  const venda = (chave = "venda-chave-0001", quantidade = 2) => ({
    chave,
    lojaId: c.loja.id,
    pessoaId: "00000000-0000-4000-8000-0000000000a1",
    itens: [
      { produtoId: c.armacao.id, quantidade: 1 },
      { produtoId: c.lente.id, quantidade },
    ],
    formaPagamento: "pix" as const,
  });

  it("baixa o estoque uma única vez quando a mesma venda é repetida com a mesma chave", async () => {
    const a = await c.s.registrarVenda(T, E, "atendente", venda());
    const b = await c.s.registrarVenda(T, E, "atendente", venda());
    expect(a.nova).toBe(true);
    expect(b.nova).toBe(false);
    expect(b.venda.id).toBe(a.venda.id);
    expect(a.venda.totalCentavos).toBe(60000);
    expect(await saldo(c.s, c.loja.id, c.armacao.id)).toBe(4);
    expect(await saldo(c.s, c.loja.id, c.lente.id)).toBe(3);
    expect((await c.s.movimentos(T, E)).filter((m) => m.tipo === "venda")).toHaveLength(2);
  });

  it("recusa a mesma chave com outra venda", async () => {
    await c.s.registrarVenda(T, E, "atendente", venda());
    await expect(c.s.registrarVenda(T, E, "atendente", venda("venda-chave-0001", 1))).rejects.toThrow(
      "Chave já utilizada",
    );
    expect(await saldo(c.s, c.loja.id, c.lente.id)).toBe(3);
  });

  it("não deixa o saldo ficar negativo e não grava nada da venda recusada", async () => {
    await expect(c.s.registrarVenda(T, E, "atendente", venda("venda-grande-01", 6))).rejects.toThrow(
      "Saldo insuficiente",
    );
    expect(await saldo(c.s, c.loja.id, c.armacao.id)).toBe(5);
    expect(await c.s.listarVendas(T, E)).toHaveLength(0);
    await expect(
      c.s.movimentar(T, E, "gerente", {
        lojaId: c.loja.id,
        produtoId: c.lente.id,
        tipo: "ajuste",
        quantidade: -6,
        referencia: "Inventário",
      }),
    ).rejects.toThrow("Saldo insuficiente");
    await expect(
      c.s.transferir(T, E, "gerente", {
        origemId: c.outra.id,
        destinoId: c.loja.id,
        produtoId: c.lente.id,
        quantidade: 1,
        referencia: "Remanejamento",
      }),
    ).rejects.toThrow("Saldo insuficiente");
    expect(await saldo(c.s, c.loja.id, c.lente.id)).toBe(5);
  });

  it("devolução e cancelamento revertem o estoque uma vez só", async () => {
    const { venda: v } = await c.s.registrarVenda(T, E, "atendente", venda());
    await expect(c.s.estornar(T, E, "atendente", v.id, "devolver", "Cliente desistiu")).rejects.toThrow(
      "Só venda paga",
    );
    await c.s.pagar(T, E, "atendente", v.id);
    const d1 = await c.s.estornar(T, E, "atendente", v.id, "devolver", "Cliente desistiu");
    const d2 = await c.s.estornar(T, E, "atendente", v.id, "devolver", "Cliente desistiu");
    expect(d1.mudou).toBe(true);
    expect(d2.mudou).toBe(false);
    expect(d1.venda.status).toBe("devolvida");
    expect(await saldo(c.s, c.loja.id, c.armacao.id)).toBe(5);
    expect(await saldo(c.s, c.loja.id, c.lente.id)).toBe(5);
    // Replay da chave depois da devolução não baixa de novo.
    expect((await c.s.registrarVenda(T, E, "atendente", venda())).nova).toBe(false);
    expect(await saldo(c.s, c.loja.id, c.lente.id)).toBe(5);

    const { venda: aberta } = await c.s.registrarVenda(T, E, "atendente", venda("venda-chave-0002", 1));
    await c.s.estornar(T, E, "atendente", aberta.id, "cancelar", "Erro de digitação");
    await expect(c.s.pagar(T, E, "atendente", aberta.id)).rejects.toThrow("Só venda aberta");
    expect(await saldo(c.s, c.loja.id, c.lente.id)).toBe(5);
    const movs = await c.s.movimentos(T, E);
    expect(movs.every((m) => m.autor && m.referencia)).toBe(true);
  });

  it("transfere entre lojas com movimento nas duas pontas", async () => {
    await c.s.transferir(T, E, "gerente", {
      origemId: c.loja.id,
      destinoId: c.outra.id,
      produtoId: c.armacao.id,
      quantidade: 2,
      referencia: "Remanejamento",
    });
    expect(await saldo(c.s, c.loja.id, c.armacao.id)).toBe(3);
    expect(await saldo(c.s, c.outra.id, c.armacao.id)).toBe(2);
  });

  it("a OS só avança na ordem e mostra o atraso", async () => {
    const { venda: v } = await c.s.registrarVenda(T, E, "atendente", venda());
    const medidas = { aroHorizontalMm: 52, aroVerticalMm: 38, ponteMm: 18, diagonalMaiorMm: 55 };
    const base = { chave: "os-chave-00001", vendaId: v.id, laboratorio: "Lab", prazoPrometido: "2026-10-25", medidas };
    const { os } = await c.s.abrirOs(T, E, "atendente", base);
    expect((await c.s.abrirOs(T, E, "atendente", base)).nova).toBe(false);
    expect(os.protocolo).toMatch(/^OS-2026-000001$/);
    expect(os.lentes).toHaveLength(1);
    await expect(c.s.avancarOs(T, E, "a", os.id, "recebida")).rejects.toThrow("só pode avançar");
    for (const etapa of ["enviada_laboratorio", "recebida", "conferida", "entregue"] as const)
      expect((await c.s.avancarOs(T, E, "a", os.id, etapa)).mudou).toBe(true);
    await expect(c.s.avancarOs(T, E, "a", os.id, "aberta")).rejects.toThrow("já foi entregue");
    await expect(
      c.s.abrirOs(T, E, "a", { ...base, chave: "os-chave-00002", prazoPrometido: "2026-10-01" }),
    ).rejects.toThrow("passado");

    const depois = new ServicoOtica(c.s.repo, () => new Date("2026-10-28T15:00:00Z"));
    const { os: os2 } = await c.s.abrirOs(T, E, "a", { ...base, chave: "os-chave-00003" });
    const lista = await depois.listarOs(T, E);
    const atrasada = lista.find((o) => o.id === os2.id);
    expect(atrasada?.atrasada).toBe(true);
    expect(atrasada?.diasAtraso).toBe(3);
    expect(lista.find((o) => o.id === os.id)?.atrasada).toBe(false);
    const publico = await depois.statusPorProtocolo(T, E, os2.protocolo);
    expect(Object.keys(publico ?? {}).sort()).toEqual(
      ["atrasada", "diasAtraso", "laboratorio", "loja", "prazoPrometido", "protocolo", "status"].sort(),
    );
  });

  it("isola empresas e tenants no repositório em memória", async () => {
    expect(await c.s.listarLojas("00000000-0000-4000-8000-000000000002", E)).toEqual([]);
    expect(await c.s.listarLojas(T, randomUUID())).toEqual([]);
  });
});

describe("régua de recompra", () => {
  const loja = "00000000-0000-4000-8000-0000000000b1";
  const p = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  it("lista receita vencida, vencendo e cliente sem compra, sem valores da receita", () => {
    const r = reguaRecompra({
      hoje: "2026-10-21",
      mesesSemCompra: 12,
      diasAntecedencia: 30,
      vendas: [
        { pessoaId: p(1), lojaId: loja, criadaEm: "2025-09-01T12:00:00Z", status: "paga" },
        { pessoaId: p(2), lojaId: loja, criadaEm: "2026-09-01T12:00:00Z", status: "paga" },
        { pessoaId: p(3), lojaId: loja, criadaEm: "2025-01-01T12:00:00Z", status: "devolvida" },
      ],
      vencimentos: [
        { pessoaId: p(4), lojaId: loja, validade: "2026-10-01" },
        { pessoaId: p(5), lojaId: loja, validade: "2026-11-10" },
        { pessoaId: p(6), lojaId: loja, validade: "2026-12-30" },
        // Receita antiga vencida, mas a pessoa já tem uma nova válida: sem lembrete.
        { pessoaId: p(6), lojaId: loja, validade: "2025-12-30" },
      ],
    });
    expect(r).toEqual([
      { pessoaId: p(1), lojaId: loja, dataVencimento: "2026-09-01", motivo: "sem_compra_recente" },
      { pessoaId: p(4), lojaId: loja, dataVencimento: "2026-10-01", motivo: "receita_vencida" },
      { pessoaId: p(5), lojaId: loja, dataVencimento: "2026-11-10", motivo: "receita_vencendo" },
    ]);
    expect(somarMeses("2026-01-31", 1)).toBe("2026-02-28");
  });
});
