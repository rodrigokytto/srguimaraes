import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { RepositorioArquivo } from "./repositorio-arquivo.ts";

describe("repositório gravado em arquivo", () => {
  it("grava em lote e volta igual, com datas", async () => {
    let guardado: string | null = null;
    let gravacoes = 0;
    const armazem = {
      ler: async () => guardado,
      // biome-ignore lint/suspicious/noAssignInExpressions: stub de armazenamento em memória do teste
      gravar: async (c: string) => void ((guardado = c), gravacoes++),
    };
    const agora = new Date("2026-10-21T12:00:00Z");
    const a = new RepositorioArquivo(armazem, { sites: [siteGuimaraes()], imoveis: imoveisDemonstracao(agora) });
    await a.gravarSePreciso();
    expect(gravacoes).toBe(0); // nada mudou
    const imovel = [...a.imoveis.values()][0]!;
    await a.salvarImovel({ ...imovel, descricao: "Editado no painel" });
    await a.registrarBusca({
      id: "b1",
      tenantId: DEMO_TENANT,
      empresaId: imovel.empresaId,
      texto: "casa",
      filtros: {},
      total: 1,
      criadoEm: agora,
    });
    await a.gravarSePreciso();
    expect(gravacoes).toBe(1);

    const b = new RepositorioArquivo(armazem, { sites: [siteGuimaraes()], imoveis: imoveisDemonstracao(agora) });
    expect(await b.carregar()).toBe(true);
    expect(b.imoveis.get(imovel.id)!.descricao).toBe("Editado no painel");
    expect(b.buscas[0]!.criadoEm).toBeInstanceOf(Date);
    expect(b.imoveis.get(imovel.id)!.criadoEm).toBeInstanceOf(Date);
  });

  it("sem estado salvo começa do acervo", async () => {
    const b = new RepositorioArquivo({ ler: async () => null, gravar: async () => {} });
    expect(await b.carregar()).toBe(false);
  });
});
