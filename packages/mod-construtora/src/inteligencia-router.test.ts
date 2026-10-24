import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloConstrutora, SinapiMemoria } from "./index.ts";

const A = "00000000-0000-4000-8000-000000000001",
  B = "00000000-0000-4000-8000-000000000002";
const ctx = (tenantId = A, permissoes = ["construtora.ler"]): ContextoPlataforma => ({
  tenantId,
  usuarioId: "equipe",
  permissoes: new Set(permissoes),
  db: null,
  eventos: new BarramentoMemoria(),
  servicos: new RegistroServicos(),
});
const montar = (mercado = vi.fn(async () => null)) => ({
  mercado,
  modulo: criarModuloConstrutora({
    repositorio: new RegistrosMemoria(),
    sinapi: new SinapiMemoria(),
    resolverEmpresa: async (tenant) => ({ id: tenant, nome: "Construtora" }),
    mercado,
  }),
});

describe("acesso à inteligência da construtora", () => {
  it("nega leitura sem permissão antes de consultar qualquer fonte", async () => {
    const { modulo, mercado } = montar();
    await expect(modulo.router.createCaller(ctx(A, [])).inteligencia({ site: "casanova" })).rejects.toThrow(
      "construtora.ler",
    );
    expect(mercado).not.toHaveBeenCalled();
  });
  it("resolve empresa no servidor, isola portfólio e propaga tenant ao serviço declarado", async () => {
    const { modulo, mercado } = montar();
    const admin = modulo.router.createCaller(ctx(A, ["*"]));
    await admin.obras.salvar({
      codigo: "OB-A",
      nome: "Obra privada",
      tipo: "casa_venda",
      endereco: { logradouro: "Rua Exemplo", numero: "1", bairro: "Centro", cidade: "Tangará da Serra", uf: "MT" },
      inicioPrevisto: "2026-01-01",
      fimPrevisto: "2027-01-01",
      responsavelTecnico: { nome: "Responsável fictício", registro: "REG-TESTE" },
    });
    const a = await admin.inteligencia({ site: "casanova" });
    const b = await modulo.router.createCaller(ctx(B)).inteligencia({ site: "casanova" });
    expect(a.obras.map((o) => o.codigo)).toEqual(["OB-A"]);
    expect(b.obras).toEqual([]);
    expect(mercado.mock.calls.map((c) => (c as unknown as [ContextoPlataforma])[0].tenantId)).toEqual([A, B]);
    await expect(admin.inteligencia({ site: "casanova", empresaId: B } as never)).rejects.toThrow();
  });
  it("ferramenta é somente leitura e verifica permissão por conta própria", async () => {
    const { modulo } = montar();
    const f = modulo.modulo.ferramentas!.find((f) => f.nome === "construtora_inteligencia_territorial")!;
    expect(f.efeitoColateral).toBe(false);
    await expect(
      f.executar(ctx(A, []) as ContextoPlataforma & { tenantId: string }, { site: "casanova" }),
    ).rejects.toThrow("construtora.ler");
  });
});
