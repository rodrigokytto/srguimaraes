import { randomUUID } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { beforeEach, describe, expect, it } from "vitest";
import { ServicoAlmoxarifadoObra } from "./almoxarifado-obra.ts";
import { derInteiro, derOctetos, derOid, derSequencia, derTempoGeneralizado, derTlv } from "./carimbo-tempo-rfc3161.ts";
import { conferirTresVias, ServicoConferenciaTresVias } from "./conferencia-tres-vias.ts";

const TENANT = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA = "00000000-0000-4000-8000-0000000000b1";
const OUTRA = "00000000-0000-4000-8000-0000000000b2";

const pedidoItens = [
  { sku: "CIM-50", descricao: "Cimento sintético", unidade: "saco", quantidade: 100, precoUnitarioCentavos: 4000 },
  { sku: "ACO-10", descricao: "Aço sintético", unidade: "barra", quantidade: 40, precoUnitarioCentavos: 6000 },
];

describe("conferência 3 vias (regra)", () => {
  const recebidoTudo = {
    itens: [
      {
        materialCodigo: "CIM-50",
        descricao: "Cimento",
        unidade: "saco",
        quantidade: 100,
        custoUnitarioCentavos: 4000,
        lote: null,
      },
      {
        materialCodigo: "ACO-10",
        descricao: "Aço",
        unidade: "barra",
        quantidade: 40,
        custoUnitarioCentavos: 6000,
        lote: null,
      },
    ],
  };
  const notaIgual = {
    itens: [
      { materialCodigo: "CIM-50", quantidade: 100, precoUnitarioCentavos: 4000 },
      { materialCodigo: "ACO-10", quantidade: 40, precoUnitarioCentavos: 6000 },
    ],
  };

  it("tudo igual: conforme, sem divergência", () => {
    const r = conferirTresVias({ itens: pedidoItens as never }, recebidoTudo, notaIgual, {
      quantidadePercentual: 0,
      precoPercentual: 0,
    });
    expect(r.every((i) => i.situacao === "conforme")).toBe(true);
  });

  it("falta física, preço acima e item fora do pedido viram divergências por item", () => {
    const r = conferirTresVias(
      { itens: pedidoItens as never },
      { itens: [{ ...recebidoTudo.itens[0]!, quantidade: 95 }, recebidoTudo.itens[1]!] },
      {
        itens: [
          { materialCodigo: "CIM-50", quantidade: 100, precoUnitarioCentavos: 4000 },
          { materialCodigo: "ACO-10", quantidade: 40, precoUnitarioCentavos: 6300 },
          { materialCodigo: "AREIA", quantidade: 2, precoUnitarioCentavos: 10000 },
        ],
      },
      { quantidadePercentual: 0, precoPercentual: 2 },
    );
    const por = Object.fromEntries(r.map((i) => [i.materialCodigo, i.divergencias.map((d) => d.tipo)]));
    expect(por["CIM-50"]).toEqual(["recebido_diverge_pedido", "nota_diverge_recebido"]);
    expect(por["ACO-10"]).toEqual(["preco_nota_diverge_pedido"]);
    expect(por.AREIA).toEqual(["item_fora_do_pedido", "nota_diverge_recebido"]);
  });

  it("tolerância configurável absorve diferença pequena", () => {
    const r = conferirTresVias(
      { itens: pedidoItens as never },
      { itens: [{ ...recebidoTudo.itens[0]!, quantidade: 98 }, recebidoTudo.itens[1]!] },
      { itens: [{ ...notaIgual.itens[0]!, quantidade: 98 }, notaIgual.itens[1]!] },
      { quantidadePercentual: 5, precoPercentual: 0 },
    );
    expect(r.every((i) => i.situacao === "conforme")).toBe(true);
  });
});

describe("conferência 3 vias (gravada)", () => {
  let repo: RegistrosMemoria;
  let pedidoId: string;
  let recebimentoId: string;

  beforeEach(async () => {
    repo = new RegistrosMemoria();
    const obra = randomUUID();
    pedidoId = randomUUID();
    await repo.transacao(TENANT, async (tx) => {
      await tx.salvar("obra", obra, EMPRESA, { id: obra, empresaId: EMPRESA, codigo: "OB-1", nome: "Obra sintética" });
      await tx.salvar("compras_pedido", pedidoId, EMPRESA, {
        id: pedidoId,
        numero: "PC-TESTE-1",
        empresaId: EMPRESA,
        status: "emitido",
        itens: pedidoItens,
      });
    });
    const almox = new ServicoAlmoxarifadoObra(repo);
    const { recebimento } = await almox.registrarRecebimento(TENANT, EMPRESA, "u1", {
      obraId: obra,
      pedidoCompraId: pedidoId,
      responsavel: "Almoxarife",
      itens: [
        { materialCodigo: "CIM-50", quantidade: 100 },
        { materialCodigo: "ACO-10", quantidade: 38 },
      ],
    });
    recebimentoId = recebimento.id;
  });

  const nota = {
    numero: "1234",
    itens: [
      { materialCodigo: "CIM-50", quantidade: 100, precoUnitarioCentavos: 4000 },
      { materialCodigo: "ACO-10", quantidade: 40, precoUnitarioCentavos: 6000 },
    ],
  };

  it("sem ACT: grava a conferência com divergências e diz que a ACT não está configurada", async () => {
    const s = new ServicoConferenciaTresVias(repo);
    const c = await s.conferir(TENANT, EMPRESA, "u2", { pedidoCompraId: pedidoId, recebimentoId, notaFiscal: nota });
    expect(c.situacao).toBe("divergente");
    expect(c.itens.find((i) => i.materialCodigo === "ACO-10")?.divergencias.map((d) => d.tipo)).toEqual([
      "recebido_diverge_pedido",
      "nota_diverge_recebido",
    ]);
    expect(c.hashSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(c.carimbo).toEqual({ situacao: "nao_configurada", mensagem: "ACT não configurada (ACT_URL)." });
    expect(JSON.stringify(c)).not.toMatch(/ICP/);
    expect(await s.listar(TENANT, EMPRESA)).toHaveLength(1);
    expect(await s.listar(TENANT, OUTRA)).toHaveLength(0);
  });

  it("usa a tolerância configurada da empresa", async () => {
    const s = new ServicoConferenciaTresVias(repo);
    await s.definirTolerancia(TENANT, EMPRESA, { quantidadePercentual: 6, precoPercentual: 0 });
    const c = await s.conferir(TENANT, EMPRESA, "u2", { pedidoCompraId: pedidoId, recebimentoId, notaFiscal: nota });
    expect(c.tolerancia.quantidadePercentual).toBe(6);
    expect(c.situacao).toBe("conforme");
  });

  it("com ACT: grava o carimbo RFC 3161 do resumo da conferência", async () => {
    let corpoRecebido: Uint8Array | null = null;
    const enviar: typeof fetch = async (_url, init) => {
      corpoRecebido = init?.body as Uint8Array;
      // Ecoa o resumo e o nonce do pedido (posições fixas do TimeStampReq sem política).
      const pedido = Buffer.from(corpoRecebido);
      const resumo = pedido.subarray(pedido.indexOf(Buffer.from([0x04, 0x20])) + 2).subarray(0, 32);
      const nonceTlv = pedido.subarray(pedido.indexOf(Buffer.from([0x04, 0x20])) + 34);
      const nonce = nonceTlv.subarray(2, 2 + (nonceTlv[1] ?? 0));
      const tst = derSequencia(
        derInteiro(1),
        derOid("1.2.3.4.1"),
        derSequencia(derSequencia(derOid("2.16.840.1.101.3.4.2.1"), Buffer.from([5, 0])), derOctetos(resumo)),
        derInteiro(7),
        derTempoGeneralizado(new Date("2026-11-28T10:00:00Z")),
        derInteiro(nonce),
      );
      const token = derSequencia(
        derOid("1.2.840.113549.1.7.2"),
        derTlv(
          0xa0,
          derSequencia(
            derInteiro(3),
            derTlv(0x31, Buffer.alloc(0)),
            derSequencia(derOid("1.2.840.113549.1.9.16.1.4"), derTlv(0xa0, derOctetos(tst))),
            derTlv(0x31, Buffer.alloc(0)),
          ),
        ),
      );
      return new Response(new Uint8Array(derSequencia(derSequencia(derInteiro(0)), token)), {
        headers: { "content-type": "application/timestamp-reply" },
      });
    };
    const s = new ServicoConferenciaTresVias(repo, { act: () => ({ url: "https://act.exemplo.test/tsr" }), enviar });
    const c = await s.conferir(TENANT, EMPRESA, "u2", { pedidoCompraId: pedidoId, recebimentoId, notaFiscal: nota });
    expect(corpoRecebido).not.toBeNull();
    expect(c.carimbo).toMatchObject({
      situacao: "aplicado",
      act: "act.exemplo.test",
      hashSha256: c.hashSha256,
      dataHoraUtc: "2026-11-28T10:00:00.000Z",
      icpBrasil: false,
    });
  });

  it("isola empresas e exige recebimento ligado ao pedido", async () => {
    const s = new ServicoConferenciaTresVias(repo);
    await expect(
      s.conferir(TENANT, OUTRA, "u2", { pedidoCompraId: pedidoId, recebimentoId, notaFiscal: nota }),
    ).rejects.toThrow(/Pedido de compra não encontrado/);
    const outroPedido = randomUUID();
    await repo.transacao(TENANT, (tx) =>
      tx.salvar("compras_pedido", outroPedido, EMPRESA, {
        id: outroPedido,
        numero: "PC-2",
        empresaId: EMPRESA,
        itens: [],
      }),
    );
    await expect(
      s.conferir(TENANT, EMPRESA, "u2", { pedidoCompraId: outroPedido, recebimentoId, notaFiscal: nota }),
    ).rejects.toThrow(/não está ligado/);
  });
});
