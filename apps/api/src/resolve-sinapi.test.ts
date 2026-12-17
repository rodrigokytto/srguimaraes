import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarSinapiResolve, ServicoSinapiResolve } from "./resolve-sinapi.ts";

let leiturasInteiras = 0;
const TENANT = "11111111-1111-4111-8111-111111111111";
const OUTRO_TENANT = "22222222-2222-4222-8222-222222222222";

const CSV = [
  "codigo;descricao;unidade;tipo;preco",
  "93112;DISJUNTOR MONOPOLAR TIPO DIN 32A;UN;composicao;83,50",
  "00001370;CABO DE COBRE 2,5MM2;M;insumo;3,12",
  "88489;PINTURA LATEX ACRILICA;M2;composicao;28,00",
].join("\n");

async function montar() {
  const app = Fastify();
  const repo = new RegistrosMemoria();
  // Conta leituras do tipo inteiro de itens: a busca não pode carregar todos os meses da empresa.
  const listarOriginal = repo.transacao.bind(repo);
  leiturasInteiras = 0;
  repo.transacao = ((tenant: string, executar: (tx: never) => Promise<unknown>) =>
    listarOriginal(tenant, (tx) => {
      const listar = tx.listar.bind(tx);
      tx.listar = (async (tipo: string, empresa?: string) => {
        if (tipo === "resolve_sinapi_item") leiturasInteiras++;
        return listar(tipo, empresa);
      }) as typeof tx.listar;
      return executar(tx as never);
    })) as typeof repo.transacao;
  const servico = new ServicoSinapiResolve(repo, () => new Date("2026-11-20T10:00:00Z"));
  registrarSinapiResolve(app, {
    servico,
    site: async (chave) =>
      chave === "guimaraes"
        ? { tenantId: TENANT, empresaId: "emp-a" }
        : chave === "outra"
          ? { tenantId: OUTRO_TENANT, empresaId: "emp-b" }
          : null,
    sessao: async (cab) =>
      cab === "Bearer a"
        ? { tenantId: TENANT, usuarioId: "u-a", permissoes: ["portal.gerenciar"], site: "guimaraes", expiraEm: 0 }
        : cab === "Bearer b"
          ? { tenantId: OUTRO_TENANT, usuarioId: "u-b", permissoes: ["portal.gerenciar"], site: "outra", expiraEm: 0 }
          : cab === "Bearer leitor"
            ? { tenantId: TENANT, usuarioId: "u-l", permissoes: ["imoveis.ver"], site: "guimaraes", expiraEm: 0 }
            : null,
  });
  return { app, servico };
}

const carga = { mes: "2026-10", fonte: "Caixa — relatório SINAPI MT outubro/2026", csv: CSV };

describe("Referência SINAPI da Resolve no banco", () => {
  it("carga exige sessão (401) e permissão (403)", async () => {
    const { app } = await montar();
    expect(
      (await app.inject({ method: "PUT", url: "/api/resolve/equipe/sinapi/carga", payload: carga })).statusCode,
    ).toBe(401);
    expect(
      (
        await app.inject({
          method: "PUT",
          url: "/api/resolve/equipe/sinapi/carga",
          headers: { authorization: "Bearer leitor" },
          payload: carga,
        })
      ).statusCode,
    ).toBe(403);
  });

  it("vitrine vazia e honesta antes da carga (nada de 7.500 fixo)", async () => {
    const { app } = await montar();
    const r = await app.inject({ url: "/api/publico/resolve/sinapi?site=guimaraes" });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ referencia: null, total: 0, itens: [] });
    expect(r.json().aviso).toContain("não carregada");
  });

  it("caminho feliz: a equipe carrega com mês e fonte; vitrine e busca leem os totais do banco", async () => {
    const { app, servico } = await montar();
    const r = await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/sinapi/carga",
      headers: { authorization: "Bearer a" },
      payload: carga,
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().carga).toMatchObject({ mes: "2026-10", total: 3, insumos: 1, composicoes: 2, carregadaPor: "u-a" });

    const v = await app.inject({ url: "/api/publico/resolve/sinapi?site=guimaraes&busca=disjuntor" });
    expect(v.json().referencia).toMatchObject({ mes: "2026-10", fonte: carga.fonte, total: 3 });
    expect(v.json().itens).toEqual([
      expect.objectContaining({ codigo: "93112", precoCentavos: 8350, tipo: "composicao", mes: "2026-10" }),
    ]);
    expect(await servico.item(TENANT, "emp-a", "93112", "2026-10")).toMatchObject({ precoCentavos: 8350 });
  });

  it("busca lê só o mês vigente no banco, acha por código direto e pagina", async () => {
    const { app, servico } = await montar();
    const put = (payload: Record<string, unknown>) =>
      app.inject({
        method: "PUT",
        url: "/api/resolve/equipe/sinapi/carga",
        headers: { authorization: "Bearer a" },
        payload,
      });
    expect((await put(carga)).statusCode).toBe(200);
    const novembro = CSV.replace("83,50", "85,00").replace("PINTURA LATEX ACRILICA", "PINTURA EPOXI");
    expect(
      (await put({ mes: "2026-11", fonte: "Caixa — SINAPI MT novembro/2026", csv: novembro, vigente: true }))
        .statusCode,
    ).toBe(200);
    leiturasInteiras = 0;

    const tudo = await servico.buscar(TENANT, "emp-a", {});
    expect(tudo.total).toBe(3);
    expect(tudo.itens.every((i) => i.mes === "2026-11")).toBe(true);
    expect(tudo.itens.map((i) => i.descricao)).toContain("PINTURA EPOXI");

    const porCodigo = await servico.buscar(TENANT, "emp-a", { busca: "93112" });
    expect(porCodigo.itens).toEqual([expect.objectContaining({ codigo: "93112", precoCentavos: 8500 })]);

    const pagina2 = await servico.buscar(TENANT, "emp-a", { porPagina: 2, pagina: 2 });
    expect(pagina2.total).toBe(3);
    expect(pagina2.itens).toHaveLength(1);
    expect(leiturasInteiras).toBe(0);
  });

  it("isolamento: a carga de uma empresa não aparece para outra", async () => {
    const { app } = await montar();
    await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/sinapi/carga",
      headers: { authorization: "Bearer a" },
      payload: carga,
    });
    const outra = await app.inject({
      url: "/api/resolve/equipe/sinapi/cargas",
      headers: { authorization: "Bearer b" },
    });
    expect(outra.statusCode).toBe(200);
    expect(outra.json()).toMatchObject({ vigente: null, cargas: [] });
    const vitrine = await app.inject({ url: "/api/publico/resolve/sinapi?site=outra" });
    expect(vitrine.json().total).toBe(0);
  });

  it("recusa carga sem fonte e arquivo sem itens válidos", async () => {
    const { app } = await montar();
    const semFonte = await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/sinapi/carga",
      headers: { authorization: "Bearer a" },
      payload: { ...carga, fonte: "" },
    });
    expect(semFonte.statusCode).toBe(400);
    const vazio = await app.inject({
      method: "PUT",
      url: "/api/resolve/equipe/sinapi/carga",
      headers: { authorization: "Bearer a" },
      payload: { ...carga, csv: "coluna;outra\n1;2" },
    });
    expect(vazio.statusCode).toBe(400);
  });
});
