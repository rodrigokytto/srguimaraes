import { RegistrosMemoria } from "@plataforma/db";
import { BarramentoMemoria, type ContextoPlataforma, novoEvento, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { criarModuloCrm, type EntradaAcaoComercial, type FonteComercial } from "./index.ts";

const tenant = "00000000-0000-4000-8000-000000000001",
  empresa = "00000000-0000-4000-8000-000000000011",
  usuario = "00000000-0000-4000-8000-000000000021";
const base: EntradaAcaoComercial = {
  origem: "imobiliaria",
  referenciaId: "pedido-1",
  classe: "primeiro_contato",
  responsavelId: usuario,
  pessoaId: null,
  criadaEm: "2026-10-22T12:00:00Z",
  versaoOrigem: "v1",
};
function montar() {
  let fontes: FonteComercial[] = [{ origem: "imobiliaria", itens: [base] }];
  const m = criarModuloCrm({
    repositorio: new RegistrosMemoria(),
    agora: () => new Date("2026-10-22T13:00:00Z"),
    empresas: async () => [{ id: empresa, nome: "Imobiliária de teste", origem: "imobiliaria" }],
    origens: () => ["imobiliaria"],
    fontes: async () => fontes,
  });
  const deps = { db: null, eventos: new BarramentoMemoria(), servicos: new RegistroServicos() };
  m.iniciar?.(deps);
  const ctx: ContextoPlataforma = {
    ...deps,
    tenantId: tenant,
    usuarioId: usuario,
    permissoes: new Set(["crm.ler", "crm.comercial.ler", "crm.comercial.gravar", "crm.comercial.configurar"]),
  };
  return {
    m,
    ctx,
    cliente: m.router.createCaller(ctx),
    fontes: (f: FonteComercial[]) => {
      fontes = f;
    },
  };
}
describe("Composição da fila comercial", () => {
  it("reage ao evento publicado sem depender da rodada horária e não amplia o acesso de empresa", async () => {
    const { m, cliente } = montar();
    await m.eventosConsumidos!["imobiliaria.lead.recebido"]!(
      novoEvento("imobiliaria.lead.recebido", tenant, { empresaId: empresa }),
    );
    const painel = await cliente.comercial.painel({ empresaId: empresa });
    expect(painel.acoes).toHaveLength(1);
    expect(painel.usuarioId).toBe(usuario);
    await expect(cliente.comercial.painel({ empresaId: usuario })).rejects.toThrow("Empresa não disponível");
  });
  it("projeta o lead no modo memória sem exigir um Postgres externo e sem duplicar oportunidade", async () => {
    const t = montar();
    const vinculado = novoEvento("pessoas.lead.vinculado", tenant, {
      leadId: usuario,
      pessoaId: usuario,
      empresaId: empresa,
      tipo: "contato",
      imovelId: null,
      origem: "site",
    });
    await t.m.eventosConsumidos!["pessoas.lead.vinculado"]!(vinculado);
    await t.m.eventosConsumidos!["pessoas.lead.vinculado"]!(vinculado);
    expect(await t.cliente.funis.listar()).toHaveLength(1);
    const ate = "2099-01-01T00:00:00Z";
    expect(await t.cliente.oportunidades.agenda({ ate })).toEqual([]);
    const proprietario = t.m.router.createCaller({
      ...t.ctx,
      permissoes: new Set(["crm.ler", "agenda.equipe.ler"]),
    });
    expect(await proprietario.oportunidades.agenda({ ate })).toHaveLength(1);
  });

  it("permissões da nova fila não liberam os endpoints gerais do CRM", async () => {
    const t = montar();
    const cliente = t.m.router.createCaller({
      ...t.ctx,
      permissoes: new Set(["crm.comercial.ler", "crm.comercial.gravar"]),
    });
    expect(await cliente.comercial.empresas()).toHaveLength(1);
    await expect(cliente.funis.listar()).rejects.toThrow("crm.ler");
    await expect(cliente.oportunidades.agenda({})).rejects.toThrow("crm.ler");
  });

  it("falha de fonte preserva tarefas, mas impede decisão baseada em dados não revalidados", async () => {
    const t = montar();
    await t.cliente.comercial.atualizar({ empresaId: empresa });
    const a = (await t.cliente.comercial.painel({ empresaId: empresa })).acoes[0]!;
    t.fontes([{ origem: "imobiliaria", indisponivel: true }]);
    expect((await t.cliente.comercial.atualizar({ empresaId: empresa })).resultados[0]?.estado).toBe("indisponivel");
    expect((await t.cliente.comercial.painel({ empresaId: empresa })).acoes).toHaveLength(1);
    await expect(
      t.cliente.comercial.comandar({
        empresaId: empresa,
        id: a.id,
        versao: a.versao,
        chave: usuario,
        acao: "concluir",
        motivo: "acao_realizada",
      }),
    ).rejects.toThrow("Fonte indisponível");
  });
  it("revalida elegibilidade antes de preparar contato e respeita pausa confirmada", async () => {
    const t = montar();
    await t.cliente.comercial.atualizar({ empresaId: empresa });
    const a = (await t.cliente.comercial.painel({ empresaId: empresa })).acoes[0]!;
    await t.cliente.comercial.configurar({ empresaId: empresa, ativa: false, confirmado: true });
    await expect(t.cliente.comercial.prepararContato({ empresaId: empresa, id: a.id, versao: 1 })).rejects.toThrow(
      "pausada",
    );
    await t.cliente.comercial.configurar({ empresaId: empresa, ativa: true, confirmado: true });
    t.fontes([{ origem: "imobiliaria", itens: [] }]);
    await expect(t.cliente.comercial.prepararContato({ empresaId: empresa, id: a.id, versao: 1 })).rejects.toThrow(
      "elegível",
    );
  });
});
