import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { MesaCredito } from "./credito.ts";
import { ServicoPortal } from "./index.ts";

const e = {
  tenant: "00000000-0000-4000-8000-000000000001",
  empresa: "00000000-0000-4000-8000-000000000011",
  ator: "analista",
};
async function preparar(agora = new Date("2026-10-22T12:00:00Z")) {
  const repo = new RegistrosMemoria();
  const portal = new ServicoPortal(repo, false);
  const { cliente, codigo } = await portal.convidar(e, {
    nome: "Cliente fictício de crédito",
    login: "credito-ficticio",
    papel: "comprador",
  });
  const mesa = new MesaCredito(repo, false, () => agora);
  const d = await mesa.criar(e, {
    clienteId: cliente.id,
    produto: "imobiliario",
    referencia: "Imóvel fictício",
    responsavel: "Equipe de crédito",
    prazo: "2026-11-10",
    valorBemCentavos: 30000000,
    entradaCentavos: 6000000,
    rendaCentavos: 1000000,
    compromissosCentavos: 100000,
    limiteComprometimento: 30,
  });
  return { mesa, d, repo, portal, cliente, codigo };
}
describe("Mesa de crédito", () => {
  it("isola empresa e tenant e impede atualizações concorrentes", async () => {
    const { mesa, d } = await preparar();
    expect(await mesa.listar({ ...e, empresa: "00000000-0000-4000-8000-000000000012" })).toEqual([]);
    expect(await mesa.listar({ ...e, tenant: "00000000-0000-4000-8000-000000000002" })).toEqual([]);
    await expect(
      mesa.comandar({ ...e, empresa: "outra" }, d.id, {
        versao: 1,
        acao: "cancelar",
        evidencia: "Solicitação fictícia cancelada",
      }),
    ).rejects.toThrow("disponível");
    const cmd = { versao: 1, acao: "cancelar" as const, evidencia: "Solicitação fictícia cancelada" };
    const r = await Promise.allSettled([mesa.comandar(e, d.id, cmd), mesa.comandar(e, d.id, cmd)]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  });
  it("exige documentos e parecer, impede autoaprovação e mantém histórico", async () => {
    const { mesa, d } = await preparar();
    await expect(
      mesa.comandar(e, d.id, { versao: 1, acao: "parecer", evidencia: "Parecer fictício favorável" }),
    ).rejects.toThrow("document");
    let atual = d;
    for (const item of d.documentos)
      atual = await mesa.comandar(e, d.id, {
        versao: atual.versao,
        acao: "documento",
        item: item.tipo,
        situacao: "conferido",
        evidencia: "Conferência fictícia manual",
      });
    atual = await mesa.comandar(e, d.id, {
      versao: atual.versao,
      acao: "parecer",
      evidencia: "Parecer fictício favorável",
    });
    await expect(
      mesa.comandar(e, d.id, {
        versao: atual.versao,
        acao: "revisar",
        resultado: "aprovar",
        evidencia: "Revisão fictícia independente",
      }),
    ).rejects.toThrow("outra pessoa");
    atual = await mesa.comandar({ ...e, ator: "revisor" }, d.id, {
      versao: atual.versao,
      acao: "revisar",
      resultado: "aprovar",
      evidencia: "Revisão fictícia independente",
    });
    expect(atual.situacao).toBe("aprovada_internamente");
    expect(atual.historico).toHaveLength(7);
  });
  it("não registra decisão externa sem envio, protocolo e validade; liberação exige contrato", async () => {
    const { mesa, d } = await preparar();
    await expect(
      mesa.comandar(e, d.id, {
        versao: 1,
        acao: "instituicao",
        instituicao: "Banco fictício",
        situacao: "enviada",
        protocolo: "FICT-1",
        evidencia: "Envio fictício documentado",
      }),
    ).rejects.toThrow("interna");
    await expect(
      mesa.comandar(e, d.id, {
        versao: 1,
        acao: "instituicao",
        instituicao: "Banco fictício",
        situacao: "aprovada",
        protocolo: "",
        evidencia: "Decisão fictícia registrada",
      }),
    ).rejects.toThrow();
  });
  it("produção recusa memória", async () => {
    const { repo } = await preparar();
    await expect(new MesaCredito(repo, true).listar(e)).rejects.toThrow("persistência");
  });
});

it("preserva condições e permite contratar até o fim da data válida em Tangará", async () => {
  const { mesa, d } = await preparar(new Date("2026-12-02T02:59:00Z"));
  let atual = d;
  for (const item of d.documentos)
    atual = await mesa.comandar(e, d.id, {
      versao: atual.versao,
      acao: "documento",
      item: item.tipo,
      situacao: "conferido",
      evidencia: "Conferência fictícia dos documentos",
    });
  atual = await mesa.comandar(e, d.id, {
    versao: atual.versao,
    acao: "parecer",
    evidencia: "Análise fictícia com parecer favorável",
  });
  atual = await mesa.comandar({ ...e, ator: "revisor" }, d.id, {
    versao: atual.versao,
    acao: "revisar",
    resultado: "aprovar",
    evidencia: "Revisão independente fictícia favorável",
  });
  const externo = {
    acao: "instituicao" as const,
    instituicao: "Banco fictício",
    protocolo: "FICT-123",
    evidencia: "Operação fictícia registrada por conferência humana",
  };
  await expect(
    mesa.comandar(e, d.id, { ...externo, versao: atual.versao, situacao: "enviada", seguroMensalCentavos: 12000 }),
  ).rejects.toThrow("apenas no retorno");
  atual = await mesa.comandar(e, d.id, { ...externo, versao: atual.versao, situacao: "enviada" });
  await expect(mesa.comandar(e, d.id, { ...externo, versao: atual.versao, situacao: "liberada" })).rejects.toThrow(
    "Transição",
  );
  await expect(mesa.comandar(e, d.id, { ...externo, versao: atual.versao, situacao: "aprovada" })).rejects.toThrow(
    "validade",
  );
  atual = await mesa.comandar(e, d.id, {
    ...externo,
    versao: atual.versao,
    situacao: "aprovada",
    validade: "2026-12-01",
    valorAprovadoCentavos: 24000000,
    parcelaCentavos: 250000,
    entradaExigidaCentavos: 6000000,
    totalAPagarCentavos: 41000000,
    seguroMensalCentavos: 12000,
    tarifasCentavos: 0,
    exigenciasDocumentais: "Comprovante fictício de renda",
    prazoMeses: 360,
    taxaAnual: 10,
    cetAnual: 12,
    indexador: "tr",
    amortizacao: "sac",
  });
  atual = await mesa.comandar(e, d.id, { ...externo, versao: atual.versao, situacao: "contratada" });
  await expect(
    mesa.comandar(e, d.id, { versao: atual.versao, acao: "cancelar", evidencia: "Tentativa fictícia de encerramento" }),
  ).rejects.toThrow("externas");
  atual = await mesa.comandar(e, d.id, { ...externo, versao: atual.versao, situacao: "liberada" });
  expect(atual.instituicoes[0]).toMatchObject({
    situacao: "liberada",
    entradaExigidaCentavos: 6000000,
    totalAPagarCentavos: 41000000,
    seguroMensalCentavos: 12000,
    tarifasCentavos: 0,
    exigenciasDocumentais: "Comprovante fictício de renda",
    valorAprovadoCentavos: 24000000,
    cetAnual: 12,
    indexador: "tr",
    amortizacao: "sac",
  });
  expect(atual.historico.at(-1)?.evidencia).toContain("FICT-123");
});
it("documento de outro cliente não entra no dossiê e falha não altera versão", async () => {
  const { mesa, d, repo } = await preparar();
  const doc = "00000000-0000-4000-8000-000000000055";
  await repo.transacao(e.tenant, (tx) =>
    tx.salvar("documento", doc, e.empresa, { empresa: e.empresa, clienteId: "outro" }),
  );
  await expect(
    mesa.comandar(e, d.id, {
      acao: "documento",
      versao: 1,
      item: "renda",
      situacao: "conferido",
      documentoId: doc,
      evidencia: "Evidência fictícia de outro cliente",
    }),
  ).rejects.toThrow("Documento");
  expect((await mesa.listar(e))[0]?.versao).toBe(1);
});

it("cliente acompanha etapas sem receber parecer, renda ou notas internas", async () => {
  const { mesa, d, portal, codigo } = await preparar();
  await portal.ativar(e.tenant, e.empresa, codigo, "Senha-cliente-ficticia-credito");
  const login = await portal.entrar(e.tenant, e.empresa, "credito-ficticio", "Senha-cliente-ficticia-credito");
  await mesa.comandar(e, d.id, {
    versao: 1,
    acao: "anotar",
    evidencia: "Nota interna fictícia restrita à equipe financeira",
  });
  const painel = await portal.painel((await portal.validar(login!.token))!);
  expect(painel.creditos).toHaveLength(1);
  expect(JSON.stringify(painel.creditos)).not.toContain("Nota interna");
  expect(painel.creditos[0]).not.toHaveProperty("rendaCentavos");
});
it("alteração cadastral exige nova conferência dos documentos", async () => {
  const { mesa, d } = await preparar();
  const atual = await mesa.comandar(e, d.id, {
    versao: 1,
    acao: "documento",
    item: "renda",
    situacao: "conferido",
    evidencia: "Renda fictícia inicialmente conferida",
  });
  const {
    id: _,
    empresa: __,
    criadoPor: ___,
    criadoEm: ____,
    atualizadoEm: _____,
    versao: ______,
    situacao: _______,
    documentos: ________,
    parecer: _________,
    instituicoes: __________,
    historico: ___________,
    ...dados
  } = d;
  const editado = await mesa.comandar(e, d.id, {
    versao: atual.versao,
    acao: "editar",
    evidencia: "Renda fictícia alterada após atualização",
    dados: { ...dados, rendaCentavos: 1200000 },
  });
  expect(editado.documentos.every((x) => x.situacao === "pendente")).toBe(true);
  await expect(
    mesa.comandar(e, d.id, {
      versao: editado.versao,
      acao: "parecer",
      evidencia: "Parecer fictício sem nova conferência",
    }),
  ).rejects.toThrow("documentação");
});

it("vincula solicitação do mesmo cliente uma única vez", async () => {
  const { mesa, d, repo } = await preparar();
  const origem = "00000000-0000-4000-8000-000000000077";
  await repo.transacao(e.tenant, (tx) =>
    tx.salvar("proposta", origem, e.empresa, { empresa: e.empresa, clienteId: d.clienteId }),
  );
  const dados = {
    clienteId: d.clienteId,
    produto: "imobiliario" as const,
    referencia: "Solicitação fictícia vinculada",
    responsavel: "Equipe fictícia",
    prazo: "2026-12-01",
    valorBemCentavos: 30000000,
    entradaCentavos: 6000000,
    rendaCentavos: 1000000,
    compromissosCentavos: 0,
    limiteComprometimento: 30,
    propostaOrigemId: origem,
  };
  expect((await mesa.criar(e, dados)).propostaOrigemId).toBe(origem);
  await expect(mesa.criar(e, dados)).rejects.toThrow("já possui");
  await expect(mesa.criar({ ...e, empresa: "00000000-0000-4000-8000-000000000099" }, dados)).rejects.toThrow("Cliente");
});

describe("Modalidades sem garantia", () => {
  it.each(["emprestimo_pessoal", "capital_giro", "consignado"] as const)(
    "cria %s com checklist apropriado e evidência de dispensa",
    async (produto) => {
      const { mesa, cliente } = await preparar();
      const d = await mesa.criar(e, {
        clienteId: cliente.id,
        produto,
        referencia: "Operação fictícia",
        responsavel: "Equipe financeira",
        prazo: "2026-11-10",
        valorBemCentavos: 1200000,
        entradaCentavos: 0,
        rendaCentavos: 500000,
        compromissosCentavos: 0,
        limiteComprometimento: 30,
      });
      expect(d.documentos.find((x) => x.tipo === "imovel")?.situacao).toBe("dispensado");
      expect(d.documentos.find((x) => x.tipo === "imovel")?.evidencia).toContain("sem garantia");
      expect(d.situacao).toBe("documentacao");
      await expect(
        mesa.comandar(e, d.id, { versao: d.versao, acao: "parecer", evidencia: "Análise fictícia sem documentação" }),
      ).rejects.toThrow();
    },
  );
});

it("empréstimo sem garantia não aceita entrada fictícia", async () => {
  const { mesa, cliente } = await preparar();
  await expect(
    mesa.criar(e, {
      clienteId: cliente.id,
      produto: "emprestimo_pessoal",
      referencia: "Operação fictícia",
      responsavel: "Equipe fictícia",
      prazo: "2026-12-01",
      valorBemCentavos: 1200000,
      entradaCentavos: 10000,
      rendaCentavos: 500000,
      compromissosCentavos: 0,
      limiteComprometimento: 30,
    }),
  ).rejects.toThrow("entrada");
});
