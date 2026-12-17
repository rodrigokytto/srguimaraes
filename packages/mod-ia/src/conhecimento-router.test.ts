import { randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloIA } from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001",
  E = "00000000-0000-4000-8000-000000000011";
function preparar(repo: RepositorioRegistros = new RegistrosMemoria()) {
  const m = criarModuloIA({
    repositorio: repo,
    provedores: [],
    rotas: [],
    precos: {},
    lerSegredo: async () => "",
    resolverEmpresa: async (t, s) => (t === T && s === "guimaraes" ? { id: E, nome: "Empresa fictícia" } : null),
  });
  const ctx = (p: string[]) => ({
    tenantId: T,
    usuarioId: "admin-ficticio",
    permissoes: new Set(p),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  });
  return {
    m,
    ctx,
    admin: m.router.createCaller(ctx(["*"])),
    leitor: m.router.createCaller(ctx(["ia.documentos.ler"])),
  };
}
describe("Consulta documental pelos procedimentos", () => {
  it("não expõe parâmetros privados quando o banco falha", async () => {
    const { admin } = preparar({
      modo: "memoria",
      transacao: async () => {
        throw new Error("TEXTO PRIVADO FICTÍCIO no erro SQL");
      },
    });
    await expect(admin.conhecimento.buscar({ site: "guimaraes", consulta: "repasse" })).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      message: "Operação documental indisponível. Tente novamente.",
    });
  });
  it("exige gestão para cadastrar/aprovar e mantém busca como POST com fontes autorizadas", async () => {
    const { admin, leitor, m, ctx } = preparar();
    const entrada = {
      site: "guimaraes",
      dados: {
        chave: randomUUID(),
        titulo: "Procedimento fictício",
        origem: "Manual fictício",
        visibilidade: "equipe" as const,
        paginas: [{ numero: 2, texto: "A conciliação do aluguel deve ocorrer antes do repasse." }],
      },
    };
    await expect(leitor.conhecimento.registrar(entrada)).rejects.toMatchObject({ code: "FORBIDDEN" });
    const v = await admin.conhecimento.registrar(entrada);
    expect(await leitor.conhecimento.buscar({ site: "guimaraes", consulta: "repasse" })).toMatchObject({ fontes: [] });
    await admin.conhecimento.aprovar({ site: "guimaraes", id: v.id });
    const r = await leitor.conhecimento.buscar({ site: "guimaraes", consulta: "repasse" });
    expect(r.fontes).toMatchObject([{ versaoId: v.id, pagina: 2 }]);
    await expect(
      m.router.createCaller(ctx([])).conhecimento.buscar({ site: "guimaraes", consulta: "repasse" }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(leitor.conhecimento.buscar({ site: "outra", consulta: "repasse" })).rejects.toMatchObject({
      code: "NOT_FOUND",
    });
    const ferramenta = m.modulo.ferramentas!.find((f) => f.nome === "ia_buscar_documentos")!;
    await expect(ferramenta.executar(ctx([]), { site: "guimaraes", consulta: "repasse" })).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
    expect(
      await ferramenta.executar(ctx(["ia.documentos.ler"]), { site: "guimaraes", consulta: "repasse" }),
    ).toMatchObject({ fontes: [{ versaoId: v.id }] });
  });
});
