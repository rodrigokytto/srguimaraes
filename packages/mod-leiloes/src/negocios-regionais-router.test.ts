import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it, vi } from "vitest";
import { criarModuloLeiloes } from "./index.ts";
import { RadarMercado } from "./mercado.ts";
import { RepositorioMemoriaLeiloes } from "./repositorio.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011",
  T2 = "00000000-0000-4000-8000-000000000002",
  E2 = "00000000-0000-4000-8000-000000000012";
it("consulta regional exige tenant, permissão e empresa resolvida e não coleta", async () => {
  const coletar = vi.fn().mockResolvedValue([]),
    agora = () => new Date("2026-10-27T15:00:00Z");
  const mercado = new RadarMercado({
    repositorio: new RegistrosMemoria(),
    fontes: [{ id: "parceiro", nome: "Fonte fictícia", coletar }],
    agora,
  });
  await mercado.importar(
    T,
    E,
    "parceiro",
    [
      {
        id: "ficticio",
        fonte: "parceiro",
        referencia: "1",
        titulo: "Oferta fictícia",
        url: "https://example.com/imovel/1",
        cidade: "Tangará da Serra",
        uf: "MT",
        bairro: "Centro",
        tipo: "casa",
        operacao: "venda",
        preco: 100000,
        area: 100,
        baseArea: "construida",
        observadoEm: agora().toISOString(),
      },
    ],
    "ator-ficticio",
  );
  const m = criarModuloLeiloes({
    repositorio: new RepositorioMemoriaLeiloes(),
    mercado,
    agora,
    resolverEmpresaMercado: async (t, site) => (site === "guimaraes" ? { id: t === T ? E : E2 } : null),
  });
  const caller = (tenantId: string | null, permissoes: string[]) =>
    m.router.createCaller({
      tenantId,
      permissoes: new Set(permissoes),
      usuarioId: "ator-ficticio",
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  await expect(caller(null, []).mercado.regional({ site: "guimaraes" })).rejects.toMatchObject({
    code: "UNAUTHORIZED",
  });
  await expect(caller(T, ["crm.comercial.ler"]).mercado.regional({ site: "guimaraes" })).rejects.toMatchObject({
    code: "FORBIDDEN",
  });
  await expect(caller(T, ["integracoes.ler"]).mercado.regional({ site: "outro" })).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
  expect(
    (await caller(T, ["integracoes.ler"]).mercado.regional({ site: "guimaraes" })).indicadores.anunciosExternosRecentes,
  ).toBe(1);
  expect(
    (await caller(T2, ["integracoes.ler"]).mercado.regional({ site: "guimaraes" })).indicadores
      .anunciosExternosRecentes,
  ).toBe(0);
  expect(coletar).not.toHaveBeenCalled();
});
