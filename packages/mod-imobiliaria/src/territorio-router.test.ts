import { BarramentoMemoria, type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteCasaNova } from "./demo.ts";
import { criarModuloImobiliaria } from "./index.ts";
import { RepositorioMemoria } from "./repositorio.ts";

const agora = new Date("2026-11-25T12:00:00Z");

function montar() {
  const imoveis = imoveisDemonstracao(agora);
  const repo = new RepositorioMemoria({ sites: [siteCasaNova()], imoveis });
  const imob = criarModuloImobiliaria({ repositorio: repo, agora: () => agora });
  const eventos = new BarramentoMemoria();
  imob.modulo.iniciar?.({ db: null, eventos, servicos: new RegistroServicos() });
  const ctx = (tenantId: string | null, permissoes: string[]): ContextoPlataforma => ({
    tenantId,
    usuarioId: null,
    permissoes: new Set(permissoes),
    db: null,
    eventos,
    servicos: new RegistroServicos(),
  });
  const chamador = criarChamador(imob.router);
  return {
    repo,
    imob,
    imoveis,
    ctx,
    leitor: chamador(ctx(DEMO_TENANT, ["imobiliaria.ler"])),
    semPermissao: chamador(ctx(DEMO_TENANT, [])),
    outroCliente: chamador(ctx("00000000-0000-4000-8000-000000000099", ["*"])),
  };
}

describe("rotas do perfil territorial (Censo 2022)", () => {
  it("consulta por bairro e cidade exige imobiliaria.ler", async () => {
    const { leitor, semPermissao } = montar();
    const r = await leitor.admin.territorio.consultar({ bairro: "Jd. Tanaka", cidade: "Tangará da Serra", uf: "MT" });
    expect(r.perfil?.nivel).toBe("bairro");
    expect(r.perfil?.codigo).toBe("5107958024");
    expect(r.cobertura.municipios).toBe(141);
    await expect(semPermissao.admin.territorio.consultar({ cidade: "Tangará da Serra" })).rejects.toThrow();
  });

  it("sem bairro, cidade ou coordenada a entrada é recusada", async () => {
    const { leitor } = montar();
    await expect(leitor.admin.territorio.consultar({ uf: "MT" })).rejects.toThrow(
      "Informe bairro, cidade ou coordenada",
    );
  });

  it("fora da cobertura devolve perfil nulo, sem inventar", async () => {
    const { leitor } = montar();
    const r = await leitor.admin.territorio.consultar({ bairro: "Centro", cidade: "São Paulo", uf: "SP" });
    expect(r.perfil).toBeNull();
  });

  it("ranking de bairros do município", async () => {
    const { leitor } = montar();
    const r = await leitor.admin.territorio.bairros({ cidade: "Tangará da Serra" });
    expect(r).toHaveLength(28);
    expect(r[0]!.renda.mediana).toBeGreaterThanOrEqual(r.at(-1)!.renda.mediana ?? 0);
  });

  it("imóvel usa a própria coordenada (setor) e, sem ela, o bairro; outro tenant não vê", async () => {
    const { leitor, outroCliente, repo, imoveis } = montar();
    const original = imoveis.find((i) => i.bairro === "Jardim Tanaka")!;
    const tanaka = { ...original, latitude: undefined, longitude: undefined };
    await repo.salvarImovel(tanaka);
    const porBairro = await leitor.admin.territorio.porImovel({ site: "casanova", imovelId: tanaka.id });
    expect(porBairro.perfil?.nivel).toBe("bairro");
    expect(porBairro.perfil?.codigo).toBe("5107958024");

    await repo.salvarImovel({ ...tanaka, latitude: -14.610548, longitude: -57.489294 });
    const porSetor = await leitor.admin.territorio.porImovel({ site: "casanova", imovelId: tanaka.id });
    expect(porSetor.perfil?.nivel).toBe("setor");
    expect(porSetor.perfil?.codigo).toBe("510795805000185");

    await expect(outroCliente.admin.territorio.porImovel({ site: "casanova", imovelId: tanaka.id })).rejects.toThrow();
  });

  it("ferramenta do agente é só leitura e carrega o aviso de que não é dado da pessoa", async () => {
    const { imob, ctx } = montar();
    const f = imob.modulo.ferramentas!.find((x) => x.nome === "imobiliaria_perfil_bairro")!;
    expect(f.efeitoColateral).toBe(false);
    expect(f.permissao).toBe("imobiliaria.ler");
    const contexto = { ...ctx(DEMO_TENANT, ["imobiliaria.ler"]), tenantId: DEMO_TENANT };
    const r = (await f.executar(contexto, {
      bairro: "Jardim Cidade Alta",
      cidade: "Tangará da Serra",
    })) as { encontrado: boolean; rendaMediana: number; aviso: string };
    expect(r.encontrado).toBe(true);
    expect(r.rendaMediana).toBe(3000);
    expect(r.aviso).toContain("Não é a renda");
  });
});
