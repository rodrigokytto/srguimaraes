import { type ContextoPlataforma, criarChamador, RegistroServicos } from "@plataforma/modulo-sdk";
import { describe, expect, it, vi } from "vitest";
import { agenteCaptador, agentePosVisita, agenteReativador } from "./agentes.ts";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import { criarModuloImobiliaria, type OpcoesModuloImobiliaria } from "./index.ts";
import { lerTokenProprietario, tokenProprietario } from "./proprietario-token.ts";
import { RepositorioMemoria } from "./repositorio.ts";
import type { Imovel, Lead } from "./tipos.ts";
import { estimarValor, montarPainelProprietario, responderAssistente } from "./valor.ts";

const agora = new Date("2026-10-21T12:00:00Z");
const site = siteGuimaraes();

/** Acervo com 6 casas no mesmo bairro a R$ 4.000/m² ± para a avaliação ter amostra. */
function acervo(): Imovel[] {
  const base = imoveisDemonstracao(agora);
  const modelo = base.find((i) => i.tipo === "casa")!;
  const extras = [3800, 3900, 4000, 4100, 4200, 4300].map((m2, n) => ({
    ...modelo,
    id: `00000000-0000-4000-b000-c0000000000${n}`,
    codigo: `CA90${n}`,
    slug: `casa-teste-${n}`,
    bairro: "Jardim Teste",
    areaConstruida: 100,
    precoVenda: m2 * 100,
    status: "publicado" as const,
  }));
  return [...base, ...extras];
}

function montar(
  redigir?: (t: string, p: string) => Promise<string>,
  atenderPublico?: OpcoesModuloImobiliaria["atenderPublico"],
  ordenarDescoberta?: OpcoesModuloImobiliaria["ordenarDescoberta"],
) {
  const repo = new RepositorioMemoria({ sites: [site], imoveis: acervo() });
  let n = 0;
  const imob = criarModuloImobiliaria({
    repositorio: repo,
    agora: () => agora,
    gerarId: () => `00000000-0000-4000-a000-${String(++n).padStart(12, "0")}`,
    redigir,
    atenderPublico,
    ordenarDescoberta,
    segredoProprietario: "segredo-teste",
  });
  const ctx = (tenantId: string | null, p: string[]): ContextoPlataforma => ({
    tenantId,
    usuarioId: "rodrigo",
    permissoes: new Set(p),
    db: null,
    eventos: null as never,
    servicos: new RegistroServicos(),
  });
  const c = criarChamador(imob.router);
  return { repo, visitante: c(ctx(null, [])), equipe: c(ctx(DEMO_TENANT, ["*"])) };
}

const lead = (extra: Partial<Lead>): Lead => ({
  id: "l1",
  protocolo: "CN-1",
  tenantId: DEMO_TENANT,
  empresaId: site.empresaId,
  tipo: "visita",
  status: "em_atendimento",
  imovelId: null,
  imovelCodigo: null,
  nome: "Ana Souza",
  telefone: "+5565900000001",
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
  criadoEm: new Date("2026-09-01T12:00:00Z"),
  atualizadoEm: new Date("2026-09-20T12:00:00Z"),
  ...extra,
});

describe("quanto vale meu imóvel", () => {
  it("usa a mediana do m² do bairro e dá uma faixa", () => {
    const a = estimarValor({ tipo: "casa", bairro: "jardim teste", area: 120 }, acervo());
    expect(a).toMatchObject({
      possivel: true,
      abrangencia: "bairro",
      precoM2: 4050,
      valorEstimado: 486_000,
      amostra: 6,
    });
    expect(a.faixa!.min).toBeLessThan(a.valorEstimado!);
    expect(a.faixa!.max).toBeGreaterThan(a.valorEstimado!);
  });

  it("sem amostra no bairro usa a cidade e diz isso; tipo sem comparação vai para o corretor", () => {
    expect(estimarValor({ tipo: "casa", bairro: "Bairro Inexistente", area: 100 }, acervo()).abrangencia).toBe(
      "cidade",
    );
    expect(estimarValor({ tipo: "fazenda", bairro: "x", area: 100 }, acervo()).possivel).toBe(false);
  });
});

/** Acervo com casas suficientes (≥ 15) e características variadas para o modelo hedônico. */
function acervoHedonico(): Imovel[] {
  const base = acervo();
  const modelo = base.find((i) => i.codigo === "CA900")!;
  const extras = Array.from({ length: 14 }, (_, n) => {
    const area = 80 + ((n * 37) % 150);
    const quartos = 1 + (n % 4);
    const vagas = n % 3;
    const ruido = [0.97, 1.02, 1.0, 0.99, 1.03, 0.98, 1.01][n % 7]!;
    const m2 = 4000 * area ** -0.1 * 1.04 ** quartos * 1.07 ** vagas * ruido * 1.6;
    return {
      ...modelo,
      id: `00000000-0000-4000-b000-d000000000${String(n).padStart(2, "0")}`,
      codigo: `CA95${String(n).padStart(2, "0")}`,
      slug: `casa-hedonico-${n}`,
      bairro: n % 2 ? "Jardim Teste" : "Vila Hedônica",
      areaConstruida: area,
      quartos,
      suites: n % 2,
      vagas,
      precoVenda: Math.round(m2 * area),
    };
  });
  return [...base, ...extras];
}

describe("quanto vale com modelo hedônico", () => {
  it("com amostra suficiente usa a regressão e dá a faixa de 80%, avisando que são preços anunciados", () => {
    const a = estimarValor({ tipo: "casa", bairro: "Jardim Teste", area: 120, quartos: 3 }, acervoHedonico());
    expect(a.possivel).toBe(true);
    expect(a.modelo?.tipo).toBe("hedonico");
    expect(a.modelo?.nivelFaixa).toBe(0.8);
    expect(a.amostra).toBeGreaterThanOrEqual(15);
    expect(a.metodo).toMatch(/hedônico/);
    expect(a.faixa!.min).toBeLessThan(a.valorEstimado!);
    expect(a.faixa!.max).toBeGreaterThan(a.valorEstimado!);
    expect(a.modelo!.coeficientes.some((c) => /^\+1 vaga: /.test(c.texto))).toBe(true);
    expect(a.aviso).toMatch(/preços anunciados, não em transações/);
    expect(a.observacaoModelo).toBeNull();
  });

  it("com menos de 15 anúncios cai na mediana e diz que a amostra é insuficiente", () => {
    const a = estimarValor({ tipo: "casa", bairro: "jardim teste", area: 120 }, acervo());
    expect(a.modelo).toBeNull();
    expect(a.precoM2).toBe(4050);
    expect(a.observacaoModelo).toMatch(/amostra insuficiente para o modelo hedônico/i);
    expect(a.aviso).toMatch(/preços anunciados, não em transações/);
  });

  it("painel do proprietário mostra a faixa do modelo e a posição do preço", () => {
    const todos = acervoHedonico();
    const alvo = todos.find((i) => i.codigo === "CA9501")!;
    const caro = { ...alvo, precoVenda: alvo.precoVenda! * 2 };
    const p = montarPainelProprietario(
      caro,
      todos.map((i) => (i.id === caro.id ? caro : i)),
      [],
      [],
      [],
    );
    expect(p.hedonico?.posicao).toBe("acima");
    expect(p.avisoPreco).toMatch(/preços anunciados, não em transações/);
    expect(p.recomendacoes.join(" ")).toMatch(/acima da faixa de 80%/);
    const semModelo = montarPainelProprietario(alvo, acervo(), [], [], []);
    expect(semModelo.hedonico).toBeNull();
    expect(semModelo.observacaoModelo).toMatch(/amostra insuficiente para o modelo hedônico/i);
  });
});

describe("assistente do site", () => {
  it.each(["bloqueado", "aprovacao", "sem_moderacao", "revisao"])(
    "preserva resposta determinística quando IA retorna %s",
    async (caso) => {
      const atender = vi.fn(async (_tenant: string, _empresa: string, _prompt: string) => ({
        texto: '{"abertura":"objetiva"}',
        exigeAprovacao: caso === "aprovacao",
        bloqueado: caso === "bloqueado",
        moderacao:
          caso === "sem_moderacao"
            ? undefined
            : {
                entrada: { acao: "seguir" },
                saida: { acao: caso === "revisao" ? "revisar" : "seguir" },
              },
      }));
      const { visitante } = montar(undefined, atender);
      const resposta = await visitante.publico.assistente({ site: "guimaraes", mensagem: "casa no jardim teste" });
      expect(atender).toHaveBeenCalledWith(DEMO_TENANT, site.empresaId, expect.any(String));
      expect(resposta.origem).toBe("regra");
      expect(resposta.texto).toContain("Encontrei");
    },
  );

  it("aceita atendimento moderado liberado preservando tenant e empresa", async () => {
    const atender = vi.fn(async (_tenant: string, _empresa: string, _prompt: string) => ({
      texto: '{"abertura":"objetiva"}',
      exigeAprovacao: false,
      moderacao: { entrada: { acao: "seguir" }, saida: { acao: "seguir" } },
    }));
    const { visitante } = montar(undefined, atender);
    const resposta = await visitante.publico.assistente({ site: "guimaraes", mensagem: "casa no jardim teste" });
    expect(resposta.origem).toBe("ia");
    expect(atender).toHaveBeenCalledWith(DEMO_TENANT, site.empresaId, expect.any(String));
  });
  it("não usa o redator editorial na rota pública", async () => {
    const redigir = vi.fn(async () => "Texto editorial aguardando aprovação.");
    const { visitante } = montar(redigir);
    const resposta = await visitante.publico.assistente({ site: "guimaraes", mensagem: "casa no jardim teste" });
    expect(redigir).not.toHaveBeenCalled();
    expect(resposta.origem).toBe("regra");
  });
  it("entende o pedido em partes e responde com imóveis e próximo passo", async () => {
    const r = await responderAssistente({
      mensagem: "com até 500 mil no jardim teste",
      historico: [{ papel: "pessoa", texto: "quero uma casa" }],
      imoveis: acervo(),
      site,
    });
    expect(r.total).toBeGreaterThan(0);
    expect(r.imoveis.every((c) => c.startsWith("CA90"))).toBe(true);
    expect(r.acoes.map((a) => a.tipo)).toContain("agendar");
  });

  it("sem oferta oferece encomenda; pedido de avaliação leva à avaliação", async () => {
    const nada = await responderAssistente({ mensagem: "fazenda até 10 mil", historico: [], imoveis: acervo(), site });
    expect(nada.acoes[0]!.tipo).toBe("encomendar");
    const vender = await responderAssistente({
      mensagem: "quanto vale minha casa?",
      historico: [],
      imoveis: acervo(),
      site,
    });
    expect(vender.acoes[0]!.tipo).toBe("avaliar");
  });

  it("recusa afirmações inventadas mesmo mantendo todos os códigos", async () => {
    const entrada = { mensagem: "casa no jardim teste", historico: [], imoveis: acervo(), site };
    const base = await responderAssistente(entrada);
    const inventou = await responderAssistente(
      entrada,
      async () => `Imóveis ${base.imoveis.join(", ")}: todos com piscina aquecida, escritura e financiamento aprovado.`,
    );
    expect(inventou.origem).toBe("regra");
    expect(inventou.texto).toBe(base.texto);
  });

  it("IA escolhe uma abertura aprovada e preserva integralmente fatos e ações", async () => {
    const entrada = { mensagem: "casa no jardim teste", historico: [], imoveis: acervo(), site };
    const base = await responderAssistente(entrada);
    const boa = await responderAssistente(entrada, async () => '{"abertura":"comparar"}');
    expect(boa.origem).toBe("ia");
    expect(boa.texto).toBe(`Vamos comparar as opções com calma.\n${base.texto}`);
    expect(boa.imoveis).toEqual(base.imoveis);
    expect(boa.acoes).toEqual(base.acoes);
    const extra = await responderAssistente(
      entrada,
      async () => '{"abertura":"comparar","promessa":"financiamento aprovado"}',
    );
    expect(extra.texto).toBe(base.texto);
  });

  it("pela API registra a busca e devolve cartões sem dado interno", async () => {
    const { visitante, repo } = montar();
    const r = await visitante.publico.assistente({ site: "guimaraes", mensagem: "casa no jardim teste até 500 mil" });
    expect(r.cartoes.length).toBeGreaterThan(0);
    expect(JSON.stringify(r.cartoes)).not.toContain("enderecoPrivado");
    expect(repo.buscas).toHaveLength(1);
  });
});

describe("portal do proprietário", () => {
  it("token assinado: válido abre, adulterado não", () => {
    const t = tokenProprietario("abc", "s");
    expect(lerTokenProprietario(t, "s")).toBe("abc");
    expect(lerTokenProprietario(t, "outro")).toBeNull();
    expect(lerTokenProprietario(`${t.slice(0, -2)}xx`, "s")).toBeNull();
    expect(lerTokenProprietario(`${t}.extra`, "s")).toBeNull();
  });

  it("link privado expira e não aceita reescrita do prazo", () => {
    const inicio = new Date("2026-10-22T12:00:00Z");
    const token = tokenProprietario("imovel-teste", "segredo-compartilhado", inicio);
    expect(lerTokenProprietario(token, "segredo-compartilhado", new Date("2026-10-23T12:00:00Z"))).toBe("imovel-teste");
    expect(lerTokenProprietario(token, "segredo-compartilhado", new Date("2026-11-21T12:00:00Z"))).toBeNull();
    const partes = token.split(".");
    partes[2] = String(Date.parse("2030-01-01T00:00:00Z"));
    expect(lerTokenProprietario(partes.join("."), "segredo-compartilhado", inicio)).toBeNull();
  });

  it("mostra números e recomendações sem dado pessoal de quem visitou", async () => {
    const { visitante, equipe, repo } = montar();
    const imovel = [...repo.imoveis.values()].find((i) => i.codigo === "CA905")!;
    await visitante.publico.enviarPedido({
      site: "guimaraes",
      tipo: "visita",
      imovel: imovel.codigo,
      nome: "Bruno Lima",
      telefone: "(65) 98888-7777",
      visita: { data: "2026-10-25", periodo: "manha" },
      consentimentoContato: true,
    });
    const { url } = await equipe.admin.imoveis.linkProprietario({ site: "guimaraes", id: imovel.id });
    const token = url.split("/proprietario/")[1]!;
    const p = await visitante.publico.proprietario({ site: "guimaraes", token });
    expect(p.numeros).toMatchObject({ pedidos: 1, visitas: 1 });
    expect(p.recomendacoes.length).toBeGreaterThan(0);
    expect(JSON.stringify(p)).not.toMatch(/Bruno|98888/);
    await expect(visitante.publico.proprietario({ site: "guimaraes", token: "aaaa.bbbbbbbbbb" })).rejects.toThrow(
      /Link inválido/,
    );
  });
});

describe("agentes novos", () => {
  const ctx = { site, imoveis: acervo(), agora, jaSugeridas: new Set<string>() };

  it("captador transforma busca sem oferta em lista e campanha", () => {
    const buscas = [1, 2, 3].map((n) => ({
      id: `b${n}`,
      tenantId: DEMO_TENANT,
      empresaId: site.empresaId,
      texto: "fazenda com rio",
      filtros: { tipos: ["fazenda" as const] },
      total: 0,
      criadoEm: agora,
    }));
    const [r] = agenteCaptador({ ...ctx, leads: [], buscas });
    expect(r!.proposta.mensagem).toMatch(/fazenda com rio — 3× buscado, nenhum imóvel/);
    expect(r!.proposta.mensagem).toMatch(/Procuramos imóveis em Tangará da Serra/);
  });

  it("reativador retoma pedido parado há mais de 15 dias, uma vez por mês", () => {
    const ref = ctx.imoveis.find((i) => i.codigo === "CA900")!;
    const novo = { ...ctx.imoveis.find((i) => i.codigo === "CA901")!, publicadoEm: new Date("2026-10-10T00:00:00Z") };
    const imoveis = ctx.imoveis.map((i) => (i.id === novo.id ? novo : i));
    const [r] = agenteReativador({ ...ctx, imoveis, leads: [lead({ imovelId: ref.id })] });
    expect(r!.proposta.mensagem).toMatch(/Ainda está procurando/);
    expect(r!.proposta.codigos).toContain("CA901");
    expect(
      agenteReativador({ ...ctx, imoveis, leads: [lead({ imovelId: ref.id })], jaSugeridas: new Set([r!.chave]) }),
    ).toHaveLength(0);
    expect(
      agenteReativador({ ...ctx, leads: [lead({ atualizadoEm: new Date("2026-10-15T00:00:00Z") })] }),
    ).toHaveLength(0);
  });

  it("pós-visita só depois da data da visita", () => {
    const passou = lead({ status: "visita_agendada", visita: { data: "2026-10-19", periodo: "tarde" } });
    const futura = lead({ id: "l2", status: "visita_agendada", visita: { data: "2026-10-30", periodo: "tarde" } });
    const r = agentePosVisita({ ...ctx, leads: [passou, futura] });
    expect(r).toHaveLength(1);
    expect(r[0]!.titulo).toMatch(/19\/10\/2026/);
  });
});

it("descoberta pública só devolve cartão público e evento estruturado sem contato", async () => {
  const { visitante, repo } = montar();
  const r = await visitante.publico.descobrir({
    site: "guimaraes",
    preferencias: {
      finalidade: "venda",
      tipos: ["casa"],
      precoMax: 500000,
      bairros: ["Jardim Teste"],
      objetivo: "equilibrio",
    },
  });
  expect(r.total).toBeGreaterThan(0);
  expect(r.cartoes).toHaveLength(3);
  expect(r.cartoes[0]).not.toHaveProperty("proprietarioPessoaId");
  expect(r.cartoes[0]).not.toHaveProperty("tenantId");
  expect(r.cartoes.every((i) => (i.precoVenda ?? Infinity) <= 500000)).toBe(true);
  const buscas = await repo.listarBuscas(DEMO_TENANT, site.empresaId, new Date("2026-10-01T00:00:00Z"));
  expect(buscas.at(-1)?.texto).toBe("Descoberta guiada");
});
it("descoberta respeita aprovação exigida pelo roteador específico", async () => {
  const { visitante } = montar(undefined, undefined, async () => ({
    texto: JSON.stringify({ ordem: ["CA900", "CA901", "CA902", "CA903", "CA904", "CA905"] }),
    exigeAprovacao: true,
  }));
  const r = await visitante.publico.descobrir({
    site: "guimaraes",
    preferencias: { finalidade: "venda", bairros: ["Jardim Teste"], objetivo: "equilibrio" },
  });
  expect(r.origem).toBe("regra");
  expect(r.cartoes).toHaveLength(3);
});

it("descoberta aceita somente ordem completa do roteador específico", async () => {
  const atender = vi.fn(async () => ({
    texto: JSON.stringify({ ordem: ["CA905", "CA904", "CA903", "CA902", "CA901", "CA900"] }),
    exigeAprovacao: false,
    moderacao: { entrada: { acao: "seguir" }, saida: { acao: "seguir" } },
  }));
  const { visitante } = montar(undefined, undefined, atender);
  const r = await visitante.publico.descobrir({
    site: "guimaraes",
    preferencias: { finalidade: "venda", bairros: ["Jardim Teste"], objetivo: "equilibrio" },
  });
  expect(r.origem).toBe("ia");
  expect(r.cartoes[0]?.codigo).toBe("CA905");
  expect(atender).toHaveBeenCalledWith(DEMO_TENANT, site.empresaId, expect.any(String));
});

it("descoberta não chama atendimento de texto livre", async () => {
  const atender = vi.fn();
  const { visitante } = montar(undefined, atender);
  const r = await visitante.publico.descobrir({
    site: "guimaraes",
    preferencias: { finalidade: "venda", objetivo: "equilibrio" },
  });
  expect(atender).not.toHaveBeenCalled();
  expect(r.origem).toBe("regra");
});

it("estimativa exclui outra cidade/UF, vendidos e anúncios antigos do recorte explicitado", () => {
  const todos = acervo().filter((i) => i.bairro === "Jardim Teste");
  const extras = todos.map((i, n) => ({ ...i, id: `fora-${n}`, cidade: "Cuiabá", precoVenda: 10000000 }));
  const r = estimarValor(
    { tipo: "casa", bairro: "Jardim Teste", area: 100, cidade: todos[0]!.cidade, uf: todos[0]!.uf, agora },
    [
      ...todos,
      ...extras,
      { ...todos[0]!, id: "antigo", atualizadoEm: new Date("2020-01-01"), precoVenda: 10000000 },
      { ...todos[0]!, id: "vendido", status: "vendido", precoVenda: 10000000 },
    ],
  );
  expect(r.amostra).toBe(6);
  expect(r.valorEstimado).toBeLessThan(500000);
  expect(r.metodo).toContain("anunciados");
});

it("bairro homônimo e status vendido não suprem falta de comparáveis locais atuais", () => {
  const local = acervo().filter((i) => i.bairro === "Jardim Teste");
  const escopo = {
    tipo: "casa" as const,
    bairro: "Jardim Teste",
    area: 100,
    cidade: local[0]!.cidade,
    uf: local[0]!.uf,
    agora,
  };
  expect(
    estimarValor(
      escopo,
      local.map((i) => ({ ...i, cidade: "Cuiabá" })),
    ).possivel,
  ).toBe(false);
  expect(
    estimarValor(
      escopo,
      local.map((i) => ({ ...i, status: "vendido" as const })),
    ).possivel,
  ).toBe(false);
  expect(
    estimarValor(
      escopo,
      local.map((i) => ({ ...i, atualizadoEm: new Date("2020-01-01") })),
    ).possivel,
  ).toBe(false);
});
