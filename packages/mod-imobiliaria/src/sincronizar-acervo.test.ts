import { describe, expect, it } from "vitest";
import {
  acervoGuimaraes,
  DEMO_EMPRESA_GUIMARAES,
  DEMO_TENANT,
  saiuDoSiteAntigoGuimaraes,
  siteGuimaraes,
} from "./demo.ts";
import { RepositorioMemoria } from "./repositorio.ts";
import { sincronizarAcervo } from "./sincronizar-acervo.ts";
import { STATUS_VISIVEIS } from "./tipos.ts";

const site = { tenantId: DEMO_TENANT, empresaId: DEMO_EMPRESA_GUIMARAES };
const agora = new Date("2026-11-25T12:00:00Z");

describe("sincronização do acervo do site antigo", () => {
  it("cria os que faltam, completa só o vazio e não troca o que a equipe preencheu", async () => {
    const acervo = acervoGuimaraes();
    const repo = new RepositorioMemoria();
    await repo.salvarSite(siteGuimaraes());
    const [a, b, c] = acervo;
    // a: no banco sem área e sem fotos; b: equipe já pôs outra área e outro preço; c: ausente do banco.
    await repo.salvarImovel({ ...a!, areaConstruida: undefined, areaTerreno: undefined, fotos: [] });
    await repo.salvarImovel({
      ...b!,
      areaConstruida: 999,
      precoVenda: b!.precoVenda ? b!.precoVenda + 1000 : undefined,
      precoAluguel: b!.precoAluguel ? b!.precoAluguel + 100 : undefined,
    });

    const previa = await sincronizarAcervo(repo, site, acervo, { aplicar: false, agora });
    expect(previa.criados).toHaveLength(acervo.length - 2);
    expect(previa.criados).toContain(c!.codigo);
    expect((await repo.listarImoveis(site.tenantId, site.empresaId)).length).toBe(2);

    const r = await sincronizarAcervo(repo, site, acervo, { aplicar: true, agora });
    expect(r.criados).toHaveLength(acervo.length - 2);
    const completadoA = r.completados.find((x) => x.codigo === a!.codigo);
    expect(completadoA?.campos).toContain("fotos");
    expect(r.precoDiferente.map((p) => p.codigo)).toContain(b!.codigo);

    const todos = await repo.listarImoveis(site.tenantId, site.empresaId, STATUS_VISIVEIS);
    expect(todos).toHaveLength(acervo.length);
    expect(todos.find((i) => i.codigo === b!.codigo)?.areaConstruida).toBe(999);
    expect(new Set(todos.map((i) => i.slug)).size).toBe(acervo.length);
  });

  it("tira do site só quem saiu do site antigo e não foi mexido; cadastro do painel fica", async () => {
    const [modelo] = acervoGuimaraes();
    const repo = new RepositorioMemoria();
    const publicado = new Date("2026-10-21T12:00:00Z");
    const base = { ...modelo!, publicadoEm: publicado, criadoEm: publicado, atualizadoEm: publicado };
    await repo.salvarImovel({ ...base, id: crypto.randomUUID(), codigo: "CA9001", slug: "ca9001" });
    await repo.salvarImovel({
      ...base,
      id: crypto.randomUUID(),
      codigo: "CA9002",
      slug: "ca9002",
      atualizadoEm: new Date("2026-11-20T12:00:00Z"),
    });
    await repo.salvarImovel({ ...base, id: crypto.randomUUID(), codigo: "CA9003", slug: "ca9003" });
    const r = await sincronizarAcervo(repo, site, [], {
      aplicar: true,
      saiuDoSiteAntigo: ["CA9001", "CA9002"],
      agora,
    });
    expect(r.inativados).toEqual(["CA9001"]);
    const visiveis = (await repo.listarImoveis(site.tenantId, site.empresaId, STATUS_VISIVEIS)).map((i) => i.codigo);
    expect(visiveis.sort()).toEqual(["CA9002", "CA9003"]);
  });

  it("a coleta de 24/11 lista os 10 que saíram do site antigo", () => {
    expect(saiuDoSiteAntigoGuimaraes()).toHaveLength(10);
  });
});
