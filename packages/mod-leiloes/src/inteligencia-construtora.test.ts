import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { criarModuloLeiloes } from "./index.ts";
import { RepositorioMemoriaLeiloes } from "./repositorio.ts";

describe("ponte pública para inteligência da construtora", () => {
  it("expõe serviço declarado, não coleta na leitura e valida site/tenant", async () => {
    const baixar = vi.fn(async () => new Uint8Array());
    const coletar = vi.fn(async () => ({
      empreendimentos: [],
      financiamentos: [],
      referencias: [{ fonte: "Fonte pública de teste", arquivo: "amostra.csv", referencia: "2026-10" }],
    }));
    const modulo = criarModuloLeiloes({
      repositorio: new RepositorioMemoriaLeiloes(),
      mercado: {} as never,
      resolverEmpresaMercado: async (tenant, site) =>
        tenant === "00000000-0000-4000-8000-000000000001" && ["casanova", "outra"].includes(site)
          ? {
              id: site === "casanova" ? "00000000-0000-4000-8000-000000000003" : "00000000-0000-4000-8000-000000000004",
            }
          : null,
      baixar,
      construtoras: {
        repositorio: new RegistrosMemoria(),
        coletar,
      },
    });
    const servicos = new RegistroServicos();
    await modulo.modulo.iniciar?.({ db: null, eventos: new BarramentoMemoria(), servicos });
    const ponte = servicos.obter<typeof modulo.inteligenciaConstrutora>("leiloes.inteligenciaConstrutora");
    expect(await ponte.consultar("00000000-0000-4000-8000-000000000001", "casanova")).toEqual({
      regional: null,
      custo: null,
    });
    expect(baixar).not.toHaveBeenCalled();
    expect(coletar).not.toHaveBeenCalled();
    await modulo.http.coletarConstrutoras(
      "00000000-0000-4000-8000-000000000001",
      "00000000-0000-4000-8000-000000000003",
    );
    const salvo = await ponte.consultar("00000000-0000-4000-8000-000000000001", "casanova");
    expect(salvo.regional?.referencias[0]?.arquivo).toBe("amostra.csv");
    expect((await ponte.consultar("00000000-0000-4000-8000-000000000001", "outra")).regional).toBeNull();
    expect(coletar).toHaveBeenCalledTimes(1);
    expect(baixar).not.toHaveBeenCalled();
    await expect(ponte.consultar("00000000-0000-4000-8000-000000000002", "casanova")).rejects.toThrow(
      "Radar indisponível",
    );
  });
});
