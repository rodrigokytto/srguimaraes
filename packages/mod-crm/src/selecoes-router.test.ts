import { RegistrosMemoria } from "@plataforma/db";
import { RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it } from "vitest";
import { criarModuloCrm } from "./index.ts";

const t = "00000000-0000-4000-8000-000000000001",
  e = "00000000-0000-4000-8000-000000000002",
  pedido = "00000000-0000-4000-8000-000000000003",
  imovel = "00000000-0000-4000-8000-000000000004";
it("seleção pública exige segredo e empresa, operador precisa permissão de pedidos e não expõe campos privados", async () => {
  const m = criarModuloCrm({
    repositorio: new RegistrosMemoria(),
    empresas: async () => [{ id: e, nome: "Teste", origem: "imobiliaria" }],
    selecoes: {
      resolverSite: async (s) => (s === "casanova" ? { tenantId: t, empresaId: e } : null),
      validarPedido: async (_t, _e, p) => p === pedido,
      itens: async (_t, _e, ids) =>
        ids.includes(imovel)
          ? [{ id: imovel, codigo: "CA1", slug: "casa", titulo: "Casa de teste", bairro: "Centro", tipo: "casa" }]
          : [],
    },
  });
  const contexto = {
    tenantId: t,
    usuarioId: crypto.randomUUID(),
    permissoes: new Set(["*"]),
    db: null,
    eventos: null as never,
    servicos: new RegistroServicos(),
  };
  const equipe = m.router.createCaller(contexto),
    anonimo = m.router.createCaller({ ...contexto, tenantId: null, usuarioId: null, permissoes: new Set() });
  const d = {
    site: "casanova",
    id: crypto.randomUUID(),
    pedidoId: pedido,
    imovelIds: [imovel],
    segredo: "a".repeat(64),
    dias: 7,
  };
  await expect(
    m.router.createCaller({ ...contexto, permissoes: new Set(["crm.comercial.gravar"]) }).selecoes.criar(d),
  ).rejects.toThrow();
  await equipe.selecoes.criar(d);
  const r = await anonimo.selecoes.abrir(d);
  expect(r.itens).toHaveLength(1);
  expect(JSON.stringify(r)).not.toContain("pedidoId");
  expect(JSON.stringify(r)).not.toContain("segredo");
  const resposta = await anonimo.selecoes.responder({
    ...d,
    imovelId: imovel,
    resposta: "recusado",
    versao: 1,
    motivo: "Localização diferente da preferência",
  });
  expect(resposta.detalhesRespostas[imovel]?.motivo).toBe("Localização diferente da preferência");
  expect((await equipe.selecoes.listar({ site: d.site, pedidoId: pedido }))[0]?.detalhesRespostas).toEqual(
    resposta.detalhesRespostas,
  );
  await expect(
    anonimo.selecoes.responder({ ...d, imovelId: imovel, resposta: "recusado", versao: 2, motivo: "x".repeat(501) }),
  ).rejects.toThrow();
  await expect(anonimo.selecoes.abrir({ ...d, segredo: "b".repeat(64) })).rejects.toThrow();
  await expect(anonimo.selecoes.abrir({ ...d, site: "outro" })).rejects.toThrow();
  await expect(anonimo.selecoes.revogar({ site: d.site, id: d.id })).rejects.toThrow();
  await equipe.selecoes.revogar({ site: d.site, id: d.id });
  await expect(anonimo.selecoes.abrir(d)).rejects.toThrow();
});
