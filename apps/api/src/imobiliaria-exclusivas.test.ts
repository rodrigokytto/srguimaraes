import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { type Imovel, type Lead, type RegistroBusca, RepositorioMemoria } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarExclusivasImobiliaria } from "./imobiliaria-exclusivas.ts";
import { demandaParaCaptacao, imoveisParados, responder } from "./imobiliaria-exclusivas-regras.ts";

faker.seed(2111);
const TENANT = "00000000-0000-4000-8000-00000000000a";
const EMPRESA = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA_B = "00000000-0000-4000-8000-0000000000b1";
const RESOLVE_EMP = "00000000-0000-4000-8000-0000000000c1";
const AGORA = new Date("2026-11-21T12:00:00Z");
const DIA = 86_400_000;
const diasAtras = (n: number) => new Date(AGORA.getTime() - n * DIA);

function imovel(codigo: string, extra: Partial<Imovel> = {}, empresa = EMPRESA): Imovel {
  return {
    id: randomUUID(),
    tenantId: TENANT,
    empresaId: empresa,
    codigo,
    slug: codigo.toLowerCase(),
    status: "publicado",
    tipo: "casa",
    finalidades: ["venda"],
    titulo: `Casa ${codigo}`,
    descricao: "Casa com quintal.",
    bairro: "Jardim Europa",
    cidade: "Tangará da Serra",
    uf: "MT",
    precoVenda: 500_000,
    areaConstruida: 100,
    quartos: 3,
    suites: 1,
    banheiros: 2,
    vagas: 2,
    caracteristicas: [],
    fotos: [],
    destaque: false,
    aceitaFinanciamento: true,
    aceitaPermuta: false,
    mcmv: false,
    visualizacoes: 0,
    criadoEm: diasAtras(400),
    atualizadoEm: diasAtras(1),
    publicadoEm: diasAtras(30),
    ...extra,
  };
}

function lead(extra: Partial<Lead> = {}): Lead {
  return {
    id: randomUUID(),
    protocolo: `CN-${faker.string.alphanumeric(6).toUpperCase()}`,
    tenantId: TENANT,
    empresaId: EMPRESA,
    tipo: "contato",
    status: "novo",
    imovelId: null,
    imovelCodigo: null,
    nome: faker.person.fullName(),
    telefone: `659${faker.string.numeric(8)}`,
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
    criadoEm: diasAtras(5),
    atualizadoEm: diasAtras(5),
    ...extra,
  };
}

/** Quatro vendidos no bairro em 40–100 dias e quatro parecidos publicados a R$ 4.000/m². */
function acervoBase(): Imovel[] {
  const vendidos = [40, 60, 80, 100].map((d, n) =>
    imovel(`VD${n}`, { status: "vendido", publicadoEm: diasAtras(300), atualizadoEm: diasAtras(300 - d) }),
  );
  const parecidos = [1, 2, 3, 4].map((n) => imovel(`PC${n}`, { precoVenda: 400_000, publicadoEm: diasAtras(10) }));
  return [...vendidos, ...parecidos];
}

const sessoes: Record<string, Sessao> = {
  gestor: {
    tenantId: TENANT,
    usuarioId: "u-gestor",
    permissoes: ["imobiliaria.lead.ler", "imobiliaria.lead.gravar"],
    site: "a",
    expiraEm: 0,
  } as Sessao,
  leitor: {
    tenantId: TENANT,
    usuarioId: "u-leitor",
    permissoes: ["imobiliaria.lead.ler"],
    site: "a",
    expiraEm: 0,
  } as Sessao,
  outra: { tenantId: TENANT, usuarioId: "u-b", permissoes: ["*"], site: "b", expiraEm: 0 } as Sessao,
};

async function montar(imoveis: Imovel[] = acervoBase()) {
  const repo = new RepositorioMemoria({
    sites: [
      { chave: "a", hosts: [], tenantId: TENANT, empresaId: EMPRESA } as never,
      { chave: "b", hosts: [], tenantId: TENANT, empresaId: EMPRESA_B } as never,
      { chave: "resolve", hosts: [], tenantId: TENANT, empresaId: RESOLVE_EMP } as never,
    ],
    imoveis,
  });
  const registros = new RegistrosMemoria();
  const pedidos: unknown[] = [];
  const lancamentosRazao: unknown[] = [];
  const app = Fastify();
  await registrarExclusivasImobiliaria(app, {
    sessao: async (cab) => (cab?.startsWith("Bearer ") ? (sessoes[cab.slice(7)] ?? null) : null),
    site: async (c) => repo.resolverSite(c),
    imobiliaria: repo,
    registros,
    resolve: {
      catalogo: async (_t, empresa) =>
        empresa === RESOLVE_EMP
          ? [
              { codigo: "PINT-M2", nome: "Pintura interna", categoria: "Pintura", precoCentavos: 2500 },
              { codigo: "ELE-QUADRO", nome: "Revisão do quadro elétrico", categoria: "Elétrica", precoCentavos: 45000 },
            ]
          : [],
      abrirPedido: async (dados) => {
        pedidos.push(dados);
        return { protocolo: "RES-2026-000123" };
      },
      site: "resolve",
    },
    lancarRazao: async (_t, _e, l) => {
      lancamentosRazao.push(l);
      return l;
    },
    urlPublica: "https://exemplo.test",
    agora: () => AGORA,
  });
  return {
    app,
    repo,
    registros,
    pedidos,
    lancamentosRazao,
    h: (s: keyof typeof sessoes) => ({ authorization: `Bearer ${s}` }),
  };
}

describe("regras: imóvel parado", () => {
  it("usa o p75 do bairro, sugere preço só acima da mediana e limita a redução", () => {
    const parado = imovel("PARADO", { publicadoEm: diasAtras(150), precoVenda: 500_000 });
    const r = imoveisParados([...acervoBase(), parado], [], AGORA, { diasReferencia: 120, reducaoMaximaPct: 10 });
    expect(r.map((x) => x.codigo)).toEqual(["PARADO"]);
    const p = r[0];
    expect(p).toMatchObject({
      diasNoMercado: 150,
      tempoReferenciaDias: 85,
      origemReferencia: "bairro",
      amostraReferencia: 4,
    });
    // Mediana R$ 4.000/m² × 100 m² = 400 mil, mas a redução para em 10%: 450 mil.
    expect(p?.precoSugerido).toBe(450_000);
    expect(p?.reducaoSugeridaPct).toBe(10);
    expect(p?.gravidade).toBe("alta");
  });

  it("sem histórico usa a referência configurada e não sugere preço abaixo do bairro", () => {
    const barato = imovel("BARATO", { publicadoEm: diasAtras(200), precoVenda: 300_000 });
    const parecidos = [1, 2, 3, 4].map((n) => imovel(`PC${n}`, { precoVenda: 400_000, publicadoEm: diasAtras(10) }));
    const r = imoveisParados([...parecidos, barato], [lead({ imovelId: barato.id, tipo: "visita" })], AGORA, {
      diasReferencia: 120,
      reducaoMaximaPct: 10,
    });
    expect(r[0]).toMatchObject({ codigo: "BARATO", origemReferencia: "configuracao", precoSugerido: null });
    expect(r[0]?.motivos.join(" ")).toMatch(/abaixo/);
  });
});

describe("regras: captação pela demanda", () => {
  it("encomendas pesam mais, mesma pessoa conta uma vez e só entra onde falta oferta", () => {
    const f = {
      finalidade: "venda" as const,
      tipos: ["casa" as const],
      bairros: ["Jardim Itália"],
      quartosMin: 3,
      precoMax: 480_000,
      ordem: "relevancia" as const,
      pagina: 1,
      porPagina: 12,
    };
    const tel = `659${faker.string.numeric(8)}`;
    const leads = [
      lead({ tipo: "encomenda", encomenda: f, telefone: tel }),
      lead({ tipo: "encomenda", encomenda: f, telefone: tel }),
      lead({ tipo: "encomenda", encomenda: { ...f, precoMax: 470_000 } }),
    ];
    const buscas: RegistroBusca[] = [1, 2].map(() => ({
      id: randomUUID(),
      tenantId: TENANT,
      empresaId: EMPRESA,
      texto: null,
      filtros: f,
      total: 0,
      criadoEm: diasAtras(3),
    }));
    const d = demandaParaCaptacao(buscas, leads, acervoBase(), AGORA);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ encomendas: 2, buscas: 2, oferta: 0, prioridade: 8 });
    expect(d[0]?.frase).toMatch(/casa à venda no Jardim Itália com 3\+ quartos até R\$ 500 mil/);
  });
});

describe("regras: negociação", () => {
  it("alterna a vez, contrapropõe e aceita com hash", () => {
    let n = {
      id: "n1",
      imovelCodigo: "CA1",
      imovelTitulo: "Casa",
      precoAnunciado: 500_000,
      leadId: "l1",
      status: "aguardando_proprietario" as const,
      versoes: [
        {
          numero: 1,
          lado: "comprador" as const,
          valor: 450_000,
          forma: "a_vista" as const,
          condicoes: "",
          validaAte: "2026-11-25",
          assinadoPor: "Comprador",
          em: AGORA.toISOString(),
        },
      ],
      aceite: null,
      tokens: { comprador: "x", proprietario: "y" },
      criadaEm: AGORA.toISOString(),
      criadaPor: "u",
      atualizadaEm: AGORA.toISOString(),
    } as Parameters<typeof responder>[0];
    expect(() => responder(n, "comprador", { acao: "aceitar", nome: "Comprador" }, AGORA)).toThrow(
      /vez da outra parte/,
    );
    n = responder(
      n,
      "proprietario",
      { acao: "contrapropor", nome: "Dono", valor: 480_000, forma: "a_vista", condicoes: "", validadeDias: 3 },
      AGORA,
    );
    expect(n.status).toBe("aguardando_comprador");
    n = responder(n, "comprador", { acao: "aceitar", nome: "Comprador" }, AGORA);
    expect(n.status).toBe("aceita");
    expect(n.aceite).toMatchObject({ lado: "comprador", versao: 2 });
    expect(n.aceite?.hashSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(() => responder(n, "proprietario", { acao: "recusar", nome: "Dono" }, AGORA)).toThrow(/encerrada/);
  });
});

describe("rotas das exclusivas", () => {
  it("exigem login e permissão; isolam as empresas", async () => {
    const { app, h } = await montar();
    for (const url of [
      "/api/imobiliaria/imoveis-parados",
      "/api/imobiliaria/captacao-demanda",
      "/api/imobiliaria/negociacoes",
      "/api/imobiliaria/valorizacao",
    ])
      expect((await app.inject({ url })).statusCode, url).toBe(401);
    const r = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/imoveis-parados/VD0/decisao",
      headers: h("leitor"),
      payload: { acao: "ignorar", motivo: "teste" },
    });
    expect(r.statusCode).toBe(403);
    const outra = await app.inject({ url: "/api/imobiliaria/imoveis-parados", headers: h("outra") });
    expect(outra.json().imoveis).toEqual([]);
  });

  it("aplica preço só com aceite do proprietário e registra a decisão e a auditoria", async () => {
    const parado = imovel("PARADO", { publicadoEm: diasAtras(150) });
    const { app, repo, h } = await montar([...acervoBase(), parado]);
    const lista = (await app.inject({ url: "/api/imobiliaria/imoveis-parados", headers: h("gestor") })).json();
    expect(lista.imoveis[0]).toMatchObject({ codigo: "PARADO", precoSugerido: 450_000, ultimaDecisao: null });
    const sem = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/imoveis-parados/PARADO/decisao",
      headers: h("gestor"),
      payload: { acao: "aplicar_preco", novoPreco: 450_000 },
    });
    expect(sem.statusCode).toBe(400);
    const ok = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/imoveis-parados/PARADO/decisao",
      headers: h("gestor"),
      payload: {
        acao: "aplicar_preco",
        novoPreco: 450_000,
        aceiteProprietario: { nome: "Proprietário", forma: "whatsapp", referencia: "mensagem de 21/11" },
      },
    });
    expect(ok.statusCode).toBe(200);
    expect((await repo.obterImovelPorChave(TENANT, EMPRESA, "PARADO"))?.precoVenda).toBe(450_000);
    expect(repo.auditoria.at(-1)).toMatchObject({ acao: "imovel.preco_alterado", alvo: "PARADO" });
    const depois = (await app.inject({ url: "/api/imobiliaria/imoveis-parados", headers: h("gestor") })).json();
    expect(depois.imoveis[0].ultimaDecisao.acao).toBe("aplicar_preco");
  });

  it("valorização: orça pelo catálogo da Resolve e só abre ordem com autorização", async () => {
    const alvo = imovel("ALVO", { precoVenda: 300_000 });
    const { app, pedidos, h } = await montar([...acervoBase(), alvo]);
    const o = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/valorizacao/orcar",
      headers: h("leitor"),
      payload: {
        imovelCodigo: "ALVO",
        itens: [
          { codigo: "PINT-M2", quantidade: 200 },
          { codigo: "ELE-QUADRO", quantidade: 1 },
        ],
      },
    });
    expect(o.statusCode).toBe(200);
    expect(o.json().analise).toMatchObject({
      custoCentavos: 545_000,
      tetoPeloBairro: 400_000,
      espacoAteOTeto: 100_000,
    });
    expect(o.json().analise.leitura).toMatch(/mais que o dobro do custo/);
    const base = {
      imovelCodigo: "ALVO",
      itens: [{ codigo: "PINT-M2", quantidade: 200 }],
      contato: { nome: faker.person.fullName(), telefone: `659${faker.string.numeric(8)}` },
      endereco: faker.location.streetAddress(),
    };
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/imobiliaria/valorizacao/abrir-ordem",
          headers: h("gestor"),
          payload: base,
        })
      ).statusCode,
    ).toBe(400);
    const ab = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/valorizacao/abrir-ordem",
      headers: h("gestor"),
      payload: { ...base, autorizacaoProprietario: true },
    });
    expect(ab.statusCode).toBe(201);
    expect(ab.json().valorizacao.protocoloResolve).toBe("RES-2026-000123");
    expect(pedidos).toHaveLength(1);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/imobiliaria/valorizacao/orcar",
          headers: h("leitor"),
          payload: { imovelCodigo: "ALVO", itens: [{ codigo: "NAO-EXISTE", quantidade: 1 }] },
        })
      ).statusCode,
    ).toBe(400);
  });

  it("negociação: links por parte, sem token guardado em claro, contraproposta e aceite", async () => {
    const alvo = imovel("NEG1");
    const { app, repo, registros, h } = await montar([alvo]);
    const l = await repo.salvarLead(
      lead({
        tipo: "proposta",
        imovelId: alvo.id,
        imovelCodigo: "NEG1",
        proposta: { valor: 460_000, forma: "financiamento" },
      }),
    );
    const c = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/negociacoes",
      headers: h("gestor"),
      payload: { leadId: l.id, nomeComprador: "Comprador Teste" },
    });
    expect(c.statusCode).toBe(201);
    const { links, negociacao } = c.json();
    expect(negociacao.tokens).toBeUndefined();
    const tok = (u: string) => (u.split("/negociacao/")[1] as string).split("?")[0] as string;
    const guardado = JSON.stringify(await registros.transacao(TENANT, (tx) => tx.listar("imob_negociacao", EMPRESA)));
    expect(guardado).not.toContain(tok(links.comprador));
    const prop = `/api/publico/negociacao/${tok(links.proprietario)}?site=a`;
    const comp = `/api/publico/negociacao/${tok(links.comprador)}?site=a`;
    const vista = (await app.inject({ url: prop })).json().negociacao;
    expect(vista).toMatchObject({ voceE: "proprietario", suaVez: true });
    expect(vista.versoes[0].assinadoPor).toBe("outra parte");
    expect(
      (
        await app.inject({
          method: "POST",
          url: `${comp.split("?")[0]}/responder?site=a`,
          payload: { acao: "aceitar", nome: "Comprador Teste", concordo: true },
        })
      ).statusCode,
    ).toBe(409);
    const cp = await app.inject({
      method: "POST",
      url: `${prop.split("?")[0]}/responder?site=a`,
      payload: { acao: "contrapropor", nome: "Proprietário Teste", valor: 480_000, forma: "financiamento" },
    });
    expect(cp.json().negociacao.status).toBe("aguardando_comprador");
    const ac = await app.inject({
      method: "POST",
      url: `${comp.split("?")[0]}/responder?site=a`,
      payload: { acao: "aceitar", nome: "Comprador Teste", concordo: true },
    });
    expect(ac.json().negociacao).toMatchObject({ status: "aceita", aceite: { versao: 2, lado: "comprador" } });
    // O sinal Pix é gerado automaticamente na aceitação da proposta (5% de R$ 480.000 = R$ 24.000)
    const sinal = ac.json().negociacao.sinal;
    expect(sinal).toMatchObject({
      status: "pendente",
      valorReais: 24_000,
      beneficiario: "CASA NOVA NEGOCIOS IMOB",
      cidade: "TANGARA DA SERRA",
    });
    expect(sinal.pixCopiaECola).toContain("br.gov.bcb.pix");
    expect(sinal.qrCodeUrl).toContain("create-qr-code");

    // Comprador envia o comprovante de pagamento com autenticação bancária
    const compResp = await app.inject({
      method: "POST",
      url: `${comp.split("?")[0]}/comprovar-sinal?site=a`,
      payload: { autenticacaoBancaria: "E12345678202611211234abcd5678" },
    });
    expect(compResp.statusCode).toBe(200);
    expect(compResp.json().negociacao.sinal.status).toBe("comprovado");
    expect(compResp.json().negociacao.sinal.comprovante.autenticacaoBancaria).toBe("E12345678202611211234abcd5678");

    // Gestor da imobiliária confirma o recebimento do sinal na esteira e lança no Razão do ERP
    const confResp = await app.inject({
      method: "POST",
      url: `/api/imobiliaria/negociacoes/${negociacao.id}/confirmar-sinal`,
      headers: h("gestor"),
    });
    expect(confResp.statusCode).toBe(200);
    expect(confResp.json().negociacao.sinal.status).toBe("confirmado");
    expect(confResp.json().negociacao.sinal.confirmadoPor).toBe("u-gestor");
    expect((await app.inject({ url: "/api/publico/negociacao/invalido?site=a" })).statusCode).toBe(404);
  });

  it("captação: lista a demanda e registra a captação feita", async () => {
    const { app, repo, h } = await montar([...acervoBase(), imovel("NOVO1", { bairro: "Jardim Itália" })]);
    const f = {
      finalidade: "venda" as const,
      tipos: ["casa" as const],
      bairros: ["Jardim Itália"],
      quartosMin: 4,
      precoMax: 700_000,
      ordem: "relevancia" as const,
      pagina: 1,
      porPagina: 12,
    };
    await repo.salvarLead(lead({ tipo: "encomenda", encomenda: f }));
    const r = (await app.inject({ url: "/api/imobiliaria/captacao-demanda", headers: h("leitor") })).json();
    expect(r.demandas).toHaveLength(1);
    const d = r.demandas[0];
    const reg = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/captacao-demanda/registrar",
      headers: h("gestor"),
      payload: { chave: d.chave, frase: d.frase, imovelCodigo: "NOVO1" },
    });
    expect(reg.statusCode).toBe(200);
    const r2 = (await app.inject({ url: "/api/imobiliaria/captacao-demanda", headers: h("leitor") })).json();
    expect(r2.demandas[0].captacoesRegistradas).toBe(1);
  });
});
