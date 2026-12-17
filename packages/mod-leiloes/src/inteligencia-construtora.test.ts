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
        tenant === "00000000-0000-4000-8000-000000000001" && ["guimaraes", "outra"].includes(site)
          ? {
              id:
                site === "guimaraes" ? "00000000-0000-4000-8000-000000000003" : "00000000-0000-4000-8000-000000000004",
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
    expect(await ponte.consultar("00000000-0000-4000-8000-000000000001", "guimaraes")).toEqual({
      sinais: null,
      regional: null,
      custo: null,
    });
    expect(baixar).not.toHaveBeenCalled();
    expect(coletar).not.toHaveBeenCalled();
    await modulo.http.coletarConstrutoras(
      "00000000-0000-4000-8000-000000000001",
      "00000000-0000-4000-8000-000000000003",
    );
    const salvo = await ponte.consultar("00000000-0000-4000-8000-000000000001", "guimaraes");
    expect(salvo.regional?.referencias[0]?.arquivo).toBe("amostra.csv");
    expect((await ponte.consultar("00000000-0000-4000-8000-000000000001", "outra")).regional).toBeNull();
    expect(coletar).toHaveBeenCalledTimes(1);
    expect(baixar).not.toHaveBeenCalled();
    await expect(ponte.consultar("00000000-0000-4000-8000-000000000002", "guimaraes")).rejects.toThrow(
      "Radar indisponível",
    );
  });
});

it("cadastro inicial exige permissões e empresa válida", async () => {
  const m = criarModuloLeiloes({
    repositorio: new RepositorioMemoriaLeiloes(),
    mercado: {} as never,
    resolverEmpresaMercado: async (_tenant, site) =>
      site === "guimaraes" ? { id: "00000000-0000-4000-8000-000000000003" } : null,
    construtoras: {
      repositorio: new RegistrosMemoria(),
      coletar: async () => ({ empreendimentos: [], financiamentos: [], referencias: [] }),
    },
  });
  const contexto = (permissoes: string[]) => ({
    tenantId: "00000000-0000-4000-8000-000000000001",
    usuarioId: "equipe",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  const sem = m.router.createCaller(contexto([]));
  await expect(sem.mercado.cadastroInicial.listar({ site: "guimaraes" })).rejects.toThrow();
  const leitura = m.router.createCaller(contexto(["pessoas.ler"]));
  expect((await leitura.mercado.cadastroInicial.listar({ site: "guimaraes" })).registros).toEqual([]);
  await expect(leitura.mercado.cadastroInicial.listar({ site: "site-desconhecido" })).rejects.toThrow(
    "Radar indisponível",
  );
  await expect(
    leitura.mercado.cadastroInicial.importar({
      site: "guimaraes",
      registros: [
        {
          idExterno: "documento-ficticio",
          nome: "Empresa fictícia",
          cidade: "Tangará da Serra",
          papelPesquisado: "locador",
          tipoEvidencia: "ato_preparatorio",
          evidencia: "Ato preparatório fictício sem contrato assinado.",
          fonteUrl: "https://example.com/ato-ficticio",
          dataEvidencia: "2026-01-09",
        },
      ],
    }),
  ).rejects.toThrow();
});

it("coleta estratégica exige permissão, confirmação e empresa do tenant", async () => {
  const m = criarModuloLeiloes({
    repositorio: new RepositorioMemoriaLeiloes(),
    mercado: {} as never,
    resolverEmpresaMercado: async () => null,
    construtoras: {
      repositorio: new RegistrosMemoria(),
      coletar: async () => ({ empreendimentos: [], financiamentos: [], referencias: [] }),
    },
  });
  const contexto = (permissoes: string[]) => ({
    tenantId: "00000000-0000-4000-8000-000000000001",
    usuarioId: "equipe",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  await expect(
    m.router
      .createCaller(contexto(["integracoes.ler"]))
      .mercado.sinaisConstrutora.atualizar({ site: "guimaraes", confirmado: true, fonte: "pncp" }),
  ).rejects.toThrow();
  await expect(
    m.router
      .createCaller(contexto(["integracoes.verificar"]))
      .mercado.sinaisConstrutora.atualizar({ site: "guimaraes", confirmado: true, fonte: "pncp" }),
  ).rejects.toThrow("Radar indisponível");
});
