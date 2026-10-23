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
    permissoes: new Set(["crm.ler", "crm.oportunidade.gravar", "crm.configurar"]),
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
