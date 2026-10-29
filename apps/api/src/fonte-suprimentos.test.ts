import { describe, expect, it, vi } from "vitest";
import { coletarCatalogoConstrucao, coletarPrecosConstrucao } from "./fonte-suprimentos.ts";

const resposta = (resultado: unknown[], totalPaginas = 1) =>
  Response.json({ resultado, totalRegistros: resultado.length, totalPaginas });
describe("fontes automáticas de suprimentos", () => {
  it("pagina catálogo civil com limites e lista branca de campos", async () => {
    const buscar = vi.fn<typeof fetch>(async () =>
      resposta([
        {
          codigoItem: 454500,
          codigoGrupo: 56,
          descricaoItem: "CIMENTO PORTLAND CP II-F 32",
          nomePdm: "CIMENTO PORTLAND",
          statusItem: true,
          campoPrivado: "não guardar",
        },
      ]),
    );
    const r = await coletarCatalogoConstrucao(buscar);
    expect(r.registros).toHaveLength(1);
    expect(JSON.stringify(r)).not.toContain("campoPrivado");
    expect(buscar.mock.calls[0]?.[0]).toContain("codigoGrupo=56");
  });
  it("rejeita schema e HTTP inválidos, sem produzir catálogo vazio de sucesso", async () => {
    await expect(coletarCatalogoConstrucao(async () => Response.json({ erro: "limite" }))).rejects.toThrow();
    await expect(coletarCatalogoConstrucao(async () => resposta([{ codigoItem: 1 }]))).rejects.toThrow();
    await expect(coletarCatalogoConstrucao(async () => new Response("bloqueado", { status: 403 }))).rejects.toThrow();
  });
  it("não coleta preços privados de fornecedor e mantém denominação da unidade", async () => {
    const buscar = vi.fn<typeof fetch>(async () =>
      resposta([
        {
          codigoItemCatalogo: 454500,
          idCompra: 1,
          idItemCompra: 2,
          precoUnitario: 35.5,
          marca: "Marca pública",
          quantidade: 10,
          dataCompra: "2026-09-20",
          estado: "MT",
          municipio: "Tangará da Serra",
          siglaUnidadeMedida: "KG",
          nomeUnidadeFornecimento: "SACO",
          capacidadeUnidadeFornecimento: 50,
          nomeFornecedor: "Pessoa proibida",
          niFornecedor: "identificador privado",
        },
      ]),
    );
    const r = await coletarPrecosConstrucao(buscar, new Date("2026-10-24T15:00:00Z"));
    expect(r.registros[0]).toMatchObject({
      natureza: "contrato_publico",
      valorCentavos: 3550,
      unidade: "SACO · 50 KG",
    });
    expect(JSON.stringify(r)).not.toMatch(/nomeFornecedor|niFornecedor|Pessoa proibida/);
    expect(new Set(r.registros.map((x) => x.id)).size).toBe(r.registros.length);
    expect(buscar).toHaveBeenCalledTimes(6);
  });
  it("não transforma preços zerados, data futura ou unidade ausente em referência válida", async () => {
    const buscar = async () =>
      resposta([
        { codigoItemCatalogo: 454500, idCompra: 1, idItemCompra: 2, precoUnitario: 0, dataCompra: "2027-01-01" },
      ]);
    expect((await coletarPrecosConstrucao(buscar, new Date("2026-10-24T15:00:00Z"))).registros).toEqual([]);
  });
});

it("rejeita capacidade zerada ou ausente para não exibir preço por embalagem ambígua", async () => {
  const buscar: typeof fetch = async () =>
    resposta([
      {
        codigoItemCatalogo: 454500,
        idCompra: 1,
        idItemCompra: 2,
        precoUnitario: 35,
        dataCompra: "2026-09-20",
        siglaUnidadeMedida: "KG",
        nomeUnidadeFornecimento: "SACO",
        capacidadeUnidadeFornecimento: 0,
        estado: "MT",
      },
    ]);
  expect((await coletarPrecosConstrucao(buscar, new Date("2026-10-24T15:00:00Z"))).registros).toEqual([]);
});
