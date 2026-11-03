import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { expect, it } from "vitest";
import { CadastroLocacao, criarRouterLocacao, dadosLocacao, LocacoesMemoria } from "./locacao-cadastro.ts";

const e = {
  tenant: "00000000-0000-4000-8000-000000000001",
  empresa: "00000000-0000-4000-8000-000000000011",
  ator: "equipe-ficticia",
};
const id = "00000000-0000-4000-8000-000000000021";
const p = "00000000-0000-4000-8000-000000000031";
const fonte = {
  pessoa: async (_t: string, _e: string, id: string) => id === p,
  imovel: async (_t: string, _e: string, i: string) => i === id,
};
it("salva rascunho com ausência explícita, revisão concorrente e histórico sem ativação financeira", async () => {
  const repo = new LocacoesMemoria();
  const s = new CadastroLocacao(repo, fonte);
  const dados = dadosLocacao.parse({ referencia: "LOC-FICTICIA" });
  const a = await s.salvar(e, { id, revisao: 0, dados });
  expect(a.estado).toBe("rascunho");
  expect(a.pendencias).toContain("Selecionar imóvel da empresa.");
  expect(a.valorAluguelCentavos).toBeNull();
  const r = await Promise.allSettled([
    s.salvar(e, { id, revisao: 1, dados: { ...dados, referencia: "A" } }),
    s.salvar(e, { id, revisao: 1, dados: { ...dados, referencia: "B" } }),
  ]);
  expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  expect(r.filter((x) => x.status === "rejected")).toHaveLength(1);
  const b = await s.obter(e, id);
  expect(b?.revisao).toBe(2);
  expect((await s.historico(e, id)).filter((x) => x.acao === "salvar")).toHaveLength(2);
  expect(await s.obter({ ...e, empresa: "00000000-0000-4000-8000-000000000012" }, id)).toBeNull();
  expect(await s.obter({ ...e, tenant: "00000000-0000-4000-8000-000000000002" }, id)).toBeNull();
});
it("valida referências da empresa e rateio sem completar cadastro silenciosamente", async () => {
  const s = new CadastroLocacao(new LocacoesMemoria(), fonte);
  const dados = dadosLocacao.parse({
    referencia: "LOC",
    imovelId: id,
    partes: [{ pessoaId: p, papel: "locador", percentualRepasse: 6000 }],
  });
  const a = await s.salvar(e, { id, revisao: 0, dados });
  expect(a.pendencias).toContain("Rateio dos locadores deve totalizar 100%.");
  await expect(s.salvar(e, { id, revisao: 1, dados: { ...dados, imovelId: p } })).rejects.toThrow(/Imóvel/);
  await expect(
    s.salvar(e, {
      id,
      revisao: 1,
      dados: { ...dados, partes: [{ pessoaId: id, papel: "locatario", percentualRepasse: null }] },
    }),
  ).rejects.toThrow(/Pessoa/);
  await expect(
    s.salvar(e, { id, revisao: 1, dados: { ...dados, partes: [...dados.partes, ...dados.partes] } }),
  ).rejects.toThrow();
  expect((await s.obter(e, id))?.revisao).toBe(1);
});

it("rotas exigem permissão e empresa resolvida no servidor", async () => {
  const r = criarRouterLocacao(new CadastroLocacao(new LocacoesMemoria(), fonte), async (t, site) =>
    t === e.tenant && site === "ficticio" ? e.empresa : null,
  );
  const ctx = {
    tenantId: e.tenant,
    usuarioId: e.ator,
    permissoes: new Set<string>(),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
  await expect(r.createCaller(ctx).listar({ site: "ficticio" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  const c = r.createCaller({ ...ctx, permissoes: new Set(["portal.gerenciar"]) });
  await expect(c.listar({ site: "outra" })).rejects.toThrow(/Empresa/);
  await expect(
    c.salvar({ site: "ficticio", id, revisao: 0, dados: { referencia: "Teste" }, empresaId: e.empresa } as never),
  ).rejects.toThrow();
  expect(await c.listar({ site: "ficticio" })).toEqual([]);
});

it("simula somente a versão salva da empresa e audita sem alterar o contrato", async () => {
  const s = new CadastroLocacao(new LocacoesMemoria(), fonte);
  const dados = dadosLocacao.parse({
    referencia: "REP-FICTICIO",
    taxaAdmTipo: "fixa",
    taxaAdmValor: 100,
    partes: [{ pessoaId: p, papel: "locador", percentualRepasse: 10000 }],
  });
  await s.salvar(e, { id, revisao: 0, dados });
  const valores = { recebidoCentavos: 1000, despesasCentavos: 0, primeiraLocacao: false };
  expect(await s.simularRepasse(e, id, 1, valores)).toMatchObject({
    liquidoCentavos: 900,
    revisao: 1,
    modo: "simulacao",
  });
  expect((await s.historico(e, id)).some((h) => h.acao === "simular_repasse" && h.antes?.revisao === 1)).toBe(true);
  expect((await s.obter(e, id))?.revisao).toBe(1);
  await expect(s.simularRepasse(e, id, 2, valores)).rejects.toThrow(/Atualize/);
  await expect(
    s.simularRepasse({ ...e, empresa: "00000000-0000-4000-8000-000000000012" }, id, 1, valores),
  ).rejects.toThrow(/indisponível/);
});
