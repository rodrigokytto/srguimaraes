import { RegistrosMemoria } from "@plataforma/db";
import { expect, it } from "vitest";
import { SelecoesPrivadas } from "./selecoes.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000002",
  pedido = "00000000-0000-4000-8000-000000000003",
  imovel = "00000000-0000-4000-8000-000000000004";
it("seleção é revogável, expira e não guarda o segredo em claro; feedback exige item e versão", async () => {
  const repo = new RegistrosMemoria();
  let agora = Date.parse("2026-10-31T12:00:00Z");
  const s = new SelecoesPrivadas(repo, () => new Date(agora));
  const segredo = "a".repeat(64),
    id = crypto.randomUUID();
  const entrada = { id, pedidoId: pedido, imovelIds: [imovel], segredo, dias: 7 };
  await s.criar(tenant, empresa, "autor", entrada);
  await s.criar(tenant, empresa, "autor", entrada);
  const r = await s.abrir(tenant, empresa, id, segredo);
  expect(r.imovelIds).toEqual([imovel]);
  await expect(s.responder(tenant, empresa, id, segredo, crypto.randomUUID(), "favorito", 1)).rejects.toThrow();
  const atualizado = await s.responder(tenant, empresa, id, segredo, imovel, "favorito", 1);
  expect(atualizado.versao).toBe(2);
  await expect(s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1)).rejects.toThrow(/atualizada/);
  const gravado = await repo.transacao(tenant, (tx) => tx.listar("selecao_privada", empresa));
  expect(JSON.stringify(gravado)).not.toContain(segredo);
  await expect(s.abrir(tenant, crypto.randomUUID(), id, segredo)).rejects.toThrow();
  expect((await s.preferenciaAlerta(tenant, empresa, id, segredo, true)).alertasAtivos).toBe(true);
  expect((await s.preferenciaAlerta(tenant, empresa, id, segredo, false)).alertasAtivos).toBe(false);
  await s.revogar(tenant, empresa, id, "autor");
  await expect(s.abrir(tenant, empresa, id, segredo)).rejects.toThrow();
  const outro = crypto.randomUUID();
  await s.criar(tenant, empresa, "autor", { ...entrada, id: outro });
  agora += 8 * 86400000;
  await expect(s.abrir(tenant, empresa, outro, segredo)).rejects.toThrow();
});

it("motivo da recusa volta ao atendimento, respeita versão e não entra na auditoria", async () => {
  const repo = new RegistrosMemoria();
  const s = new SelecoesPrivadas(repo, () => new Date("2026-11-01T12:00:00Z"));
  const id = crypto.randomUUID(),
    segredo = "c".repeat(64);
  await s.criar(tenant, empresa, "equipe", { id, pedidoId: pedido, imovelIds: [imovel], segredo });
  const r = await s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1, "  Terreno menor que o desejado  ");
  expect(r.detalhesRespostas[imovel]).toEqual({
    motivo: "Terreno menor que o desejado",
    em: "2026-11-01T12:00:00.000Z",
  });
  expect((await s.listar(tenant, empresa, pedido))[0]?.detalhesRespostas).toEqual(r.detalhesRespostas);
  // Clientes anteriores não conhecem o campo motivo: uma repetição não deve apagá-lo.
  expect((await s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1)).detalhesRespostas).toEqual(
    r.detalhesRespostas,
  );
  expect(
    (await s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1, "Terreno menor que o desejado")).versao,
  ).toBe(2);
  await expect(
    s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1, "Prefiro outro bairro"),
  ).rejects.toThrow(/atualizada/);
  const mudanca = await s.responder(tenant, empresa, id, segredo, imovel, "recusado", 2, "Prefiro outro bairro");
  expect(mudanca.versao).toBe(3);
  const favorito = await s.responder(tenant, empresa, id, segredo, imovel, "favorito", 3);
  expect(favorito.detalhesRespostas[imovel]?.motivo).toBeNull();
  const auditoria = await repo.transacao(tenant, (tx) => tx.listar("auditoria_selecao", empresa));
  expect(JSON.stringify(auditoria)).not.toContain("Prefiro outro bairro");
});

it("motivo é opcional e limitado; respostas concorrentes não se sobrescrevem", async () => {
  const s = new SelecoesPrivadas(new RegistrosMemoria());
  const id = crypto.randomUUID(),
    segredo = "d".repeat(64);
  await s.criar(tenant, empresa, "equipe", { id, pedidoId: pedido, imovelIds: [imovel], segredo });
  expect((await s.abrir(tenant, empresa, id, segredo)).detalhesRespostas).toEqual({});
  await expect(s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1, "x".repeat(501))).rejects.toThrow();
  await expect(s.responder(tenant, empresa, id, segredo, imovel, "favorito", 1, "motivo indevido")).rejects.toThrow();
  const resultados = await Promise.allSettled([
    s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1, "Preço acima do orçamento"),
    s.responder(tenant, empresa, id, segredo, imovel, "recusado", 1, "Área insuficiente"),
  ]);
  expect(resultados.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(resultados.filter((r) => r.status === "rejected")).toHaveLength(1);
});
