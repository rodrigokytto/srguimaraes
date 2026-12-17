import { type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { agenteCompliance, normalizarConfig, textoSeguroParaPublicar } from "./agentes.ts";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { criarModuloImobiliaria } from "./index.ts";
import { RepositorioMemoria } from "./repositorio.ts";

const agora = new Date("2026-10-21T12:00:00Z");

function montar(redigir?: (t: string, p: string) => Promise<string>, momento = agora) {
  const repo = new RepositorioMemoria({ sites: [siteGuimaraes()], imoveis: imoveisDemonstracao(momento) });
  let n = 0;
  const imob = criarModuloImobiliaria({
    repositorio: repo,
    agora: () => momento,
    gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
    redigir,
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
  return { repo, imob, visitante: chamador(ctx(null, [])), equipe: chamador(ctx(DEMO_TENANT, ["*"])) };
}

const pedido = {
  site: "guimaraes",
  nome: "Mariana Alves",
  telefone: "(65) 99999-1234",
  email: "mariana@exemplo.com.br",
  consentimentoContato: true as const,
};
const TEXTO =
  "Casa térrea ampla e arejada, com sala integrada à cozinha, quintal gramado e área gourmet com churrasqueira. ".repeat(
    3,
  );

describe("agentes autônomos", () => {
  it("aceita a configuração antiga e não deixa ligar o automático onde não pode", async () => {
    const cfg = normalizarConfig({ redator: false, avaliador: { ligado: true, modo: "automatico" } });
    expect(cfg.redator).toEqual({ ligado: false, modo: "sugerir" });
    expect(cfg.avaliador.modo).toBe("sugerir");
    const { equipe } = montar();
    await expect(
      equipe.admin.plataforma.agentes.alternar({ site: "guimaraes", agente: "avaliador", modo: "automatico" }),
    ).rejects.toThrow(/proprietário/);
  });

  it("barra texto com telefone, e-mail, CPF ou link no modo automático", () => {
    expect(textoSeguroParaPublicar(TEXTO)).toBe(true);
    expect(textoSeguroParaPublicar(`${TEXTO} Ligue (65) 99999-1234.`)).toBe(false);
    expect(textoSeguroParaPublicar(`${TEXTO} contato@casa.com`)).toBe(false);
    expect(textoSeguroParaPublicar("curto")).toBe(false);
  });

  it("redator no automático publica sozinho, audita e deixa desfazer", async () => {
    const { equipe, repo } = montar(async () => TEXTO);
    const alvo = [...repo.imoveis.values()].find((i) => i.status === "publicado")!;
    const original = "Casa boa, bem localizada, perto do comércio, documentação em dia e pronta para morar.";
    alvo.descricao = original;
    alvo.visualizacoes = 9999;
    await equipe.admin.plataforma.agentes.alternar({ site: "guimaraes", agente: "redator", modo: "automatico" });
    const [exec] = await equipe.admin.plataforma.agentes.executar({ site: "guimaraes", agente: "redator" });
    expect(exec!.resumo).toMatch(/aplicadas sozinho/);
    expect(repo.imoveis.get(alvo.id)!.descricao).toBe(TEXTO.trim());
    const aprovadas = await equipe.admin.plataforma.sugestoes.listar({
      site: "guimaraes",
      agente: "redator",
      status: ["aprovada"],
    });
    const sug = aprovadas.find((s) => s.imovelId === alvo.id)!;
    expect(sug.decididoPor).toMatch(/automático/);
    expect(repo.auditoria.some((a) => a.acao === "agente.automatico")).toBe(true);
    await equipe.admin.plataforma.sugestoes.desfazer({ site: "guimaraes", id: sug.id });
    expect(repo.imoveis.get(alvo.id)!.descricao).toBe(original);
  });

  it("rodada agendada roda os agentes ligados", async () => {
    const { imob } = montar();
    const r = await imob.http.rodarAgentes("guimaraes");
    expect(r!.agentes).toBe(10);
    expect(await imob.http.rodarAgentes("nao-existe")).toBeNull();
  });
});

describe("Guardião PLD/COAF", () => {
  it("aponta proposta de R$ 100 mil ou mais e valor muito diferente do anunciado", async () => {
    const { visitante, equipe, repo } = montar();
    const imovel = [...repo.imoveis.values()].find((i) => i.status === "publicado" && (i.precoVenda ?? 0) >= 300_000)!;
    await visitante.publico.enviarPedido({
      ...pedido,
      tipo: "proposta",
      imovel: imovel.codigo,
      proposta: { valor: Math.round(imovel.precoVenda! * 0.5), forma: "outro" },
    });
    await equipe.admin.plataforma.agentes.executar({ site: "guimaraes", agente: "compliance" });
    const [alerta] = await equipe.admin.plataforma.sugestoes.listar({ site: "guimaraes", agente: "compliance" });
    expect(alerta!.tipo).toBe("alerta");
    expect(alerta!.proposta.mensagem).toMatch(/art\. 5º/);
    expect(alerta!.proposta.mensagem).toMatch(/art\. 9º/);
    expect(alerta!.detalhe).toMatch(/24 horas/);
    await equipe.admin.plataforma.sugestoes.decidir({ site: "guimaraes", id: alerta!.id, decisao: "recusar" });
    expect(repo.auditoria.some((a) => a.acao === "pld.sem_indicio")).toBe(true);
  });

  it("em janeiro lembra a declaração de não ocorrência", () => {
    const r = agenteCompliance({
      site: siteGuimaraes(),
      imoveis: [],
      leads: [],
      agora: new Date("2027-01-05T12:00:00Z"),
      jaSugeridas: new Set(),
    });
    expect(r[0]!.titulo).toMatch(/não ocorrência de 2026/);
    expect(
      agenteCompliance({ site: siteGuimaraes(), imoveis: [], leads: [], agora, jaSugeridas: new Set() }),
    ).toHaveLength(0);
  });
});

describe("direitos do titular (LGPD)", () => {
  it("consulta, exporta e anonimiza respeitando a guarda legal, sem telefone na auditoria", async () => {
    const { visitante, equipe, repo } = montar();
    const imovel = [...repo.imoveis.values()].find((i) => i.status === "publicado" && (i.precoVenda ?? 0) >= 200_000)!;
    await visitante.publico.enviarPedido({ ...pedido, tipo: "contato", mensagem: "Quero saber mais" });
    await visitante.publico.enviarPedido({
      ...pedido,
      tipo: "proposta",
      imovel: imovel.codigo,
      proposta: { valor: 150_000, forma: "financiamento" },
    });
    const c = await equipe.admin.plataforma.titular.consultar({ site: "guimaraes", telefone: "65 99999-1234" });
    expect(c.encontrados).toBe(2);
    expect(c.pedidos.find((p) => p.tipo === "proposta")!.guardaLegal).toMatch(/5 anos/);
    const arquivo = await equipe.admin.plataforma.titular.exportar({
      site: "guimaraes",
      email: "MARIANA@exemplo.com.br",
    });
    expect(arquivo.pedidos).toHaveLength(2);
    const r = await equipe.admin.plataforma.titular.anonimizar({
      site: "guimaraes",
      telefone: "(65) 99999-1234",
      confirmacao: "ELIMINAR",
    });
    expect(r).toMatchObject({ eliminados: 1, mantidos: [{ motivo: expect.stringMatching(/COFECI/) }] });
    const contato = [...repo.leads.values()].find((l) => l.tipo === "contato")!;
    expect(contato).toMatchObject({ nome: "Titular anonimizado", email: null, mensagem: null });
    expect(contato.telefone).not.toContain("99999");
    expect(JSON.stringify(repo.auditoria)).not.toContain("99999");
    expect(repo.auditoria.map((a) => a.acao)).toEqual(
      expect.arrayContaining(["titular.consulta", "titular.exportacao", "titular.anonimizacao"]),
    );
  });
});

describe("grafo", () => {
  it("liga empresa, bairros, imóveis, clientes, pedidos e agentes sem expor telefone", async () => {
    const { visitante, equipe, repo } = montar();
    const imovel = [...repo.imoveis.values()].find((i) => i.status === "publicado")!;
    await visitante.publico.enviarPedido({
      ...pedido,
      tipo: "visita",
      imovel: imovel.codigo,
      visita: { data: "2026-10-24", periodo: "tarde" },
    });
    await equipe.admin.plataforma.agentes.executar({ site: "guimaraes" });
    const g = await equipe.admin.plataforma.grafo({ site: "guimaraes", minimoItem: 2 });
    expect(g.contagem.empresa).toBe(3);
    expect(g.contagem.agente).toBe(10);
    expect(g.contagem.cliente).toBe(1);
    const ids = new Set(g.nos.map((n) => n.id));
    expect(g.arestas.every((a) => ids.has(a.de) && ids.has(a.para))).toBe(true);
    expect(g.arestas.some((a) => a.tipo === "sobre" && a.para === `imovel:${imovel.id}`)).toBe(true);
    expect(JSON.stringify(g)).not.toContain("99999");
  });
});
