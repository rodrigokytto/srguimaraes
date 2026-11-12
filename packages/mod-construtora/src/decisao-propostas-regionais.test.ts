import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { criarDecisaoPropostasRegionais } from "./decisao-propostas-regionais.ts";

const t = "00000000-0000-4000-8000-000000000001",
  e = "00000000-0000-4000-8000-000000000002",
  s = "00000000-0000-4000-8000-000000000003";
async function preparar(texto = '{"recomendado":"P1","evidencias":["custo_total","prazo"]}') {
  const repo = new RegistrosMemoria();
  const modelo = vi.fn(async () => ({ texto, provedorId: "teste", modeloId: "modelo-ficticio", custoCentavos: 1 }));
  await repo.transacao(t, async (tx) => {
    await tx.salvar("compras_solicitacao", s, e, {
      id: s,
      empresaId: e,
      titulo: "Cotação fictícia",
      destino: "Local fictício",
      prazoResposta: "2026-11-20",
      itens: [{ descricao: "Material", quantidade: 2, unidade: "un" }],
    });
    for (const [id, total, prazo] of [
      ["a", 22000, 3],
      ["b", 25000, 5],
    ] as const)
      await tx.salvar("compras_convite", id, e, {
        id,
        empresaId: e,
        solicitacaoId: s,
        fornecedorId: id,
        fornecedorNome: `Empresa ${id}`,
        estado: "enviado",
        anexos: [{ id: `anexo-${id}`, hash: `hash-${id}`, nome: "proposta.pdf", bytes: 100 }],
        proposta: {
          versao: 1,
          itens: [{ precoUnitarioCentavos: 10000, marca: "Marca" }],
          totalCentavos: total,
          freteCentavos: total - 20000,
          descargaCentavos: 0,
          adicionaisCentavos: 0,
          descontoCentavos: 0,
          tipoFrete: "CIF",
          prazoDias: prazo,
          validadeAte: "2026-11-20",
          pagamento: "Sem cobrança",
          observacoes: "Texto não deve ir ao modelo",
          recebidaEm: "2026-11-12T12:00:00Z",
        },
      });
  });
  const deps = { repo, empresa: async () => ({ id: e }), modelo, agora: () => new Date("2026-11-12T12:00:00Z") };
  return { repo, modelo, service: criarDecisaoPropostasRegionais(deps), deps };
}
const pesos = { custo: 60, prazo: 25, anexos: 15 };
describe("decisão regional com IA e equipe", () => {
  it("usa dados reais, valida IA e exige aprovação antes do pedido idempotente", async () => {
    const { service, modelo } = await preparar();
    const a = await service.analisar(t, { solicitacaoId: s, pesos }, "usuario");
    expect(a.recomendadoId).toBe("a");
    expect(a.modeloId).toBe("modelo-ficticio");
    expect(JSON.stringify(modelo.mock.calls)).not.toContain("Empresa");
    expect(JSON.stringify(modelo.mock.calls)).not.toContain("Texto não deve");
    await expect(service.gerarPedido(t, "inexistente", "usuario")).rejects.toThrow();
    const ap = await service.aprovar(
      t,
      {
        analiseId: a.id,
        conviteId: "a",
        justificativa: "Conferência técnica realizada",
        documentosConferidos: true,
        equivalenciaConfirmada: true,
        freteConfirmado: true,
      },
      "usuario",
    );
    const p = await service.gerarPedido(t, ap.id, "usuario");
    expect(p.totalCentavos).toBe(22000);
    expect((await service.gerarPedido(t, ap.id, "usuario")).id).toBe(p.id);
    await service.analisar(t, { solicitacaoId: s, pesos }, "usuario");
    expect(modelo).toHaveBeenCalledTimes(1);
  });
  it.each([
    '{"recomendado":"P999","evidencias":["custo_total"]}',
    '{"recomendado":"P2","evidencias":["custo_total"]}',
    '{"recomendado":"P1","evidencias":["certificado_ABNT"]}',
    "texto inventado",
  ])("rejeita resposta fora das evidências: %s", async (texto) => {
    const { service } = await preparar(texto);
    await expect(service.analisar(t, { solicitacaoId: s, pesos }, "usuario")).rejects.toThrow();
  });
  it("não substitui falha do modelo por recomendação falsa", async () => {
    const { service, modelo } = await preparar();
    modelo.mockRejectedValueOnce(Error("falhou"));
    await expect(service.analisar(t, { solicitacaoId: s, pesos }, "usuario")).rejects.toThrow();
  });
  it("invalida aprovação quando proposta ou anexo muda e isola tenant", async () => {
    const { service, repo } = await preparar();
    const a = await service.analisar(t, { solicitacaoId: s, pesos }, "usuario");
    const ap = await service.aprovar(
      t,
      {
        analiseId: a.id,
        conviteId: "a",
        justificativa: "Conferência técnica realizada",
        documentosConferidos: true,
        equivalenciaConfirmada: true,
        freteConfirmado: true,
      },
      "usuario",
    );
    await repo.transacao(t, async (tx) => {
      const c = await tx.obter<{ anexos: { id: string; hash: string }[] }>("compras_convite", "a", e);
      if (!c) throw Error("Fixture ausente");
      c.anexos.push({ id: "novo", hash: "novo" });
      await tx.salvar("compras_convite", "a", e, c);
    });
    await expect(service.gerarPedido(t, ap.id, "usuario")).rejects.toThrow(/mudaram/);
    await expect(service.gerarPedido("00000000-0000-4000-8000-000000000099", ap.id, "usuario")).rejects.toThrow();
  });
  it("recusa declaração documental incompleta", async () => {
    const { service } = await preparar();
    const a = await service.analisar(t, { solicitacaoId: s, pesos }, "usuario");
    await expect(
      service.aprovar(
        t,
        {
          analiseId: a.id,
          conviteId: "a",
          justificativa: "Conferência realizada",
          documentosConferidos: false,
          equivalenciaConfirmada: true,
          freteConfirmado: true,
        } as never,
        "usuario",
      ),
    ).rejects.toThrow();
  });
  it("recusa pesos inválidos sem consumir IA e trata modelo ausente", async () => {
    const { service, modelo, deps } = await preparar();
    await expect(
      service.analisar(t, { solicitacaoId: s, pesos: { custo: 60, prazo: 60, anexos: 15 } }, "u"),
    ).rejects.toThrow();
    expect(modelo).not.toHaveBeenCalled();
    await expect(
      criarDecisaoPropostasRegionais({ ...deps, modelo: undefined }).analisar(t, { solicitacaoId: s, pesos }, "u"),
    ).rejects.toThrow(/indisponível/);
  });
  it("descarta análise se os dados mudarem enquanto o modelo responde", async () => {
    const { repo, deps } = await preparar();
    const service = criarDecisaoPropostasRegionais({
      ...deps,
      modelo: async () => {
        await repo.transacao(t, async (tx) => {
          const c = await tx.obter<{ estado: string }>("compras_convite", "b", e);
          if (!c) throw Error("Fixture ausente");
          c.estado = "revogado";
          await tx.salvar("compras_convite", "b", e, c);
        });
        return { texto: '{"recomendado":"P1","evidencias":["custo_total"]}', modeloId: "teste", provedorId: "teste" };
      },
    });
    await expect(service.analisar(t, { solicitacaoId: s, pesos }, "u")).rejects.toThrow(/mudaram/);
    expect((await service.consultar(t, s)).analises).toHaveLength(0);
  });
  it("não permite aprovar sem anexos nem registrar decisão anônima", async () => {
    const { repo, deps } = await preparar();
    await repo.transacao(t, async (tx) => {
      const c = await tx.obter<{ anexos: unknown[] }>("compras_convite", "a", e);
      if (!c) throw Error("Fixture ausente");
      c.anexos = [];
      await tx.salvar("compras_convite", "a", e, c);
    });
    const service = criarDecisaoPropostasRegionais({
      ...deps,
      modelo: async () => ({
        texto: '{"recomendado":"P1","evidencias":["custo_total"]}',
        modeloId: "teste",
        provedorId: "teste",
      }),
    });
    const a = await service.analisar(t, { solicitacaoId: s, pesos: { custo: 100, prazo: 0, anexos: 0 } }, "u");
    const entrada = {
      analiseId: a.id,
      conviteId: "a",
      justificativa: "Conferência de teste",
      documentosConferidos: true as const,
      equivalenciaConfirmada: true as const,
      freteConfirmado: true as const,
    };
    await expect(service.aprovar(t, entrada, "u")).rejects.toThrow(/documento/);
    await expect(service.aprovar(t, entrada, "")).rejects.toThrow(/individual/);
  });
  it("lê e reaproveita anexo, invalida aprovação e exclui divergência do ranking", async () => {
    const { deps, repo, service } = await preparar();
    const antes = await service.analisar(t, { solicitacaoId: s, pesos }, "u");
    const extrator = vi.fn(async () => ({
      modeloId: "visao-teste",
      texto: JSON.stringify({ campos: [{ campo: "total", valor: 99900, pagina: 1, trecho: "Total: R$ 999,00" }] }),
    }));
    const novo = criarDecisaoPropostasRegionais({
      ...deps,
      extrator,
      baixar: async () => ({
        id: "anexo-a",
        nome: "proposta.pdf",
        hash: "hash-a",
        mime: "application/pdf" as const,
        bytes: 1,
        em: "2026-11-12",
        conteudoBase64: "AA==",
      }),
    });
    await novo.lerAnexo(t, "a", "anexo-a", "u");
    await novo.lerAnexo(t, "a", "anexo-a", "u");
    expect(extrator).toHaveBeenCalledTimes(1);
    const consulta = await novo.consultar(t, s);
    expect(consulta.assinaturaAtual).not.toBe(antes.assinatura);
    expect(consulta.documentos[0]?.confronto?.divergencias[0]?.extraido).toBe(99900);
    await expect(
      novo.aprovar(
        t,
        {
          analiseId: antes.id,
          conviteId: "a",
          justificativa: "Conferência anterior",
          documentosConferidos: true,
          equivalenciaConfirmada: true,
          freteConfirmado: true,
        },
        "u",
      ),
    ).rejects.toThrow(/mudaram/);
    deps.modelo.mockResolvedValueOnce({
      texto: '{"recomendado":"P2","evidencias":["custo_total"]}',
      provedorId: "teste",
      modeloId: "teste",
      custoCentavos: 1,
    });
    const analise = await novo.analisar(t, { solicitacaoId: s, pesos }, "u");
    expect(analise.recomendadoId).toBe("b");
    expect(analise.linhas.find((l) => l.conviteId === "a")?.elegivel).toBe(false);
    const original = await repo.transacao(t, (tx) =>
      tx.obter<{ proposta: { totalCentavos: number } }>("compras_convite", "a", e),
    );
    expect(original?.proposta.totalCentavos).toBe(22000);
    const leitura = consulta.documentos[0]?.leitura;
    if (!leitura) throw Error("Leitura ausente");
    await expect(novo.revisarLeitura(t, leitura.id, "curta", "u")).rejects.toThrow();
    await novo.revisarLeitura(
      t,
      leitura.id,
      "Extração incorreta conferida no original, revisão manual necessária",
      "u",
    );
    expect((await novo.consultar(t, s)).documentos[0]?.leitura?.revisaoManual?.autor).toBe("u");
    const revisada = await novo.analisar(t, { solicitacaoId: s, pesos }, "u");
    expect(revisada.linhas.find((l) => l.conviteId === "a")?.elegivel).toBe(true);
    expect(revisada.linhas.find((l) => l.conviteId === "a")?.documentosConferidosIa).toBe(false);
  });
  it("não salva leitura se o convite foi revogado durante o modelo", async () => {
    const { deps, repo } = await preparar();
    const novo = criarDecisaoPropostasRegionais({
      ...deps,
      baixar: async () => ({
        id: "anexo-a",
        nome: "proposta.pdf",
        hash: "hash-a",
        mime: "application/pdf" as const,
        bytes: 1,
        em: "2026-11-12",
        conteudoBase64: "AA==",
      }),
      extrator: async () => {
        await repo.transacao(t, async (tx) => {
          const c = await tx.obter<{ estado: string }>("compras_convite", "a", e);
          if (!c) throw Error("Fixture");
          c.estado = "revogado";
          await tx.salvar("compras_convite", "a", e, c);
        });
        return { modeloId: "teste", texto: '{"campos":[]}' };
      },
    });
    await expect(novo.lerAnexo(t, "a", "anexo-a", "u")).rejects.toThrow(/mudou/);
    expect((await novo.consultar(t, s)).documentos[0]?.leitura).toBeNull();
  });
});

it("associação manual é auditada, isolada e invalida a aprovação anterior", async () => {
  const { deps, repo } = await preparar();
  const service = criarDecisaoPropostasRegionais({
    ...deps,
    baixar: async () => ({
      id: "anexo-a",
      nome: "p.pdf",
      hash: "hash-a",
      mime: "application/pdf" as const,
      bytes: 1,
      em: "2026-11-12",
      conteudoBase64: "AA==",
    }),
    extrator: async () => ({
      modeloId: "teste",
      paginas: 1,
      texto: JSON.stringify({
        campos: [],
        itens: [
          {
            descricao: "Material abreviado",
            quantidade: 3,
            unidade: "un",
            marca: "Marca",
            precoUnitarioCentavos: 10000,
            pagina: 1,
            trecho: "Material abreviado 3 un Marca R$ 100,00",
          },
        ],
      }),
    }),
  });
  const leitura = await service.lerAnexo(t, "a", "anexo-a", "u");
  const antes = await service.consultar(t, s);
  expect(antes.comparacaoDetalhada[0]?.pendencias.join()).toContain("associação");
  await expect(service.vincularItem("outro-tenant", leitura.id, 0, 0, "u")).rejects.toThrow();
  await expect(service.vincularItem(t, leitura.id, 0, 99, "u")).rejects.toThrow();
  await service.vincularItem(t, leitura.id, 0, 0, "u");
  const depois = await service.consultar(t, s);
  expect(depois.assinaturaAtual).not.toBe(antes.assinaturaAtual);
  expect(depois.comparacaoDetalhada[0]?.divergencias.join()).toContain("quantidade");
  expect(depois.documentos[0]?.leitura?.vinculosItens?.[0]?.autor).toBe("u");
  deps.modelo.mockResolvedValueOnce({
    texto: '{"recomendado":"P2","evidencias":["custo_total"]}',
    provedorId: "teste",
    modeloId: "teste",
    custoCentavos: 1,
  });
  const a = await service.analisar(t, { solicitacaoId: s, pesos }, "u");
  expect(a.recomendadoId).toBe("b");
  expect(
    (await repo.transacao(t, (tx) => tx.listar<{ tipo: string }>("compras_regionais_auditoria", e))).some(
      (x) => x.tipo === "item_documental_associado",
    ),
  ).toBe(true);
});

it("rejeita página inexistente sem salvar evidência", async () => {
  const { deps } = await preparar();
  const service = criarDecisaoPropostasRegionais({
    ...deps,
    baixar: async () => ({
      id: "anexo-a",
      nome: "p.pdf",
      hash: "hash-a",
      mime: "application/pdf" as const,
      bytes: 1,
      em: "2026-11-12",
      conteudoBase64: "AA==",
    }),
    extrator: async () => ({
      modeloId: "teste",
      paginas: 1,
      texto: JSON.stringify({ campos: [], pagamento: { texto: "30 dias", pagina: 2, trecho: "Pagamento: 30 dias" } }),
    }),
  });
  await expect(service.lerAnexo(t, "a", "anexo-a", "u")).rejects.toThrow(/evidências/);
  expect((await service.consultar(t, s)).documentos[0]?.leitura).toBeNull();
});

it("correção pendente invalida aprovação anterior e impede recomendar a versão aguardando reenvio", async () => {
  const { service, repo } = await preparar();
  const a = await service.analisar(t, { solicitacaoId: s, pesos }, "equipe");
  const ap = await service.aprovar(
    t,
    {
      analiseId: a.id,
      conviteId: "a",
      justificativa: "Conferência técnica anterior",
      documentosConferidos: true,
      equivalenciaConfirmada: true,
      freteConfirmado: true,
    },
    "equipe",
  );
  await repo.transacao(t, async (tx) => {
    for (const id of ["a", "b"]) {
      const c = await tx.obter<Record<string, unknown>>("compras_convite", id, e);
      await tx.salvar("compras_convite", id, e, { ...c, correcao: { id: "correcao", estado: "pendente", versao: 1 } });
    }
  });
  await expect(service.gerarPedido(t, ap.id, "equipe")).rejects.toThrow();
  await expect(service.analisar(t, { solicitacaoId: s, pesos }, "equipe")).rejects.toThrow(/Nenhuma proposta/);
});
