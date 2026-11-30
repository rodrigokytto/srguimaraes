import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoOutbox } from "@plataforma/modulo-sdk";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { EVENTOS_ERP, registrarEventosErp } from "./erp-eventos.ts";
import { resolverSiteErp, sessoesErp, TENANT_ERP } from "./erp-operacao-teste.ts";

async function montar(opcoes: { barramento?: boolean } = {}) {
  const app = Fastify();
  const repositorio = new RegistrosMemoria();
  const diarioEventos = new RegistrosMemoria();
  const eventos = opcoes.barramento === false ? undefined : new BarramentoOutbox(diarioEventos);
  const lancarRazao = vi.fn(async () => ({}));
  const servico = await registrarEventosErp(app, {
    repositorio,
    resolverSite: resolverSiteErp,
    sessao: sessoesErp,
    eventos,
    diarioEventos,
    lancarRazao,
  });
  return { app, repositorio, eventos, servico, lancarRazao };
}

const h = { authorization: "Bearer adm" };

describe("eventos do ERP pelo outbox persistido", () => {
  it("exige sessão e permissão", async () => {
    const { app } = await montar();
    expect((await app.inject({ url: "/api/admin/erp/eventos" })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: "/api/admin/erp/eventos/reprocessar" })).statusCode).toBe(401);
    expect(
      (await app.inject({ url: "/api/admin/erp/eventos", headers: { authorization: "Bearer sem" } })).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/admin/erp/eventos/reprocessar",
          headers: { authorization: "Bearer leitor" },
        })
      ).statusCode,
    ).toBe(403);
  });

  it("começa vazio e mostra o evento gravado com a entrega real do barramento", async () => {
    const { app, repositorio, servico, eventos } = await montar();
    expect((await app.inject({ url: "/api/admin/erp/eventos", headers: h })).json().eventos).toEqual([]);
    const recebidos: unknown[] = [];
    eventos?.assinar(
      EVENTOS_ERP.vendaRegistrada,
      (e) => {
        recebidos.push(e.dados);
      },
      "teste:venda",
    );
    const id = await repositorio.transacao(TENANT_ERP, (tx) =>
      servico.gravarNaTransacao(tx, "emp-a", EVENTOS_ERP.vendaRegistrada, { vendaId: "v-1", totalCentavos: 1500 }),
    );
    await servico.encaminhar(TENANT_ERP, "emp-a", [id]);
    expect(recebidos).toEqual([{ vendaId: "v-1", totalCentavos: 1500, empresaId: "emp-a" }]);
    const lista = (await app.inject({ url: "/api/admin/erp/eventos", headers: h })).json();
    expect(lista.eventos).toHaveLength(1);
    expect(lista.eventos[0]).toMatchObject({
      tipo: "erp.venda.registrada",
      encaminhado: true,
      estadoEntrega: "entregue",
    });
    // Outra empresa do mesmo tenant não vê.
    const b = (await app.inject({ url: "/api/admin/erp/eventos", headers: { authorization: "Bearer outra" } })).json();
    expect(b.eventos).toEqual([]);
  });

  it("consumidor que falha deixa o evento como falhou, e o reprocessamento entrega", async () => {
    const { app, repositorio, servico, eventos } = await montar();
    let falhar = true;
    eventos?.assinar(
      EVENTOS_ERP.compraRecebida,
      () => {
        if (falhar) throw new Error("consumidor fora do ar");
      },
      "teste:compra",
    );
    const id = await repositorio.transacao(TENANT_ERP, (tx) =>
      servico.gravarNaTransacao(tx, "emp-a", EVENTOS_ERP.compraRecebida, { compraId: "c-1", valorCentavos: 900 }),
    );
    await servico.encaminhar(TENANT_ERP, "emp-a", [id]);
    let lista = (await app.inject({ url: "/api/admin/erp/eventos", headers: h })).json();
    expect(lista.eventos[0].estadoEntrega).toBe("falhou");
    falhar = false;
    const r = await app.inject({ method: "POST", url: "/api/admin/erp/eventos/reprocessar", headers: h });
    expect(r.statusCode).toBe(200);
    expect(r.json().entregas.entregues).toBe(1);
    lista = (await app.inject({ url: "/api/admin/erp/eventos", headers: h })).json();
    expect(lista.eventos[0].estadoEntrega).toBe("entregue");
  });

  it("reprocessar de uma empresa não repete as entregas de outra empresa do mesmo tenant", async () => {
    const { app, repositorio, servico, eventos } = await montar();
    let falhar = true;
    const entregues: unknown[] = [];
    eventos?.assinar(
      EVENTOS_ERP.compraRecebida,
      (e) => {
        if (falhar) throw new Error("consumidor fora do ar");
        entregues.push(e.dados);
      },
      "teste:compra",
    );
    for (const empresa of ["emp-a", "emp-b"]) {
      const id = await repositorio.transacao(TENANT_ERP, (tx) =>
        servico.gravarNaTransacao(tx, empresa, EVENTOS_ERP.compraRecebida, { compraId: `c-${empresa}` }),
      );
      await servico.encaminhar(TENANT_ERP, empresa, [id]);
    }
    falhar = false;
    const r = await app.inject({ method: "POST", url: "/api/admin/erp/eventos/reprocessar", headers: h });
    expect(r.json().entregas).toMatchObject({ selecionados: 1, entregues: 1 });
    expect(entregues).toEqual([{ compraId: "c-emp-a", empresaId: "emp-a" }]);
    const b = (await app.inject({ url: "/api/admin/erp/eventos", headers: { authorization: "Bearer outra" } })).json();
    expect(b.eventos[0].estadoEntrega).toBe("falhou");
  });

  it("sem barramento, o evento fica pendente e o reprocessamento responde 503", async () => {
    const { app, repositorio, servico } = await montar({ barramento: false });
    const id = await repositorio.transacao(TENANT_ERP, (tx) =>
      servico.gravarNaTransacao(tx, "emp-a", EVENTOS_ERP.folhaFechada, { competencia: "2026-11" }),
    );
    await servico.encaminhar(TENANT_ERP, "emp-a", [id]);
    const lista = (await app.inject({ url: "/api/admin/erp/eventos", headers: h })).json();
    expect(lista.barramentoConfigurado).toBe(false);
    expect(lista.eventos[0].estadoEntrega).toBe("aguardando_encaminhamento");
    const r = await app.inject({ method: "POST", url: "/api/admin/erp/eventos/reprocessar", headers: h });
    expect(r.statusCode).toBe(503);
  });

  it("venda paga na ótica vira receita no razão uma vez só", async () => {
    const { eventos, lancarRazao } = await montar();
    const dados = { empresaId: "emp-a", vendaId: "venda-otica-1", totalCentavos: 45990, status: "paga" };
    await eventos?.publicar("otica.venda.paga", TENANT_ERP, dados, { id: "11111111-1111-4111-8111-111111111111" });
    await eventos?.publicar("otica.venda.paga", TENANT_ERP, dados, { id: "11111111-1111-4111-8111-111111111111" });
    expect(lancarRazao).toHaveBeenCalledTimes(1);
    expect(lancarRazao).toHaveBeenCalledWith(
      TENANT_ERP,
      "emp-a",
      expect.objectContaining({ chave: "otica:venda:venda-otica-1", tipo: "receita", valor: 459.9, status: "pago" }),
    );
  });
});
