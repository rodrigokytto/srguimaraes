import { RegistrosMemoria } from "@plataforma/db";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { resolverSiteErp, sessoesErp, TENANT_ERP } from "./erp-operacao-teste.ts";
import { calcularHashTrilha, HASH_INICIAL, registrarTrilhaErp } from "./erp-trilha.ts";

async function montar() {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const trilha = await registrarTrilhaErp(app, {
    repositorio,
    resolverSite: resolverSiteErp,
    sessao: sessoesErp,
    agora: () => new Date("2026-11-29T12:00:00Z"),
  });
  return { app, repositorio, trilha };
}

describe("trilha de auditoria do ERP encadeada por SHA-256", () => {
  it("o serviço também recusa registro da Ótica quando chamado pelo próprio backend", async () => {
    const { trilha } = await montar();
    await expect(
      trilha.registrar(TENANT_ERP, "emp-a", "sistema", {
        modulo: "PDV",
        acao: "VENDA",
        entidade: "Receita oftalmológica",
      }),
    ).rejects.toMatchObject({ status: 422 });
  });

  it("exige sessão e permissão de auditoria", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/admin/erp/trilha" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/api/erp/gestao/auditoria-trilha" })).statusCode).toBe(401);
    expect((await app.inject({ url: "/api/admin/erp/trilha/verificar" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/admin/erp/trilha", headers: { authorization: "Bearer sem" } })).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/erp/gestao/auditoria-trilha/registrar",
          payload: { modulo: "FISCAL", acao: "TESTE", entidadeAfetada: "Cofre" },
        })
      ).statusCode,
    ).toBe(401);
  });

  it("acesso da Ótica não entra na trilha geral (receita tem trilha própria no módulo)", async () => {
    const { app } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/erp/gestao/auditoria-trilha/registrar",
      headers: { authorization: "Bearer adm" },
      payload: { modulo: "otica", acao: "GRAVAR_RECEITA", entidadeAfetada: "Paciente Sintético" },
    });
    expect(r.statusCode).toBe(422);
    for (const modulo of ["RECEITA_OTICA", "ótica-prontuário", "Otica Laboratorio", "Oftalmologia", "OPTOMETRIA"]) {
      const sub = await app.inject({
        method: "POST",
        url: "/api/erp/gestao/auditoria-trilha/registrar",
        headers: { authorization: "Bearer adm" },
        payload: { modulo, acao: "GRAVAR", entidadeAfetada: "Registro" },
      });
      expect(sub.statusCode, modulo).toBe(422);
    }
    // Termo de saúde ocular na ação ou na entidade também fica fora, mesmo com módulo neutro.
    for (const campos of [
      { modulo: "Cadastros", acao: "LER_RECEITA_OFTALMOLOGICA", entidadeAfetada: "Registro" },
      { modulo: "Cadastros", acao: "GRAVAR", entidadeAfetada: "Exame de optometria" },
      { modulo: "Vendas", acao: "ver", entidadeAfetada: "Ficha da ótica" },
    ]) {
      const sub = await app.inject({
        method: "POST",
        url: "/api/erp/gestao/auditoria-trilha/registrar",
        headers: { authorization: "Bearer adm" },
        payload: campos,
      });
      expect(sub.statusCode, JSON.stringify(campos)).toBe(422);
    }
    // "Receita" do financeiro (faturamento) não é receita oftalmológica: segue na trilha geral.
    const financeiro = await app.inject({
      method: "POST",
      url: "/api/erp/gestao/auditoria-trilha/registrar",
      headers: { authorization: "Bearer adm" },
      payload: { modulo: "Receitas", acao: "BAIXAR_RECEITA", entidadeAfetada: "Título de receita" },
    });
    expect(financeiro.statusCode).toBe(201);
    const logs = (
      await app.inject({ url: "/api/erp/gestao/auditoria-trilha", headers: { authorization: "Bearer adm" } })
    ).json().logs;
    expect(logs).toHaveLength(1);
    expect(logs[0].modulo).toBe("Receitas");
  });

  it("começa vazia, encadeia cada registro no anterior e grava o autor da sessão", async () => {
    const { app } = await montar();
    const h = { authorization: "Bearer adm" };
    const vazia = (await app.inject({ url: "/api/admin/erp/trilha", headers: h })).json();
    expect(vazia.logs).toEqual([]);
    for (const acao of ["ABRIR", "FECHAR"]) {
      const r = await app.inject({
        method: "POST",
        url: "/api/erp/gestao/auditoria-trilha/registrar",
        headers: h,
        payload: { modulo: "PDV", acao, entidadeAfetada: "Caixa 1", operador: "alguem-falso" },
      });
      expect(r.statusCode).toBe(201);
      expect(r.json().logRegistrado.operador).toBe("u-adm");
    }
    const logs = (await app.inject({ url: "/api/erp/gestao/auditoria-trilha", headers: h })).json().logs;
    expect(logs).toHaveLength(2);
    expect(logs[1].hashAnterior).toBe(HASH_INICIAL);
    expect(logs[0].hashAnterior).toBe(logs[1].hashSha256);
    expect(logs[0].hashSha256).toMatch(/^[0-9a-f]{64}$/);
    const v = (await app.inject({ url: "/api/admin/erp/trilha/verificar", headers: h })).json();
    expect(v).toMatchObject({ ok: true, integra: true, total: 2 });
  });

  it("detecta registro alterado e registro apagado", async () => {
    const { app, repositorio, trilha } = await montar();
    await trilha.registrar(TENANT_ERP, "emp-a", "u-1", { modulo: "ESTOQUE", acao: "ENTRADA", entidade: "Produto" });
    await trilha.registrar(TENANT_ERP, "emp-a", "u-1", { modulo: "ESTOQUE", acao: "SAIDA", entidade: "Produto" });
    await trilha.registrar(TENANT_ERP, "emp-a", "u-1", { modulo: "ESTOQUE", acao: "AJUSTE", entidade: "Produto" });
    const h = { authorization: "Bearer adm" };
    await repositorio.transacao(TENANT_ERP, async (tx) => {
      const id = "emp-a:000000000002";
      const r = await tx.obter<Record<string, unknown>>("erp_trilha", id);
      await tx.salvar("erp_trilha", id, "emp-a", { ...r, acao: "OUTRA" });
    });
    const v = (await app.inject({ url: "/api/admin/erp/trilha/verificar", headers: h })).json();
    expect(v.integra).toBe(false);
    expect(v.primeiroErro.seq).toBe(2);

    const outro = await montar();
    await outro.trilha.registrar(TENANT_ERP, "emp-a", "u-1", { modulo: "X", acao: "A", entidade: "E" });
    await outro.trilha.registrar(TENANT_ERP, "emp-a", "u-1", { modulo: "X", acao: "B", entidade: "E" });
    await outro.repositorio.transacao(TENANT_ERP, (tx) => tx.remover("erp_trilha", "emp-a:000000000002"));
    const v2 = (await outro.app.inject({ url: "/api/admin/erp/trilha/verificar", headers: h })).json();
    expect(v2.integra).toBe(false);
  });

  it("isola a trilha por empresa", async () => {
    const { app, trilha } = await montar();
    await trilha.registrar(TENANT_ERP, "emp-a", "u-1", { modulo: "X", acao: "A", entidade: "E" });
    const b = (await app.inject({ url: "/api/admin/erp/trilha", headers: { authorization: "Bearer outra" } })).json();
    expect(b.logs).toEqual([]);
    const vb = (
      await app.inject({ url: "/api/admin/erp/trilha/verificar", headers: { authorization: "Bearer outra" } })
    ).json();
    expect(vb).toMatchObject({ integra: true, total: 0 });
  });

  it("o hash é determinístico e cobre o hash anterior", () => {
    const base = {
      seq: 1,
      empresaId: "e",
      em: "2026-11-29T12:00:00.000Z",
      autor: "u",
      modulo: "M",
      acao: "A",
      entidade: "E",
      entidadeId: null,
      resumo: { b: 1, a: 2 },
      baseLegal: null,
      hashAnterior: HASH_INICIAL,
    };
    expect(calcularHashTrilha(base)).toBe(calcularHashTrilha({ ...base, resumo: { a: 2, b: 1 } }));
    expect(calcularHashTrilha(base)).not.toBe(calcularHashTrilha({ ...base, hashAnterior: "1".repeat(64) }));
  });
});
