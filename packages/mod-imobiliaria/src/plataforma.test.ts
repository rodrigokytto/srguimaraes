import { type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { agenteRevisor, descricaoPelaFicha } from "./agentes.ts";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { criarModuloImobiliaria } from "./index.ts";
import {
  funilSite,
  problemasAcervo,
  processosImobiliaria,
  procuraOferta,
  type RegistroBusca,
  resumoAcervo,
} from "./inteligencia.ts";
import { RepositorioMemoria } from "./repositorio.ts";
import type { Imovel, Lead } from "./tipos.ts";

const agora = new Date("2026-10-21T12:00:00Z");

function montar(
  opcoes: {
    redigir?: (t: string, p: string) => Promise<string>;
    historicoVendas?: import("./index.ts").OpcoesModuloImobiliaria["historicoVendas"];
  } = {},
) {
  const repo = new RepositorioMemoria({ sites: [siteGuimaraes()], imoveis: imoveisDemonstracao(agora) });
  let n = 0;
  let relogio = agora.getTime();
  const imob = criarModuloImobiliaria({
    validarResponsavel: async () => true,
    repositorio: repo,
    agora: () => new Date(relogio),
    gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
    redigir: opcoes.redigir,
    historicoVendas: opcoes.historicoVendas,
  });
  const ctx = (tenantId: string | null, permissoes: string[]): ContextoPlataforma => ({
    tenantId,
    usuarioId: "rodrigo",
    permissoes: new Set(permissoes),
    db: null,
    eventos: null as never,
    servicos: new RegistroServicos(),
  });
  const chamador = criarChamador(imob.router);
  return {
    repo,
    avancar: (ms: number) => (relogio += ms),
    visitante: chamador(ctx(null, [])),
    equipe: chamador(ctx(DEMO_TENANT, ["*"])),
    leitor: chamador(ctx(DEMO_TENANT, ["imobiliaria.ler"])),
    outro: chamador(ctx("00000000-0000-4000-8000-000000000099", ["*"])),
  };
}

const pedido = {
  site: "guimaraes",
  nome: "Mariana Alves",
  telefone: "(65) 99999-1234",
  consentimentoContato: true as const,
};

describe("inteligência do acervo", () => {
  const imoveis = imoveisDemonstracao(agora);

  it("reconcilia estoque e finalidades sem somar duas vezes um imóvel", () => {
    const base = imoveis[0]!;
    const resumo = resumoAcervo([
      { ...base, id: "venda", status: "publicado", finalidades: ["venda"] },
      { ...base, id: "aluguel", status: "publicado", finalidades: ["aluguel"] },
      { ...base, id: "ambos", status: "reservado", finalidades: ["venda", "aluguel"] },
      { ...base, id: "vendido", status: "vendido", finalidades: ["venda"] },
      { ...base, id: "rascunho", status: "rascunho", finalidades: ["aluguel"] },
    ]);
    expect(resumo).toMatchObject({
      total: 3,
      venda: 2,
      aluguel: 2,
      conciliacao: {
        cadastrados: 5,
        visiveis: 3,
        publicados: 2,
        reservados: 1,
        foraDoSite: 2,
        somenteVenda: 1,
        somenteAluguel: 1,
        vendaEAluguel: 1,
      },
    });
    expect(resumo.venda + resumo.aluguel - resumo.conciliacao.vendaEAluguel).toBe(resumo.total);
    expect(resumoAcervo([]).conciliacao).toMatchObject({ cadastrados: 0, visiveis: 0, foraDoSite: 0 });
  });

  it("conta os problemas do acervo só entre os visíveis", () => {
    const p = problemasAcervo(imoveis, agora);
    const fotos = p.find((x) => x.chave === "poucas_fotos")!;
    expect(fotos.quantidade).toBe(
      imoveis.filter((i) => ["publicado", "reservado"].includes(i.status) && i.fotos.length < 5).length,
    );
    expect(fotos.exemplos.length).toBeLessThanOrEqual(8);
  });

  it("agrupa buscas iguais e aponta onde falta oferta", () => {
    const b = (texto: string | null, filtros: RegistroBusca["filtros"], total: number): RegistroBusca => ({
      id: Math.random().toString(),
      tenantId: DEMO_TENANT,
      empresaId: "e",
      texto,
      filtros,
      total,
      criadoEm: agora,
    });
    const linhas = procuraOferta(
      [
        b("Casa com piscina", { tipos: ["casa"], caracteristicas: ["Piscina"] }, 1),
        b("casa com  piscina", { tipos: ["casa"], caracteristicas: ["Piscina"] }, 1),
        b(null, { tipos: ["fazenda"], precoMax: 10_000 }, 0),
        b(null, {}, 21),
      ],
      imoveis,
    );
    expect(linhas).toHaveLength(2);
    expect(linhas[0]!.buscas).toBe(2);
    const fazenda = linhas.find((l) => l.frase.includes("fazenda"))!;
    expect(fazenda.oferta).toBe(0);
    expect(fazenda.situacao).toBe("falta");
  });

  it("monta o funil e os processos a partir dos pedidos", () => {
    const lead = (status: Lead["status"], horas: number, tipo: Lead["tipo"] = "visita"): Lead => ({
      id: Math.random().toString(),
      protocolo: "CN-1",
      tenantId: DEMO_TENANT,
      empresaId: "e",
      tipo,
      status,
      imovelId: null,
      imovelCodigo: null,
      nome: "A",
      telefone: "+5565999999999",
      email: null,
      mensagem: null,
      visita: null,
      proposta: null,
      encomenda: null,
      anuncio: null,
      consentimentoContato: true,
      consentimentoGrupo: false,
      origem: "site",
      utm: null,
      responsavelId: null,
      observacoesInternas: null,
      criadoEm: new Date(agora.getTime() - horas * 3_600_000),
      atualizadoEm: new Date(agora.getTime() - horas * 3_600_000),
    });
    const leads = [
      lead("novo", 5),
      lead("novo", 1),
      lead("visita_agendada", 10),
      lead("ganho", 50),
      lead("novo", 30, "anunciar"),
    ];
    const funil = funilSite([], 120, leads);
    expect(funil.map((f) => f.quantidade)).toEqual([0, 120, 4, 2, 1, 1]);
    const [venda, , captacao] = processosImobiliaria(leads, agora);
    expect(venda!.etapas[0]).toMatchObject({ quantidade: 2, atrasados: 1 });
    expect(venda!.gargalo).toBe("novo");
    expect(captacao!.etapas[0]).toMatchObject({ quantidade: 1, atrasados: 1 });
  });

  it("escreve a descrição só com o que está na ficha", () => {
    const i = imoveis.find((x) => x.codigo === "CA2615")!;
    const texto = descricaoPelaFicha({ ...i, descricao: "" } as Imovel, siteGuimaraes());
    expect(texto).toContain("Casa à venda");
    expect(texto).toContain("3 quartos");
    expect(texto).not.toContain(i.enderecoPrivado ?? "§§§");
  });

  it("revisor monta uma lista por semana", () => {
    const ctx = {
      site: siteGuimaraes(),
      imoveis: imoveis.map((i) => ({ ...i, fotos: i.fotos.slice(0, 2) })),
      leads: [],
      agora,
      jaSugeridas: new Set<string>(),
    };
    const [lista] = agenteRevisor(ctx);
    expect(lista!.chave).toBe("revisao:2026-10-18");
    expect(agenteRevisor({ ...ctx, jaSugeridas: new Set([lista!.chave]) })).toHaveLength(0);
  });
});

describe("plataforma da imobiliária", () => {
  it("só a equipe do tenant vê a plataforma", async () => {
    const { visitante, outro } = montar();
    await expect(visitante.admin.plataforma.hoje({ site: "guimaraes" })).rejects.toThrow();
    await expect(outro.admin.plataforma.hoje({ site: "guimaraes" })).rejects.toThrow(/outro cliente/);
  });

  it("registra a busca do site sem contar duas vezes", async () => {
    const { visitante, repo, avancar } = montar();
    await visitante.publico.registrarBusca({
      site: "guimaraes",
      eventoId: "10000000-0000-4000-a000-000000000010",
      texto: "casa com piscina",
      filtros: { tipos: ["casa"], caracteristicas: ["Piscina"] },
    });
    await visitante.publico.registrarBusca({
      site: "guimaraes",
      eventoId: "10000000-0000-4000-a000-000000000010",
      filtros: { tipos: ["casa"], caracteristicas: ["Piscina"], pagina: 1 },
    });
    expect(repo.buscas).toHaveLength(1);
    expect(repo.buscas[0]!.texto).toBe("casa com piscina");
    avancar(60_000);
    await visitante.publico.registrarBusca({
      site: "guimaraes",
      filtros: { tipos: ["casa"], caracteristicas: ["Piscina"] },
    });
    expect(repo.buscas).toHaveLength(2);
  });

  it("Rodada explícita prepara resposta; revisão não declara envio", async () => {
    const { visitante, equipe, repo } = montar();
    const imovel = [...repo.imoveis.values()].find((i) => i.status === "publicado")!;
    await visitante.publico.enviarPedido({
      ...pedido,
      tipo: "visita",
      imovel: imovel.codigo,
      visita: { data: "2026-10-24", periodo: "manha" },
    });
    await equipe.admin.plataforma.agentes.executar({ site: "guimaraes" });
    const hoje = await equipe.admin.plataforma.hoje({ site: "guimaraes" });
    expect(hoje.pedidos.novos).toBe(1);
    expect(hoje.agentes.pendentes).toBeGreaterThan(0);
    const resposta = hoje.fila.find((s) => s.tipo === "responder")!;
    expect(resposta.proposta.mensagem).toContain("Olá, Mariana!");
    expect(resposta.proposta.mensagem).toContain("24/10/2026, de manhã");
    expect(resposta.proposta.whatsapp).toMatch(/^https:\/\/wa\.me\/5565999991234\?text=/);

    const decidida = await equipe.admin.plataforma.sugestoes.decidir({
      site: "guimaraes",
      id: resposta.id,
      decisao: "aprovar",
    });
    expect(decidida.status).toBe("aprovada");
    const [lead] = await repo.listarLeads(DEMO_TENANT, imovel.empresaId);
    expect(lead!.status).toBe("novo");
    expect(lead!.observacoesInternas).toBeNull();
    await expect(
      equipe.admin.plataforma.sugestoes.decidir({ site: "guimaraes", id: resposta.id, decisao: "aprovar" }),
    ).rejects.toThrow(/já foi decidida/);
  });

  it("Hoje expõe prioridades apenas com leitura de pedidos e recalcula após encerramento", async () => {
    const { visitante, equipe, leitor, repo, avancar } = montar();
    const criado = await visitante.publico.enviarPedido({ ...pedido, tipo: "contato" });
    const salvo = [...repo.leads.values()].find((l) => l.protocolo === criado.protocolo)!;
    avancar(3 * 3_600_000);
    const contexto = await equipe.admin.plataforma.contextoPedido({ site: "guimaraes", id: salvo.id });
    expect(contexto.pedido.protocolo).toBe(criado.protocolo);
    await expect(leitor.admin.plataforma.contextoPedido({ site: "guimaraes", id: salvo.id })).rejects.toThrow();
    const hoje = await equipe.admin.plataforma.hoje({ site: "guimaraes" });
    expect(hoje.decisoes?.itens[0]).toMatchObject({ pedidoId: salvo.id, urgencia: "alta" });
    expect((await leitor.admin.plataforma.hoje({ site: "guimaraes" })).decisoes).toBeNull();
    await equipe.admin.pedidos.atualizar({ site: "guimaraes", id: salvo.id, responsavelId: "Equipe teste" });
    expect((await equipe.admin.plataforma.hoje({ site: "guimaraes" })).decisoes?.itens[0]?.responsavelId).toBe(
      "Equipe teste",
    );
    const lead = await repo.obterLead(DEMO_TENANT, salvo.id);
    await repo.salvarLead({ ...lead!, status: "ganho" });
    expect((await equipe.admin.plataforma.hoje({ site: "guimaraes" })).decisoes?.total).toBe(0);
  });

  it("agenda próxima ação, prioriza vencimento e recusa conclusão de versão substituída", async () => {
    const { visitante, equipe, leitor, outro, repo, avancar } = montar();
    const criado = await visitante.publico.enviarPedido({ ...pedido, tipo: "contato" });
    const lead = [...repo.leads.values()].find((l) => l.protocolo === criado.protocolo)!;
    const entrada = {
      site: "guimaraes",
      id: lead.id,
      descricao: "Conferir opções com a equipe",
      prazo: "2026-10-21T13:00:00Z",
    };
    await expect(leitor.admin.pedidos.agendarAcao(entrada)).rejects.toThrow();
    await expect(outro.admin.pedidos.agendarAcao(entrada)).rejects.toThrow();
    await expect(equipe.admin.pedidos.agendarAcao({ ...entrada, prazo: "2026-10-20T13:00:00Z" })).rejects.toThrow(
      /futuro/,
    );
    const a = await equipe.admin.pedidos.agendarAcao(entrada);
    avancar(2 * 3_600_000);
    expect((await equipe.admin.plataforma.hoje({ site: "guimaraes" })).decisoes?.itens[0]?.regra).toBe("acao_vencida");
    const b = await equipe.admin.pedidos.agendarAcao({ ...entrada, prazo: "2026-10-22T14:00:00Z" });
    await expect(
      equipe.admin.pedidos.concluirAcao({ site: "guimaraes", id: lead.id, acaoId: a.proximaAcao!.id }),
    ).rejects.toThrow(/substituída/);
    const c = await equipe.admin.pedidos.concluirAcao({ site: "guimaraes", id: lead.id, acaoId: b.proximaAcao!.id });
    expect(c.proximaAcao?.concluidaEm).toEqual(new Date("2026-10-21T14:00:00Z"));
    expect(c.status).toBe("novo");
    await equipe.admin.pedidos.atualizar({
      site: "guimaraes",
      id: lead.id,
      status: "ganho",
      imovelCodigo: "CN-100",
      valorFechamento: 250000,
    });
    await expect(equipe.admin.pedidos.agendarAcao(entrada)).rejects.toThrow(/encerrado/);
  });

  it("não repete sugestão na rodada seguinte", async () => {
    const { equipe } = montar();
    const primeira = await equipe.admin.plataforma.agentes.executar({ site: "guimaraes" });
    const segunda = await equipe.admin.plataforma.agentes.executar({ site: "guimaraes" });
    expect(primeira.reduce((a, e) => a + e.novas, 0)).toBeGreaterThan(0);
    expect(segunda.find((e) => e.agente === "revisor")!.novas).toBe(0);
    expect(segunda.find((e) => e.agente === "atendente")!.novas).toBe(0);
  });

  it("redator usa a IA quando ligada e grava a descrição aprovada (com edição)", async () => {
    const pedidos: string[] = [];
    const { equipe, repo } = montar({
      redigir: async (_t, p) => {
        pedidos.push(p);
        return "Texto escrito pela IA. ".repeat(20);
      },
    });
    const alvo = [...repo.imoveis.values()].find((i) => i.status === "publicado")!;
    alvo.descricao = `${"Casa boa.".padEnd(80, " ")}.`;
    alvo.visualizacoes = 9999;
    await equipe.admin.plataforma.agentes.executar({ site: "guimaraes", agente: "redator" });
    const lista = await equipe.admin.plataforma.sugestoes.listar({ site: "guimaraes", agente: "redator" });
    const sug = lista.find((s) => s.imovelId === alvo.id)!;
    expect(sug.origem).toBe("ia");
    expect(pedidos.some((p) => p.includes(alvo.codigo) && !p.includes(alvo.enderecoPrivado ?? "§§§"))).toBe(true);
    const editado = "Casa ampla e iluminada, com quintal e área gourmet, pronta para morar. Agende sua visita.";
    await equipe.admin.plataforma.sugestoes.decidir({
      site: "guimaraes",
      id: sug.id,
      decisao: "aprovar",
      descricao: editado,
    });
    expect(repo.imoveis.get(alvo.id)!.descricao).toBe(editado);
  });

  it("sem IA o redator monta o texto pela ficha, e erro da IA não para a rodada", async () => {
    const { equipe } = montar({
      redigir: async () => {
        throw new Error("sem crédito");
      },
    });
    const [exec] = await equipe.admin.plataforma.agentes.executar({ site: "guimaraes", agente: "redator" });
    expect(exec!.erro).toBeNull();
    const lista = await equipe.admin.plataforma.sugestoes.listar({ site: "guimaraes", agente: "redator" });
    expect(lista.every((s) => s.origem === "regra")).toBe(true);
  });

  it("agente desligado não roda na rodada automática", async () => {
    const { equipe } = montar();
    await equipe.admin.plataforma.agentes.alternar({ site: "guimaraes", agente: "redator", ligado: false });
    const execs = await equipe.admin.plataforma.agentes.executar({ site: "guimaraes" });
    expect(execs.map((e) => e.agente)).not.toContain("redator");
    const { agentes } = await equipe.admin.plataforma.agentes.listar({ site: "guimaraes" });
    expect(agentes.find((a) => a.id === "redator")!.ligado).toBe(false);
  });

  it("quem só lê não aprova sugestão", async () => {
    const { equipe, leitor } = montar();
    await equipe.admin.plataforma.agentes.executar({ site: "guimaraes" });
    const [s] = await leitor.admin.plataforma.sugestoes.listar({ site: "guimaraes", status: ["pendente"] });
    await expect(
      leitor.admin.plataforma.sugestoes.decidir({ site: "guimaraes", id: s!.id, decisao: "aprovar" }),
    ).rejects.toThrow();
  });

  it("decisão em lote: cada sugestão é decidida e auditada individualmente", async () => {
    const { equipe, leitor, outro, repo } = montar();
    await equipe.admin.plataforma.agentes.executar({ site: "guimaraes" });
    const pendentes = (
      await equipe.admin.plataforma.sugestoes.listar({ site: "guimaraes", status: ["pendente"] })
    ).slice(0, 3);
    expect(pendentes.length).toBeGreaterThanOrEqual(2);
    const ids = pendentes.map((s) => s.id);
    await expect(
      leitor.admin.plataforma.sugestoes.decidirLote({ site: "guimaraes", ids, decisao: "recusar" }),
    ).rejects.toThrow();
    await expect(
      outro.admin.plataforma.sugestoes.decidirLote({ site: "guimaraes", ids, decisao: "recusar" }),
    ).rejects.toThrow(/outro cliente/);
    await equipe.admin.plataforma.sugestoes.decidir({ site: "guimaraes", id: ids[0]!, decisao: "recusar" });
    const r = await equipe.admin.plataforma.sugestoes.decidirLote({ site: "guimaraes", ids, decisao: "recusar" });
    expect(r.decididas).toBe(ids.length - 1);
    expect(r.resultados[0]).toMatchObject({ id: ids[0], ok: false, erro: "Esta sugestão já foi decidida." });
    const empresaId = pendentes[0]!.empresaId;
    const auditoria = await repo.listarAuditoria(DEMO_TENANT, empresaId, 1000);
    for (const id of ids.slice(1)) {
      expect(auditoria.filter((a) => a.alvo === id)).toHaveLength(1);
      expect((await repo.obterSugestao(DEMO_TENANT, id))!.status).toBe("recusada");
    }
  });

  it("Site e portais traz acervo, procura, funil e portais", async () => {
    const { equipe, visitante } = montar();
    await visitante.publico.registrarBusca({
      site: "guimaraes",
      texto: "fazenda até 10 mil",
      filtros: { tipos: ["fazenda"], precoMax: 10_000 },
    });
    const r = await equipe.admin.plataforma.site({ site: "guimaraes" });
    expect(r.resumo.total).toBeGreaterThan(0);
    expect(r.periodo).toEqual({
      desde: new Date(+agora - 30 * 86400000).toISOString(),
      ate: agora.toISOString(),
      criterio: "janela_movel",
    });
    const hoje = await equipe.admin.plataforma.hoje({ site: "guimaraes" });
    expect(hoje.acervo.conciliacao).toEqual(r.resumo.conciliacao);
    expect(r.procura[0]).toMatchObject({ frase: "fazenda até 10 mil", oferta: 0, situacao: "falta" });
    expect(r.buscas).toEqual({ total: 1, semResultado: 1, escritas: 1 });
    expect(r.funil[0]!.quantidade).toBe(1);
    expect(r.portais.noFeed + r.portais.foraDoFeed.length).toBe(r.resumo.total);
  });
});

describe("acesso ao radar de demanda", () => {
  it("recusa visitante e outro tenant e valida cidade", async () => {
    const { visitante, outro, equipe } = montar();
    await expect(visitante.admin.plataforma.demanda({ site: "guimaraes" })).rejects.toThrow();
    await expect(outro.admin.plataforma.demanda({ site: "guimaraes" })).rejects.toThrow();
    await expect(
      equipe.admin.plataforma.demanda({ site: "guimaraes", cidade: "cidade inválida" as never }),
    ).rejects.toThrow();
  });
  it("perfil de leitura não acessa pedidos nem os agrega silenciosamente", async () => {
    const { leitor, equipe, repo } = montar();
    await equipe.publico.enviarPedido({
      ...pedido,
      tipo: "encomenda",
      encomenda: { tipos: ["casa"], precoMax: 450000 },
    });
    const original = repo.listarLeads.bind(repo);
    let leituras = 0;
    repo.listarLeads = async (...args) => {
      leituras++;
      return original(...args);
    };
    const restrito = await leitor.admin.plataforma.demanda({ site: "guimaraes" });
    expect(restrito.permitePedidos).toBe(false);
    expect(leituras).toBe(0);
    expect(restrito.segmentos).toHaveLength(0);
    const completo = await equipe.admin.plataforma.demanda({ site: "guimaraes" });
    expect(completo.permitePedidos).toBe(true);
    expect(completo.segmentos[0]?.encomendasAbertas).toBe(1);
    expect(JSON.stringify(completo)).not.toContain(pedido.telefone);
    expect(JSON.stringify(completo)).not.toContain(pedido.nome);
  });
});

it("operação confiável separa permissões, grava prova sem alterar imóvel e rejeita versão antiga", async () => {
  const { repo, equipe, leitor, outro, visitante } = montar();
  const dados = await equipe.admin.plataforma.operacao({ site: "guimaraes", dias: 30 });
  const item = dados.estoque.itens.find((i) => i.status === "publicado")!;
  const antes = structuredClone(await repo.obterImovel(DEMO_TENANT, item.id));
  await expect(
    leitor.admin.plataforma.conferirEstoque({
      site: "guimaraes",
      id: item.id,
      assinatura: item.assinatura,
      fonte: "proprietario",
      conferido: true,
    }),
  ).rejects.toThrow();
  await expect(visitante.admin.plataforma.operacao({ site: "guimaraes", dias: 30 })).rejects.toThrow();
  await expect(outro.admin.plataforma.operacao({ site: "guimaraes", dias: 30 })).rejects.toThrow();
  expect((await leitor.admin.plataforma.operacao({ site: "guimaraes", dias: 30 })).pedidos).toBeNull();
  await equipe.admin.plataforma.conferirEstoque({
    site: "guimaraes",
    id: item.id,
    assinatura: item.assinatura,
    fonte: "proprietario",
    conferido: true,
  });
  expect(await repo.obterImovel(DEMO_TENANT, item.id)).toEqual(antes);
  expect((await equipe.admin.plataforma.operacao({ site: "guimaraes", dias: 30 })).estoque.resumo.confirmados).toBe(1);
  await repo.salvarImovel({ ...antes!, precoVenda: 123 });
  await expect(
    equipe.admin.plataforma.conferirEstoque({
      site: "guimaraes",
      id: item.id,
      assinatura: item.assinatura,
      fonte: "proprietario",
      conferido: true,
    }),
  ).rejects.toThrow(/mudou/);
  expect((await equipe.admin.plataforma.operacao({ site: "guimaraes", dias: 30 })).estoque.resumo.confirmados).toBe(0);
});
it("prévia da origem não grava preços ou status e rejeita arquivo com dados fora do modelo", async () => {
  const { repo, equipe } = montar();
  const i = [...repo.imoveis.values()].find((i) => i.status === "publicado")!;
  const antes = structuredClone(i);
  const d = await equipe.admin.plataforma.reconciliarEstoque({
    site: "guimaraes",
    arquivo: `codigo;status;precoVenda;precoAluguel\n${i.codigo};vendido;123,00;`,
  });
  expect(d.divergencias[0]!.campos).toContain("status");
  expect(await repo.obterImovel(DEMO_TENANT, i.id)).toEqual(antes);
  await expect(
    equipe.admin.plataforma.reconciliarEstoque({ site: "guimaraes", arquivo: "codigo;nome;telefone" }),
  ).rejects.toThrow(/cabeçalho/);
});

describe("mapa territorial protegido", () => {
  it("isola tenant e exige sessão", async () => {
    const { equipe, outro, visitante } = montar();
    await expect(visitante.admin.plataforma.mapaSite({ site: "guimaraes" })).rejects.toThrow();
    await expect(outro.admin.plataforma.mapaSite({ site: "guimaraes" })).rejects.toThrow();
    const r = await equipe.admin.plataforma.mapaSite({ site: "guimaraes" });
    expect(r.cidade).toBe("Tangará da Serra");
    expect(r.regioes.some((x) => x.ofertas > 0)).toBe(true);
    expect(r.origemVisitantesDisponivel).toBe(false);
  });
  it("não lê pedidos para perfil sem permissão e informa indisponibilidade", async () => {
    const { repo, leitor } = montar();
    repo.listarLeads = async () => {
      throw Error("Leitura de pedidos não autorizada");
    };
    const r = await leitor.admin.plataforma.mapaSite({ site: "guimaraes" });
    expect(r.pedidosDisponiveis).toBe(false);
    expect(r.regioes.every((x) => x.pedidos === null)).toBe(true);
  });
});

it("valida período e faixa do mapa antes de consultar, preservando o contrato legado", async () => {
  const { equipe } = montar();
  for (const entrada of [
    { inicio: "2026-02-30", fim: "2026-03-01" },
    { inicio: "2026-10-22", fim: "2026-10-23" },
    { inicio: "2026-10-20" },
    { finalidade: "venda" as const, precoMin: 300, precoMax: 200 },
    { precoMin: 100 },
  ])
    await expect(equipe.admin.plataforma.mapaSite({ site: "guimaraes", ...entrada })).rejects.toThrow();
  const r = await equipe.admin.plataforma.mapaSite({
    site: "guimaraes",
    tipos: ["casa", "terreno"],
    inicio: "2026-10-01",
    fim: "2026-10-21",
  });
  expect(r.desde).toBe("2026-10-01T00:00:00.000Z");
  expect(r.ate).toBe(agora.toISOString());
  expect(r.porTipo.every((t) => t.tipo === "casa" || t.tipo === "terreno")).toBe(true);
});

it("mapa não consulta histórico sem dados.ler e retorna zero confirmado apenas com fonte acessível", async () => {
  let chamadas = 0;
  const { leitor, equipe } = montar({
    historicoVendas: async () => {
      chamadas++;
      return { itens: [], semVinculo: 0 };
    },
  });
  const l = await leitor.admin.plataforma.mapaSite({ site: "guimaraes" });
  expect(chamadas).toBe(0);
  expect(l.resumo.contratosConfirmados).toBeNull();
  expect(l.historicoEstado).toBe("sem_permissao");
  const a = await equipe.admin.plataforma.mapaSite({ site: "guimaraes" });
  expect(chamadas).toBe(1);
  expect(a.resumo.contratosConfirmados).toBe(0);
});

it("Hoje pendências: leitura leve isolada, sem acesso a pedidos e conferência persistida", async () => {
  const { equipe, leitor, visitante, outro, avancar } = montar();
  const inicial = await equipe.admin.plataforma.pendenciasHoje({ site: "guimaraes" });
  const item = inicial.estoque.itens.find((i) => i.status === "publicado")!;
  expect(inicial.estoque.resumo.confirmados).toBe(0);
  expect((await leitor.admin.plataforma.pendenciasHoje({ site: "guimaraes" })).pedidos).toBeNull();
  await expect(visitante.admin.plataforma.pendenciasHoje({ site: "guimaraes" })).rejects.toThrow();
  await expect(outro.admin.plataforma.pendenciasHoje({ site: "guimaraes" })).rejects.toThrow();
  await equipe.admin.plataforma.conferirEstoque({
    site: "guimaraes",
    id: item.id,
    assinatura: item.assinatura,
    fonte: "vistoria_equipe",
    conferido: true,
  });
  expect((await equipe.admin.plataforma.pendenciasHoje({ site: "guimaraes" })).estoque.resumo.confirmados).toBe(1);
  avancar(8 * 86400000);
  expect(
    (await equipe.admin.plataforma.pendenciasHoje({ site: "guimaraes" })).estoque.itens.find((i) => i.id === item.id)
      ?.conferencia.estado,
  ).toBe("vencida");
});
