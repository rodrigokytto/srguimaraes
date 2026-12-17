import { describe, expect, it } from "vitest";
import type { SugestaoAgente } from "./agentes.ts";
import { assinaturaImovel } from "./decisao-atomica.ts";
import { DEMO_EMPRESA_GUIMARAES, DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { RepositorioMemoria } from "./repositorio.ts";

const agora = new Date("2026-10-22T14:00:00Z");
describe("decisão atômica", () => {
  it("assinatura ignora visualizações e distingue conteúdo alterado", () => {
    const i = imoveisDemonstracao(agora)[0]!;
    expect(assinaturaImovel({ ...i, visualizacoes: 200 })).toBe(assinaturaImovel(i));
    expect(assinaturaImovel({ ...i, titulo: "Título editado" })).not.toBe(assinaturaImovel(i));
  });
  it("uma aprovação concorrente vence; conflito não grava metade da decisão", async () => {
    const repo = new RepositorioMemoria({ sites: [siteGuimaraes()], imoveis: imoveisDemonstracao(agora) });
    const i = [...repo.imoveis.values()].find((x) => x.status === "publicado")!;
    const s: SugestaoAgente = {
      id: crypto.randomUUID(),
      tenantId: DEMO_TENANT,
      empresaId: DEMO_EMPRESA_GUIMARAES,
      agente: "redator",
      tipo: "descricao",
      chave: "teste",
      imovelId: i.id,
      imovelCodigo: i.codigo,
      leadId: null,
      titulo: "Revisar",
      detalhe: "Teste",
      proposta: {},
      origem: "regra",
      status: "pendente",
      criadoEm: agora,
      decididoEm: null,
      decididoPor: null,
    };
    await repo.salvarSugestao(s);
    const nova = { ...s, status: "aprovada" as const, decididoEm: agora, decididoPor: "teste" };
    const mudanca = {
      id: i.id,
      assinatura: assinaturaImovel(i),
      descricao: "Descrição revisada com dados do cadastro. ".repeat(5),
    };
    const resultados = await Promise.all([
      repo.confirmarDecisao(nova, "pendente", mudanca),
      repo.confirmarDecisao(nova, "pendente", mudanca),
    ]);
    expect(resultados.filter(Boolean)).toHaveLength(1);
    const [salva] = resultados.filter(Boolean);
    expect(salva?.proposta.anterior).toBe(i.descricao);
    expect((await repo.obterImovel(DEMO_TENANT, i.id))?.descricao).toBe(mudanca.descricao);
  });
  it("assinatura antiga não decide sugestão nem sobrescreve edição", async () => {
    const repo = new RepositorioMemoria({ imoveis: imoveisDemonstracao(agora) });
    const i = [...repo.imoveis.values()].find((x) => x.status === "publicado")!;
    const s: SugestaoAgente = {
      id: crypto.randomUUID(),
      tenantId: DEMO_TENANT,
      empresaId: i.empresaId,
      agente: "redator",
      tipo: "descricao",
      chave: "teste",
      imovelId: i.id,
      imovelCodigo: i.codigo,
      leadId: null,
      titulo: "Revisar",
      detalhe: "Teste",
      proposta: {},
      origem: "regra",
      status: "pendente",
      criadoEm: agora,
      decididoEm: null,
      decididoPor: null,
    };
    await repo.salvarSugestao(s);
    await repo.salvarImovel({ ...i, titulo: "Edição paralela preservada" });
    expect(
      await repo.confirmarDecisao({ ...s, status: "aprovada", decididoEm: agora }, "pendente", {
        id: i.id,
        assinatura: assinaturaImovel(i),
        descricao: "Outro texto suficiente para publicar. ".repeat(5),
      }),
    ).toBeNull();
    expect((await repo.obterSugestao(DEMO_TENANT, s.id))?.status).toBe("pendente");
  });
});
