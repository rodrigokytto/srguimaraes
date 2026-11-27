import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { type Imovel, type Lead, type RegistroBusca, RepositorioMemoria } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarExclusivasImobiliaria } from "./imobiliaria-exclusivas.ts";
import {
  analisarValorizacao,
  demandaParaCaptacao,
  imoveisParados,
  responder,
} from "./imobiliaria-exclusivas-regras.ts";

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

/**
 * Acervo com amostra para o modelo hedônico: 16 casas publicadas em dois bairros, preço pedido por m² que
 * cresce com suítes e é maior no Jardim Itália (valores sintéticos, determinísticos).
 */
function acervoHedonico(): Imovel[] {
  const casas: Imovel[] = [];
  for (let k = 0; k < 16; k++) {
    const area = 80 + k * 12;
    const suites = k % 3;
    const bairro = k % 2 === 0 ? "Jardim Europa" : "Jardim Itália";
    const m2 = 3500 * (bairro === "Jardim Itália" ? 1.2 : 1) * (1 + 0.05 * suites) * (1 + 0.02 * Math.sin(k));
    casas.push(
      imovel(`HD${k}`, {
        bairro,
        areaConstruida: area,
        quartos: 2 + (k % 3),
        suites,
        vagas: 1 + (k % 2),
        precoVenda: Math.round((m2 * area) / 1000) * 1000,
        publicadoEm: diasAtras(10),
      }),
    );
  }
  return casas;
}

type PedidoCobranca = { referenciaExterna: string; clienteCpfCnpj: string; valorCentavos: number };

async function montar(imoveis: Imovel[] = acervoBase(), opcoes: { cobranca?: boolean; tokenWebhook?: string } = {}) {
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
  const cobrancas: PedidoCobranca[] = [];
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
    cobranca: opcoes.cobranca
      ? {
          emitir: async (p) => {
            cobrancas.push(p);
            const id = `pay_${cobrancas.length}`;
            return {
              provedor: "asaas" as const,
              asaasId: id,
              nossoNumero: "",
              linhaDigitavel: "",
              codigoBarras: "",
              pixQrCode: "data:image/png;base64,QRDOPROVEDOR",
              pixCopiaECola: `PIX-DO-PROVEDOR-${id}`,
              bankSlipUrl: "",
              invoiceUrl: `https://provedor.exemplo.test/i/${id}`,
              ambiente: "homologacao" as const,
            };
          },
        }
      : undefined,
    tokenWebhookAsaas: opcoes.tokenWebhook,
    agora: () => AGORA,
  });
  return {
    app,
    repo,
    registros,
    pedidos,
    lancamentosRazao,
    cobrancas,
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
    // O aceite não inventa sinal: sem cobrança no provedor, não há Pix.
    expect(ac.json().negociacao.sinal).toBeNull();
    // Sem provedor de cobrança: 503 honesto na equipe e no link público.
    expect(
      (
        await app.inject({
          method: "POST",
          url: `/api/imobiliaria/negociacoes/${negociacao.id}/gerar-sinal`,
          headers: h("gestor"),
          payload: { valorReais: 24_000, nomePagador: "Comprador Teste", cpfCnpjPagador: "000.000.000-00" },
        })
      ).statusCode,
    ).toBe(503);
    expect(
      (
        await app.inject({
          method: "POST",
          url: `${comp.split("?")[0]}/gerar-sinal?site=a`,
          payload: { nome: "Comprador Teste", cpfCnpj: "00000000000" },
        })
      ).statusCode,
    ).toBe(503);
    expect(
      (
        await app.inject({
          method: "POST",
          url: `${comp.split("?")[0]}/comprovar-sinal?site=a`,
          payload: { autenticacaoBancaria: "E1234" },
        })
      ).statusCode,
    ).toBe(410);
    expect(
      (
        await app.inject({
          method: "POST",
          url: `/api/imobiliaria/negociacoes/${negociacao.id}/confirmar-sinal`,
          headers: h("gestor"),
        })
      ).statusCode,
    ).toBe(409);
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

// ============================================================================ auditoria E2/E4/E5/E8
describe("E4/E2 com o modelo hedônico", () => {
  it("imóvel parado acima da faixa de 80%: sugestão pelo modelo, com pesos e sem o próprio preço no treino", () => {
    const parado = imovel("PARADO", { publicadoEm: diasAtras(150), precoVenda: 2_000_000, areaConstruida: 150 });
    const r = imoveisParados([...acervoBase(), ...acervoHedonico(), parado], [], AGORA, {
      diasReferencia: 120,
      reducaoMaximaPct: 10,
    });
    const p = r.find((x) => x.codigo === "PARADO");
    expect(p?.metodoPreco).toBe("hedonico");
    expect(p?.hedonico?.amostra).toBe(20); // 4 parecidos + 16 do acervo; o parado fica fora do treino
    expect(p?.hedonico?.faixa80.min).toBeLessThan(p?.hedonico?.valorEstimado as number);
    expect(p?.hedonico?.faixa80.max).toBeGreaterThan(p?.hedonico?.valorEstimado as number);
    expect(p?.hedonico?.pesos.length).toBeGreaterThan(0);
    expect(p?.hedonico?.aviso).toMatch(/não em transações/);
    // A redução para no limite configurado (10%).
    expect(p?.precoSugerido).toBe(1_800_000);
    expect(p?.motivos.join(" ")).toMatch(/acima da faixa de 80%.*Pesos:/);
  });

  it("sem amostra para o modelo: mediana do bairro com aviso", () => {
    const parado = imovel("PARADO", { publicadoEm: diasAtras(150), precoVenda: 500_000 });
    const [p] = imoveisParados([...acervoBase(), parado], [], AGORA, { diasReferencia: 120, reducaoMaximaPct: 10 });
    expect(p).toMatchObject({ metodoPreco: "mediana_bairro", hedonico: null, precoSugerido: 450_000 });
    expect(p?.aviso).toMatch(/amostra insuficiente para o modelo hedônico/);
  });

  it("valorização: teto pela estimativa do modelo (faixa e pesos); sem modelo, mediana com aviso", () => {
    const alvo = imovel("ALVO", { precoVenda: 300_000, areaConstruida: 150 });
    const comModelo = analisarValorizacao(
      alvo,
      [...acervoBase(), ...acervoHedonico(), alvo],
      [{ quantidade: 1, precoUnitarioCentavos: 500_000 }],
    );
    expect(comModelo.metodoTeto).toBe("hedonico");
    expect(comModelo.teto).toBe(comModelo.hedonico?.valorEstimado);
    expect(comModelo.espacoAteOTeto).toBe((comModelo.teto as number) - 300_000);
    expect(comModelo.leitura).toMatch(/modelo hedônico.*Pesos do modelo/);
    const semModelo = analisarValorizacao(alvo, [...acervoBase(), alvo], []);
    expect(semModelo).toMatchObject({ metodoTeto: "mediana_bairro", hedonico: null, teto: 600_000 });
    expect(semModelo.aviso).toMatch(/amostra insuficiente/);
  });
});

describe("auditoria das exclusivas: sessão e isolamento", () => {
  it("401 em todas as rotas da equipe (leitura e gravação)", async () => {
    const { app } = await montar();
    const rotas: [string, string][] = [
      ["GET", "/api/imobiliaria/imoveis-parados"],
      ["PUT", "/api/imobiliaria/imoveis-parados/configuracao"],
      ["POST", "/api/imobiliaria/imoveis-parados/X/decisao"],
      ["GET", "/api/imobiliaria/captacao-demanda"],
      ["POST", "/api/imobiliaria/captacao-demanda/registrar"],
      ["GET", "/api/imobiliaria/valorizacao/catalogo"],
      ["POST", "/api/imobiliaria/valorizacao/orcar"],
      ["POST", "/api/imobiliaria/valorizacao/abrir-ordem"],
      ["GET", "/api/imobiliaria/valorizacao"],
      ["POST", "/api/imobiliaria/negociacoes"],
      ["GET", "/api/imobiliaria/negociacoes"],
      ["POST", "/api/imobiliaria/negociacoes/x/gerar-sinal"],
      ["POST", "/api/imobiliaria/negociacoes/x/confirmar-sinal"],
    ];
    for (const [method, url] of rotas)
      expect((await app.inject({ method: method as "GET", url, payload: {} })).statusCode, url).toBe(401);
  });

  it("configuração padrão aparece como padrão até a empresa gravar a dela", async () => {
    const { app, h } = await montar();
    const antes = (await app.inject({ url: "/api/imobiliaria/imoveis-parados", headers: h("gestor") })).json();
    expect(antes.configuracao).toMatchObject({ diasReferencia: 120, padrao: true });
    await app.inject({
      method: "PUT",
      url: "/api/imobiliaria/imoveis-parados/configuracao",
      headers: h("gestor"),
      payload: { diasReferencia: 90, reducaoMaximaPct: 8 },
    });
    const depois = (await app.inject({ url: "/api/imobiliaria/imoveis-parados", headers: h("gestor") })).json();
    expect(depois.configuracao).toMatchObject({ diasReferencia: 90, padrao: false });
    const outra = (await app.inject({ url: "/api/imobiliaria/imoveis-parados", headers: h("outra") })).json();
    expect(outra.configuracao).toMatchObject({ diasReferencia: 120, padrao: true });
  });

  it("outra empresa não vê nem usa imóvel, demanda, valorização ou negociação da primeira", async () => {
    const alvo = imovel("NEG1");
    const ctx = await montar([...acervoBase(), alvo], { cobranca: true });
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
    await ctx.repo.salvarLead(lead({ tipo: "encomenda", encomenda: f }));
    const l = await ctx.repo.salvarLead(
      lead({
        tipo: "proposta",
        imovelId: alvo.id,
        imovelCodigo: "NEG1",
        proposta: { valor: 460_000, forma: "a_vista" },
      }),
    );
    const neg = (
      await ctx.app.inject({
        method: "POST",
        url: "/api/imobiliaria/negociacoes",
        headers: ctx.h("gestor"),
        payload: { leadId: l.id, nomeComprador: "Comprador Teste" },
      })
    ).json().negociacao;
    const b = ctx.h("outra");
    expect((await ctx.app.inject({ url: "/api/imobiliaria/captacao-demanda", headers: b })).json().demandas).toEqual(
      [],
    );
    expect((await ctx.app.inject({ url: "/api/imobiliaria/negociacoes", headers: b })).json().negociacoes).toEqual([]);
    expect((await ctx.app.inject({ url: "/api/imobiliaria/valorizacao", headers: b })).json().valorizacoes).toEqual([]);
    const decidir = await ctx.app.inject({
      method: "POST",
      url: "/api/imobiliaria/imoveis-parados/NEG1/decisao",
      headers: b,
      payload: { acao: "ignorar", motivo: "teste" },
    });
    expect(decidir.statusCode).toBe(404);
    const orcar = await ctx.app.inject({
      method: "POST",
      url: "/api/imobiliaria/valorizacao/orcar",
      headers: b,
      payload: { imovelCodigo: "NEG1", itens: [{ codigo: "PINT-M2", quantidade: 1 }] },
    });
    expect(orcar.statusCode).toBe(404);
    const negociar = await ctx.app.inject({
      method: "POST",
      url: "/api/imobiliaria/negociacoes",
      headers: b,
      payload: { leadId: l.id, nomeComprador: "Comprador Teste" },
    });
    expect(negociar.statusCode).toBe(404);
    const sinal = await ctx.app.inject({
      method: "POST",
      url: `/api/imobiliaria/negociacoes/${neg.id}/gerar-sinal`,
      headers: b,
      payload: { valorReais: 1000, nomePagador: "Comprador Teste", cpfCnpjPagador: "00000000000" },
    });
    expect(sinal.statusCode).toBe(404);
    expect(ctx.cobrancas).toHaveLength(0);
  });
});

describe("E5: sinal cobrado no Asaas e confirmado pelo webhook", () => {
  const TOKEN = "token-webhook-sintetico";
  async function aceita() {
    const alvo = imovel("NEG1");
    const ctx = await montar([alvo], { cobranca: true, tokenWebhook: TOKEN });
    const l = await ctx.repo.salvarLead(
      lead({
        tipo: "proposta",
        imovelId: alvo.id,
        imovelCodigo: "NEG1",
        proposta: { valor: 480_000, forma: "a_vista" },
      }),
    );
    const c = (
      await ctx.app.inject({
        method: "POST",
        url: "/api/imobiliaria/negociacoes",
        headers: ctx.h("gestor"),
        payload: { leadId: l.id, nomeComprador: "Comprador Teste", sinalValor: 24_000 },
      })
    ).json();
    const tok = (u: string) => (u.split("/negociacao/")[1] as string).split("?")[0] as string;
    const comp = `/api/publico/negociacao/${tok(c.links.comprador)}`;
    const prop = `/api/publico/negociacao/${tok(c.links.proprietario)}`;
    const cedo = await ctx.app.inject({
      method: "POST",
      url: `${comp}/gerar-sinal?site=a`,
      payload: { nome: "Comprador Teste", cpfCnpj: "00000000000" },
    });
    expect(cedo.statusCode).toBe(409); // antes do aceite não há cobrança
    await ctx.app.inject({
      method: "POST",
      url: `${prop}/responder?site=a`,
      payload: { acao: "aceitar", nome: "Proprietário Teste", concordo: true },
    });
    return { ...ctx, comp, prop, negociacaoId: c.negociacao.id as string };
  }
  const aviso = (ctx: Awaited<ReturnType<typeof aceita>>, corpo: unknown, token = TOKEN) =>
    ctx.app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas/sinal",
      headers: { "asaas-access-token": token },
      payload: corpo as Record<string, unknown>,
    });

  it("comprador pede a cobrança: Pix e QR vêm do provedor, CPF não é gravado", async () => {
    const ctx = await aceita();
    expect(
      (
        await ctx.app.inject({
          method: "POST",
          url: `${ctx.prop}/gerar-sinal?site=a`,
          payload: { nome: "Proprietário Teste", cpfCnpj: "00000000000" },
        })
      ).statusCode,
    ).toBe(403);
    const cpf = faker.string.numeric(11);
    const r = await ctx.app.inject({
      method: "POST",
      url: `${ctx.comp}/gerar-sinal?site=a`,
      payload: { nome: "Comprador Teste", cpfCnpj: cpf },
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().negociacao.sinal).toMatchObject({
      valorReais: 24_000,
      status: "pendente",
      pixCopiaECola: "PIX-DO-PROVEDOR-pay_1",
      qrCodeUrl: "data:image/png;base64,QRDOPROVEDOR",
    });
    expect(ctx.cobrancas).toEqual([
      expect.objectContaining({
        referenciaExterna: `imob-sinal:a:${ctx.negociacaoId}`,
        clienteCpfCnpj: cpf,
        valorCentavos: 2_400_000,
      }),
    ]);
    // Idempotente: pedir de novo devolve a mesma cobrança.
    await ctx.app.inject({
      method: "POST",
      url: `${ctx.comp}/gerar-sinal?site=a`,
      payload: { nome: "Comprador Teste", cpfCnpj: cpf },
    });
    expect(ctx.cobrancas).toHaveLength(1);
    const tudo = JSON.stringify(
      await ctx.registros.transacao(TENANT, async (tx) => [
        await tx.listar("imob_negociacao"),
        await tx.listar("imob_negociacao_sinal"),
      ]),
    );
    expect(tudo).not.toContain(cpf);
  });

  it("webhook: 503 sem token configurado, 401 com token errado, confirma uma vez e lança no razão", async () => {
    const semToken = await montar([imovel("X1")], { cobranca: true });
    expect(
      (
        await semToken.app.inject({
          method: "POST",
          url: "/api/webhooks/cobranca/asaas/sinal",
          payload: { event: "PAYMENT_RECEIVED", payment: { id: "pay_1" } },
        })
      ).statusCode,
    ).toBe(503);
    const ctx = await aceita();
    await ctx.app.inject({
      method: "POST",
      url: `${ctx.comp}/gerar-sinal?site=a`,
      payload: { nome: "Comprador Teste", cpfCnpj: "00000000000" },
    });
    const pago = {
      event: "PAYMENT_RECEIVED",
      payment: {
        id: "pay_1",
        value: 24_000,
        externalReference: `imob-sinal:a:${ctx.negociacaoId}`,
        paymentDate: "2026-11-22",
      },
    };
    expect((await aviso(ctx, pago, "token-errado")).statusCode).toBe(401);
    expect(
      (await aviso(ctx, { ...pago, payment: { ...pago.payment, externalReference: "aluguel-123" } })).json(),
    ).toMatchObject({ ignorado: true });
    expect((await aviso(ctx, { ...pago, payment: { ...pago.payment, id: "pay_999" } })).json()).toMatchObject({
      ignorado: true,
    });
    // Pagamento parcial ou sem valor informado não confirma o sinal.
    expect((await aviso(ctx, { ...pago, payment: { ...pago.payment, value: 1_000 } })).json()).toMatchObject({
      ignorado: true,
    });
    expect((await aviso(ctx, { ...pago, payment: { ...pago.payment, value: undefined } })).json()).toMatchObject({
      ignorado: true,
    });
    expect(ctx.lancamentosRazao).toHaveLength(0);
    const r = await aviso(ctx, pago);
    expect(r.json()).toMatchObject({ ok: true, sinal: "confirmado" });
    expect((await aviso(ctx, pago)).json()).toMatchObject({ repetido: true });
    expect(ctx.lancamentosRazao).toHaveLength(1);
    expect(ctx.lancamentosRazao[0]).toMatchObject({ chave: `imob:sinal:${ctx.negociacaoId}`, valor: 24_000 });
    const lista = (await ctx.app.inject({ url: "/api/imobiliaria/negociacoes", headers: ctx.h("gestor") })).json();
    expect(lista.negociacoes[0].sinal).toMatchObject({ status: "confirmado", confirmadoPor: "asaas_webhook" });
    const publico = (await ctx.app.inject({ url: `${ctx.comp}?site=a` })).json();
    expect(publico.negociacao.sinal.status).toBe("confirmado");
  });

  it("equipe gera a cobrança só com valor e pagador; sem valor combinado, 400", async () => {
    const ctx = await aceita();
    const sem = await ctx.app.inject({
      method: "POST",
      url: `/api/imobiliaria/negociacoes/${ctx.negociacaoId}/gerar-sinal`,
      headers: ctx.h("gestor"),
      payload: {},
    });
    expect(sem.statusCode).toBe(400);
    const ok = await ctx.app.inject({
      method: "POST",
      url: `/api/imobiliaria/negociacoes/${ctx.negociacaoId}/gerar-sinal`,
      headers: ctx.h("gestor"),
      payload: { nomePagador: "Comprador Teste", cpfCnpjPagador: "00.000.000/0001-00" },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().negociacao.sinal).toMatchObject({ valorReais: 24_000, geradoPor: "u-gestor" });
    expect(ok.json().negociacao.sinal.pixCopiaECola).not.toMatch(/br\.gov\.bcb\.pix/);
  });
});
