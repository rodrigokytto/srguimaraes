import { randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { ArmazenamentoMemoria } from "@plataforma/mod-documentos";
import { type Imovel, type Lead, RepositorioMemoria } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import { registrarExclusivasImobiliaria2 } from "./imobiliaria-exclusivas-2.ts";
import {
  type Certidao,
  checklistCertidoes,
  type DadosMatricula,
  decidirEnvioLembrete,
  interpretarLeituraMatricula,
  lembretesManutencao,
  montarChecklistMudanca,
  semaforoDossie,
  situacaoValidade,
  TIPOS_CERTIDAO,
  type TipoCertidao,
} from "./imobiliaria-exclusivas-2-regras.ts";

faker.seed(2711);
const TENANT = "00000000-0000-4000-8000-00000000000a";
const EMPRESA = "00000000-0000-4000-8000-0000000000a1";
const EMPRESA_B = "00000000-0000-4000-8000-0000000000b1";
const RESOLVE_EMP = "00000000-0000-4000-8000-0000000000c1";
const AGORA = new Date("2026-11-27T12:00:00Z");
const DIA = 86_400_000;
const data = (dias: number) => new Date(AGORA.getTime() + dias * DIA).toISOString().slice(0, 10);

function imovel(codigo: string, empresa = EMPRESA): Imovel {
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
    criadoEm: AGORA,
    atualizadoEm: AGORA,
    publicadoEm: AGORA,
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
    imovelCodigo: "CA1",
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
    criadoEm: AGORA,
    atualizadoEm: AGORA,
    ...extra,
  };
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

async function montar(
  opcoes: {
    leitor?: (instrucao: string) => string;
    armazenamento?: boolean;
    consentimento?: boolean;
    contatosCrm?: boolean;
    agora?: () => Date;
  } = {},
) {
  const repo = new RepositorioMemoria({
    sites: [
      { chave: "a", hosts: [], tenantId: TENANT, empresaId: EMPRESA } as never,
      { chave: "b", hosts: [], tenantId: TENANT, empresaId: EMPRESA_B } as never,
      { chave: "resolve", hosts: [], tenantId: TENANT, empresaId: RESOLVE_EMP } as never,
    ],
    imoveis: [imovel("CA1"), imovel("CB1", EMPRESA_B)],
  });
  const registros = new RegistrosMemoria();
  const crm = new RegistrosMemoria();
  const armazenamento = opcoes.armazenamento ? new ArmazenamentoMemoria() : undefined;
  const pedidos: { dados: unknown; origem: string }[] = [];
  const app = Fastify();
  await registrarExclusivasImobiliaria2(app, {
    sessao: async (cab) => (cab?.startsWith("Bearer ") ? (sessoes[cab.slice(7)] ?? null) : null),
    site: async (c) => repo.resolverSite(c),
    imobiliaria: repo,
    registros,
    armazenamento,
    leitorDocumentos: opcoes.leitor
      ? { descricao: "leitor de teste", ler: async (instrucao) => opcoes.leitor?.(instrucao) ?? "" }
      : null,
    consentimentoGrupo:
      opcoes.consentimento === undefined
        ? undefined
        : async (_t, _e, l) => opcoes.consentimento === true && l.consentimentoGrupo,
    contatosCrm: opcoes.contatosCrm ? crm : undefined,
    resolve: {
      catalogo: async (_t, empresa) =>
        empresa === RESOLVE_EMP
          ? [
              { codigo: "HID-CAIXA", nome: "Limpeza de caixa d'água", categoria: "Hidráulica", precoCentavos: 18000 },
              { codigo: "ELE-QUADRO", nome: "Revisão do quadro elétrico", categoria: "Elétrica", precoCentavos: 45000 },
              { codigo: "PINT-M2", nome: "Pintura interna", categoria: "Pintura", precoCentavos: 2500 },
            ]
          : [],
      abrirPedido: async (dados, origem) => {
        pedidos.push({ dados, origem });
        return { protocolo: `RES-2026-${String(pedidos.length).padStart(6, "0")}` };
      },
      site: "resolve",
    },
    urlPublica: "https://exemplo.test",
    agora: opcoes.agora ?? (() => AGORA),
  });
  return {
    app,
    repo,
    registros,
    crm,
    armazenamento,
    pedidos,
    h: (s: keyof typeof sessoes) => ({ authorization: `Bearer ${s}` }),
  };
}

const matricula = (extra: Partial<DadosMatricula> = {}): DadosMatricula => ({
  numero: "12.345",
  cartorio: "1º Ofício de Registro de Imóveis",
  areaM2: 360,
  onus: [],
  proprietarioConfere: true,
  origem: "manual",
  atualizadoEm: AGORA.toISOString(),
  ...extra,
});
const certidoesValidas = (dias = 60): Partial<Record<TipoCertidao, Certidao>> =>
  Object.fromEntries(
    TIPOS_CERTIDAO.map((tipo) => [
      tipo,
      { tipo, validaAte: data(dias), resultado: "negativa", origem: "manual", atualizadoEm: AGORA.toISOString() },
    ]),
  );
const PDF = Buffer.from("%PDF-1.4 matricula sintetica de teste").toString("base64");

// ============================================================================ regras E1
describe("regras: validade das certidões", () => {
  it("vencida, vence em até 15 dias e ok", () => {
    expect(situacaoValidade(data(-1), AGORA)).toBe("vencida");
    expect(situacaoValidade(data(0), AGORA)).toBe("vence_em_breve");
    expect(situacaoValidade(data(15), AGORA)).toBe("vence_em_breve");
    expect(situacaoValidade(data(16), AGORA)).toBe("ok");
    expect(situacaoValidade(null, AGORA)).toBe("pendente");
  });
  it("checklist cobre as seis certidões do vendedor", () => {
    const c = checklistCertidoes({}, AGORA);
    expect(c.map((x) => x.tipo)).toEqual([...TIPOS_CERTIDAO]);
    expect(c.every((x) => x.situacao === "pendente")).toBe(true);
  });
});

describe("regras: semáforo do dossiê", () => {
  it("verde sem ônus e com certidões válidas", () => {
    expect(semaforoDossie(matricula(), certidoesValidas(), AGORA).cor).toBe("verde");
  });
  it("amarelo com certidão vencendo, vencida ou pendente", () => {
    expect(semaforoDossie(matricula(), certidoesValidas(10), AGORA).cor).toBe("amarelo");
    expect(semaforoDossie(matricula(), certidoesValidas(-3), AGORA).cor).toBe("amarelo");
    const { federal: _f, ...faltando } = certidoesValidas();
    expect(semaforoDossie(matricula(), faltando, AGORA).cor).toBe("amarelo");
    expect(semaforoDossie(null, certidoesValidas(), AGORA).cor).toBe("amarelo");
  });
  it("amarelo com ônus não impeditivo (hipoteca, usufruto) ou alienação já quitada", () => {
    const hip = matricula({ onus: [{ tipo: "hipoteca", descricao: "", ativo: true, quitado: false }] });
    expect(semaforoDossie(hip, certidoesValidas(), AGORA).cor).toBe("amarelo");
    const af = matricula({ onus: [{ tipo: "alienacao_fiduciaria", descricao: "", ativo: true, quitado: true }] });
    expect(semaforoDossie(af, certidoesValidas(), AGORA).cor).toBe("amarelo");
  });
  it("vermelho com penhora, indisponibilidade ou alienação fiduciária sem quitação", () => {
    for (const tipo of ["penhora", "indisponibilidade", "alienacao_fiduciaria"] as const) {
      const m = matricula({ onus: [{ tipo, descricao: "R-5", ativo: true, quitado: false }] });
      const s = semaforoDossie(m, certidoesValidas(), AGORA);
      expect(s.cor).toBe("vermelho");
    }
    // Ônus cancelado (averbação de baixa) não pesa.
    const baixada = matricula({ onus: [{ tipo: "penhora", descricao: "", ativo: false, quitado: false }] });
    expect(semaforoDossie(baixada, certidoesValidas(), AGORA).cor).toBe("verde");
  });
  it("leitura do leitor não traz nome/CPF e tipa os ônus", () => {
    const r = interpretarLeituraMatricula(
      'Resposta: {"numero":"9876","cartorio":"RI Tangará","areaM2":250,"proprietario":"Fulano","onus":[{"tipo":"penhora","descricao":"R-3","ativo":true}]}',
    );
    expect(r).toEqual({
      numero: "9876",
      cartorio: "RI Tangará",
      areaM2: 250,
      onus: [{ tipo: "penhora", descricao: "R-3", ativo: true, quitado: false }],
    });
    expect(JSON.stringify(r)).not.toContain("Fulano");
    expect(interpretarLeituraMatricula("sem json")).toBeNull();
  });
});

// ============================================================================ rotas E1
describe("rotas do dossiê", () => {
  it("401 sem sessão e 403 sem permissão de gravar", async () => {
    const { app, h } = await montar();
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/dossies" })).statusCode).toBe(401);
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/dossies/CA1" })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: "/api/imobiliaria/dossies/CA1/relatorio" })).statusCode).toBe(401);
    expect(
      (
        await app.inject({
          method: "PUT",
          url: "/api/imobiliaria/dossies/CA1/certidoes/federal",
          headers: h("leitor"),
          payload: { validaAte: data(30), resultado: "negativa" },
        })
      ).statusCode,
    ).toBe(403);
  });

  it("sem armazenamento nem leitor: guarda só metadados e SHA-256, campos manuais", async () => {
    const { app, h } = await montar();
    const r = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/dossies/CA1/documentos",
      headers: h("gestor"),
      payload: { categoria: "matricula", nomeArquivo: "matricula.pdf", mime: "application/pdf", arquivoBase64: PDF },
    });
    expect(r.statusCode).toBe(201);
    const j = r.json();
    expect(j.documento.guardado).toBe("somente_metadados");
    expect(j.documento.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(j.leitura.origem).toBe("manual");
    expect(j.dossie.matricula).toBeNull();
    const arq = await app.inject({
      method: "GET",
      url: `/api/imobiliaria/dossies/CA1/documentos/${j.documento.id}/arquivo`,
      headers: h("gestor"),
    });
    expect(arq.statusCode).toBe(404);
  });

  it("com armazenamento e leitor: grava o arquivo e preenche a matrícula com origem leitor", async () => {
    const { app, h, armazenamento } = await montar({
      armazenamento: true,
      leitor: (i) =>
        i.includes("matrícula")
          ? '{"numero":"555","cartorio":"RI","areaM2":300,"onus":[{"tipo":"indisponibilidade","descricao":"AV-2","ativo":true}]}'
          : "{}",
    });
    const r = await app.inject({
      method: "POST",
      url: "/api/imobiliaria/dossies/CA1/documentos",
      headers: h("gestor"),
      payload: { categoria: "matricula", nomeArquivo: "m.pdf", mime: "application/pdf", arquivoBase64: PDF },
    });
    expect(r.statusCode).toBe(201);
    const j = r.json();
    expect(j.documento.guardado).toBe("memoria");
    expect(j.dossie.matricula).toMatchObject({ numero: "555", origem: "leitor" });
    expect(j.dossie.semaforo.cor).toBe("vermelho");
    expect(armazenamento).toBeDefined();
    const arq = await app.inject({
      method: "GET",
      url: `/api/imobiliaria/dossies/CA1/documentos/${j.documento.id}/arquivo`,
      headers: h("gestor"),
    });
    expect(arq.statusCode).toBe(200);
    expect(arq.rawPayload.toString()).toContain("matricula sintetica");
  });

  it("preenchimento manual, relatório versionado e hash que muda com o conteúdo", async () => {
    const { app, h } = await montar();
    const put = await app.inject({
      method: "PUT",
      url: "/api/imobiliaria/dossies/CA1/matricula",
      headers: h("gestor"),
      payload: { numero: "12.345", cartorio: "RI", areaM2: 360, onus: [], proprietarioConfere: true },
    });
    expect(put.statusCode).toBe(200);
    expect(put.json().dossie.matricula.origem).toBe("manual");
    for (const tipo of TIPOS_CERTIDAO)
      await app.inject({
        method: "PUT",
        url: `/api/imobiliaria/dossies/CA1/certidoes/${tipo}`,
        headers: h("gestor"),
        payload: { validaAte: data(60), resultado: "negativa" },
      });
    const r1 = (
      await app.inject({ method: "POST", url: "/api/imobiliaria/dossies/CA1/relatorio", headers: h("gestor") })
    ).json().relatorio;
    expect(r1.versao).toBe(1);
    expect(r1.conteudo.semaforo.cor).toBe("verde");
    expect(r1.html).toContain(r1.sha256);
    const r1b = (
      await app.inject({ method: "POST", url: "/api/imobiliaria/dossies/CA1/relatorio", headers: h("gestor") })
    ).json().relatorio;
    expect(r1b.versao).toBe(2);
    expect(r1b.sha256).toBe(r1.sha256);
    await app.inject({
      method: "PUT",
      url: "/api/imobiliaria/dossies/CA1/certidoes/protestos",
      headers: h("gestor"),
      payload: { validaAte: data(5), resultado: "negativa" },
    });
    const r2 = (
      await app.inject({ method: "POST", url: "/api/imobiliaria/dossies/CA1/relatorio", headers: h("gestor") })
    ).json().relatorio;
    expect(r2.sha256).not.toBe(r1.sha256);
    expect(r2.conteudo.semaforo.cor).toBe("amarelo");
    const v1 = await app.inject({
      method: "GET",
      url: "/api/imobiliaria/dossies/CA1/relatorios/1",
      headers: h("leitor"),
    });
    expect(v1.json().relatorio.sha256).toBe(r1.sha256);
    const lista = (
      await app.inject({ method: "GET", url: "/api/imobiliaria/dossies/CA1", headers: h("leitor") })
    ).json();
    expect(lista.dossie.relatorios.map((x: { versao: number }) => x.versao)).toEqual([3, 2, 1]);
  });

  it("isolamento por empresa: não vê nem grava imóvel de outra empresa", async () => {
    const { app, h } = await montar();
    expect(
      (await app.inject({ method: "GET", url: "/api/imobiliaria/dossies/CB1", headers: h("gestor") })).statusCode,
    ).toBe(404);
    await app.inject({
      method: "PUT",
      url: "/api/imobiliaria/dossies/CA1/certidoes/federal",
      headers: h("gestor"),
      payload: { validaAte: data(60), resultado: "negativa" },
    });
    const b = (await app.inject({ method: "GET", url: "/api/imobiliaria/dossies", headers: h("outra") })).json();
    expect(b.imoveis.map((i: { codigo: string }) => i.codigo)).toEqual(["CB1"]);
    expect(
      (await app.inject({ method: "GET", url: "/api/imobiliaria/dossies/CA1", headers: h("outra") })).statusCode,
    ).toBe(404);
    const a = (await app.inject({ method: "GET", url: "/api/imobiliaria/dossies", headers: h("gestor") })).json();
    expect(a.imoveis).toEqual([expect.objectContaining({ codigo: "CA1", temDossie: true, semaforo: "amarelo" })]);
  });
});

// ============================================================================ regras E6
describe("regras: pós-chave", () => {
  it("checklist de mudança sem telefone/protocolo inventado e lembretes datados pela entrega", () => {
    const itens = montarChecklistMudanca({ entregaEm: "2026-12-01", tipoNegocio: "venda", vistoriaLink: null });
    expect(itens.map((i) => i.id)).toContain("energia-energisa");
    expect(itens.map((i) => i.id)).toContain("agua-samae");
    expect(itens.map((i) => i.id)).not.toContain("vistoria-entrada");
    expect(JSON.stringify(itens)).not.toMatch(/\(?\d{2}\)?\s?\d{4,5}-?\d{4}|0800/);
    const comVistoria = montarChecklistMudanca({
      entregaEm: "2026-12-01",
      tipoNegocio: "locacao",
      vistoriaLink: "https://exemplo.test/v/1",
    });
    expect(comVistoria.find((i) => i.id === "vistoria-entrada")?.link).toBe("https://exemplo.test/v/1");
    const l = lembretesManutencao("2026-12-01");
    expect(l.find((x) => x.id === "caixa-agua-180")?.data).toBe("2027-05-30");
  });
  it("limite do grupo: bloqueia o 5º contato em 30 dias e o contato com menos de 48 h", () => {
    const quatro = [25, 18, 11, 4].map((d) => new Date(AGORA.getTime() - d * DIA));
    expect(decidirEnvioLembrete(quatro, AGORA).permitido).toBe(false);
    expect(decidirEnvioLembrete(quatro.slice(0, 3), AGORA).permitido).toBe(true);
    expect(decidirEnvioLembrete([new Date(AGORA.getTime() - 47 * 3_600_000)], AGORA).permitido).toBe(false);
  });
});

// ============================================================================ rotas E6
async function criarEntrega(ctx: Awaited<ReturnType<typeof montar>>, l: Lead, extra: Record<string, unknown> = {}) {
  await ctx.repo.salvarLead(l);
  const r = await ctx.app.inject({
    method: "POST",
    url: "/api/imobiliaria/pos-chave",
    headers: ctx.h("gestor"),
    payload: { leadId: l.id, tipoNegocio: "venda", entregaEm: data(0), ...extra },
  });
  expect(r.statusCode).toBe(201);
  const j = r.json();
  const link = new URL(j.link);
  return { ...j, token: link.pathname.split("/").at(-1) as string, site: link.searchParams.get("site") as string };
}

describe("rotas do pós-chave", () => {
  it("401 nas rotas da equipe e 404 com token inválido", async () => {
    const { app } = await montar();
    expect((await app.inject({ method: "GET", url: "/api/imobiliaria/pos-chave" })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: "/api/imobiliaria/pos-chave", payload: {} })).statusCode).toBe(401);
    expect(
      (await app.inject({ method: "POST", url: "/api/imobiliaria/pos-chave/x/lembretes/y/enviar" })).statusCode,
    ).toBe(401);
    expect((await app.inject({ method: "GET", url: "/api/publico/pos-chave/curto?site=a" })).statusCode).toBe(404);
    expect(
      (await app.inject({ method: "GET", url: `/api/publico/pos-chave/${"A".repeat(32)}?site=a` })).statusCode,
    ).toBe(404);
  });

  it("cliente abre o link, marca item e o servidor guarda só o hash do token", async () => {
    const ctx = await montar();
    const e = await criarEntrega(ctx, lead());
    expect(e.posChave.tokenHash).toBeUndefined();
    const linhas = await ctx.registros.transacao(TENANT, (tx) => tx.listar<Record<string, unknown>>("imob_pos_chave"));
    expect(JSON.stringify(linhas)).not.toContain(e.token);
    const v = await ctx.app.inject({ method: "GET", url: `/api/publico/pos-chave/${e.token}?site=${e.site}` });
    expect(v.statusCode).toBe(200);
    expect(JSON.stringify(v.json())).not.toMatch(/telefone|nome"/);
    const m = await ctx.app.inject({
      method: "POST",
      url: `/api/publico/pos-chave/${e.token}/itens/energia-energisa?site=${e.site}`,
      payload: { feito: true },
    });
    expect(m.json().checklist.itens.find((i: { id: string }) => i.id === "energia-energisa").feito).toBe(true);
    const lista = (
      await ctx.app.inject({ method: "GET", url: "/api/imobiliaria/pos-chave", headers: ctx.h("leitor") })
    ).json();
    expect(lista.checklists[0]).toMatchObject({ feitos: 1 });
  });

  it("sem consentimento (ou sem a função de consentimento) não há oferta da Resolve", async () => {
    const semFuncao = await montar();
    const e1 = await criarEntrega(semFuncao, lead({ consentimentoGrupo: true }));
    expect(e1.ofertaResolve).toBe(false);
    const v1 = (await semFuncao.app.inject({ method: "GET", url: `/api/publico/pos-chave/${e1.token}?site=a` })).json();
    expect(v1.checklist.ofertaResolve).toBeNull();

    const semConsent = await montar({ consentimento: true });
    const e2 = await criarEntrega(semConsent, lead({ consentimentoGrupo: false }));
    const v2 = (
      await semConsent.app.inject({ method: "GET", url: `/api/publico/pos-chave/${e2.token}?site=a` })
    ).json();
    expect(v2.checklist.ofertaResolve).toBeNull();
    const pedir = await semConsent.app.inject({
      method: "POST",
      url: `/api/publico/pos-chave/${e2.token}/resolve?site=a`,
      payload: {
        nome: faker.person.fullName(),
        telefone: `659${faker.string.numeric(8)}`,
        endereco: "Rua Sintética, 100",
        servicos: [{ codigo: "HID-CAIXA", quantidade: 1 }],
        consentimento: true,
      },
    });
    expect(pedir.statusCode).toBe(403);
    expect(semConsent.pedidos).toHaveLength(0);
  });

  it("com consentimento oferece serviços da Resolve e abre a ordem pela função da loja", async () => {
    const ctx = await montar({ consentimento: true });
    const e = await criarEntrega(ctx, lead({ consentimentoGrupo: true }));
    const v = (await ctx.app.inject({ method: "GET", url: `/api/publico/pos-chave/${e.token}?site=a` })).json();
    expect(v.checklist.ofertaResolve.servicos.map((s: { codigo: string }) => s.codigo).sort()).toEqual([
      "ELE-QUADRO",
      "HID-CAIXA",
    ]);
    const r = await ctx.app.inject({
      method: "POST",
      url: `/api/publico/pos-chave/${e.token}/resolve?site=a`,
      payload: {
        nome: faker.person.fullName(),
        telefone: `659${faker.string.numeric(8)}`,
        endereco: "Rua Sintética, 100",
        servicos: [{ codigo: "HID-CAIXA", quantidade: 1 }],
        consentimento: true,
      },
    });
    expect(r.statusCode).toBe(201);
    expect(r.json().protocolo).toBe("RES-2026-000001");
    expect(ctx.pedidos[0]).toMatchObject({ origem: "imobiliaria", dados: { site: "resolve", consentimento: true } });
  });

  it("limite de contato: bloqueia lembrete com menos de 48 h e o 5º em 30 dias", async () => {
    let agora = AGORA;
    const ctx = await montar({ agora: () => agora });
    const e = await criarEntrega(ctx, lead());
    const enviar = (id: string) =>
      ctx.app.inject({
        method: "POST",
        url: `/api/imobiliaria/pos-chave/${e.posChave.id}/lembretes/${id}/enviar`,
        headers: ctx.h("gestor"),
        payload: { canal: "whatsapp" },
      });
    const ids = e.posChave.lembretes.map((l: { id: string }) => l.id) as string[];
    expect((await enviar(ids[0] as string)).statusCode).toBe(200);
    agora = new Date(AGORA.getTime() + 47 * 3_600_000);
    const cedo = await enviar(ids[1] as string);
    expect(cedo.statusCode).toBe(409);
    expect(cedo.json().erro).toMatch(/48h/);
    for (let n = 1; n <= 3; n++) {
      agora = new Date(AGORA.getTime() + n * 3 * DIA);
      expect((await enviar(ids[n] as string)).statusCode).toBe(200);
    }
    agora = new Date(AGORA.getTime() + 12 * DIA);
    const quinto = await enviar(ids[4] as string);
    expect(quinto.statusCode).toBe(409);
    expect(quinto.json().erro).toMatch(/4 contatos em 30 dias/);
  });

  it("limite usa os contatos do grupo no CRM e registra o lembrete lá", async () => {
    const ctx = await montar({ contatosCrm: true });
    const l = lead();
    await ctx.crm.transacao(TENANT, (tx) =>
      tx.salvar("crm_contatos_ativos", randomUUID(), EMPRESA_B, {
        pessoaId: l.telefone,
        ocorridaEm: new Date(AGORA.getTime() - 3_600_000).toISOString(),
        canal: "whatsapp",
      }),
    );
    const e = await criarEntrega(ctx, l);
    const r = await ctx.app.inject({
      method: "POST",
      url: `/api/imobiliaria/pos-chave/${e.posChave.id}/lembretes/hidraulica-30/enviar`,
      headers: ctx.h("gestor"),
      payload: { canal: "whatsapp" },
    });
    expect(r.statusCode).toBe(409);
  });

  it("sem envio automático nem canal informado responde 503 honesto", async () => {
    const ctx = await montar();
    const e = await criarEntrega(ctx, lead());
    const r = await ctx.app.inject({
      method: "POST",
      url: `/api/imobiliaria/pos-chave/${e.posChave.id}/lembretes/hidraulica-30/enviar`,
      headers: ctx.h("gestor"),
      payload: {},
    });
    expect(r.statusCode).toBe(503);
  });

  it("isolamento por empresa: outra empresa não vê nem usa o lead/checklist", async () => {
    const ctx = await montar();
    const e = await criarEntrega(ctx, lead());
    const b = (
      await ctx.app.inject({ method: "GET", url: "/api/imobiliaria/pos-chave", headers: ctx.h("outra") })
    ).json();
    expect(b.checklists).toEqual([]);
    await ctx.repo.salvarLead(lead({ status: "ganho" }));
    const candA = (
      await ctx.app.inject({ method: "GET", url: "/api/imobiliaria/pos-chave/candidatos", headers: ctx.h("gestor") })
    ).json();
    expect(candA.leads).toHaveLength(1);
    const candB = (
      await ctx.app.inject({ method: "GET", url: "/api/imobiliaria/pos-chave/candidatos", headers: ctx.h("outra") })
    ).json();
    expect(candB.leads).toEqual([]);
    const usar = await ctx.app.inject({
      method: "POST",
      url: "/api/imobiliaria/pos-chave",
      headers: ctx.h("outra"),
      payload: { leadId: e.posChave.leadId, tipoNegocio: "venda", entregaEm: data(0) },
    });
    expect(usar.statusCode).toBe(404);
    const env = await ctx.app.inject({
      method: "POST",
      url: `/api/imobiliaria/pos-chave/${e.posChave.id}/lembretes/hidraulica-30/enviar`,
      headers: ctx.h("outra"),
      payload: { canal: "whatsapp" },
    });
    expect(env.statusCode).toBe(404);
  });
});
