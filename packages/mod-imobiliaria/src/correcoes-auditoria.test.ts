import { BarramentoMemoria, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { criarModuloImobiliaria } from "./index.ts";
import { RepositorioMemoria } from "./repositorio.ts";

const agora = new Date("2026-10-22T14:00:00Z");
function montar() {
  const repo = new RepositorioMemoria({ sites: [siteGuimaraes()], imoveis: imoveisDemonstracao(agora) });
  const modulo = criarModuloImobiliaria({
    validarResponsavel: async () => true,
    repositorio: repo,
    agora: () => agora,
  });
  const caller = (p: string[], usuarioId: string | null = "teste") =>
    modulo.router.createCaller({
      tenantId: DEMO_TENANT,
      usuarioId,
      permissoes: new Set(p),
      db: null,
      eventos: new BarramentoMemoria(),
      servicos: new RegistroServicos(),
    });
  return { repo, caller, equipe: caller(["*"]), leitor: caller(["imobiliaria.ler"]) };
}
describe("regressões da auditoria", () => {
  it("abrir Hoje e Agentes não executa nem grava sugestões", async () => {
    const { repo, leitor } = montar();
    await leitor.admin.plataforma.hoje({ site: "guimaraes" });
    await leitor.admin.plataforma.agentes.listar({ site: "guimaraes" });
    expect(repo.execucoes).toHaveLength(0);
    expect(repo.sugestoes.size).toBe(0);
  });
  it("aprovar rascunho de resposta não declara envio nem muda o pedido", async () => {
    const { repo, equipe } = montar();
    const recebido = await equipe.publico.enviarPedido({
      site: "guimaraes",
      tipo: "contato",
      nome: "Cliente Teste",
      telefone: "(65) 99999-0000",
      consentimentoContato: true,
    });
    await equipe.admin.plataforma.agentes.executar({ site: "guimaraes", agente: "atendente" });
    const sugestao = [...repo.sugestoes.values()].find((s) => s.tipo === "responder");
    if (!sugestao) throw Error("Sugestão ausente");
    await equipe.admin.plataforma.sugestoes.decidir({ site: "guimaraes", id: sugestao.id, decisao: "aprovar" });
    const pedido = [...repo.leads.values()].find((p) => p.protocolo === recebido.protocolo);
    expect(pedido?.status).toBe("novo");
    expect(pedido?.observacoesInternas ?? "").not.toContain("enviada");
  });
});

it("cadastro manual é idempotente e mantém origem, consentimento e próxima ação", async () => {
  const { repo, equipe, leitor } = montar();
  const entrada = {
    site: "guimaraes",
    chave: crypto.randomUUID(),
    tipo: "contato" as const,
    nome: "Cliente Teste Manual",
    telefone: "(65) 99999-0000",
    consentimentoContato: true as const,
    origem: "painel" as const,
    responsavelId: "corretor-teste",
    proximaAcao: { descricao: "Confirmar preferências com o cliente", prazo: "2026-10-23T14:00:00Z" },
  };
  const a = await equipe.admin.pedidos.criar(entrada);
  const b = await equipe.admin.pedidos.criar(entrada);
  expect(a.id).toBe(b.id);
  expect(repo.leads.size).toBe(1);
  const lead = [...repo.leads.values()][0]!;
  expect(lead.origem).toBe("painel");
  expect(lead.responsavelId).toBe("corretor-teste");
  expect(lead.proximaAcao?.prazo).toBeInstanceOf(Date);
  await expect(leitor.admin.pedidos.criar(entrada)).rejects.toThrow();
});

it("agenda por responsável recusa sobreposição e preserva os outros dados", async () => {
  const { repo, equipe } = montar();
  const criar = () =>
    equipe.admin.pedidos.criar({
      site: "guimaraes",
      chave: crypto.randomUUID(),
      tipo: "contato",
      nome: "Cliente Teste Agenda",
      telefone: "(65) 99999-0000",
      consentimentoContato: true,
      origem: "painel",
      responsavelId: null,
    });
  const a = await criar(),
    b = await criar();
  const horario = {
    site: "guimaraes",
    inicio: "2026-10-23T14:00:00Z",
    fim: "2026-10-23T15:00:00Z",
    responsavelId: "corretor-teste",
  };
  await equipe.admin.pedidos.agendarVisita({ ...horario, id: a.id });
  await expect(equipe.admin.pedidos.agendarVisita({ ...horario, id: b.id })).rejects.toThrow(/conflito|ocupado/i);
  expect(repo.leads.get(a.id)?.visita?.agendamento?.inicio).toBe(horario.inicio);
  expect(repo.leads.get(a.id)?.status).toBe("visita_agendada");
  await equipe.admin.pedidos.agendarVisita({
    ...horario,
    id: b.id,
    inicio: "2026-10-23T15:00:00Z",
    fim: "2026-10-23T16:00:00Z",
  });
  expect(repo.leads.get(b.id)?.visita?.agendamento?.confirmacao).toBe("equipe");
});

it("prévia de importação não grava e confirmação rejeita arquivo alterado", async () => {
  const { repo, equipe } = montar();
  const tamanho = repo.imoveis.size;
  const xml = (await equipe.admin.imoveis.listar({ site: "guimaraes" })).length;
  expect(xml).toBe(tamanho);
  const { gerarFeedVrsync } = await import("./vrsync.ts");
  const feed = gerarFeedVrsync(siteGuimaraes(), imoveisDemonstracao(agora), agora).replaceAll("CA2615", "CA9991");
  const previa = await equipe.admin.imoveis.previaVrsync({ site: "guimaraes", xml: feed });
  expect(repo.imoveis.size).toBe(tamanho);
  expect(previa.itens.some((i) => i.codigo === "CA9991" && i.estado === "rascunho")).toBe(true);
  expect(previa.itens.some((i) => i.estado === "ignorado")).toBe(true);
  await expect(
    equipe.admin.imoveis.importarVrsync({ site: "guimaraes", xml: `${feed}\n`, assinaturaPrevia: previa.assinatura }),
  ).rejects.toThrow(/arquivo mudou/i);
  expect(repo.imoveis.size).toBe(tamanho);
});

it("bairro ausente não vira opção pública e entra na revisão sem renomear o cadastro", async () => {
  const { buscarImoveis } = await import("./regras.ts");
  const { problemasAcervo } = await import("./inteligencia.ts");
  const imoveis = imoveisDemonstracao(agora);
  const exemplo = { ...imoveis[0]!, bairro: "NÃO INFORMADO" };
  const lista = [exemplo, ...imoveis.slice(1)];
  expect(buscarImoveis(lista, {}).facetas.bairros.some((b) => b.nome.toLowerCase().includes("informado"))).toBe(false);
  expect(
    problemasAcervo(lista, agora)
      .find((p) => p.chave === "sem_bairro")
      ?.exemplos.map((p) => p.id),
  ).toContain(exemplo.id);
  expect(exemplo.bairro).toBe("NÃO INFORMADO");
});

it("indicadores independentes não apresentam taxa de conversão", async () => {
  const { funilSite } = await import("./inteligencia.ts");
  const { repo, equipe } = montar();
  await equipe.admin.pedidos.criar({
    site: "guimaraes",
    chave: crypto.randomUUID(),
    tipo: "proposta",
    nome: "Cliente Teste",
    telefone: "(65) 99999-0000",
    consentimentoContato: true,
    origem: "painel",
    proposta: { valor: 500000, forma: "a_vista" },
  });
  expect(funilSite([], 500, [...repo.leads.values()]).every((e) => e.taxa === null)).toBe(true);
});

it("limita visitas ao responsável autenticado e separa a visão da equipe", async () => {
  const { caller, equipe } = montar();
  const criar = (responsavelId: string | null) =>
    equipe.admin.pedidos.criar({
      site: "guimaraes",
      chave: crypto.randomUUID(),
      tipo: "visita",
      nome: "Pessoa fictícia da agenda",
      telefone: "(65) 99999-0000",
      consentimentoContato: true,
      origem: "painel",
      responsavelId,
      visita: { data: "2026-10-23", periodo: "tarde" },
    });
  const proprio = await criar("teste");
  const alheio = await criar("outro");
  const semAtribuicao = await criar(null);
  const leitura = ["imobiliaria.lead.ler", "imobiliaria.ler"];
  const operador = caller(leitura);
  const proprietario = caller([...leitura, "agenda.equipe.ler"], "gestao");
  const entrada = { site: "guimaraes", agenda: true };
  expect((await operador.admin.pedidos.listar(entrada)).map((l) => l.id)).toEqual([proprio.id]);
  const pedidos = await operador.admin.pedidos.listar({ site: "guimaraes" });
  expect(pedidos.find((l) => l.id === alheio.id)?.visita).toBeNull();
  expect(pedidos.find((l) => l.id === semAtribuicao.id)?.visita).toBeNull();
  expect((await proprietario.admin.pedidos.listar(entrada)).map((l) => l.id)).toEqual(
    expect.arrayContaining([proprio.id, alheio.id, semAtribuicao.id]),
  );
  expect(await proprietario.admin.pedidos.listar({ ...entrada, somenteMinhas: true })).toEqual([]);
  expect(await caller(leitura, null).admin.pedidos.listar(entrada)).toEqual([]);
  await equipe.admin.pedidos.atualizar({ site: "guimaraes", id: alheio.id, status: "em_atendimento" });
  const { decisoes } = await operador.admin.plataforma.hoje({ site: "guimaraes" });
  expect(decisoes?.itens.some((item) => item.pedidoId === alheio.id && item.regra === "confirmar_visita")).toBe(false);
  const supervisao = await proprietario.admin.plataforma.hoje({ site: "guimaraes" });
  expect(supervisao.decisoes?.itens).toEqual(
    expect.arrayContaining([expect.objectContaining({ pedidoId: alheio.id, regra: "confirmar_visita" })]),
  );
});
