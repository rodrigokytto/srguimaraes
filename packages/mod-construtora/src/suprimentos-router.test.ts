import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloConstrutora, SinapiMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const ctx = (permissoes: string[], tenantId: string | null = T): ContextoPlataforma => ({
  tenantId,
  usuarioId: "equipe",
  permissoes: new Set(permissoes),
  db: null,
  eventos: new BarramentoMemoria(),
  servicos: new RegistroServicos(),
});
describe("comparador privado de cotações", () => {
  it("exige permissão de orçamento e tenant antes de processar preços privados", async () => {
    const resolverEmpresa = vi.fn(async () => ({ id: T, nome: "Construtora" }));
    const modulo = criarModuloConstrutora({
      repositorio: new RegistrosMemoria(),
      sinapi: new SinapiMemoria(),
      resolverEmpresa,
    });
    await expect(modulo.router.createCaller(ctx(["construtora.ler"])).compras.comparar({} as never)).rejects.toThrow(
      "construtora.orcar",
    );
    await expect(
      modulo.router.createCaller(ctx(["construtora.orcar"], null)).compras.comparar({} as never),
    ).rejects.toThrow("Tenant");
    expect(resolverEmpresa).not.toHaveBeenCalled();
  });
});
