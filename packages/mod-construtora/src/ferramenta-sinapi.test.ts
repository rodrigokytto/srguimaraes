import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloConstrutora, SinapiMemoria } from "./index.ts";
import { FERRAMENTAS_MCP_DISPONIVEIS, SERVIDORES_MCP_CONECTADOS } from "./integracoes-compras-mcp-llm.ts";

const T = "00000000-0000-4000-8000-000000000001";
const T2 = "00000000-0000-4000-8000-000000000002";

function montar() {
  const sinapi = new SinapiMemoria();
  const m = criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi,
    resolverEmpresa: async () => ({ id: "00000000-0000-4000-8000-0000000000e1", nome: "Construtora" }),
  });
  const ctx = (permissoes: string[], tenantId = T): ContextoPlataforma & { tenantId: string } => ({
    tenantId,
    usuarioId: "u1",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  const ferramenta = m.modulo.ferramentas?.find((f) => f.nome === "construtora_consultar_composicao_sinapi");
  if (!ferramenta) throw new Error("ferramenta não declarada");
  return { sinapi, ctx, ferramenta };
}

const item = (mes: string, codigo: string, descricao: string, precoCentavos: number) => ({
  uf: "MT",
  mes,
  desoneracao: "desonerado" as const,
  codigo,
  tipo: "composicao" as const,
  descricao,
  unidade: "m2",
  precoCentavos,
});

describe("ferramenta de agente construtora_consultar_composicao_sinapi", () => {
  it("está declarada só para leitura, sem efeito colateral", () => {
    const { ferramenta } = montar();
    expect(ferramenta.permissao).toBe("construtora.ler");
    expect(ferramenta.efeitoColateral).toBe(false);
  });

  it("exige a permissão construtora.ler", async () => {
    const { ferramenta, ctx } = montar();
    await expect(ferramenta.executar(ctx([]), { termo: "chapisco" })).rejects.toThrow();
  });

  it("sem base SINAPI gravada, responde que não há carga (nenhum preço inventado)", async () => {
    const { ferramenta, ctx } = montar();
    const r = (await ferramenta.executar(ctx(["construtora.ler"]), { termo: "chapisco" })) as {
      encontrado: boolean;
      motivo: string;
      itens: unknown[];
    };
    expect(r.encontrado).toBe(false);
    expect(r.itens).toEqual([]);
    expect(r.motivo).toMatch(/não carregada/);
  });

  it("lê a base gravada do tenant: mês mais recente por padrão, busca por termo e por código", async () => {
    const { ferramenta, ctx, sinapi } = montar();
    await sinapi.importar(T, [
      item("2026-09", "87878", "Chapisco antigo", 400),
      item("2026-10", "87878", "Chapisco aplicado em alvenaria", 512),
      item("2026-10", "87529", "Massa única para recebimento de pintura", 3120),
    ]);
    const porTermo = (await ferramenta.executar(ctx(["construtora.ler"]), { termo: "chapisco" })) as {
      encontrado: boolean;
      referencia: { mes: string };
      itens: { codigo: string; precoCentavos: number }[];
      fonte: string;
    };
    expect(porTermo.encontrado).toBe(true);
    expect(porTermo.referencia.mes).toBe("2026-10");
    expect(porTermo.itens).toEqual([expect.objectContaining({ codigo: "87878", precoCentavos: 512 })]);
    expect(porTermo.fonte).toMatch(/SINAPI/);

    const porCodigo = (await ferramenta.executar(ctx(["construtora.ler"]), { codigo: "87878", mes: "2026-09" })) as {
      itens: { precoCentavos: number }[];
    };
    expect(porCodigo.itens[0]?.precoCentavos).toBe(400);

    const mesSemCarga = (await ferramenta.executar(ctx(["construtora.ler"]), { codigo: "87878", mes: "2025-01" })) as {
      encontrado: boolean;
      mesesDisponiveis: string[];
    };
    expect(mesSemCarga).toMatchObject({ encontrado: false, mesesDisponiveis: ["2026-10", "2026-09"] });

    // Outro tenant não vê a base.
    const outro = (await ferramenta.executar(ctx(["construtora.ler"], T2), { termo: "chapisco" })) as {
      encontrado: boolean;
    };
    expect(outro.encontrado).toBe(false);
  });

  it("o catálogo MCP fixo de SINAPI saiu", () => {
    expect(SERVIDORES_MCP_CONECTADOS.some((s) => /sinapi/i.test(s.id))).toBe(false);
    expect(FERRAMENTAS_MCP_DISPONIVEIS.some((f) => /sinapi/i.test(f.nome))).toBe(false);
  });
});
