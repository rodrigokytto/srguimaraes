import { readFileSync } from "node:fs";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloOportunidades, RepositorioOportunidadesMemoria } from "./index.ts";

const T = "00000000-0000-4000-8000-0000000000c1";
const OUTRO_T = "00000000-0000-4000-8000-0000000000c2";
const E = "00000000-0000-4000-8000-0000000000d1";
const conteudoBase64 = readFileSync(new URL("./fixtures/Lista_imoveis_MT.csv", import.meta.url)).toString("base64");

function montar() {
  const m = criarModuloOportunidades({
    repositorio: new RepositorioOportunidadesMemoria(),
    resolverEmpresa: async (tenant, site) =>
      tenant === T && site === "casanova" ? { id: E, nome: "Casa Nova" } : null,
  });
  const chamar = (permissoes: string[], tenantId: string = T, usuarioId: string | null = "u1") =>
    m.router.createCaller({
      tenantId,
      usuarioId,
      permissoes: new Set(permissoes),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  return { m, chamar };
}
const site = "casanova";

describe("API do radar", () => {
  it("exige as permissões ler, importar e analisar", async () => {
    const { chamar } = montar();
    await expect(chamar([]).listar({ site })).rejects.toThrow(/oportunidades.ler/);
    await expect(
      chamar(["oportunidades.ler"]).importar({ site, arquivo: "Lista_imoveis_MT.csv", conteudoBase64 }),
    ).rejects.toThrow(/oportunidades.importar/);
    const { lote, novosIds } = await chamar(["oportunidades.ler", "oportunidades.importar"]).importar({
      site,
      arquivo: "Lista_imoveis_MT.csv",
      conteudoBase64,
    });
    expect(lote.novos).toBe(4);
    await expect(
      chamar(["oportunidades.ler"]).alterarStatus({ site, id: novosIds[0]!, status: "em_analise" }),
    ).rejects.toThrow(/oportunidades.analisar/);
    const r = await chamar(["oportunidades.ler", "oportunidades.analisar"]).alterarStatus({
      site,
      id: novosIds[0]!,
      status: "em_analise",
    });
    expect(r.analise.status).toBe("em_analise");
    const resumo = await chamar(["oportunidades.ler"]).resumo({ site });
    expect(resumo).toMatchObject({ modo: "memoria", podeImportar: false, podeAnalisar: false });
    expect(resumo.ultimoLote?.id).toBe(lote.id);
  });

  it("regra de negócio vira erro 400 legível", async () => {
    const { chamar } = montar();
    const { novosIds } = await chamar(["*"]).importar({ site, arquivo: "Lista_imoveis_MT.csv", conteudoBase64 });
    await expect(chamar(["*"]).alterarStatus({ site, id: novosIds[0]!, status: "descartada" })).rejects.toMatchObject({
      code: "BAD_REQUEST",
      message: "Informe o motivo do descarte.",
    });
  });

  it("outro tenant não chega à empresa nem aos dados", async () => {
    const { chamar } = montar();
    await chamar(["*"]).importar({ site, arquivo: "Lista_imoveis_MT.csv", conteudoBase64 });
    await expect(chamar(["*"], OUTRO_T).listar({ site })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("recusa arquivo grande demais com mensagem clara", async () => {
    const { chamar } = montar();
    await expect(
      chamar(["*"]).importar({ site, arquivo: "Lista_imoveis_geral.csv", conteudoBase64: "A".repeat(1_000_001) }),
    ).rejects.toThrow(/uma UF por vez/);
  });
});

describe("ferramentas dos agentes", () => {
  const ctxAgente = (permissoes: string[]) => ({
    tenantId: T,
    usuarioId: "u1",
    permissoes: new Set(permissoes),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });

  it("são só leitura, exigem permissão e não inventam campos", async () => {
    const { m, chamar } = montar();
    const { novosIds } = await chamar(["*"]).importar({ site, arquivo: "Lista_imoveis_MT.csv", conteudoBase64 });
    const [listar, resumir] = m.ferramentas;
    expect(m.ferramentas.every((f) => !f.efeitoColateral && f.permissao === "oportunidades.ler")).toBe(true);
    await expect(listar!.executar(ctxAgente([]), { site })).rejects.toThrow(/Permissão/);

    const novas = (await listar!.executar(ctxAgente(["oportunidades.ler"]), {
      site,
      cidades: ["Várzea Grande"],
    })) as { total: number; itens: { chave: string; texto: string }[] };
    expect(novas.itens.map((i) => i.chave)).toEqual(["1000000000002"]);

    const semAvaliacao = (await chamar(["*"]).listar({ site })).itens.find((o) => o.chave === "1000000000005")!;
    const r = (await resumir!.executar(ctxAgente(["oportunidades.ler"]), { site, id: semAvaliacao.id })) as {
      valorAvaliacao: number | null;
      descontoPct: number | null;
      texto: string;
      aviso: string;
    };
    expect(r.valorAvaliacao).toBeNull();
    expect(r.descontoPct).toBeNull();
    expect(r.texto).toContain("Avaliação da fonte: não informado pela fonte");
    expect(r.aviso).toMatch(/não é promessa de retorno/);
    expect(novosIds).toContain(semAvaliacao.id);
  });

  it("lista pelas regras de um critério salvo do próprio usuário", async () => {
    const { m, chamar } = montar();
    await chamar(["*"]).importar({ site, arquivo: "Lista_imoveis_MT.csv", conteudoBase64 });
    const c = await chamar(["oportunidades.ler"]).criterios.salvar({ site, nome: "Terrenos", tipos: ["Terreno"] });
    const r = (await m.ferramentas[0]!.executar(ctxAgente(["oportunidades.ler"]), { site, criterioId: c.id })) as {
      itens: { chave: string }[];
    };
    expect(r.itens.map((i) => i.chave)).toEqual(["1000000000003"]);
  });
});
