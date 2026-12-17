import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarCadastrosMestresRotas } from "./cadastros-mestres-rotas.ts";

const TENANT = "00000000-0000-4000-8000-0000000000c1";
const sessao = (permissoes: string[], site = "guimaraes"): Sessao => ({
  tenantId: TENANT,
  usuarioId: "usuario-ficticio",
  permissoes,
  site,
  expiraEm: Date.now() + 60_000,
});

async function montar() {
  const tokens: Record<string, Sessao> = {
    admin: sessao(["acesso.gerenciar"]),
    equipe: sessao(["portal.gerenciar"]),
    outroSite: sessao(["acesso.gerenciar"], "dino"),
  };
  const app = Fastify();
  await registrarCadastrosMestresRotas(app, {
    repositorio: new RegistrosMemoria(),
    sessao: async (a) => tokens[(a ?? "").replace("Bearer ", "")] ?? null,
    agora: () => new Date("2026-11-15T12:00:00Z"),
  });
  const chamar = (method: "GET" | "POST" | "PATCH" | "DELETE", url: string, token?: string, payload?: unknown) =>
    app.inject({ method, url, headers: token ? { authorization: `Bearer ${token}` } : {}, payload: payload as object });
  return { app, chamar };
}

describe("cadastros-base do grupo", () => {
  it("exige login e começa vazio, sem cadastro inventado", async () => {
    const { app, chamar } = await montar();
    for (const url of [
      "/painel/cadastros-mestres/funcionarios",
      "/painel/cadastros-mestres/fornecedores",
      "/painel/cadastros-mestres/pedidos-unificados",
    ])
      expect((await chamar("GET", url)).statusCode, url).toBe(401);
    expect((await chamar("GET", "/painel/cadastros-mestres/fornecedores", "equipe")).json()).toMatchObject({
      total: 0,
    });
    for (const url of [
      "/painel/cadastros-mestres/dre",
      "/painel/cadastros-mestres/roleta/girar",
      "/painel/cadastros-mestres/resumo",
    ])
      expect((await chamar(url.endsWith("girar") ? "POST" : "GET", url, "admin")).statusCode, url).toBe(404);
    await app.close();
  });

  it("funcionários só para administrador, com matrícula sequencial e CPF único", async () => {
    const { app, chamar } = await montar();
    const dados = { nome: "Colaborador fictício", cpf: "000.000.012-44", cargo: "Corretor" };
    expect((await chamar("POST", "/painel/cadastros-mestres/funcionarios", "equipe", dados)).statusCode).toBe(403);
    const r = await chamar("POST", "/painel/cadastros-mestres/funcionarios", "admin", dados);
    expect(r.statusCode).toBe(201);
    expect(r.json().funcionario).toMatchObject({ matricula: "MAT-2026-001", email: "", telefone: "" });
    expect((await chamar("POST", "/painel/cadastros-mestres/funcionarios", "admin", dados)).statusCode).toBe(409);
    expect((await chamar("GET", "/painel/cadastros-mestres/funcionarios", "outroSite")).json().total).toBe(0);
    const id = r.json().funcionario.id;
    expect((await chamar("DELETE", `/painel/cadastros-mestres/funcionarios/${id}`, "outroSite")).statusCode).toBe(404);
    expect((await chamar("DELETE", `/painel/cadastros-mestres/funcionarios/${id}`, "admin")).statusCode).toBe(200);
    await app.close();
  });

  it("fornecedor nasce em homologação sem nota inventada; pedido tem código sequencial", async () => {
    const { app, chamar } = await montar();
    const f = await chamar("POST", "/painel/cadastros-mestres/fornecedores", "equipe", {
      razaoSocial: "Fornecedor Fictício Ltda",
      cnpj: "11.222.333/0001-81",
    });
    expect(f.json().fornecedor).toMatchObject({ status: "homologacao", scoreConfiabilidade: 0 });
    expect(
      (await chamar("POST", "/painel/cadastros-mestres/fornecedores", "equipe", { razaoSocial: "x", cnpj: "1" }))
        .statusCode,
    ).toBe(400);
    const p1 = await chamar("POST", "/painel/cadastros-mestres/pedidos-unificados", "equipe", {
      negocio: "construtora",
      titulo: "Pedido fictício",
    });
    const p2 = await chamar("POST", "/painel/cadastros-mestres/pedidos-unificados", "equipe", {
      negocio: "construtora",
      titulo: "Outro pedido fictício",
    });
    expect(p1.json().pedido.codigo).toBe("PED-CONS-2026-0001");
    expect(p2.json().pedido.codigo).toBe("PED-CONS-2026-0002");
    const alterado = await chamar(
      "PATCH",
      `/painel/cadastros-mestres/pedidos-unificados/${p1.json().pedido.id}`,
      "equipe",
      {
        status: "aprovado",
        codigo: "TENTATIVA",
      },
    );
    expect(alterado.json().pedido).toMatchObject({ status: "aprovado", codigo: "PED-CONS-2026-0001" });
    await app.close();
  });
});
