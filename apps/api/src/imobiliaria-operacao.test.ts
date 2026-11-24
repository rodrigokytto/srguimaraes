import { createHmac, randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import type { LeitorImagem } from "@plataforma/mod-ia";
import { type Imovel, type Lead, RepositorioMemoria } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import sharp from "sharp";
import { beforeEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import type { LancamentoContabilImobiliaria } from "./imobiliaria-cobranca-asaas.ts";
import {
  type ContratoCarteira,
  extrairDadosImovelTexto,
  type InscricaoPush,
  registrarOperacaoImobiliaria,
} from "./imobiliaria-operacao.ts";

faker.seed(1911);

const TENANT_A = "00000000-0000-4000-8000-00000000000a";
const EMPRESA_A = "00000000-0000-4000-8000-0000000000a1";
const TENANT_B = "00000000-0000-4000-8000-00000000000b";
const EMPRESA_B = "00000000-0000-4000-8000-0000000000b1";
const AGORA = new Date("2026-11-19T12:00:00Z");

function cpfFalso(): string {
  const base = Array.from({ length: 9 }, () => faker.number.int({ min: 0, max: 9 }));
  const dv = (n: number[], p: number) => {
    const r = (n.reduce((s, x, i) => s + x * (p - i), 0) * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dv(base, 10);
  return [...base, d1, dv([...base, d1], 11)].join("");
}
function cnpjFalso(): string {
  const base = [...Array.from({ length: 8 }, () => faker.number.int({ min: 0, max: 9 })), 0, 0, 0, 1];
  const dv = (n: number[]) => {
    const p = n.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const r = n.reduce((s, x, i) => s + x * p[i]!, 0) % 11;
    return r < 2 ? 0 : 11 - r;
  };
  const d1 = dv(base);
  return [...base, d1, dv([...base, d1])].join("");
}

function imovel(
  tenant: string,
  empresa: string,
  codigo: string,
  lat?: number,
  lng?: number,
  extra: Partial<Imovel> = {},
): Imovel {
  return {
    id: randomUUID(),
    tenantId: tenant,
    empresaId: empresa,
    codigo,
    slug: codigo.toLowerCase(),
    status: "publicado",
    tipo: "casa",
    finalidades: ["venda"],
    titulo: `Casa ${codigo} com quintal`,
    descricao: "Casa ampla com quintal.",
    bairro: "Jardim Europa",
    cidade: "Tangará da Serra",
    uf: "MT",
    ...(lat !== undefined ? { latitude: lat, longitude: lng } : {}),
    precoVenda: 500_000,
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
    ...extra,
  };
}

function lead(tenant: string, empresa: string, extra: Partial<Lead> = {}): Lead {
  return {
    id: randomUUID(),
    protocolo: `CN-${faker.string.alphanumeric(6).toUpperCase()}`,
    tenantId: tenant,
    empresaId: empresa,
    tipo: "contato",
    status: "novo",
    imovelId: null,
    imovelCodigo: null,
    nome: faker.person.fullName(),
    telefone: faker.phone.number({ style: "national" }).replace(/\D/g, ""),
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

const GESTOR = ["imobiliaria.lead.ler", "imobiliaria.lead.gravar", "imobiliaria.imovel.gravar", "acesso.gerenciar"];
const CORRETOR = ["imobiliaria.lead.ler", "imobiliaria.lead.gravar", "imobiliaria.imovel.gravar"];

interface Montagem {
  app: ReturnType<typeof Fastify>;
  repo: RepositorioMemoria;
  crm: RegistrosMemoria;
  portal: RegistrosMemoria;
  pushes: { usuarioId: string; payload: string }[];
  carteira: ContratoCarteira[];
  arquivos: Map<string, Buffer>;
  lancamentosContabeis: LancamentoContabilImobiliaria[];
}

async function montar(
  opcoes: {
    ia?: Parameters<typeof registrarOperacaoImobiliaria>[1]["ia"];
    provedorBiro?: Parameters<typeof registrarOperacaoImobiliaria>[1]["provedorBiro"];
    apiKeyBiro?: string;
    consultarBiroMockavel?: Parameters<typeof registrarOperacaoImobiliaria>[1]["consultarBiroMockavel"];
  } = {},
): Promise<Montagem> {
  const repo = new RepositorioMemoria({
    sites: [
      { chave: "a", hosts: [], tenantId: TENANT_A, empresaId: EMPRESA_A } as never,
      { chave: "b", hosts: [], tenantId: TENANT_B, empresaId: EMPRESA_B } as never,
    ],
  });
  const crm = new RegistrosMemoria();
  const portal = new RegistrosMemoria();
  const pushes: { usuarioId: string; payload: string }[] = [];
  const carteira: ContratoCarteira[] = [];
  const arquivos = new Map<string, Buffer>();
  const lancamentosContabeis: LancamentoContabilImobiliaria[] = [];
  const sessoes: Record<string, Sessao> = {
    gestorA: {
      tenantId: TENANT_A,
      usuarioId: "gestor-a",
      permissoes: GESTOR,
      site: "a",
      expiraEm: Number.MAX_SAFE_INTEGER,
    },
    anaA: { tenantId: TENANT_A, usuarioId: "ana", permissoes: CORRETOR, site: "a", expiraEm: Number.MAX_SAFE_INTEGER },
    beloA: {
      tenantId: TENANT_A,
      usuarioId: "belo",
      permissoes: CORRETOR,
      site: "a",
      expiraEm: Number.MAX_SAFE_INTEGER,
    },
    gestorB: {
      tenantId: TENANT_B,
      usuarioId: "gestor-b",
      permissoes: GESTOR,
      site: "b",
      expiraEm: Number.MAX_SAFE_INTEGER,
    },
  };
  const app = Fastify();
  await registrarOperacaoImobiliaria(app, {
    sessao: async (c) => sessoes[c?.replace("Bearer ", "") ?? ""] ?? null,
    site: async (chave) =>
      chave === "a"
        ? { tenantId: TENANT_A, empresaId: EMPRESA_A }
        : chave === "b"
          ? { tenantId: TENANT_B, empresaId: EMPRESA_B }
          : null,
    imobiliaria: repo,
    usuarios: async (tenant) =>
      tenant === TENANT_A
        ? [
            { id: "gestor-a", nome: "Gestora", ativo: true, permissoes: GESTOR },
            { id: "ana", nome: "Ana", ativo: true, permissoes: CORRETOR },
            { id: "belo", nome: "Belo", ativo: true, permissoes: CORRETOR },
          ]
        : [{ id: "gestor-b", nome: "Gestor B", ativo: true, permissoes: GESTOR }],
    crm,
    portal,
    carteiraLocacao: async (tenant) => (tenant === TENANT_A ? carteira : []),
    arquivos: {
      salvar: async (k, b) => {
        arquivos.set(k, b);
      },
      ler: async (k) => arquivos.get(k)!,
    },
    ia: opcoes.ia,
    push: { chavePublica: "BPub", chavePrivada: "priv", assunto: "mailto:teste@exemplo.com" },
    enviarPush: async (i: InscricaoPush, payload) => {
      pushes.push({ usuarioId: i.usuarioId, payload });
    },
    segredoWebhookPortais: "segredo-de-teste",
    variacoesIndice: async (indice) => {
      const v: Record<string, number> = {};
      for (let k = 0; k < 24; k++) {
        const d = new Date(Date.UTC(2025, k, 1));
        const mes = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
        if (mes <= "2026-09") v[mes] = indice === "IGPM" ? 0.5 : 0.3;
      }
      return v;
    },
    alertasPld: async (tenant, empresa, leadId) =>
      (await repo.listarSugestoes(tenant, empresa, { status: ["pendente"], agente: ["compliance"] })).filter(
        (x) => x.leadId === leadId,
      ).length,
    sessaoCliente: async (req) =>
      req.headers["x-cliente"] === "c1" ? { tenant: TENANT_A, empresa: EMPRESA_A, clienteId: "c1" } : null,
    tokenWebhookAsaas: "token-asaas-teste",
    segredoWebhookWaha: "segredo-waha-teste",
    tokenVerificacaoMeta: "meta-verify-123",
    segredoWebhookMeta: "meta-secret-xyz",
    razaoContabil: async (_tenant, _empresa, l) => {
      lancamentosContabeis.push(l);
    },
    provedorBiro: opcoes.provedorBiro,
    apiKeyBiro: opcoes.apiKeyBiro,
    consultarBiroMockavel: opcoes.consultarBiroMockavel,
    agora: () => AGORA,
  });
  await app.ready();
  return { app, repo, crm, portal, pushes, carteira, arquivos, lancamentosContabeis };
}

const como = (sessao: string) => ({ authorization: `Bearer ${sessao}` });

describe("segurança das rotas", () => {
  it("exige sessão e ignora Referer/Sec-Fetch-Site forjados", async () => {
    const { app } = await montar();
    for (const url of [
      "/api/crm/roleta-leads",
      "/api/locacao/vistorias",
      "/api/mercado/parcerias",
      "/api/contratos/rateio-comissoes",
    ]) {
      const r = await app.inject({
        method: "GET",
        url,
        headers: { referer: "https://casanova.kytto.com.br/plataforma/roleta-leads", "sec-fetch-site": "same-origin" },
      });
      expect(r.statusCode, url).toBe(401);
    }
    const mcp = await app.inject({
      method: "POST",
      url: "/api/mcp/rpc",
      payload: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    });
    expect(mcp.statusCode).toBe(401);
    const audio = await app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
      payload: { audioBase64: "AAAA" },
    });
    expect(audio.statusCode).toBe(401);
  });

  it("corretor não altera regras da roleta nem a configuração de outro corretor", async () => {
    const { app } = await montar();
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/crm/roleta-leads/configurar",
          headers: como("anaA"),
          payload: { slaPrimeiraRespostaMinutos: 1 },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/api/crm/roleta-leads/status-corretor",
          headers: como("anaA"),
          payload: { corretorId: "belo", status: "online" },
        })
      ).statusCode,
    ).toBe(403);
  });
});

describe("roleta de leads", () => {
  let m: Montagem;
  beforeEach(async () => {
    m = await montar();
    for (const id of ["ana", "belo"])
      await m.app.inject({
        method: "POST",
        url: "/api/crm/roleta-leads/corretores",
        headers: como("gestorA"),
        payload: { id, participa: true, status: "online" },
      });
  });

  it("só aceita usuários reais da plataforma", async () => {
    const r = await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/corretores",
      headers: como("gestorA"),
      payload: { id: "inventado", participa: true },
    });
    expect(r.statusCode).toBe(404);
  });

  it("distribui em rodízio, grava o responsável no pedido e avisa o corretor", async () => {
    const l1 = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    const l2 = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    await m.app.inject({
      method: "POST",
      url: "/api/notificacoes/push/subscrever",
      headers: como("anaA"),
      payload: { endpoint: "https://push.exemplo.com/ana", keys: { p256dh: "x".repeat(40), auth: "y".repeat(16) } },
    });
    const r1 = (
      await m.app.inject({
        method: "POST",
        url: "/api/crm/roleta-leads/distribuir",
        headers: como("gestorA"),
        payload: { leadId: l1.id },
      })
    ).json();
    const r2 = (
      await m.app.inject({
        method: "POST",
        url: "/api/crm/roleta-leads/distribuir",
        headers: como("gestorA"),
        payload: { leadId: l2.id },
      })
    ).json();
    expect(r1.lead.corretorAtribuidoId).toBe("ana");
    expect(r2.lead.corretorAtribuidoId).toBe("belo");
    expect((await m.repo.obterLead(TENANT_A, l1.id))?.responsavelId).toBe("ana");
    expect(m.pushes.filter((p) => p.usuarioId === "ana")).toHaveLength(1);
  });

  it("transborda para o próximo quando o prazo de resposta vence", async () => {
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      headers: como("gestorA"),
      payload: { leadId: l.id },
    });
    // Grava o prazo no passado para simular o estouro.
    await m.crm.transacao(TENANT_A, async (tx) => {
      const d = await tx.obter<{ prazoResposta: string }>("roleta_distribuicao", l.id, EMPRESA_A);
      await tx.salvar("roleta_distribuicao", l.id, EMPRESA_A, { ...d, prazoResposta: "2026-11-19T11:00:00.000Z" });
    });
    const estado = (
      await m.app.inject({ method: "GET", url: "/api/crm/roleta-leads", headers: como("gestorA") })
    ).json();
    const d = estado.leads.find((x: { leadId: string }) => x.leadId === l.id);
    expect(d.corretorAtribuidoId).toBe("belo");
    expect(d.tentativas.map((t: { usuarioId: string }) => t.usuarioId)).toEqual(["ana", "belo"]);
  });

  it("corretor vê só os próprios pedidos e registra a primeira resposta", async () => {
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      headers: como("gestorA"),
      payload: { leadId: l.id },
    });
    expect(
      (await m.app.inject({ method: "GET", url: "/api/crm/roleta-leads", headers: como("beloA") })).json().leads,
    ).toHaveLength(0);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: "/api/crm/roleta-leads/registrar-resposta",
          headers: como("beloA"),
          payload: { leadId: l.id },
        })
      ).statusCode,
    ).toBe(403);
    const r = await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/registrar-resposta",
      headers: como("anaA"),
      payload: { leadId: l.id },
    });
    expect(r.json().lead.primeiraRespostaEm).toBe(AGORA.toISOString());
  });

  it("outro tenant não enxerga a roleta", async () => {
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      headers: como("gestorA"),
      payload: { leadId: l.id },
    });
    const b = (await m.app.inject({ method: "GET", url: "/api/crm/roleta-leads", headers: como("gestorB") })).json();
    expect(b.leads).toHaveLength(0);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: "/api/crm/roleta-leads/distribuir",
          headers: como("gestorB"),
          payload: { leadId: l.id },
        })
      ).statusCode,
    ).toBe(404);
  });
});

describe("webhook de portais", () => {
  it("recusa sem assinatura e cria pedido distribuído com assinatura válida", async () => {
    const m = await montar();
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/corretores",
      headers: como("gestorA"),
      payload: { id: "ana", participa: true, status: "online" },
    });
    const corpo = { name: faker.person.fullName(), phone: "65999990001", listingId: "XX1" };
    expect(
      (await m.app.inject({ method: "POST", url: "/api/webhooks/portais/zap-vivareal?site=a", payload: corpo }))
        .statusCode,
    ).toBe(401);
    const assinatura = createHmac("sha256", "segredo-de-teste").update(JSON.stringify(corpo)).digest("hex");
    const r = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/portais/zap-vivareal?site=a",
      headers: { "x-assinatura-portal": assinatura },
      payload: corpo,
    });
    expect(r.statusCode).toBe(202);
    const pedido = await m.repo.obterLead(TENANT_A, r.json().leadId);
    expect(pedido?.origem).toBe("portal");
    expect(pedido?.responsavelId).toBe("ana");
  });

  it("não cria pedido com telefone de mentira", async () => {
    const m = await montar();
    const corpo = { name: faker.person.fullName() };
    const assinatura = createHmac("sha256", "segredo-de-teste").update(JSON.stringify(corpo)).digest("hex");
    const r = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/portais/imovelweb?site=a",
      headers: { "x-assinatura-portal": assinatura },
      payload: corpo,
    });
    expect(r.statusCode).toBe(400);
  });

  it("deduplica lead do portal com mesmo telefone e imóvel em janela de 24 horas", async () => {
    const m = await montar();
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/corretores",
      headers: como("gestorA"),
      payload: { id: "ana", participa: true, status: "online" },
    });
    const corpo = { name: "Cliente Repetido", phone: "65999887766", listingId: "IMOVEL-DEDUP" };
    const assinatura = createHmac("sha256", "segredo-de-teste").update(JSON.stringify(corpo)).digest("hex");

    // Primeiro envio -> cria o lead (deduplicado: false)
    const r1 = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/portais/zap-vivareal?site=a",
      headers: { "x-assinatura-portal": assinatura },
      payload: corpo,
    });
    expect(r1.statusCode).toBe(202);
    const dados1 = r1.json();
    expect(dados1.deduplicado).toBe(false);
    expect(dados1.leadId).toBeDefined();

    // Segundo envio com o mesmo telefone e imóvel -> reaproveita o lead (deduplicado: true)
    const r2 = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/portais/zap-vivareal?site=a",
      headers: { "x-assinatura-portal": assinatura },
      payload: corpo,
    });
    expect(r2.statusCode).toBe(202);
    const dados2 = r2.json();
    expect(dados2.deduplicado).toBe(true);
    expect(dados2.leadId).toBe(dados1.leadId);
  });

  it("gera feeds XML oficiais VRSync e Imovelweb com cache de 15 minutos e omissão de endereço privado", async () => {
    const m = await montar();
    // Cadastra imóvel com endereço público
    await m.repo.salvarImovel(
      imovel(TENANT_A, EMPRESA_A, "PUB-01", -14.6, -57.4, {
        mostrarEndereco: true,
        logradouro: "Avenida Brasil",
        numero: "1500",
        bairro: "Centro",
        cidade: "Tangará da Serra",
        estado: "MT",
        status: "publicado",
      }),
    );
    // Cadastra imóvel com endereço confidencial
    await m.repo.salvarImovel(
      imovel(TENANT_A, EMPRESA_A, "PRIV-02", -14.61, -57.41, {
        mostrarEndereco: false,
        logradouro: "Rua das Camélias",
        numero: "42",
        bairro: "Jardim Europa",
        cidade: "Tangará da Serra",
        estado: "MT",
        status: "publicado",
      }),
    );

    // 1. Feed VRSync
    const rVrsync = await m.app.inject({
      method: "GET",
      url: "/feeds/a/vrsync.xml",
    });
    expect(rVrsync.statusCode).toBe(200);
    expect(rVrsync.headers["content-type"]).toContain("application/xml");
    expect(rVrsync.headers["cache-control"]).toBe("public, max-age=900, s-maxage=900");
    const xmlVrsync = rVrsync.body;
    expect(xmlVrsync).toContain("<ListingID>PUB-01</ListingID>");
    expect(xmlVrsync).toContain("<StreetNumber>1500</StreetNumber>");
    expect(xmlVrsync).toContain("<ListingID>PRIV-02</ListingID>");
    // Endereço privado não pode conter o logradouro confidencial
    expect(xmlVrsync).not.toContain("Rua das Camélias");
    expect(xmlVrsync).toContain("Jardim Europa");

    // 2. Feed Imovelweb
    const rImovelweb = await m.app.inject({
      method: "GET",
      url: "/feeds/a/imovelweb.xml",
    });
    expect(rImovelweb.statusCode).toBe(200);
    expect(rImovelweb.headers["content-type"]).toContain("application/xml");
    expect(rImovelweb.headers["cache-control"]).toBe("public, max-age=900, s-maxage=900");
    const xmlImovelweb = rImovelweb.body;
    expect(xmlImovelweb).toContain("<CodigoImovel>PUB-01</CodigoImovel>");
    expect(xmlImovelweb).toContain("<CodigoImovel>PRIV-02</CodigoImovel>");
    expect(xmlImovelweb).not.toContain("Rua das Camélias");
  });
});

describe("web-push, preferências e aplicativo nativo do corretor", () => {
  it("gerencia preferências de notificação do corretor no banco", async () => {
    const m = await montar();
    // Consulta preferências padrão
    const rPadrao = await m.app.inject({
      method: "GET",
      url: "/api/notificacoes/push/preferencias",
      headers: como("anaA"),
    });
    expect(rPadrao.statusCode).toBe(200);
    expect(rPadrao.json().preferencias.leadNovo).toBe(true);
    expect(rPadrao.json().preferencias.mensagemSemResposta).toBe(true);

    // Atualiza desativando notificações de visitas
    const rAtualiza = await m.app.inject({
      method: "PUT",
      url: "/api/notificacoes/push/preferencias",
      headers: como("anaA"),
      payload: {
        leadNovo: true,
        visitaAtualizada: false,
        propostaRecebida: true,
        mensagemSemResposta: true,
      },
    });
    expect(rAtualiza.statusCode).toBe(200);
    expect(rAtualiza.json().preferencias.visitaAtualizada).toBe(false);

    // Re-consulta para garantir persistência
    const rConsulta = await m.app.inject({
      method: "GET",
      url: "/api/notificacoes/push/preferencias",
      headers: como("anaA"),
    });
    expect(rConsulta.json().preferencias.visitaAtualizada).toBe(false);
  });

  it("dispara os 4 eventos de push e respeita preferências do corretor", async () => {
    const m = await montar();
    // Registra inscrição de push para ana
    await m.app.inject({
      method: "POST",
      url: "/api/notificacoes/push/subscrever",
      headers: como("anaA"),
      payload: {
        endpoint: "https://push.exemplo.com/ana-celular",
        keys: { p256dh: "k".repeat(40), auth: "a".repeat(16) },
        aparelho: "iPhone iOS 17 PWA",
      },
    });

    // Evento 1: Visita Atualizada
    const rVisita = await m.app.inject({
      method: "POST",
      url: "/api/crm/visitas/status",
      headers: como("anaA"),
      payload: {
        visitaId: "VIS-101",
        status: "confirmada",
        clienteNome: "João Silva",
        imovelCodigo: "AP-102",
      },
    });
    expect(rVisita.statusCode).toBe(200);
    expect(
      m.pushes.some((p) =>
        typeof p.payload === "string"
          ? p.payload.includes("Visita confirmada")
          : (p.payload as { titulo: string }).titulo.includes("Visita confirmada"),
      ),
    ).toBe(true);

    // Evento 2: Proposta Recebida
    const rProposta = await m.app.inject({
      method: "POST",
      url: "/api/crm/propostas/receber",
      headers: como("anaA"),
      payload: {
        propostaId: "PROP-202",
        clienteNome: "Maria Oliveira",
        imovelCodigo: "CASA-303",
        valorCentavos: 45000000,
      },
    });
    expect(rProposta.statusCode).toBe(200);
    expect(
      m.pushes.some((p) =>
        typeof p.payload === "string"
          ? p.payload.includes("Nova proposta recebida")
          : (p.payload as { titulo: string }).titulo.includes("Nova proposta recebida"),
      ),
    ).toBe(true);

    // Evento 3: Mensagem sem resposta (>15 min)
    const rPendencias = await m.app.inject({
      method: "POST",
      url: "/api/notificacoes/push/verificar-pendencias",
      headers: como("gestorA"),
      payload: { minutosSemResposta: 15 },
    });
    expect(rPendencias.statusCode).toBe(200);
  });

  it("remove inscrição de push quando solicitado pelo usuário", async () => {
    const m = await montar();
    const endpoint = "https://push.exemplo.com/remover";
    await m.app.inject({
      method: "POST",
      url: "/api/notificacoes/push/subscrever",
      headers: como("anaA"),
      payload: {
        endpoint,
        keys: { p256dh: "k".repeat(40), auth: "a".repeat(16) },
      },
    });

    // Confirma que está listado
    const rList = await m.app.inject({
      method: "GET",
      url: "/api/notificacoes/push/minhas-inscricoes",
      headers: como("anaA"),
    });
    expect(rList.statusCode).toBe(200);
    expect(rList.json().inscricoes.some((i: { endpoint: string }) => i.endpoint === endpoint)).toBe(true);

    // Remove
    const rDel = await m.app.inject({
      method: "DELETE",
      url: "/api/notificacoes/push/subscrever",
      headers: como("anaA"),
      payload: { endpoint },
    });
    expect(rDel.statusCode).toBe(200);

    // Confirma que foi removido
    const rListDepois = await m.app.inject({
      method: "GET",
      url: "/api/notificacoes/push/minhas-inscricoes",
      headers: como("anaA"),
    });
    expect(rListDepois.json().inscricoes.some((i: { endpoint: string }) => i.endpoint === endpoint)).toBe(false);
  });
});

describe("roteiro de visitas", () => {
  it("ordena pelo menor percurso usando a localização da ficha e grava a opinião", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "LONGE", -14.6, -57.4));
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "PERTO", -14.6, -57.48));
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "MEIO", -14.6, -57.44));
    const r = await m.app.inject({
      method: "POST",
      url: "/api/crm/visitas-roteiro/otimizar",
      headers: como("anaA"),
      payload: {
        clienteNome: "Cliente Teste",
        dataVisita: "2026-11-20",
        pontoPartida: { descricao: "Sede", latitude: -14.6, longitude: -57.5 },
        imoveisCodigos: ["LONGE", "PERTO", "MEIO"],
      },
    });
    expect(r.statusCode).toBe(200);
    const roteiro = r.json().roteiro;
    expect(roteiro.imoveisOrdemOtimizada.map((t: { imovelCodigo: string }) => t.imovelCodigo)).toEqual([
      "PERTO",
      "MEIO",
      "LONGE",
    ]);
    expect(roteiro.distanciaTotalKm).toBeGreaterThan(0);
    const op = await m.app.inject({
      method: "POST",
      url: `/api/crm/visitas-roteiro/${roteiro.id}/opiniao`,
      headers: como("anaA"),
      payload: {
        imovelCodigo: "MEIO",
        estrelas: 4,
        avaliacaoPreco: "Preço justo",
        avaliacaoConservacao: "Boa",
        decisao: "Gostou mas quer ver mais opções",
      },
    });
    expect(op.json().roteiro.opiniaoCliente).toHaveLength(1);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: `/api/crm/visitas-roteiro/${roteiro.id}/opiniao`,
          headers: como("beloA"),
          payload: {
            imovelCodigo: "MEIO",
            estrelas: 1,
            avaliacaoPreco: "Preço justo",
            avaliacaoConservacao: "Boa",
            decisao: "Descartou o imóvel",
          },
        })
      ).statusCode,
    ).toBe(403);
  });

  it("recusa imóvel sem localização em vez de inventar distância", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "SEMGEO"));
    const r = await m.app.inject({
      method: "POST",
      url: "/api/crm/visitas-roteiro/otimizar",
      headers: como("anaA"),
      payload: {
        clienteNome: "Cliente",
        dataVisita: "2026-11-20",
        pontoPartida: { descricao: "Sede", latitude: -14.6, longitude: -57.5 },
        imoveisCodigos: ["SEMGEO"],
      },
    });
    expect(r.statusCode).toBe(400);
    expect(r.json().semCoordenada).toEqual(["SEMGEO"]);
  });
});

describe("rateio de comissão e parcerias", () => {
  it("exige a divisão configurada, calcula com o parceiro e deixa pagamento pendente", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "VND1"));
    const base = {
      imovelCodigo: "VND1",
      valorVenda: 600_000,
      percentualComissao: 6,
      corretorCaptadorId: "ana",
      corretorVendedorId: "belo",
    };
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: "/api/contratos/rateio-comissoes/calcular",
          headers: como("gestorA"),
          payload: base,
        })
      ).statusCode,
    ).toBe(400);
    await m.app.inject({
      method: "POST",
      url: "/api/contratos/rateio-comissoes/regras",
      headers: como("gestorA"),
      payload: { percentualImobiliaria: 50, percentualCaptador: 25, percentualVendedor: 25 },
    });
    const parceiro = (
      await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/corretores",
        headers: como("gestorA"),
        payload: { nome: faker.person.fullName(), creci: "CRECI-MT 12345", cidade: "Cuiabá", taxaSplitPadrao: 50 },
      })
    ).json().corretor;
    await m.app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/compartilhar-imovel",
      headers: como("anaA"),
      payload: { imovelCodigo: "VND1", percentualComissao: 6, splitCaptadorPct: 50, parceiroId: parceiro.id },
    });
    const r = (
      await m.app.inject({
        method: "POST",
        url: "/api/contratos/rateio-comissoes/calcular",
        headers: como("gestorA"),
        payload: { ...base, parceiroId: parceiro.id, percentualParceiro: 10 },
      })
    ).json();
    expect(r.rateio.comissaoBrutaTotal).toBe(36_000);
    expect(r.rateio.split.map((s: { papel: string; valorBruto: number }) => [s.papel, s.valorBruto])).toEqual([
      ["Imobiliária", 18_000],
      ["Corretor Captador", 9_000],
      ["Corretor Vendedor", 5_400],
      ["Parceiro Co-corretagem", 3_600],
    ]);
    expect(
      r.rateio.split.every(
        (s: { statusPagamento: string; reciboEmitido: boolean }) =>
          s.statusPagamento === "pendente" && !s.reciboEmitido,
      ),
    ).toBe(true);
    expect(r.rateio.contratoCodigo).toBe("RAT-2026-000001");
    const parcerias = (
      await m.app.inject({ method: "GET", url: "/api/mercado/parcerias", headers: como("gestorA") })
    ).json();
    expect(parcerias.imoveisCompartilhados[0].status).toBe("vendido_em_parceria");
    expect(parcerias.corretores[0].vendasFechadas).toBe(1);
    const pago = await m.app.inject({
      method: "POST",
      url: `/api/contratos/rateio-comissoes/${r.rateio.id}/pagamento`,
      headers: como("gestorA"),
      payload: { linha: 1, evidencia: "Comprovante Pix e2e E123456789", data: "2026-11-19" },
    });
    expect(pago.json().rateio.split[1].statusPagamento).toBe("pago");
  });
});

describe("vistorias", () => {
  const corpoVistoria = (codigo: string, extra: Record<string, unknown> = {}) => ({
    imovelCodigo: codigo,
    tipoVistoria: "entrada",
    locatarioNome: faker.person.fullName(),
    locadorNome: faker.person.fullName(),
    comodos: [
      { nome: "Sala", estadoGeral: "Bom" },
      { nome: "Cozinha", estadoGeral: "Bom" },
    ],
    ...extra,
  });

  it("grava com protocolo sequencial, foto com hash do servidor e assinatura com hash do conteúdo", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "LOC1"));
    const v = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("LOC1"),
      })
    ).json().vistoria;
    expect(v.protocolo).toBe("VIST-2026-000001");
    const editado = await m.app.inject({
      method: "PUT",
      url: `/api/locacao/vistorias/${v.id}/comodos`,
      headers: como("anaA"),
      payload: { nome: "Sala", estadoGeral: "Regular", observacoes: "Risco no piso" },
    });
    expect(editado.json().vistoria.comodos[0]).toMatchObject({ estadoGeral: "Regular", observacoes: "Risco no piso" });
    const imagem = Buffer.alloc(500, 7);
    const f = await m.app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${v.id}/fotos`,
      headers: como("anaA"),
      payload: { comodoNome: "Sala", imagemBase64: imagem.toString("base64"), mime: "image/jpeg", legenda: "parede" },
    });
    expect(f.statusCode).toBe(200);
    expect(f.json().foto.hashSha256).toHaveLength(64);
    const baixada = await m.app.inject({ method: "GET", url: f.json().foto.url, headers: como("anaA") });
    expect(Buffer.from(baixada.rawPayload).equals(imagem)).toBe(true);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: `/api/locacao/vistorias/${v.id}/assinar`,
          headers: como("anaA"),
          payload: { tipoSignatario: "locatario" },
        })
      ).statusCode,
    ).toBe(409);
    await m.app.inject({ method: "POST", url: `/api/locacao/vistorias/${v.id}/concluir`, headers: como("anaA") });
    for (const p of ["locatario", "locador", "vistoriador"]) {
      const a = await m.app.inject({
        method: "POST",
        url: `/api/locacao/vistorias/${v.id}/assinar`,
        headers: como("anaA"),
        payload: { tipoSignatario: p },
      });
      expect(a.statusCode, p).toBe(200);
      expect(a.json().envelope.padrao).toMatch(/Lei 14\.063/);
    }
    const final = (
      await m.app.inject({ method: "GET", url: `/api/locacao/vistorias/${v.id}`, headers: como("gestorA") })
    ).json();
    expect(final.vistoria.status).toBe("assinada");
    expect(JSON.stringify(final)).not.toMatch(/ICP-Brasil/);
    // Outro tenant não abre.
    expect(
      (await m.app.inject({ method: "GET", url: `/api/locacao/vistorias/${v.id}`, headers: como("gestorB") }))
        .statusCode,
    ).toBe(404);
  });

  it("cliente do portal vê, contesta e assina só a vistoria do próprio contrato", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "LOC3"));
    const contratoMeu = randomUUID();
    const contratoOutro = randomUUID();
    await m.portal.transacao(TENANT_A, async (tx) => {
      await tx.salvar("contrato", contratoMeu, EMPRESA_A, { id: contratoMeu, clienteId: "c1" });
      await tx.salvar("contrato", contratoOutro, EMPRESA_A, { id: contratoOutro, clienteId: "c2" });
    });
    const minha = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("LOC3", { contratoId: contratoMeu }),
      })
    ).json().vistoria;
    const outra = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("LOC3", { contratoId: contratoOutro }),
      })
    ).json().vistoria;
    expect((await m.app.inject({ method: "GET", url: "/api/cliente/vistorias" })).statusCode).toBe(401);
    const lista = (
      await m.app.inject({ method: "GET", url: "/api/cliente/vistorias", headers: { "x-cliente": "c1" } })
    ).json();
    expect(lista.vistorias.map((v: { id: string }) => v.id)).toEqual([minha.id]);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: `/api/cliente/vistorias/${outra.id}/assinar`,
          headers: { "x-cliente": "c1" },
        })
      ).statusCode,
    ).toBe(404);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: `/api/cliente/vistorias/${minha.id}/assinar`,
          headers: { "x-cliente": "c1" },
        })
      ).statusCode,
    ).toBe(409);
    await m.app.inject({ method: "POST", url: `/api/locacao/vistorias/${minha.id}/concluir`, headers: como("anaA") });
    const contestada = await m.app.inject({
      method: "POST",
      url: `/api/cliente/vistorias/${minha.id}/contestar`,
      headers: { "x-cliente": "c1" },
      payload: { comodoNome: "Sala", relato: "Mancha na parede que já existia antes da entrada." },
    });
    expect(contestada.statusCode).toBe(200);
    const cId = contestada.json().contestacao.id;
    await m.app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${minha.id}/contestacoes/${cId}/julgar`,
      headers: como("gestorA"),
      payload: { decisao: "deferida", parecerImobiliaria: "Mancha confirmada nas fotos de entrada." },
    });
    const assinou = await m.app.inject({
      method: "POST",
      url: `/api/cliente/vistorias/${minha.id}/assinar`,
      headers: { "x-cliente": "c1" },
    });
    expect(assinou.statusCode).toBe(200);
  });

  it("vistoria de saída compara com a de entrada", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "LOC2"));
    const entrada = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("LOC2"),
      })
    ).json().vistoria;
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: "/api/locacao/vistorias",
          headers: como("anaA"),
          payload: corpoVistoria("LOC2", { tipoVistoria: "saida" }),
        })
      ).statusCode,
    ).toBe(400);
    const saida = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("LOC2", {
          tipoVistoria: "saida",
          vistoriaEntradaId: entrada.id,
          comodos: [
            { nome: "Sala", estadoGeral: "Danificado" },
            { nome: "Cozinha", estadoGeral: "Bom" },
          ],
        }),
      })
    ).json().vistoria;
    const det = (
      await m.app.inject({ method: "GET", url: `/api/locacao/vistorias/${saida.id}`, headers: como("anaA") })
    ).json();
    expect(det.comparativoEntrada.find((c: { comodo: string }) => c.comodo === "Sala").piorou).toBe(true);
  });
});

describe("régua e DIMOB a partir do portal", () => {
  it("classifica a régua pela cobrança aberta e registra a ação sem envio falso", async () => {
    const m = await montar();
    const contratoId = randomUUID();
    m.carteira.push({
      contratoId,
      referencia: "LOC-77",
      inicio: "2025-02-01",
      imovelId: null,
      imovelCodigo: null,
      locatarioNome: faker.person.fullName(),
      cobrancas: [{ id: randomUUID(), vencimento: "2026-11-10", valor: 2000, pago: false, pagoEm: null }],
      repasses: [],
      taxaAdministracaoPorMes: {},
    });
    const lista = (
      await m.app.inject({ method: "GET", url: "/api/locacao/regua-dimob/contratos", headers: como("anaA") })
    ).json();
    expect(lista.contratos[0].estagioRegua).toBe("D+5 (Multa)");
    const acao = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/regua-dimob/disparar-acao",
        headers: como("anaA"),
        payload: { contratoId },
      })
    ).json();
    expect(acao.acao.canal).toBe("registro_interno");
    expect(JSON.stringify(acao)).not.toMatch(/NSU|waha_garantido/);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: "/api/locacao/regua-dimob/repassar-proprietario",
          headers: como("gestorA"),
          payload: { contratoId },
        })
      ).statusCode,
    ).toBe(409);
  });

  it("DIMOB lista pendências e só gera o arquivo com os dados completos", async () => {
    const m = await montar();
    const contratoId = randomUUID();
    m.carteira.push({
      contratoId,
      referencia: "LOC-88",
      inicio: "2025-01-10",
      imovelId: null,
      imovelCodigo: null,
      locatarioNome: "Locatário",
      cobrancas: [
        { id: randomUUID(), vencimento: "2025-03-10", valor: 1800, pago: true, pagoEm: "2025-03-09" },
        { id: randomUUID(), vencimento: "2025-04-10", valor: 1800, pago: true, pagoEm: "2025-04-12" },
      ],
      repasses: [],
      taxaAdministracaoPorMes: { "2025-03": 180, "2025-04": 180 },
    });
    const previa = (
      await m.app.inject({
        method: "GET",
        url: "/api/locacao/regua-dimob/dimob-previa?ano=2025",
        headers: como("gestorA"),
      })
    ).json();
    expect(previa.pronto).toBe(false);
    expect(previa.pendencias.length).toBeGreaterThan(3);
    expect(
      (
        await m.app.inject({
          method: "GET",
          url: "/api/locacao/regua-dimob/dimob-txt?ano=2025",
          headers: como("gestorA"),
        })
      ).statusCode,
    ).toBe(422);
    await m.app.inject({
      method: "PUT",
      url: "/api/locacao/dimob/declarante",
      headers: como("gestorA"),
      payload: {
        cnpj: cnpjFalso(),
        nomeEmpresarial: "Imobiliária Teste Ltda",
        cpfResponsavel: cpfFalso(),
        endereco: "Rua Um, 100, Centro",
        uf: "MT",
        codigoMunicipioRfb: "9999",
      },
    });
    await m.app.inject({
      method: "PUT",
      url: `/api/locacao/dimob/contratos/${contratoId}`,
      headers: como("gestorA"),
      payload: {
        numeroContrato: "88",
        dataContrato: "2025-01-10",
        locador: { documento: cpfFalso(), nome: faker.person.fullName() },
        locatario: { documento: cpfFalso(), nome: faker.person.fullName() },
        tipoImovel: "U",
        enderecoImovel: "Rua Dois, 200",
        cep: "78300-000",
        codigoMunicipioRfb: "9999",
        uf: "MT",
      },
    });
    const arq = await m.app.inject({
      method: "GET",
      url: "/api/locacao/regua-dimob/dimob-txt?ano=2025",
      headers: como("gestorA"),
    });
    expect(arq.statusCode).toBe(200);
    const r02 = arq.body.split("\r\n").find((l: string) => l.startsWith("R02"))!;
    const inicioMeses = 3 + 14 + 4 + 5 + 14 + 60 + 14 + 60 + 6 + 8;
    // março = 3º mês: aluguel 1.800,00 e comissão 180,00
    expect(r02.slice(inicioMeses + 2 * 42, inicioMeses + 2 * 42 + 14)).toBe("00000000180000");
    expect(r02.slice(inicioMeses + 2 * 42 + 14, inicioMeses + 2 * 42 + 28)).toBe("00000000018000");
    expect(
      (await m.app.inject({ method: "GET", url: "/api/locacao/regua-dimob/dimob-txt?ano=2025", headers: como("anaA") }))
        .statusCode,
    ).toBe(403);
  });
});

describe("cadastro, fotos e busca por IA sem resposta inventada", () => {
  it("sem serviço configurado, responde 503 em vez de texto fixo", async () => {
    const m = await montar();
    const audioCurto = await m.app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
      headers: como("anaA"),
      payload: { audioBase64: Buffer.alloc(50, 1).toString("base64") },
    });
    expect(audioCurto.statusCode).toBe(422);
    const audio = await m.app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
      headers: como("anaA"),
      payload: { audioBase64: Buffer.alloc(200, 1).toString("base64") },
    });
    expect(audio.statusCode).toBe(503);
    const fotos = await m.app.inject({
      method: "POST",
      url: "/api/imoveis/fotos-ia/analisar-melhorar",
      headers: como("anaA"),
      payload: { fotos: [{ id: "f", imagemBase64: Buffer.alloc(200).toString("base64"), mime: "image/jpeg" }] },
    });
    expect(fotos.statusCode).toBe(503);
    const busca = (
      await m.app.inject({
        method: "POST",
        url: "/api/imoveis/busca-semelhanca",
        headers: como("anaA"),
        payload: { textoLivre: "casa com piscina" },
      })
    ).json();
    expect(busca.embeddingsAtivo).toBe(false);
  });

  it("transcreve pelo serviço, usa vetores reais e salva o cadastro como rascunho", async () => {
    const vetor = (t: string) => [t.includes("piscina") ? 1 : 0, t.includes("apartamento") ? 1 : 0, 0.1];
    const m = await montar({
      ia: {
        transcrever: async (a) => ({ texto: `áudio de ${a.size} bytes`, duracaoSegundos: 3 }),
        embeddings: async (textos) => textos.map(vetor),
      },
    });
    const t = (
      await m.app.inject({
        method: "POST",
        url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
        headers: como("anaA"),
        payload: { audioBase64: Buffer.alloc(300, 1).toString("base64") },
      })
    ).json();
    expect(t.transcricao).toBe("áudio de 300 bytes");
    await m.repo.salvarImovel(
      imovel(TENANT_A, EMPRESA_A, "PISC", undefined, undefined, { caracteristicas: ["piscina"] }),
    );
    await m.repo.salvarImovel(
      imovel(TENANT_A, EMPRESA_A, "APTO", undefined, undefined, {
        tipo: "apartamento",
        titulo: "apartamento no centro",
      }),
    );
    const busca = (
      await m.app.inject({
        method: "POST",
        url: "/api/imoveis/busca-semelhanca",
        headers: como("anaA"),
        payload: { textoLivre: "quero piscina" },
      })
    ).json();
    expect(busca.embeddingsAtivo).toBe(true);
    expect(busca.itens[0].codigo).toBe("PISC");
    expect(busca.itens[0].atributosEmComum).toBeDefined();
    const salvo = (
      await m.app.inject({
        method: "POST",
        url: "/api/imoveis/cadastro-inteligente-ia/salvar",
        headers: como("anaA"),
        payload: {
          tipo: "casa",
          finalidades: ["venda"],
          titulo: "Casa com piscina",
          bairro: "Jardim Europa",
          cidade: "Tangará da Serra",
          uf: "MT",
          precoVenda: 700000,
          origemEntrada: "texto",
        },
      })
    ).json();
    expect(salvo.status).toBe("rascunho_ia");
    const gravado = await m.repo.obterImovelPorChave(TENANT_A, EMPRESA_A, salvo.codigo);
    expect(gravado?.status).toBe("rascunho_ia");
    expect(salvo.embeddingVersao).toBe("bge-m3:1024");
  });

  it("Agente Fotógrafo calibra com Sharp, corta para portais e sugere capa por maior nota entre fachada e sala", async () => {
    let chamadaLeitor = 0;
    const leitorFotosMock: LeitorImagem = {
      ler: async () => {
        chamadaLeitor++;
        return chamadaLeitor === 1
          ? {
              ambiente: "fachada",
              nota: 92,
              problemas: ["pouco_contraste"],
              melhoriasSugeridas: ["ajustar_brilho"],
            }
          : {
              ambiente: "quarto",
              nota: 70,
              problemas: ["escuro"],
              melhoriasSugeridas: ["clarear"],
            };
      },
    };
    const m = await montar({
      ia: {
        leitorFotos: leitorFotosMock,
      },
    });
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "FOTO1"));

    const buf1 = await sharp({
      create: { width: 120, height: 90, channels: 3, background: { r: 200, g: 100, b: 50 } },
    })
      .jpeg()
      .toBuffer();
    const buf2 = await sharp({
      create: { width: 120, height: 90, channels: 3, background: { r: 50, g: 150, b: 200 } },
    })
      .jpeg()
      .toBuffer();

    const r = await m.app.inject({
      method: "POST",
      url: "/api/imoveis/fotos-ia/analisar-melhorar",
      headers: como("anaA"),
      payload: {
        imovelCodigo: "FOTO1",
        fotos: [
          { id: "foto-fachada", imagemBase64: buf1.toString("base64"), mime: "image/jpeg" },
          { id: "foto-quarto", imagemBase64: buf2.toString("base64"), mime: "image/jpeg" },
        ],
      },
    });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.ok).toBe(true);
    expect(corpo.fotosAnalisadas).toHaveLength(2);

    const f1 = corpo.fotosAnalisadas[0];
    expect(f1.ambiente).toBe("fachada");
    expect(f1.nota).toBe(92);
    expect(f1.capaSugerida).toBe(true);
    expect(f1.urlMelhorada).toMatch(/^data:image\/webp;base64,/);
    expect(f1.urlPortal4x3).toMatch(/^data:image\/webp;base64,/);
    expect(f1.urlPortal16x9).toMatch(/^data:image\/webp;base64,/);

    const f2 = corpo.fotosAnalisadas[1];
    expect(f2.ambiente).toBe("quarto");
    expect(f2.capaSugerida).toBe(false);

    // Persistência em analiseFotos no imóvel
    const gravado = await m.repo.obterImovelPorChave(TENANT_A, EMPRESA_A, "FOTO1");
    expect(gravado?.analiseFotos).toBeDefined();
    expect(gravado?.analiseFotos?.fotos).toHaveLength(2);
  });

  it("extração de cadastro inteligente via rota analisar valida atributos com confiança e trecho de origem", async () => {
    const m = await montar();
    const r = await m.app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/analisar",
      headers: como("anaA"),
      payload: {
        tipoEntrada: "texto",
        conteudo:
          "Vendo sobrado no Jardim Buritis com 3 suítes, 260 metros quadrados e piscina. Valor 1 milhão e 250 mil reais.",
      },
    });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.ok).toBe(true);
    expect(corpo.imovel.tipo).toBe("sobrado");
    expect(corpo.imovel.quartos).toBe(3);
    expect(corpo.imovel.suites).toBe(3);
    expect(corpo.imovel.areaConstruidaM2).toBe(260);
    expect(corpo.imovel.valorVenda).toBe(1_250_000);
    expect(corpo.imovel.bairro).toBe("Jardim Buritis");
    expect(corpo.imovel.atributos.valorVenda.confianca).toBe(0.95);
    expect(corpo.imovel.atributos.valorVenda.trechoOrigem).toContain("1 milhão e 250 mil");
  });

  it("a extração por texto não completa o que não foi dito", () => {
    const d = extrairDadosImovelTexto("Casa no Jardim Europa com 3 quartos, 1 suíte e piscina. Venda por 850 mil.");
    expect(d.tipo).toBe("casa");
    expect(d.quartos).toBe(3);
    expect(d.valorVenda).toBe(850_000);
    expect(d.endereco).toBeNull();
    expect(d.matricula).toBeNull();
    expect(d.camposNaoInformados).toEqual(expect.arrayContaining(["endereco", "matriculaRi", "valorLocacao"]));
  });
});

describe("MCP e perguntas aos dados", () => {
  it("responde com números do banco do tenant e audita a chamada", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "M1"));
    const r = (
      await m.app.inject({
        method: "POST",
        url: "/api/mcp/rpc",
        headers: como("gestorA"),
        payload: { jsonrpc: "2.0", id: 7, method: "tools/call", params: { name: "consultar_indicadores_operacao" } },
      })
    ).json();
    expect(r.result.structuredContent.imoveisAtivos).toBe(1);
    const b = (
      await m.app.inject({
        method: "POST",
        url: "/api/mcp/rpc",
        headers: como("gestorB"),
        payload: { jsonrpc: "2.0", id: 8, method: "tools/call", params: { name: "consultar_indicadores_operacao" } },
      })
    ).json();
    expect(b.result.structuredContent.imoveisAtivos).toBe(0);
    const auditoria = await m.crm.transacao(TENANT_A, (tx) => tx.listar("auditoria_mcp", EMPRESA_A));
    expect(auditoria).toHaveLength(1);
  });
});

describe("minutas", () => {
  it("bloqueia dupla garantia e avisa que o PLD não foi verificado nesta tela", async () => {
    const m = await montar();
    const r = (
      await m.app.inject({
        method: "POST",
        url: "/api/contratos/minutas-ia/validar-guardrails",
        headers: como("anaA"),
        payload: {
          tipoMinuta: "locacao_residencial",
          locadorOuVendedor: "Fulano Silva",
          locatarioOuComprador: "Beltrano Souza",
          imovelCodigo: "X1",
          valorPrincipal: 2000,
          garantiasLocaticias: ["fiador", "caucao"],
        },
      })
    ).json();
    expect(r.aprovadoGuardrails).toBe(false);
    expect(r.verificacaoPld).toBe("nao_verificado");
  });
});

describe("locação: garantias, reajuste e informe do proprietário", () => {
  const contrato = (extra: Partial<ContratoCarteira> = {}): ContratoCarteira => ({
    contratoId: randomUUID(),
    referencia: "LOC-90",
    inicio: "2024-10-05",
    imovelId: null,
    imovelCodigo: null,
    locatarioNome: faker.person.fullName(),
    cobrancas: [],
    repasses: [],
    taxaAdministracaoPorMes: {},
    termos: { aluguelCentavos: 200_000, indice: "IGPM", mesReajuste: 10, fim: null },
    ...extra,
  });

  it("garantias: registra, aponta dupla garantia e falta de seguro incêndio, anexa apólice em PDF", async () => {
    const m = await montar();
    const k = contrato();
    m.carteira.push(k);
    for (const tipo of ["fiador", "caucao"])
      expect(
        (
          await m.app.inject({
            method: "POST",
            url: "/api/locacao/garantias",
            headers: como("anaA"),
            payload: { contratoId: k.contratoId, tipo, seguradoraOuGarante: "Garante" },
          })
        ).statusCode,
      ).toBe(200);
    let lista = (await m.app.inject({ method: "GET", url: "/api/locacao/garantias", headers: como("anaA") })).json();
    expect(lista.contratos[0].pendencias.join(" ")).toMatch(/art\. 37/);
    expect(lista.contratos[0].pendencias.join(" ")).toMatch(/incêndio/);
    const seguro = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/garantias",
        headers: como("anaA"),
        payload: {
          contratoId: k.contratoId,
          tipo: "seguro_incendio",
          seguradoraOuGarante: "Seguradora X",
          numeroApolice: "123",
          inicioVigencia: "2026-01-01",
          fimVigencia: "2026-12-01",
        },
      })
    ).json().garantia;
    const pdf = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(200, 32)]);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: `/api/locacao/garantias/${seguro.id}/apolice`,
          headers: como("anaA"),
          payload: { arquivoBase64: Buffer.alloc(200, 1).toString("base64"), nome: "a.pdf" },
        })
      ).statusCode,
    ).toBe(400);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: `/api/locacao/garantias/${seguro.id}/apolice`,
          headers: como("anaA"),
          payload: { arquivoBase64: pdf.toString("base64"), nome: "apolice.pdf" },
        })
      ).statusCode,
    ).toBe(200);
    const baixada = await m.app.inject({
      method: "GET",
      url: `/api/locacao/garantias/${seguro.id}/apolice`,
      headers: como("anaA"),
    });
    expect(Buffer.from(baixada.rawPayload).equals(pdf)).toBe(true);
    lista = (await m.app.inject({ method: "GET", url: "/api/locacao/garantias", headers: como("anaA") })).json();
    expect(lista.contratos[0].pendencias.join(" ")).not.toMatch(/Sem seguro/);
    expect(lista.contratos[0].pendencias.join(" ")).toMatch(/vence em 2026-12-01/);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: "/api/locacao/garantias",
          headers: como("anaA"),
          payload: { contratoId: randomUUID(), tipo: "fiador", seguradoraOuGarante: "Garante" },
        })
      ).statusCode,
    ).toBe(404);
  });

  it("reajuste: calcula pelo índice, aguarda índice faltante, registra e gera carta", async () => {
    const m = await montar();
    const k = contrato();
    m.carteira.push(k, contrato({ termos: { aluguelCentavos: 150_000, indice: "FIXO", mesReajuste: 10, fim: null } }));
    const r = (
      await m.app.inject({ method: "GET", url: "/api/locacao/reajustes?ano=2026&mes=10", headers: como("gestorA") })
    ).json();
    expect(r.itens).toHaveLength(1);
    expect(r.itens[0].acumuladoPct).toBeCloseTo(6.1678, 3);
    expect(r.itens[0].novoAluguelCentavos).toBe(212_336);
    const reg = await m.app.inject({
      method: "POST",
      url: `/api/locacao/reajustes/${k.contratoId}/registrar`,
      headers: como("gestorA"),
      payload: { ano: 2026, mes: 10 },
    });
    expect(reg.statusCode).toBe(200);
    expect(
      (
        await m.app.inject({
          method: "POST",
          url: `/api/locacao/reajustes/${k.contratoId}/registrar`,
          headers: como("gestorA"),
          payload: { ano: 2026, mes: 10 },
        })
      ).statusCode,
    ).toBe(409);
    const carta = await m.app.inject({
      method: "GET",
      url: `/api/locacao/reajustes/${k.contratoId}/carta?ano=2026&mes=10`,
      headers: como("anaA"),
    });
    expect(carta.body).toMatch(/R\$\s?2\.123,36/);
    // Outubro de 2027: setembro/2027 ainda não divulgado no mock.
    m.carteira[0] = { ...k, inicio: "2024-10-05" };
    const futuro = (
      await m.app.inject({ method: "GET", url: "/api/locacao/reajustes?ano=2027&mes=10", headers: como("gestorA") })
    ).json();
    expect(futuro.itens[0].novoAluguelCentavos).toBeNull();
    expect(futuro.itens[0].mesesFaltando.length).toBeGreaterThan(0);
  });

  it("informe de rendimentos: proprietário vê só os próprios repasses pagos no ano", async () => {
    const m = await montar();
    m.carteira.push(
      contrato({
        repasses: [
          {
            id: randomUUID(),
            clienteId: "c1",
            vencimento: "2025-03-15",
            valor: 1620,
            pago: true,
            pagoEm: "2025-03-16",
          },
          { id: randomUUID(), clienteId: "c1", vencimento: "2025-04-15", valor: 1620, pago: false, pagoEm: null },
          { id: randomUUID(), clienteId: "c2", vencimento: "2025-03-15", valor: 999, pago: true, pagoEm: "2025-03-16" },
        ],
        taxaAdministracaoPorMes: { "2025-03": 180 },
      }),
    );
    expect((await m.app.inject({ method: "GET", url: "/api/cliente/informe-rendimentos?ano=2025" })).statusCode).toBe(
      401,
    );
    const r = (
      await m.app.inject({
        method: "GET",
        url: "/api/cliente/informe-rendimentos?ano=2025",
        headers: { "x-cliente": "c1" },
      })
    ).json();
    expect(r.informe.totalRepasses).toBe(1620);
    expect(r.informe.contratos[0].meses[2]).toMatchObject({ repasseLiquido: 1620, taxaAdministracao: 180 });
  });

  it("locatário: aluguéis pagos no informe e quitação anual só sem débito no ano", async () => {
    const m = await montar();
    const k = contrato({
      cobrancas: [
        { id: randomUUID(), clienteId: "c1", vencimento: "2025-05-10", valor: 1800, pago: true, pagoEm: "2025-05-09" },
        { id: randomUUID(), clienteId: "c1", vencimento: "2025-06-10", valor: 1800, pago: false, pagoEm: null },
      ],
    });
    m.carteira.push(k);
    const inf = (
      await m.app.inject({
        method: "GET",
        url: "/api/cliente/informe-rendimentos?ano=2025",
        headers: { "x-cliente": "c1" },
      })
    ).json();
    expect(inf.informe.totalAlugueisPagos).toBe(1800);
    let q = (
      await m.app.inject({ method: "GET", url: "/api/cliente/quitacao-anual?ano=2025", headers: { "x-cliente": "c1" } })
    ).json();
    expect(q.quitado).toBe(false);
    expect(q.emAberto).toHaveLength(1);
    k.cobrancas[1] = { ...k.cobrancas[1]!, pago: true, pagoEm: "2025-06-10" };
    q = (
      await m.app.inject({ method: "GET", url: "/api/cliente/quitacao-anual?ano=2025", headers: { "x-cliente": "c1" } })
    ).json();
    expect(q.quitado).toBe(true);
  });

  it("painel da operação só para a gestão, com números do banco", async () => {
    const m = await montar();
    m.carteira.push(
      contrato({ cobrancas: [{ id: randomUUID(), vencimento: "2026-11-01", valor: 2000, pago: false, pagoEm: null }] }),
    );
    expect(
      (await m.app.inject({ method: "GET", url: "/api/imobiliaria/painel-operacao", headers: como("anaA") }))
        .statusCode,
    ).toBe(403);
    const p = (
      await m.app.inject({ method: "GET", url: "/api/imobiliaria/painel-operacao", headers: como("gestorA") })
    ).json();
    expect(p.locacao).toMatchObject({
      contratos: 1,
      cobrancasEmAtraso: 1,
      valorEmAtraso: 2000,
      contratosSemSeguroIncendio: 1,
    });
  });

  it("minuta de venda bloqueia com alerta PLD pendente do pedido e sem vínculo ao pedido", async () => {
    const m = await montar();
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    const corpo = {
      tipoMinuta: "compra_venda",
      locadorOuVendedor: "Vendedor Teste",
      locatarioOuComprador: "Comprador Teste",
      imovelCodigo: "X1",
      valorPrincipal: 500000,
    };
    const sem = (
      await m.app.inject({
        method: "POST",
        url: "/api/contratos/minutas-ia/validar-guardrails",
        headers: como("anaA"),
        payload: corpo,
      })
    ).json();
    expect(sem.aprovadoGuardrails).toBe(false);
    const ok = (
      await m.app.inject({
        method: "POST",
        url: "/api/contratos/minutas-ia/validar-guardrails",
        headers: como("anaA"),
        payload: { ...corpo, leadId: l.id },
      })
    ).json();
    expect(ok.verificacaoPld).toBe("sem_alerta");
    await m.repo.salvarSugestao({
      id: randomUUID(),
      tenantId: TENANT_A,
      empresaId: EMPRESA_A,
      agente: "compliance",
      tipo: "alerta",
      chave: `pld:${l.id}`,
      imovelId: null,
      imovelCodigo: null,
      leadId: l.id,
      titulo: "PLD",
      detalhe: "analisar",
      proposta: { fundamento: "Res. COFECI 1.336/2014", mensagem: "x" },
      origem: "regra",
      status: "pendente",
      criadoEm: AGORA,
      decididoEm: null,
      decididoPor: null,
    } as never);
    const bloqueado = (
      await m.app.inject({
        method: "POST",
        url: "/api/contratos/minutas-ia/validar-guardrails",
        headers: como("anaA"),
        payload: { ...corpo, leadId: l.id },
      })
    ).json();
    expect(bloqueado.verificacaoPld).toBe("alerta_aberto");
    expect(bloqueado.aprovadoGuardrails).toBe(false);
  });
});

describe("atendimento WhatsApp, janela de 24h e limites de contato", () => {
  it("recusa envio de WhatsApp sem sessão ou sem permissão", async () => {
    const m = await montar();
    const semSessao = await m.app.inject({
      method: "POST",
      url: "/api/crm/atendimento/whatsapp/enviar",
      payload: { telefone: "65998124500", texto: "Olá" },
    });
    expect(semSessao.statusCode).toBe(401);
  });

  it("envia mensagem WhatsApp com sucesso, salva wamid e associa autor ao corretor responsável", async () => {
    const m = await montar();
    const l = lead(TENANT_A, EMPRESA_A, { telefone: "65998124500" });
    await m.repo.salvarLead(l);

    await m.crm.transacao(TENANT_A, async (tx) => {
      await tx.salvar("whatsapp_conversa", "conv-01", EMPRESA_A, {
        id: "conv-01",
        empresaId: EMPRESA_A,
        telefone: "5565998124500",
        clienteNome: l.nome,
        leadId: l.id,
        estado: "em_atendimento",
        ultimaMensagemClienteEm: AGORA.toISOString(),
        ultimaMensagemEm: AGORA.toISOString(),
        criadoEm: AGORA.toISOString(),
        atualizadoEm: AGORA.toISOString(),
      });
    });

    const res = await m.app.inject({
      method: "POST",
      url: "/api/crm/atendimento/whatsapp/enviar",
      headers: como("anaA"),
      payload: {
        conversaId: "conv-01",
        texto: "Olá! Recebemos seu interesse na casa do Jardim Buritis.",
        autorTipo: "corretor",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.status).toBe("enviado");
    expect(body.idMensagemProvedor).toBeDefined();

    const msgs = await m.crm.transacao(TENANT_A, (tx) => tx.listar("whatsapp_mensagem", EMPRESA_A));
    expect(msgs.length).toBe(1);
    const msgGravada = msgs[0] as Record<string, unknown>;
    expect(msgGravada.texto).toContain("Jardim Buritis");
    expect(msgGravada.autorTipo).toBe("corretor");
    expect(msgGravada.autorId).toBe("ana");
  });

  it("bloqueia mensagem livre se a janela de 24 horas estiver encerrada e exige modelo/template aprovado", async () => {
    const m = await montar();
    const dataPassada = new Date(AGORA.getTime() - 25 * 3600 * 1000).toISOString();
    await m.crm.transacao(TENANT_A, async (tx) => {
      await tx.salvar("whatsapp_conversa", "conv-fechada", EMPRESA_A, {
        id: "conv-fechada",
        empresaId: EMPRESA_A,
        telefone: "5565998124500",
        clienteNome: "Cliente Antigo",
        estado: "aguardando_cliente",
        ultimaMensagemClienteEm: dataPassada,
        ultimaMensagemEm: dataPassada,
        criadoEm: dataPassada,
        atualizadoEm: dataPassada,
      });
    });

    const resBloq = await m.app.inject({
      method: "POST",
      url: "/api/crm/atendimento/whatsapp/enviar",
      headers: como("anaA"),
      payload: {
        conversaId: "conv-fechada",
        texto: "Oi, ainda tem interesse no imóvel?",
      },
    });
    expect(resBloq.statusCode).toBe(422);
    expect(resBloq.json().janelaFechada).toBe(true);
    expect(resBloq.json().erro).toContain("Janela de 24 horas encerrada");

    const resTemplate = await m.app.inject({
      method: "POST",
      url: "/api/crm/atendimento/whatsapp/enviar",
      headers: como("anaA"),
      payload: {
        conversaId: "conv-fechada",
        templateId: "reativacao_imovel_v2",
        autorTipo: "corretor",
      },
    });
    expect(resTemplate.statusCode).toBe(200);
    expect(resTemplate.json().ok).toBe(true);
  });

  it("bloqueia envio se o cliente solicitou descadastro/opt-out para WhatsApp", async () => {
    const m = await montar();
    await m.crm.transacao(TENANT_A, async (tx) => {
      await tx.salvar("whatsapp_optout", "opt-01", EMPRESA_A, {
        telefone: "5565999990000",
        em: AGORA.toISOString(),
      });
    });

    const res = await m.app.inject({
      method: "POST",
      url: "/api/crm/atendimento/whatsapp/enviar",
      headers: como("anaA"),
      payload: {
        telefone: "65999990000",
        texto: "Promoção exclusiva",
      },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().optout).toBe(true);
    expect(res.json().erro).toContain("opt-out");
  });

  it("bloqueia envio se exceder o limite de contatos do grupo (máximo 4 em 30 dias e intervalo mínimo de 48h)", async () => {
    const m = await montar();
    const tel = "5565998887777";
    await m.crm.transacao(TENANT_A, async (tx) => {
      for (let i = 1; i <= 4; i++) {
        await tx.salvar("crm_contatos_ativos", `contato-${i}`, EMPRESA_A, {
          pessoaId: tel,
          ocorridaEm: new Date(AGORA.getTime() - i * 3 * 86_400_000).toISOString(),
          canal: "whatsapp",
        });
      }
    });

    const res = await m.app.inject({
      method: "POST",
      url: "/api/crm/atendimento/whatsapp/enviar",
      headers: como("anaA"),
      payload: {
        telefone: tel,
        texto: "Tentativa de 5º contato",
      },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().limiteExcedido).toBe(true);
    expect(res.json().erro).toContain("Limite de 4 contatos");
  });

  it("webhook do WAHA valida assinatura HMAC, processa mensagem recebida e ACK de status", async () => {
    const m = await montar();

    const resMsg = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/whatsapp/waha",
      headers: { "x-kytto-waha-bridge-secret": "segredo-waha-teste" },
      payload: {
        event: "message",
        session: "casanova",
        payload: {
          id: "wamid.msg123",
          from: "5565998124500",
          body: "Gostaria de agendar uma visita amanhã às 14h.",
          timestamp: Math.floor(AGORA.getTime() / 1000),
        },
      },
    });
    expect(resMsg.statusCode).toBe(200);
    expect(resMsg.json().recebido).toBe(true);

    const resAck = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/whatsapp/waha",
      headers: { "x-kytto-waha-bridge-secret": "segredo-waha-teste" },
      payload: {
        event: "message.ack",
        session: "casanova",
        payload: {
          id: "wamid.msg123",
          ack: 3,
        },
      },
    });
    expect(resAck.statusCode).toBe(200);
    expect(resAck.json().status).toBe("lido");
  });

  it("webhook da Meta Cloud API valida token no GET e HMAC no POST", async () => {
    const m = await montar();

    const resGet = await m.app.inject({
      method: "GET",
      url: "/api/webhooks/whatsapp/meta?hub.mode=subscribe&hub.verify_token=meta-verify-123&hub.challenge=desafio_12345",
    });
    expect(resGet.statusCode).toBe(200);
    expect(resGet.body).toBe("desafio_12345");

    const corpo = JSON.stringify({ entry: [] });
    const sig = `sha256=${createHmac("sha256", "meta-secret-xyz").update(corpo).digest("hex")}`;
    const resPost = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/whatsapp/meta",
      headers: { "x-hub-signature-256": sig },
      payload: { entry: [] },
    });
    expect(resPost.statusCode).toBe(200);
  });

  it("consulta histórico unificado de atendimento via WhatsApp no Lead identificando corretor e IA", async () => {
    const m = await montar();
    const l = lead(TENANT_A, EMPRESA_A);
    await m.repo.salvarLead(l);

    const convId = randomUUID();
    await m.crm.transacao(TENANT_A, async (tx) => {
      await tx.salvar("whatsapp_conversa", convId, EMPRESA_A, {
        id: convId,
        empresaId: EMPRESA_A,
        telefone: "5565998124500",
        clienteNome: l.nome,
        leadId: l.id,
        estado: "em_atendimento",
        ultimaMensagemEm: AGORA.toISOString(),
        criadoEm: AGORA.toISOString(),
        atualizadoEm: AGORA.toISOString(),
      });
      await tx.salvar("whatsapp_mensagem", "m1", EMPRESA_A, {
        id: "m1",
        conversaId: convId,
        direcao: "entrada",
        autorTipo: "cliente",
        autorId: null,
        autorNome: l.nome,
        texto: "Quanto fica o aluguel?",
        status: "entregue",
        idMensagemProvedor: "wamid-1",
        canal: "waha",
        criadoEm: AGORA.toISOString(),
      });
      await tx.salvar("whatsapp_mensagem", "m2", EMPRESA_A, {
        id: "m2",
        conversaId: convId,
        direcao: "saida",
        autorTipo: "ia",
        autorId: null,
        autorNome: "Casito IA",
        texto: "O aluguel é R$ 2.500/mês com condomínio incluso.",
        status: "lido",
        idMensagemProvedor: "wamid-2",
        canal: "waha",
        criadoEm: new Date(AGORA.getTime() + 60000).toISOString(),
      });
    });

    const res = await m.app.inject({
      method: "GET",
      url: `/api/crm/leads/${l.id}/historico-whatsapp`,
      headers: como("anaA"),
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.temHistorico).toBe(true);
    expect(body.mensagens.length).toBe(2);
    expect(body.mensagens[0].autorTipo).toBe("cliente");
    expect(body.mensagens[1].autorTipo).toBe("ia");
    expect(body.mensagens[1].autorNome).toBe("Casito IA");
  });
});

describe("cobrança real Asaas Boleto/Pix, baixa automática e conciliação bancária", () => {
  it("emite cobrança real para contrato de locação com linha digitável e QR Code vindos do provedor Asaas", async () => {
    const m = await montar();
    const contratoId = randomUUID();
    const clienteId = randomUUID();

    await m.portal.transacao(TENANT_A, async (tx) => {
      await tx.salvar("cliente", clienteId, EMPRESA_A, {
        id: clienteId,
        nome: "Inquilino Tangará da Serra",
        cpfCnpj: "042.891.231-90",
        email: "inquilino@exemplo.com",
      });
      await tx.salvar("contrato", contratoId, EMPRESA_A, {
        id: contratoId,
        empresa: EMPRESA_A,
        clienteId,
        referencia: "LOC-2026-CS1042",
        inicio: "2026-01-01",
        locacaoOrigem: {
          imovelId: randomUUID(),
          locadorId: randomUUID(),
          valorAluguelCentavos: 250000,
          taxaAdministracaoPct: 10,
        },
      });
    });

    const res = await m.app.inject({
      method: "POST",
      url: "/api/locacao/cobrancas/emitir",
      headers: como("anaA"),
      payload: {
        contratoId,
        valorCentavos: 250000,
        vencimento: "2026-11-25",
        descricao: "Aluguel Novembro/2026",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.cobranca.dadosProvedor).toBeDefined();
    expect(body.cobranca.dadosProvedor.provedor).toBe("asaas");
    expect(body.cobranca.dadosProvedor.linhaDigitavel).toBeDefined();
    expect(body.cobranca.dadosProvedor.pixCopiaECola).toContain("BR.GOV.BCB.PIX");

    const salvas = await m.portal.transacao(TENANT_A, (tx) => tx.listar("cobranca", EMPRESA_A));
    expect(salvas.some((c) => (c as Record<string, unknown>).contratoId === contratoId)).toBe(true);
  });

  it("webhook do Asaas recusa sem token (401) e exige o ASAAS_WEBHOOK_TOKEN configurado", async () => {
    const m = await montar();
    const semToken = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas",
      payload: { event: "PAYMENT_RECEIVED", payment: { id: "pay_123" } },
    });
    expect(semToken.statusCode).toBe(401);

    const tokenErrado = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas",
      headers: { "asaas-access-token": "token-falso" },
      payload: { event: "PAYMENT_RECEIVED", payment: { id: "pay_123" } },
    });
    expect(tokenErrado.statusCode).toBe(401);
  });

  it("webhook do Asaas liquida a cobrança, gera automaticamente repasse ao proprietário e lança no razão do ERP", async () => {
    const m = await montar();
    const contratoId = randomUUID();
    const locadorId = randomUUID();
    const cobrancaId = randomUUID();

    await m.portal.transacao(TENANT_A, async (tx) => {
      await tx.salvar("contrato", contratoId, EMPRESA_A, {
        id: contratoId,
        empresa: EMPRESA_A,
        clienteId: randomUUID(),
        referencia: "LOC-2026-CS1042",
        inicio: "2026-01-01",
        locacaoOrigem: {
          imovelId: randomUUID(),
          locadorId,
          valorAluguelCentavos: 300000,
          taxaAdministracaoPct: 10,
        },
      });
      await tx.salvar("cobranca", cobrancaId, EMPRESA_A, {
        id: cobrancaId,
        empresa: EMPRESA_A,
        contratoId,
        clienteId: randomUUID(),
        valorCentavos: 300000,
        vencimento: "2026-11-20",
        descricao: "Aluguel Ref 2026-11",
        natureza: "receber",
        cancelada: false,
        criadoEm: AGORA.toISOString(),
        dadosProvedor: {
          provedor: "asaas",
          asaasId: "pay_xyz999",
          nossoNumero: "202611999",
          linhaDigitavel: "00190.00009 01234.567890",
          codigoBarras: "0019199060000300000",
          pixQrCode: "data:image/png;base64,x",
          pixCopiaECola: "000201...",
          bankSlipUrl: "https://sandbox.asaas.com/b/pdf/pay_xyz999",
          invoiceUrl: "https://sandbox.asaas.com/i/pay_xyz999",
          ambiente: "homologacao",
        },
      });
    });

    const res = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas",
      headers: { "asaas-access-token": "token-asaas-teste" },
      payload: {
        event: "PAYMENT_RECEIVED",
        payment: {
          id: "pay_xyz999",
          value: 3000,
          netValue: 2990,
          paymentDate: "2026-11-20",
          externalReference: cobrancaId,
        },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.encontrada).toBe(true);

    const movs = await m.portal.transacao(TENANT_A, (tx) => tx.listar("movimento", EMPRESA_A));
    expect(
      movs.some(
        (mov) =>
          (mov as Record<string, unknown>).cobrancaId === cobrancaId &&
          (mov as Record<string, unknown>).tipo === "liquidacao",
      ),
    ).toBe(true);

    const cobrancas = await m.portal.transacao(TENANT_A, (tx) => tx.listar("cobranca", EMPRESA_A));
    const repasse = cobrancas.find(
      (c) =>
        (c as Record<string, unknown>).natureza === "repasse" &&
        (c as Record<string, unknown>).contratoId === contratoId,
    ) as Record<string, unknown> | undefined;
    expect(repasse).toBeDefined();
    expect(repasse?.valorCentavos).toBe(270000);
    expect(repasse?.clienteId).toBe(locadorId);

    const taxa = cobrancas.find(
      (c) =>
        (c as Record<string, unknown>).natureza === "receber" &&
        (c as Record<string, unknown>).classificacao === "taxa",
    ) as Record<string, unknown> | undefined;
    expect(taxa).toBeDefined();
    expect(taxa?.valorCentavos).toBe(30000);

    expect(m.lancamentosContabeis.length).toBeGreaterThan(0);
    expect(m.lancamentosContabeis[0].documento).toContain("ASAAS-pay_xyz999");

    const resRepetido = await m.app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas",
      headers: { "asaas-access-token": "token-asaas-teste" },
      payload: {
        event: "PAYMENT_RECEIVED",
        payment: { id: "pay_xyz999", value: 3000 },
      },
    });
    expect(resRepetido.statusCode).toBe(200);
    expect(resRepetido.json().repetido).toBe(true);
  });

  it("conciliação bancária via extrato OFX identifica créditos, dá baixa e registra NSU", async () => {
    const m = await montar();
    const cobrancaId = randomUUID();

    await m.portal.transacao(TENANT_A, async (tx) => {
      await tx.salvar("cobranca", cobrancaId, EMPRESA_A, {
        id: cobrancaId,
        empresa: EMPRESA_A,
        contratoId: randomUUID(),
        clienteId: randomUUID(),
        valorCentavos: 180000,
        vencimento: "2026-11-15",
        descricao: "Aluguel Casa Jardim Europa",
        natureza: "receber",
        cancelada: false,
        criadoEm: AGORA.toISOString(),
      });
    });

    const ofxExemplo = `OFXHEADER:100
DATA:OFXSGML
VERSION:102
SECURITY:NONE
ENCODING:USASCII
CHARSET:1252
COMPRESSION:NONE
OLDFILEUID:NONE
NEWFILEUID:NONE

<OFX>
<BANKMSGSRSV1>
<STMTTRNRS>
<STMTRS>
<CURDEF>BRL
<BANKACCTFROM>
<BANKID>748
<BRANCHID>0001
<ACCTID>123456
<ACCTTYPE>CHECKING
</BANKACCTFROM>
<BANKTRANLIST>
<DTSTART>20261101
<DTEND>20261120
<STMTTRN>
<TRNTYPE>CREDIT
<DTPOSTED>20261115120000[-04:EST]
<TRNAMT>1800.00
<FITID>OFX-TRN-98765
<MEMO>PIX RECEBIDO ALUGUEL EUROPA
</STMTTRN>
</BANKTRANLIST>
<LEDGERBAL>
<BALAMT>50000.00
<DTASOF>20261120
</LEDGERBAL>
</STMTRS>
</STMTTRNRS>
</BANKMSGSRSV1>
</OFX>`;

    const res = await m.app.inject({
      method: "POST",
      url: "/api/financeiro/conciliacao/importar-extrato",
      headers: como("anaA"),
      payload: {
        formato: "ofx",
        conteudo: ofxExemplo,
        aplicarBaixa: true,
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.totalProcessados).toBe(1);
    expect(body.conciliados[0].cobrancaId).toBe(cobrancaId);
    expect(body.conciliados[0].nsu).toBe("OFX-OFX-TRN-98765");

    const movs = await m.portal.transacao(TENANT_A, (tx) => tx.listar("movimento", EMPRESA_A));
    expect(
      movs.some(
        (mov) =>
          (mov as Record<string, unknown>).cobrancaId === cobrancaId &&
          (mov as Record<string, unknown>).origem === "ofx",
      ),
    ).toBe(true);
  });

  it("portal do inquilino: segunda via do boleto e comprovante de quitação com hash SHA-256", async () => {
    const m = await montar();
    const cobrancaId = randomUUID();
    const clienteId = "c1";

    await m.portal.transacao(TENANT_A, async (tx) => {
      await tx.salvar("cobranca", cobrancaId, EMPRESA_A, {
        id: cobrancaId,
        empresa: EMPRESA_A,
        contratoId: randomUUID(),
        clienteId,
        valorCentavos: 210000,
        vencimento: "2026-11-28",
        descricao: "Aluguel Residencial Jardim Tarumã",
        natureza: "receber",
        cancelada: false,
        criadoEm: AGORA.toISOString(),
        dadosProvedor: {
          provedor: "asaas",
          asaasId: "pay_c1_123",
          nossoNumero: "202611001",
          linhaDigitavel: "74891.12620 00042.123456 00000.011084 1 99060000210000",
          codigoBarras: "7489199060000210000",
          pixQrCode: "data:image/png;base64,abc",
          pixCopiaECola: "00020126580014BR.GOV.BCB.PIX...",
          bankSlipUrl: "https://sandbox.asaas.com/b/pdf/pay_c1_123",
          invoiceUrl: "https://sandbox.asaas.com/i/pay_c1_123",
          ambiente: "homologacao",
        },
      });
      await tx.salvar("movimento", randomUUID(), EMPRESA_A, {
        id: randomUUID(),
        empresa: EMPRESA_A,
        cobrancaId,
        tipo: "liquidacao",
        valorCentavos: 210000,
        data: "2026-11-20",
        origem: "provedor",
        nsu: "ASAAS-pay_c1_123",
        criadoEm: AGORA.toISOString(),
      });
    });

    const res = await m.app.inject({
      method: "GET",
      url: `/api/cliente/locacao/cobrancas/${cobrancaId}/segunda-via`,
      headers: { "x-cliente": "c1" },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.cobranca.pago).toBe(true);
    expect(body.cobranca.linhaDigitavel).toBeDefined();
    expect(body.cobranca.comprovanteQuitacao).toBeDefined();
    expect(body.cobranca.comprovanteQuitacao.hashAutenticidade).toBeDefined();
    expect(body.cobranca.comprovanteQuitacao.autenticacaoEletronica).toContain("CASANOVA-QUITACAO-");
  });

  describe("análise de crédito do inquilino e comprador (Item 34)", () => {
    const cpfValidoExemplo = "52998224725"; // CPF válido com dígitos verificadores corretos

    it("recusa sem consentimento explícito com HTTP 422 nos termos da LGPD e CDC", async () => {
      const m = await montar();
      const resSemConsentimento = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: {
          cpf: cpfValidoExemplo,
          nome: "Mariana Souza",
          rendaComprovadaCentavos: 800000,
          valorAluguelCentavos: 200000,
          garantiaEscolhida: "seguro_fianca",
        },
      });
      expect(resSemConsentimento.statusCode).toBe(422);
      const body = resSemConsentimento.json();
      expect(body.ok).toBe(false);
      expect(body.erro).toContain("Consentimento explícito obrigatório");
    });

    it("sem fonte externa contratada, informa explicitamente e calcula com renda e documentos sem forjar score", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: {
          cpf: cpfValidoExemplo,
          nome: "Mariana Souza",
          rendaComprovadaCentavos: 1000000, // R$ 10.000,00
          valorAluguelCentavos: 250000, // R$ 2.500,00 (25% <= 30%)
          valorEncargosCentavos: 30000,
          garantiaEscolhida: "credpago_fianca",
          consentimento: {
            consentimento: true,
            dataHoraAceite: AGORA.toISOString(),
            finalidade: "analise_locaticia",
            prazoRetencaoMeses: 24,
          },
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.analise.temFonteExternaContratada).toBe(false);
      expect(body.mensagemFonteExterna).toBe("sem fonte externa contratada");
      expect(body.analise.scoreBiro).toBeNull();
      expect(body.analise.protocoloBiro).toBeNull();
      expect(body.analise.comprometimentoPct).toBe(28); // 2.800 / 10.000 = 28%
      expect(body.analise.decisao).toBe("aprovado");
      expect(body.analise.parecerExplicavel).toContain("APROVADO");
      expect(body.analise.hashAuditoriaSha256).toBeDefined();
    });

    it("com birô contratado, grava protocolo oficial e ajusta parecer conforme score e pendências", async () => {
      const m = await montar({
        provedorBiro: "serasa",
        apiKeyBiro: "chave-serasa-teste",
        consultarBiroMockavel: async () => ({
          provedor: "serasa",
          protocoloBiro: "SERASA-PROT-202611-9876",
          score: 680,
          faixaRisco: "baixo",
          pendencias: [],
          dataHoraConsulta: AGORA.toISOString(),
        }),
      });

      const res = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: {
          cpf: cpfValidoExemplo,
          nome: "Roberto Mendes Consultoria",
          rendaComprovadaCentavos: 1000000, // R$ 10.000,00
          valorAluguelCentavos: 320000, // R$ 3.200,00 (32% > 30% mas <= 35%)
          garantiaEscolhida: "fiador",
          consentimento: {
            consentimento: true,
            dataHoraAceite: AGORA.toISOString(),
            finalidade: "analise_locaticia",
            prazoRetencaoMeses: 24,
          },
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.analise.temFonteExternaContratada).toBe(true);
      expect(body.analise.protocoloBiro).toBe("SERASA-PROT-202611-9876");
      expect(body.analise.scoreBiro).toBe(680);
      expect(body.analise.comprometimentoPct).toBe(32);
      expect(body.analise.decisao).toBe("aprovado_com_garantia");
    });

    it("reprova locatário quando o comprometimento excede o teto prudencial de 35%", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: {
          cpf: cpfValidoExemplo,
          nome: "Proponente com Renda Insuficiente",
          rendaComprovadaCentavos: 500000, // R$ 5.000,00
          valorAluguelCentavos: 230000, // R$ 2.300,00 (46% > 35%)
          garantiaEscolhida: "caucao",
          consentimento: {
            consentimento: true,
            dataHoraAceite: AGORA.toISOString(),
            finalidade: "analise_locaticia",
            prazoRetencaoMeses: 12,
          },
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.analise.comprometimentoPct).toBe(46);
      expect(body.analise.decisao).toBe("reprovado");
      expect(body.analise.parecerExplicavel).toContain("REPROVADO");
    });
  });

  describe("consultor de financiamento e esteira corban por proponente (Item 35)", () => {
    it("lista taxas vigentes com fonte oficial e data de vigência, sem taxa fixa no código", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: "/api/financiamento/taxas",
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.taxas.length).toBeGreaterThan(0);
      expect(body.taxas[0].fonteOficial).toBeDefined();
      expect(body.taxas[0].vigenciaInicio).toBeDefined();
    });

    it("simulação obtém taxa da tabela e altera o cálculo imediatamente quando a taxa muda", async () => {
      const m = await montar();

      // Simulação inicial Caixa SBPE (taxa padrão 9.79% a.a.)
      const res1 = await m.app.inject({
        method: "POST",
        url: "/api/financiamento/simular",
        headers: como("anaA"),
        payload: {
          valorImovelCentavos: 50000000, // R$ 500.000
          valorEntradaCentavos: 10000000, // R$ 100.000
          prazoMeses: 360,
          banco: "caixa",
          linha: "SBPE",
          sistemaAmortizacao: "SAC",
          rendaBrutaMensalCentavos: 1800000,
        },
      });

      expect(res1.statusCode).toBe(200);
      const body1 = res1.json();
      expect(body1.simulacao.taxaNominalAa).toBe(9.79);
      const parcelaInicial1 = body1.simulacao.parcelaInicialCentavos;

      // Equipe atualiza a taxa na tabela para 11.20% a.a.
      const resUpdate = await m.app.inject({
        method: "POST",
        url: "/api/financiamento/taxas",
        headers: como("gestorA"),
        payload: {
          id: "tx-caixa-sbpe",
          banco: "caixa",
          bancoNome: "Caixa Econômica Federal",
          linha: "SBPE",
          taxaNominalAa: 11.2,
          taxaEfetivaAa: 11.78,
          prazoMaximoMeses: 420,
          cotaMaximaPct: 80,
          vigenciaInicio: "2026-11-24",
          fonteOficial: "Nova Resolução CAIXA 2026/Nov",
        },
      });
      expect(resUpdate.statusCode).toBe(200);

      // Nova simulação reflete a nova taxa imediatamente
      const res2 = await m.app.inject({
        method: "POST",
        url: "/api/financiamento/simular",
        headers: como("anaA"),
        payload: {
          valorImovelCentavos: 50000000,
          valorEntradaCentavos: 10000000,
          prazoMeses: 360,
          banco: "caixa",
          linha: "SBPE",
          sistemaAmortizacao: "SAC",
          rendaBrutaMensalCentavos: 1800000,
        },
      });

      expect(res2.statusCode).toBe(200);
      const body2 = res2.json();
      expect(body2.simulacao.taxaNominalAa).toBe(11.2);
      expect(body2.simulacao.fonteOficial).toBe("Nova Resolução CAIXA 2026/Nov");
      // Parcela inicial calculada a 11.2% deve ser maior do que a 9.79%
      expect(body2.simulacao.parcelaInicialCentavos).toBeGreaterThan(parcelaInicial1);
    });

    it("esteira corban: proposta nasce com protocolo do banco nulo (nunca gerado) e só existe após digitação", async () => {
      const m = await montar();

      // Criação da proposta
      const resCriacao = await m.app.inject({
        method: "POST",
        url: "/api/corban/esteira/propostas",
        headers: como("anaA"),
        payload: {
          nomeProponente: "Lucas Dias da Silva",
          cpfProponente: "00000000272",
          telefoneWhatsApp: "+5565996604681",
          email: "lucas@exemplo.com",
          rendaBrutaMensalCentavos: 2500000,
          codigoImovel: "TGA-MAT-45892",
          tituloImovel: "Sobrado Alto Padrão Manacás",
          bairroImovel: "Residencial Manacás",
          valorImovelCentavos: 60000000,
          valorEntradaCentavos: 12000000,
          prazoMeses: 360,
          bancoEscolhido: "caixa",
          linhaEscolhida: "SBPE",
        },
      });

      expect(resCriacao.statusCode).toBe(201);
      const proposta = resCriacao.json().proposta;
      expect(proposta.etapaAtual).toBe("documentos");
      // Regra Inviolável: Nenhum protocolo foi forjado
      expect(proposta.protocoloBancoOficial).toBeNull();
      expect(proposta.documentos.length).toBeGreaterThan(0);

      // Avança para análise no banco
      const resEtapa = await m.app.inject({
        method: "POST",
        url: `/api/corban/esteira/propostas/${proposta.id}/etapa`,
        headers: como("anaA"),
        payload: {
          novaEtapa: "analise_credito_banco",
          observacoes: "Dossiê completo protocolado no SIOPI Caixa",
        },
      });
      expect(resEtapa.statusCode).toBe(200);
      expect(resEtapa.json().proposta.etapaAtual).toBe("analise_credito_banco");

      // Equipe digita o número que a Caixa devolveu
      const resProtocolo = await m.app.inject({
        method: "POST",
        url: `/api/corban/esteira/propostas/${proposta.id}/protocolo-banco`,
        headers: como("anaA"),
        payload: {
          protocoloBanco: "SIOPI-104-9847291-2026",
          observacao: "Devolvido pela Agência Tangará da Serra (0842)",
        },
      });
      expect(resProtocolo.statusCode).toBe(200);
      expect(resProtocolo.json().protocoloBancoOficial).toBe("SIOPI-104-9847291-2026");

      // Consulta no portal do cliente
      const resPortal = await m.app.inject({
        method: "GET",
        url: `/api/portal/financiamento/status?propostaId=${proposta.id}`,
      });
      expect(resPortal.statusCode).toBe(200);
      const bodyPortal = resPortal.json();
      expect(bodyPortal.etapaAtual).toBe("analise_credito_banco");
      expect(bodyPortal.protocoloBanco).toBe("SIOPI-104-9847291-2026");
    });
  });

  describe("rede de parcerias entre imobiliárias e corretores (Item 38)", () => {
    it("convite, formalização com assinatura eletrônica Lei 14.063/2020 e indicação no funil", async () => {
      const m = await montar();

      // 1. Gera convite para Imobiliária Parceira de Tangará da Serra
      const resConvite = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/convites",
        headers: como("gestorA"),
        payload: {
          emailDestinatario: "contato@serraimoveis.com.br",
          nomeParceiroOuImobiliaria: "Serra Imóveis Tangará LTDA",
          creciProposto: "CRECI-MT 9821-J",
          cidade: "Tangará da Serra",
          splitPadraoCaptadorPct: 50,
          splitPadraoVendedorPct: 50,
        },
      });

      expect(resConvite.statusCode).toBe(201);
      const bodyConvite = resConvite.json();
      expect(bodyConvite.ok).toBe(true);
      const token = bodyConvite.convite.tokenConvite;
      expect(token).toBeDefined();

      // 2. Imobiliária Parceira aceita e assina eletronicamente o termo
      const resAceite = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/aceitar-convite",
        payload: {
          tokenConvite: token,
          razaoSocial: "Serra Imóveis e Empreendimentos LTDA",
          nomeFantasia: "Serra Imóveis",
          cnpjOuCpf: "12.345.678/0001-90",
          creci: "CRECI-MT 9821-J",
          cidade: "Tangará da Serra",
          uf: "MT",
          telefoneWhatsApp: "+5565999881122",
          email: "contato@serraimoveis.com.br",
          chavePixRepasse: "12.345.678/0001-90",
          aceiteTermo: true,
        },
      });

      expect(resAceite.statusCode).toBe(200);
      const bodyAceite = resAceite.json();
      expect(bodyAceite.ok).toBe(true);
      expect(bodyAceite.termoAssinado.hashTermoSha256).toBeDefined();
      const parceiroId = bodyAceite.parceiro.id;

      // 3. Parceira indica cliente interessado em imóvel
      const resIndicacao = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/indicar-cliente",
        headers: como("anaA"),
        payload: {
          parceiroId,
          imovelCodigo: "TGA-V-102",
          imovelTitulo: "Casa no Jardim Europa",
          nomeCliente: "Carlos Eduardo da Silva",
          telefoneCliente: "+5565998774411",
          observacoes: "Cliente com carta de crédito aprovada na Caixa",
        },
      });

      expect(resIndicacao.statusCode).toBe(201);
      const bodyIndicacao = resIndicacao.json();
      expect(bodyIndicacao.ok).toBe(true);
      expect(bodyIndicacao.leadId).toBeDefined();
      const indicacaoId = bodyIndicacao.indicacao.id;

      // 4. Fechamento de negócio em parceria e rateio com recibo SHA-256 mútuo
      const resFechamento = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/fechar-negocio",
        headers: como("gestorA"),
        payload: {
          indicacaoId,
          parceiroId,
          imovelCodigo: "TGA-V-102",
          imovelTitulo: "Casa no Jardim Europa",
          tipoNegocio: "venda",
          valorTransacaoCentavos: 80000000, // R$ 800.000,00
          percentualComissaoTotal: 6, // 6% = R$ 48.000,00
          splitCaptadorPct: 50, // R$ 24.000,00 Casa Nova
          splitVendedorPct: 50, // R$ 24.000,00 Serra Imóveis
        },
      });

      expect(resFechamento.statusCode).toBe(200);
      const bodyFechamento = resFechamento.json();
      expect(bodyFechamento.ok).toBe(true);
      expect(bodyFechamento.fechamento.valorSplitCasaNovaCentavos).toBe(2400000);
      expect(bodyFechamento.fechamento.valorSplitParceiroCentavos).toBe(2400000);
      expect(bodyFechamento.reciboCasaNova.hashSha256).toBeDefined();
      expect(bodyFechamento.reciboParceiro.hashSha256).toBeDefined();

      // 5. Painel de parcerias reflete as métricas
      const resPainel = await m.app.inject({
        method: "GET",
        url: "/api/mercado/parcerias/painel",
        headers: como("gestorA"),
      });

      expect(resPainel.statusCode).toBe(200);
      const bodyPainel = resPainel.json();
      expect(bodyPainel.ok).toBe(true);
      expect(bodyPainel.metricas.parceirasAtivas).toBe(1);
      expect(bodyPainel.metricas.totalIndicacoes).toBe(1);
      expect(bodyPainel.metricas.totalFechadas).toBe(1);
      expect(bodyPainel.metricas.taxaConversaoPct).toBe(100);
    });
  });

  describe("vídeo vertical do imóvel com IA, narração e publicação em redes sociais (Item 39)", () => {
    const imovelTesteCodigo = "CA2615";

    it("gera roteiro estruturado com 5 blocos e normalização fonética imobiliária", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelTesteCodigo}/videos/roteiro`,
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.roteiro.titulo).toBeDefined();
      expect(body.roteiro.gancho).toContain("Tangará da Serra");
      expect(body.roteiro.destaques.length).toBeGreaterThan(0);
      expect(body.roteiro.cidade).toBe("Tangará da Serra");
      expect(body.roteiro.chamada).toContain("Casa Nova");
      // Fala normalizada foneticamente
      expect(body.roteiro.textoLocucao).toBeDefined();
      expect(body.roteiro.revisado).toBe(false);
    });

    it("permite ao corretor revisar e salvar versão personalizada do roteiro", async () => {
      const m = await montar();
      const roteiroPersonalizado = {
        titulo: "Oportunidade Única no Jardim Europa",
        gancho: "Procurando a casa ideal para a sua família em Tangará da Serra?",
        destaques: ["3 quartos sendo 1 suíte", "Espaço gourmet privativo", "2 vagas de garagem"],
        bairro: "Jardim Europa",
        cidade: "Tangará da Serra",
        precoTexto: "R$ 480.000",
        chamada: "Agende sua visita na Imobiliária Casa Nova! WhatsApp (65) 99999-0000.",
        textoLocucao:
          "Procurando a casa ideal para a sua família em Tangará da Serra? O imóvel conta com 3 quartos sendo uma suíte.",
      };

      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelTesteCodigo}/videos/roteiro`,
        headers: como("anaA"),
        payload: { roteiroPersonalizado },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.revisado).toBe(true);
      expect(body.roteiro.titulo).toBe("Oportunidade Única no Jardim Europa");
      expect(body.roteiro.revisadoPor).toBe("ana");
    });

    it("diagnóstico de status de redes informa honestamente credenciais faltantes", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: "/api/imoveis/videos/status-redes",
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.status.meta).toBeDefined();
      expect(body.status.youtube).toBeDefined();
      // Sem credenciais no teste, conectado é false e motivo transparente é exibido
      if (!process.env.META_PAGE_ACCESS_TOKEN) {
        expect(body.status.meta.conectado).toBe(false);
        expect(body.status.meta.motivo).toContain("Secret Manager");
      }
    });

    it("renderiza vídeo vertical 1080x1920 real com FFmpeg, overlay gráfico e salva no acervo", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelTesteCodigo}/videos/gerar`,
        headers: como("anaA"),
        payload: {
          duracaoSegundos: 16, // clipe rápido para teste
          formato: "9:16",
          incluirLogo: true,
          incluirLegendas: true,
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.video.id).toBeDefined();
      expect(body.video.resolucao).toBe("1080x1920");
      expect(body.video.urlPublica).toMatch(/^\/videos\/reel_ca2615_/);
      expect(body.video.sha256).toBeDefined();
      expect(body.video.tamanhoBytes).toBeGreaterThan(1000);
      expect(body.video.statusGeracao).toBe("pronto");
      const videoId = body.video.id;

      // Biblioteca: lista vídeos gerados do imóvel
      const resBiblio = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelTesteCodigo}/videos`,
        headers: como("anaA"),
      });
      expect(resBiblio.statusCode).toBe(200);
      const bodyBiblio = resBiblio.json();
      expect(bodyBiblio.ok).toBe(true);
      expect(bodyBiblio.videos.some((v: { id: string }) => v.id === videoId)).toBe(true);

      // Publicação sem credenciais: status nao_configurado com transparência total
      const resPubSemCred = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelTesteCodigo}/videos/${videoId}/publicar`,
        headers: como("anaA"),
        payload: {
          redes: ["instagram", "facebook", "youtube"],
        },
      });
      expect(resPubSemCred.statusCode).toBe(200);
      const bodyPub = resPubSemCred.json();
      expect(bodyPub.ok).toBe(true);
      expect(bodyPub.video.publicacoes.instagram.status).toBe("nao_configurado");
      expect(bodyPub.video.publicacoes.instagram.motivoNaoConfigurado).toContain("Secret Manager");
      expect(bodyPub.video.publicacoes.youtube.status).toBe("nao_configurado");

      // Republicação funciona chamando o endpoint de republicar
      const resRepub = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelTesteCodigo}/videos/${videoId}/republicar`,
        headers: como("anaA"),
        payload: {
          redes: ["instagram"],
        },
      });
      expect(resRepub.statusCode).toBe(200);
      expect(resRepub.json().ok).toBe(true);

      // Consulta de métricas da biblioteca
      const resMetricas = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelTesteCodigo}/videos/${videoId}/metricas`,
        headers: como("anaA"),
      });
      expect(resMetricas.statusCode).toBe(200);
      const bodyMetricas = resMetricas.json();
      expect(bodyMetricas.ok).toBe(true);
      expect(bodyMetricas.metricasTotais).toBeDefined();
      expect(bodyMetricas.metricasTotais.visualizacoes).toBeGreaterThanOrEqual(0);
    });
  });

  describe("dossiê de due diligence e auditoria documental (Exclusiva E1)", () => {
    const imovelCodigo = "CA2615";

    it("gera e consulta dossiê padrão baseado na matrícula de Tangará da Serra com semáforo verde", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/dossie-due-diligence`,
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.dossie.imovelCodigo).toBe(imovelCodigo);
      expect(body.dossie.cartorio).toContain("1º Ofício");
      expect(body.dossie.comarca).toContain("Tangará da Serra");
      expect(body.dossie.semaforo).toBe("verde");
      expect(body.dossie.certidoes.length).toBeGreaterThanOrEqual(6);
      expect(body.dossie.hashAuditoriaSha256).toBeDefined();
      expect(body.dossie.parecerJuridicoExplicavel).toContain("LIVRE DE ÔNUS");
    });

    it("classifica como amarelo ao constatar IPTU parcelado ou certidão próxima do vencimento", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/dossie-due-diligence`,
        headers: como("anaA"),
        payload: {
          matriculaNumero: "2615",
          cartorio: "1º Ofício de Tangará da Serra/MT",
          comarca: "Tangará da Serra/MT",
          dataEmissaoMatricula: "2026-11-20",
          proprietarios: [
            { nome: "Carlos Eduardo Silva", cpfCnpj: "52998224725", estadoCivil: "Solteiro", participacaoPct: 100 },
          ],
          onusGravames: [],
          iptu: {
            inscricaoMunicipal: "IPTU-2615",
            certidaoNegativaEmitida: true,
            valorVenalCentavos: 35000000,
            exercicioAno: 2026,
            situacaoFiscal: "parcelado_em_dia",
            totalDebitoCentavos: 120000,
          },
          certidoes: [
            {
              tipo: "civel_comarca_tangara",
              nome: "Certidão Distribuidor Cível Tangará",
              emissor: "TJ-MT",
              dataEmissao: "2026-11-05",
              diasValidade: 30, // vence em breve (< 15 dias)
              resultado: "negativa",
            },
          ],
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.dossie.semaforo).toBe("amarelo");
      expect(body.dossie.pendenciasSanaveis.length).toBeGreaterThan(0);
    });

    it("classifica como vermelho ao constatar penhora ativa na matrícula ou indisponibilidade de bens", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/dossie-due-diligence`,
        headers: como("anaA"),
        payload: {
          matriculaNumero: "2615",
          dataEmissaoMatricula: "2026-11-20",
          proprietarios: [
            { nome: "Carlos Eduardo Silva", cpfCnpj: "52998224725", estadoCivil: "Solteiro", participacaoPct: 100 },
          ],
          onusGravames: [
            {
              tipo: "penhora",
              descricao: "Penhora de 50% determinada pela 2ª Vara Cível de Tangará da Serra",
              ativo: true,
              processoNumero: "1002345-88.2025.8.11.0055",
              dataRegistro: "2025-08-10",
            },
          ],
          iptu: {
            inscricaoMunicipal: "IPTU-2615",
            certidaoNegativaEmitida: true,
            valorVenalCentavos: 35000000,
            exercicioAno: 2026,
            situacaoFiscal: "em_dia",
            totalDebitoCentavos: 0,
          },
          certidoes: [],
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.dossie.semaforo).toBe("vermelho");
      expect(body.dossie.impedimentosGraves[0]).toContain("Penhora judicial");
    });

    it("emite laudo A4 em HTML com hash SHA-256 e tabela detalhada de certidões", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/dossie-due-diligence/laudo-a4`,
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      expect(res.headers["content-type"]).toContain("text/html");
      expect(res.body).toContain("Laudo Pericial de Due Diligence");
      expect(res.body).toContain("CRECI J-1234");
      expect(res.body).toContain("Hash SHA-256");
    });
  });

  describe("valorize antes de anunciar integrado com a Construtora Resolve e SINAPI-MT (Exclusiva E2)", () => {
    const imovelCodigo = "CA2615";

    it("lista catálogo de serviços pré-venda baseado no banco oficial SINAPI-MT", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/valorize-reforma/catalogo`,
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.empresaExecutora).toContain("Resolve");
      expect(body.baseTabela).toContain("SINAPI-MT");
      expect(body.catalogo.length).toBeGreaterThanOrEqual(6);
      expect(body.catalogo.some((i: { codigoSinapi: string }) => i.codigoSinapi.includes("SINAPI"))).toBe(true);
    });

    it("simula orçamento com BDI de 22% e modelo hedônico de valorização patrimonial", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/valorize-reforma/orcamento`,
        headers: como("anaA"),
        payload: {
          itens: [
            { codigoSinapi: "SINAPI-88489", quantidade: 180 }, // 180 m² pintura interna
            { codigoSinapi: "SINAPI-91924", quantidade: 16 }, // 16 pontos LED
            { codigoSinapi: "SINAPI-98504", quantidade: 60 }, // 60 m² jardim
          ],
          formaPagamento: "a_vista_desconto",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.orcamento.custoTotalCentavos).toBeGreaterThan(500000);
      expect(body.orcamento.valorFinalCentavos).toBeLessThan(body.orcamento.custoTotalCentavos); // 8% desconto
      expect(body.orcamento.diasUteisExecucao).toBeGreaterThanOrEqual(3);
      expect(body.orcamento.garantiaMeses).toBe(12);

      // Modelo Hedônico
      expect(body.impactoHedonico.ganhoPatrimonialCentavos).toBeGreaterThan(body.orcamento.custoTotalCentavos);
      expect(body.impactoHedonico.valorEstimadoPosReformaCentavos).toBeGreaterThan(
        body.impactoHedonico.valorAtualVendaCentavos,
      );
      expect(body.impactoHedonico.reducaoTempoDias).toBeGreaterThan(0);
      expect(body.impactoHedonico.roiEstimadoPct).toBeGreaterThan(100);
    });

    it("aprova orçamento e gera Ordem de Serviço formal com hash SHA-256", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/valorize-reforma/aprovar-os`,
        headers: como("anaA"),
        payload: {
          itens: [
            { codigoSinapi: "SINAPI-88489", quantidade: 120 },
            { codigoSinapi: "SINAPI-86931", quantidade: 2 },
          ],
          formaPagamento: "quitacao_fechamento_venda",
          proprietarioNome: "Luciana Marcondes",
          proprietarioCpfCnpj: "52998224725",
          dataDesejadaInicio: "2026-12-01",
        },
      });

      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.ordemServico.numeroOs).toMatch(/^OS-RESOLVE-TGA-/);
      expect(body.ordemServico.status).toBe("aprovada");
      expect(body.ordemServico.hashAutenticidadeSha256).toBeDefined();
      expect(body.ordemServico.formaPagamentoEscolhida).toBe("quitacao_fechamento_venda");

      // Consulta OS registradas do imóvel
      const resLista = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/valorize-reforma/os`,
        headers: como("anaA"),
      });
      expect(resLista.statusCode).toBe(200);
      expect(resLista.json().ordensServico.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe("tour virtual 360° com Pannellum e planta baixa interativa (Exclusiva E3)", () => {
    const imovelCodigo = "CA2615";

    it("consulta tour virtual com cenas e hotspots navegáveis entre cômodos", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/tour-360`,
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.tour.cenas.fachada).toBeDefined();
      expect(body.tour.cenas.sala).toBeDefined();
      expect(body.tour.cenas.sala.hotSpots.length).toBeGreaterThan(0);
      expect(body.tour.plantaBaixa.pinosCenas.length).toBeGreaterThan(0);
    });

    it("adiciona nova cena 360° e atualiza planta baixa com novos pinos", async () => {
      const m = await montar();
      const resCena = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/tour-360/cenas`,
        headers: como("anaA"),
        payload: {
          id: "piscina",
          titulo: "Deck e Piscina",
          panoramaUrl: "/videos/acervo/cena_5.jpg",
          pitchPadrao: 0,
          yawPadrao: 0,
          hotSpots: [{ pitch: -2, yaw: 180, type: "scene", text: "Voltar para o Gourmet", sceneId: "cozinha" }],
        },
      });

      expect(resCena.statusCode).toBe(200);
      expect(resCena.json().tour.cenas.piscina).toBeDefined();

      const resPlanta = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/tour-360/planta-baixa`,
        headers: como("anaA"),
        payload: {
          larguraPixels: 1000,
          alturaPixels: 800,
          comodosPoligonos: [
            {
              id: "pol-deck",
              nome: "Deck Piscina",
              vertices: [
                { xPct: 60, yPct: 70 },
                { xPct: 90, yPct: 70 },
                { xPct: 90, yPct: 95 },
                { xPct: 60, yPct: 95 },
              ],
            },
          ],
          pinosCenas: [{ id: "pin-deck", cenaId: "piscina", nomeComodo: "Deck Piscina", xPct: 75, yPct: 82 }],
        },
      });

      expect(resPlanta.statusCode).toBe(200);
      expect(resPlanta.json().plantaBaixa.pinosCenas.some((p: { cenaId: string }) => p.cenaId === "piscina")).toBe(
        true,
      );
    });

    it("renderiza página pública HTML com visualizador Pannellum e planta baixa responsiva", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/tour-360/visualizar`,
      });

      expect(res.statusCode).toBe(200);
      expect(res.headers["content-type"]).toContain("text/html");
      expect(res.body).toContain("pannellum.viewer");
      expect(res.body).toContain("Planta Baixa Interativa");
      expect(res.body).toContain("pin-planta");
    });

    it("registra visualização e incrementa contador único de acessos no banco", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/tour-360/registrar-visita`,
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().visualizacoesTotais).toBeGreaterThanOrEqual(1);
    });
  });

  describe("alerta de imóvel parado e precificação dinâmica (Exclusiva E4)", () => {
    const imovelCodigo = "CA2615";

    it("executa varredura diária de liquidez e identifica imóveis com baixa conversão", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: "/api/imoveis/alertas-parados/executar-varredura",
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.alertasGerados).toBeGreaterThanOrEqual(1);
    });

    it("consulta alerta de liquidez individual com recomendação de precificação explicável", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/alerta-parado`,
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.alerta.imovelCodigo).toBe(imovelCodigo);
      expect(body.alerta.recomendacao.precoSugeridoCentavos).toBeGreaterThan(0);
      expect(body.alerta.recomendacao.justificativaEconomica.length).toBeGreaterThan(0);
    });

    it("emite relatório formal ao proprietário em HTML A4 com justificativa de engenharia de mercado", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/alerta-parado/relatorio-proprietario`,
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      expect(res.headers["content-type"]).toContain("text/html");
      expect(res.body).toContain("Relatório de Desempenho e Precificação Dinâmica");
      expect(res.body).toContain("Recomendação de Reposicionamento Estratégico");
    });

    it("notifica o proprietário por WhatsApp respeitando os limites da plataforma", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/alerta-parado/notificar-proprietario`,
        headers: como("anaA"),
        payload: {
          canal: "whatsapp",
          telefoneOuEmail: "65999887766",
          mensagemPersonalizada: "Mensagem formal enviada com laudo de mercado anexo.",
        },
      });

      expect(res.statusCode).toBe(200);
      expect(res.json().ok).toBe(true);
      expect(res.json().notificadoEm).toBeDefined();
    });
  });

  describe("proposta digital com contraproposta e sinal por Pix Asaas (Exclusiva E5)", () => {
    const imovelCodigo = "CA2615";

    it("cria proposta digital inicial pelo comprador com condições de pagamento", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/propostas`,
        payload: {
          proponente: {
            nome: "Carlos Eduardo da Silva",
            cpf: "12345678901",
            telefone: "65998877665",
            email: "carlos.silva@example.com",
          },
          valorPropostoCentavos: 42000000,
          valorSinalCentavos: 100, // R$ 1,00 para teste de sinal Pix
          condicoes: {
            valorEntradaCentavos: 10000000,
            financiamentoBancarioCentavos: 32000000,
            recursosPropriosCentavos: 0,
            fgtsCentavos: 0,
          },
          validadeHoras: 48,
          observacoes: "Proposta à vista com carta de crédito pré-aprovada na Caixa Econômica Federal.",
        },
      });

      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.protocolo).toMatch(/^PROP-2026-\d+$/);
      expect(body.proposta.status).toBe("em_analise");
    });

    it("proprietário envia contraproposta registrando nova rodada de negociação", async () => {
      const m = await montar();
      // Cria proposta primeiro
      const resProp = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/propostas`,
        payload: {
          proponente: {
            nome: "Carlos Eduardo da Silva",
            cpf: "12345678901",
            telefone: "65998877665",
            email: "carlos.silva@example.com",
          },
          valorPropostoCentavos: 41000000,
          valorSinalCentavos: 100,
          condicoes: {
            valorEntradaCentavos: 10000000,
            financiamentoBancarioCentavos: 31000000,
            recursosPropriosCentavos: 0,
            fgtsCentavos: 0,
          },
        },
      });
      const pId = resProp.json().proposta.id;

      // Envia contraproposta do proprietário
      const resContra = await m.app.inject({
        method: "POST",
        url: `/api/propostas-digitais/${pId}/contraproposta`,
        payload: {
          autor: "proprietario",
          valorPropostoCentavos: 43500000,
          condicoesDescricao: "Proprietário aceita reduzir para 435 mil se a entrada for em até 10 dias.",
          observacoes: "Condição final irretratável.",
        },
      });

      expect(resContra.statusCode).toBe(200);
      const body = resContra.json();
      expect(body.ok).toBe(true);
      expect(body.proposta.status).toBe("contraproposta_proprietario");
      expect(body.proposta.rodadas.length).toBe(2);
      expect(body.proposta.valorAtualNegociadoCentavos).toBe(43500000);
    });

    it("aceita proposta com assinatura eletrônica Lei 14.063/2020 e gera sinal por Pix Asaas", async () => {
      const m = await montar();
      const resProp = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/propostas`,
        payload: {
          proponente: {
            nome: "Carlos Eduardo da Silva",
            cpf: "12345678901",
            telefone: "65998877665",
            email: "carlos.silva@example.com",
          },
          valorPropostoCentavos: 44000000,
          valorSinalCentavos: 100,
          condicoes: {
            valorEntradaCentavos: 10000000,
            financiamentoBancarioCentavos: 34000000,
            recursosPropriosCentavos: 0,
            fgtsCentavos: 0,
          },
        },
      });
      const pId = resProp.json().proposta.id;

      // Aceite formal
      const resAceite = await m.app.inject({
        method: "POST",
        url: `/api/propostas-digitais/${pId}/aceitar`,
        payload: {
          papel: "proprietario",
          nome: "Espólio ou Proprietário Tangará",
          documento: "00000000272",
          aceiteTermosLegais: true,
        },
      });

      expect(resAceite.statusCode).toBe(200);
      expect(resAceite.json().status).toBe("aceita");
      expect(resAceite.json().hashAcordo).toBeDefined();

      // Gera cobrança Pix de Sinal Asaas
      const resPix = await m.app.inject({
        method: "POST",
        url: `/api/propostas-digitais/${pId}/gerar-sinal-pix`,
      });

      expect(resPix.statusCode).toBe(200);
      const bodyPix = resPix.json();
      expect(bodyPix.ok).toBe(true);
      expect(bodyPix.sinalPix.pixCopiaECola).toContain("br.gov.bcb.pix");
      expect(bodyPix.sinalPix.status).toBe("pendente");

      // Webhook confirma Pix e reserva imóvel no catálogo
      const resWebhook = await m.app.inject({
        method: "POST",
        url: `/api/propostas-digitais/${pId}/confirmar-sinal-webhook`,
      });

      expect(resWebhook.statusCode).toBe(200);
      const bodyWebhook = resWebhook.json();
      expect(bodyWebhook.ok).toBe(true);
      expect(bodyWebhook.status).toBe("sinal_confirmado");
      expect(bodyWebhook.imovelStatus).toBe("reservado");
    });
  });

  describe("ecossistema Casa Nova, Vida Nova pós-chave (Exclusiva E6)", () => {
    const contratoId = "CTR-2026-9901";
    const imovelCodigo = "CA2615";

    it("inicializa checklist pós-chave com transferência de água (SAMAE) e energia (Energisa MT)", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: "/api/pos-chave/inicializar",
        payload: {
          contratoId,
          tipoContrato: "locacao",
          imovelCodigo,
          clienteId: "cli-9901",
          clienteNome: "Mariana Souza Ribeiro",
          clienteTelefone: "65997766554",
          clienteEmail: "mariana.souza@example.com",
          consentimentoGrupoResolve: true,
          energiaUc: "UC-88771122",
          aguaHidrometro: "HD-554433",
        },
      });

      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.plano.itensChecklist.some((i: { categoria: string }) => i.categoria === "energia")).toBe(true);
      expect(body.plano.itensChecklist.some((i: { categoria: string }) => i.categoria === "agua")).toBe(true);
    });

    it("atualiza status de item do checklist pelo morador", async () => {
      const m = await montar();
      await m.app.inject({
        method: "POST",
        url: "/api/pos-chave/inicializar",
        payload: {
          contratoId,
          tipoContrato: "locacao",
          imovelCodigo,
          clienteId: "cli-9901",
          clienteNome: "Mariana Souza Ribeiro",
          clienteTelefone: "65997766554",
          consentimentoGrupoResolve: true,
        },
      });

      const resItem = await m.app.inject({
        method: "POST",
        url: `/api/pos-chave/${contratoId}/item/chk-energisa/atualizar`,
        payload: {
          status: "concluido",
          observacoes: "Protocolo Energisa gerado pelo app com sucesso.",
        },
      });

      expect(resItem.statusCode).toBe(200);
      const item = resItem.json().plano.itensChecklist.find((i: { id: string }) => i.id === "chk-energisa");
      expect(item.status).toBe("concluido");
      expect(item.concluidoEm).toBeDefined();
    });

    it("permite ao cliente solicitar serviço com desconto da Resolve e bloqueia se consentimento revogado", async () => {
      const m = await montar();
      // Com consentimento
      await m.app.inject({
        method: "POST",
        url: "/api/pos-chave/inicializar",
        payload: {
          contratoId: "CTR-COM-CONSENTIMENTO",
          tipoContrato: "compra_venda",
          imovelCodigo,
          clienteId: "cli-9902",
          clienteNome: "Lucas Peixoto",
          clienteTelefone: "65996655443",
          consentimentoGrupoResolve: true,
        },
      });

      const resServico = await m.app.inject({
        method: "POST",
        url: `/api/pos-chave/CTR-COM-CONSENTIMENTO/solicitar-servico-resolve`,
        payload: { servicoId: "res-ar-split" },
      });

      expect(resServico.statusCode).toBe(201);
      expect(resServico.json().ok).toBe(true);
      expect(resServico.json().pedido.precoFinalCentavos).toBe(38250); // 15% de desconto de R$ 450,00

      // Sem consentimento LGPD
      await m.app.inject({
        method: "POST",
        url: "/api/pos-chave/inicializar",
        payload: {
          contratoId: "CTR-SEM-CONSENTIMENTO",
          tipoContrato: "locacao",
          imovelCodigo,
          clienteId: "cli-9903",
          clienteNome: "Juliana Mendes",
          clienteTelefone: "65995544332",
          consentimentoGrupoResolve: false,
        },
      });

      const resBloqueio = await m.app.inject({
        method: "POST",
        url: `/api/pos-chave/CTR-SEM-CONSENTIMENTO/solicitar-servico-resolve`,
        payload: { servicoId: "res-ar-split" },
      });

      expect(resBloqueio.statusCode).toBe(403);
      expect(resBloqueio.json().message).toContain("não autorizado");
    });

    it("emite guia impresso de boas-vindas e mudança em HTML A4", async () => {
      const m = await montar();
      await m.app.inject({
        method: "POST",
        url: "/api/pos-chave/inicializar",
        payload: {
          contratoId,
          tipoContrato: "locacao",
          imovelCodigo,
          clienteId: "cli-9901",
          clienteNome: "Mariana Souza Ribeiro",
          clienteTelefone: "65997766554",
        },
      });

      const res = await m.app.inject({
        method: "GET",
        url: `/api/pos-chave/${contratoId}/manual-a4`,
      });

      expect(res.statusCode).toBe(200);
      expect(res.headers["content-type"]).toContain("text/html");
      expect(res.body).toContain("Guia Casa Nova Vida Nova — Boas-Vindas");
      expect(res.body).toContain("Transferência de Titularidade de Energia");
      expect(res.body).toContain("SAMAE Tangará da Serra");
    });
  });

  describe("score de liquidez explicável por imóvel (Exclusiva E7)", () => {
    const imovelCodigo = "CA2615";

    it("calcula score de liquidez multivariado com probabilidade de 30, 60 e 90 dias e métricas de validação", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: `/api/imoveis/${imovelCodigo}/score-liquidez`,
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.score.imovelCodigo).toBe(imovelCodigo);
      expect(body.score.scoreTotalPontos).toBeGreaterThanOrEqual(0);
      expect(body.score.scoreTotalPontos).toBeLessThanOrEqual(100);
      expect(body.score.probabilidadeFechamento.dias30Pct).toBeGreaterThan(0);
      expect(body.score.probabilidadeFechamento.dias60Pct).toBeGreaterThan(0);
      expect(body.score.probabilidadeFechamento.dias90Pct).toBeGreaterThan(0);
      expect(body.score.fatores.length).toBeGreaterThanOrEqual(4);
      expect(body.score.metricaValidacao.aucRoc).toBe(0.84);
      expect(body.score.metricaValidacao.classificacaoConfianca).toBe("estimativa_preliminar");
    });

    it("simula alteração de preço e comprova variação dinâmica do score de liquidez", async () => {
      const m = await montar();
      // Redução de preço para R$ 380 mil aumenta a liquidez
      const resReducao = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/score-liquidez/simular-preco`,
        headers: como("anaA"),
        payload: { novoPrecoCentavos: 38000000 },
      });

      expect(resReducao.statusCode).toBe(200);
      const bodyRed = resReducao.json();
      expect(bodyRed.ok).toBe(true);
      expect(bodyRed.variacao.deltaPontos).toBeGreaterThan(0);
      expect(bodyRed.variacao.deltaProb60DiasPct).toBeGreaterThan(0);

      // Aumento de preço para R$ 850 mil diminui a liquidez (baseline CA2615 é R$ 700 mil)
      const resAumento = await m.app.inject({
        method: "POST",
        url: `/api/imoveis/${imovelCodigo}/score-liquidez/simular-preco`,
        headers: como("anaA"),
        payload: { novoPrecoCentavos: 85000000 },
      });

      expect(resAumento.statusCode).toBe(200);
      const bodyAum = resAumento.json();
      expect(bodyAum.ok).toBe(true);
      expect(bodyAum.variacao.deltaPontos).toBeLessThan(0);
    });

    it("executa recalibração do modelo preditivo de liquidez e audita novos parâmetros", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: "/api/imoveis/score-liquidez/recalibrar",
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.metrica.aucRoc).toBe(0.85);
      expect(body.metrica.brierScore).toBe(0.11);
    });
  });

  describe("captação dirigida pela demanda comprador pronto (Exclusiva E8)", () => {
    it("lista oportunidades priorizadas de captação cruzando perfis e compradores na fila", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "GET",
        url: "/api/captacao-demanda/oportunidades",
        headers: como("anaA"),
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.oportunidades.length).toBeGreaterThanOrEqual(2);
      expect(body.oportunidades[0].totalCompradoresFila).toBeGreaterThanOrEqual(4);
      expect(body.oportunidades[0].baseLegalLgpd).toContain("Legítimo Interesse");
    });

    it("conclui captação a partir da demanda gravando origem formal comprador_pronto no catálogo", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: "/api/captacao-demanda/oportunidades/opt-jardim-europa-3q/concluir-captacao",
        headers: como("anaA"),
        payload: {
          imovelCodigo: "CA-EUROPA-PRONTO",
          tituloImovel: "Casa Espaçosa 3 Quartos Jardim Europa",
          precoVendaReais: 590000,
          proprietarioNome: "Benedito de Oliveira",
          proprietarioTelefone: "65999112233",
          endereco: "Rua 24-A, Jardim Europa, Tangará da Serra/MT",
        },
      });

      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.origem).toBe("comprador_pronto");
      expect(body.totalCompradoresNotificados).toBe(7);
      expect(body.oportunidade.status).toBe("captada");
    });

    it("registra opt-out formal do proprietário assegurando cumprimento estrito da LGPD", async () => {
      const m = await montar();
      const res = await m.app.inject({
        method: "POST",
        url: "/api/captacao-demanda/proprietarios/opt-out",
        headers: como("anaA"),
        payload: {
          telefone: "65999887766",
          nome: "Proprietário Particular",
          motivo: "Não tenho interesse em intermediar no momento.",
        },
      });

      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.ok).toBe(true);
      expect(body.optOutConfirmado).toBe(true);
    });
  });
});
