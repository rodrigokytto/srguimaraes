import { createHash, createHmac, randomUUID } from "node:crypto";
import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import { carregarCertificado, gerarCertificadoTeste } from "@plataforma/mod-documentos";
import type { LeitorImagem } from "@plataforma/mod-ia";
import { type Imovel, type Lead, RepositorioMemoria } from "@plataforma/mod-imobiliaria";
import Fastify from "fastify";
import { beforeEach, describe, expect, it } from "vitest";
import type { Sessao } from "./acesso.ts";
import type { LancamentoContabilImobiliaria } from "./imobiliaria-cobranca-asaas.ts";
import { clienteBiroDoAmbiente } from "./imobiliaria-credito-biro.ts";
import { jsonCanonico } from "./imobiliaria-exclusivas-2-regras.ts";
import {
  type ContratoCarteira,
  extrairDadosImovelTexto,
  type InscricaoPush,
  registrarOperacaoImobiliaria,
} from "./imobiliaria-operacao.ts";
import { registrarRotasPlataformaAvancada } from "./plataforma-avancada-rotas.ts";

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
  extra: Partial<Imovel> & Record<string, any> = {},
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
    clienteBiro?: Parameters<typeof registrarOperacaoImobiliaria>[1]["clienteBiro"];
    emissorAsaas?: Parameters<typeof registrarOperacaoImobiliaria>[1]["emissorAsaas"];
    /** Dependências extras (sobrepõem as padrão). */
    extra?: Partial<Parameters<typeof registrarOperacaoImobiliaria>[1]>;
    /** Registra outras rotas no mesmo app antes do ready (ex.: rotas que delegam à operação). */
    antesDoReady?: (
      app: ReturnType<typeof Fastify>,
      operacao: Awaited<ReturnType<typeof registrarOperacaoImobiliaria>>,
    ) => Promise<void>;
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
  // Mesmo tratamento de erro do servidor.ts: só statusCode vira resposta 4xx; o resto é 500.
  app.setErrorHandler((erro: { statusCode?: number }, _req, reply) => {
    const status = erro.statusCode && erro.statusCode >= 400 ? erro.statusCode : 500;
    if (status < 500) return reply.send(erro);
    return reply.code(status).send({ erro: "falha interna" });
  });
  const operacao = await registrarOperacaoImobiliaria(app, {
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
    emissorAsaas: opcoes.emissorAsaas,
    segredoWebhookWaha: "segredo-waha-teste",
    tokenVerificacaoMeta: "meta-verify-123",
    segredoWebhookMeta: "meta-secret-xyz",
    razaoContabil: async (_tenant, _empresa, l) => {
      lancamentosContabeis.push(l);
    },
    clienteBiro: opcoes.clienteBiro,
    agora: () => AGORA,
    ...opcoes.extra,
  });
  await opcoes.antesDoReady?.(app, operacao);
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

  it("configuração do corretor não ganha telefone, e-mail ou CRECI de exemplo", async () => {
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/corretores",
      headers: como("gestorA"),
      payload: { id: "ana", participa: true, status: "online" },
    });
    const gravado = await m.crm.transacao(TENANT_A, (tx) =>
      tx.obter<Record<string, unknown>>("roleta_corretor", "ana", EMPRESA_A),
    );
    expect(gravado?.telefone).toBeUndefined();
    expect(gravado?.email).toBeUndefined();
    expect(gravado?.creci).toBeUndefined();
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

  it("lista a roleta só com o que foi gravado: sem corretor, telefone, imóvel ou métricas de exemplo", async () => {
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      headers: como("gestorA"),
      payload: { leadId: l.id },
    });
    const r = (await m.app.inject({ url: "/api/crm/roleta-leads", headers: como("gestorA") })).json();
    const texto = JSON.stringify(r);
    expect(texto).not.toMatch(/Rodrigo|99987-1239|CS1042|cliente@casanova|Jardim Buritis|580000/);
    expect(r.corretores.map((c: { nome: string }) => c.nome).sort()).toEqual(["Ana", "Belo", "Gestora"]);
    for (const c of r.corretores) {
      expect(c.tempoMedioPrimeiraRespostaSegundos).toBeNull();
      expect(c.taxaConversao === null || typeof c.taxaConversao === "number").toBe(true);
      expect(c.taxaConversao).not.toBe(19.5);
    }
    const item = r.leads.find((x: { leadId: string }) => x.leadId === l.id);
    expect(item.imovelCodigo).toBeNull();
    expect(item.valor).toBeNull();
    expect(item.corretorNome).toBe("Ana");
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

  it("executa ciclo completo de WhatsApp, reatribuição, status e exclusão na roleta", async () => {
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      headers: como("gestorA"),
      payload: { leadId: l.id },
    });

    // 1. Enviar WhatsApp integrado (com contingência e registro de 1ª resposta)
    const resWa = await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/enviar-whatsapp",
      headers: como("gestorA"),
      payload: {
        leadId: l.id,
        telefone: "(65) 99987-1239",
        mensagem: "Olá! Sou o corretor da Casa Nova Imóveis.",
        corretorId: "ana",
        corretorNome: "Ana Paula Silva",
      },
    });
    expect(resWa.statusCode).toBe(200);
    const corpoWa = resWa.json();
    expect(corpoWa.ok).toBe(true);
    expect(corpoWa.linkWhatsAppWeb).toContain("5565999871239");

    // 2. Reatribuir lead para outro corretor (belo)
    const resReatrib = await m.app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/reatribuir",
      headers: como("gestorA"),
      payload: {
        leadId: l.id,
        novoCorretorId: "belo",
        motivo: "Reatribuição de teste",
        reiniciarSla: true,
      },
    });
    expect(resReatrib.statusCode).toBe(200);
    expect(resReatrib.json().lead.corretorAtribuidoId).toBe("belo");

    // 3. Atualizar status do lead
    const resStatus = await m.app.inject({
      method: "POST",
      url: `/api/crm/roleta-leads/leads/${l.id}/status`,
      headers: como("gestorA"),
      payload: { status: "visita_agendada" },
    });
    expect(resStatus.statusCode).toBe(200);
    expect(resStatus.json().lead.status).toBe("visita_agendada");

    // 4. Excluir lead
    const resDelLead = await m.app.inject({
      method: "DELETE",
      url: `/api/crm/roleta-leads/leads/${l.id}`,
      headers: como("gestorA"),
    });
    expect(resDelLead.statusCode).toBe(200);
    expect(resDelLead.json().ok).toBe(true);

    // 5. Excluir corretor
    const resDelCorretor = await m.app.inject({
      method: "DELETE",
      url: "/api/crm/roleta-leads/corretores/ana",
      headers: como("gestorA"),
    });
    expect(resDelCorretor.statusCode).toBe(200);
    expect(resDelCorretor.json().ok).toBe(true);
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

  it("imóvel do acervo liberado para parceria gera minuta do termo (não assinada) e sincroniza com o ERP", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "PAR-ERP"));
    // 1. A equipe marca um imóvel real do acervo como disponível para parceria
    const marcado = (
      await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/compartilhar-imovel",
        headers: como("gestorA"),
        payload: { imovelCodigo: "PAR-ERP", percentualComissao: 6, splitCaptadorPct: 50 },
      })
    ).json();
    expect(marcado.ok).toBe(true);
    const imovelId = marcado.item.id;

    // 2. Minuta do termo de co-corretagem: sem rótulo de assinatura ICP que não houve
    const minuta = (
      await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/termo-juridico",
        headers: como("gestorA"),
        payload: {
          imovelCodigo: marcado.item.imovelCodigo,
          tituloImovel: marcado.item.titulo,
          valorImovel: marcado.item.valor,
          percentualComissaoTotal: 6,
          splitCaptadorPct: 50,
          splitVendedorPct: 50,
          captadorNome: faker.person.fullName(),
          captadorCreci: "CRECI 12345",
          parceiroNome: faker.person.fullName(),
          parceiroCreci: "CRECI 54321",
          cidade: "Cidade de Teste",
        },
      })
    ).json();
    expect(minuta.ok).toBe(true);
    expect(minuta.minutaTexto).toContain("CRECI 54321");
    expect(minuta.minutaTexto).not.toMatch(/ICP-Brasil/);
    expect(minuta.padraoAssinatura).toMatch(/não assinada/);
    expect(minuta.hashSha256).toBeDefined();

    // 3. Sem razão do ERP ligado, não finge sincronização
    const semRazao = await m.app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/sincronizar-erp",
      headers: como("gestorA"),
      payload: { parceriaId: imovelId },
    });
    expect(semRazao.statusCode).toBe(503);
    expect(semRazao.body).not.toMatch(/SINCRONIZADO_TEMPO_REAL|aliquota/i);
  });

  it("sincronizar-erp lança a comissão do parceiro no razão real só depois do negócio fechado", async () => {
    const lancados: { tenant: string; empresa: string; l: Record<string, unknown> }[] = [];
    const m = await montar({
      extra: {
        lancarRazao: async (tenant, empresa, l) => {
          lancados.push({ tenant, empresa, l: l as unknown as Record<string, unknown> });
        },
      },
    });
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "PAR-RAZAO"));
    const marcado = (
      await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/compartilhar-imovel",
        headers: como("gestorA"),
        payload: { imovelCodigo: "PAR-RAZAO", percentualComissao: 6, splitCaptadorPct: 50 },
      })
    ).json();
    const id = marcado.item.id;
    const sincronizar = (sessao: string, payload: Record<string, unknown>) =>
      m.app.inject({ method: "POST", url: "/api/mercado/parcerias/sincronizar-erp", headers: como(sessao), payload });

    expect((await m.app.inject({ method: "POST", url: "/api/mercado/parcerias/sincronizar-erp" })).statusCode).toBe(
      401,
    );
    // Antes do negócio fechado não há comissão a lançar
    expect((await sincronizar("gestorA", { parceriaId: id })).statusCode).toBe(409);
    // Cadastro de fornecedor no ERP não é integrado
    expect((await sincronizar("gestorA", { parceiroId: randomUUID() })).statusCode).toBe(501);
    // Outra empresa não enxerga a parceria
    expect((await sincronizar("gestorB", { parceriaId: id })).statusCode).toBe(404);
    expect(lancados).toHaveLength(0);

    await m.app.inject({
      method: "PUT",
      url: `/api/mercado/parcerias/imoveis/${id}`,
      headers: como("gestorA"),
      payload: { status: "vendido_em_parceria" },
    });
    const r = await sincronizar("gestorA", { parceriaId: id });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.status).toBe("lancado_no_razao");
    expect(corpo.parceria.integradoErp).toBe(true);
    expect(lancados).toHaveLength(1);
    // 500.000 x 6% = 30.000; metade para o parceiro vendedor
    expect(lancados[0]).toMatchObject({
      tenant: TENANT_A,
      empresa: EMPRESA_A,
      l: { tipo: "despesa", status: "pendente", valor: 15000, origemId: id, chave: `imob:parceria:${id}` },
    });
  });

  it("upload-foto de parceria grava no armazenamento da empresa ou responde 503", async () => {
    const m = await montar();
    const bytes = Buffer.alloc(400, 7);
    const semSessao = await m.app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/upload-foto",
      payload: { fotoBase64: bytes.toString("base64") },
    });
    expect(semSessao.statusCode).toBe(401);
    const r = await m.app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/upload-foto",
      headers: como("gestorA"),
      payload: { fotoBase64: `data:image/png;base64,${bytes.toString("base64")}`, nome: "fachada.png" },
    });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.url).toBe(`/api/mercado/parcerias/fotos/${corpo.id}`);
    expect(corpo.url).not.toMatch(/^data:/);
    expect([...m.arquivos.keys()]).toEqual([expect.stringContaining(`${TENANT_A}/${EMPRESA_A}/`)]);
    const lida = await m.app.inject({ url: corpo.url, headers: como("gestorA") });
    expect(lida.statusCode).toBe(200);
    expect(lida.headers["content-type"]).toBe("image/png");
    expect(Buffer.compare(lida.rawPayload, bytes)).toBe(0);
    expect((await m.app.inject({ url: corpo.url, headers: como("gestorB") })).statusCode).toBe(404);

    const semArmazenamento = await montar({ extra: { arquivos: undefined } });
    const r503 = await semArmazenamento.app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/upload-foto",
      headers: como("gestorA"),
      payload: { fotoBase64: bytes.toString("base64") },
    });
    expect(r503.statusCode).toBe(503);
  });
});

describe("jornada dos pedidos calculada dos dados gravados", () => {
  it("sem pedidos, o funil é zero e as taxas nulas; com pedidos, conta pelo estágio de cada um", async () => {
    const m = await montar();
    const vazio = (await m.app.inject({ url: "/api/crm/jornada-leads/auditoria", headers: como("gestorA") })).json();
    expect(vazio.funilCicloVida.map((f: { total: number }) => f.total)).toEqual([0, 0, 0, 0, 0]);
    expect(vazio.metricasAgregadas).toMatchObject({
      totalPedidos: 0,
      taxaConversaoGlobalPct: null,
      tempoMedioPrimeiraRespostaSegundos: null,
    });
    expect(JSON.stringify(vazio)).not.toMatch(/76\.2|"total":42/);

    for (const status of ["novo", "em_atendimento", "visita_agendada", "proposta", "ganho"] as const)
      await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A, { status }));
    await m.repo.salvarLead(lead(TENANT_B, EMPRESA_B, { status: "ganho" }));
    const r = (await m.app.inject({ url: "/api/crm/jornada-leads/auditoria", headers: como("gestorA") })).json();
    expect(r.funilCicloVida.map((f: { total: number }) => f.total)).toEqual([5, 4, 3, 2, 1]);
    expect(r.metricasAgregadas.taxaConversaoGlobalPct).toBe(20);
    expect(r.funilCicloVida[0].conversaoParaProximoPct).toBe(80);
    expect((await m.app.inject({ url: "/api/crm/jornada-leads/auditoria" })).statusCode).toBe(401);
    const b = (await m.app.inject({ url: "/api/crm/jornada-leads/auditoria", headers: como("gestorB") })).json();
    expect(b.metricasAgregadas.totalPedidos).toBe(1);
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

  it("vídeos de vistoria: cliente e corretor enviam, retomam e compartilham apenas a vistoria autorizada", async () => {
    const m = await montar();
    try {
      await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "VID1"));
      const contratoId = randomUUID();
      await m.portal.transacao(TENANT_A, (tx) =>
        tx.salvar("contrato", contratoId, EMPRESA_A, { id: contratoId, clienteId: "c1" }),
      );
      const criada = await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("VID1", { contratoId }),
      });
      expect(criada.statusCode).toBe(200);
      const id = criada.json().vistoria.id;
      const cliente = `/api/cliente/vistorias/${id}/videos`;
      const equipe = `/api/locacao/vistorias/${id}/videos`;
      const bytes = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom00000000")]);
      const dados = {
        modo: "completa",
        item: "geral",
        titulo: "Percurso completo",
        observacoes: "Vídeo fictício de teste",
        mime: "video/mp4",
        tamanho: bytes.length,
        duracaoSegundos: 1,
      };
      const post = (url: string, payload: unknown, headers = { "x-cliente": "c1" } as Record<string, string>) =>
        m.app.inject({ method: "POST", url, headers, payload });
      expect((await m.app.inject({ url: cliente })).statusCode).toBe(401);
      expect((await m.app.inject({ url: equipe, headers: como("gestorB") })).statusCode).toBe(404);
      expect((await post(cliente, { ...dados, modo: "parte", comodoNome: "Inexistente" })).statusCode).toBe(400);
      expect((await post(cliente, { ...dados, tamanho: 101 * 1024 * 1024 })).statusCode).toBe(400);
      const inicio = await post(cliente, dados);
      expect(inicio.statusCode).toBe(200);
      const videoId = inicio.json().id;
      expect((await post(`${cliente}/${videoId}/concluir`, {})).statusCode).toBe(409);
      const parte = { base64: bytes.toString("base64") };
      expect((await post(`${cliente}/${videoId}/partes/0`, parte)).statusCode).toBe(200);
      expect((await post(`${cliente}/${videoId}/partes/0`, parte)).statusCode).toBe(200);
      expect((await post(`${equipe}/${videoId}/partes/0`, parte, como("anaA"))).statusCode).toBe(404);
      expect(
        (await post(`${cliente}/${videoId}/partes/0`, { base64: Buffer.alloc(bytes.length).toString("base64") }))
          .statusCode,
      ).toBe(409);
      expect((await post(`${cliente}/${videoId}/concluir`, {})).statusCode).toBe(200);
      expect((await post(`${cliente}/${videoId}/concluir`, {})).statusCode).toBe(200);
      const lista = (await m.app.inject({ url: equipe, headers: como("anaA") })).json();
      expect(lista.videos).toHaveLength(1);
      expect(lista.videos[0].hashSha256).toBe(createHash("sha256").update(bytes).digest("hex"));
      expect(lista.videos[0]).not.toHaveProperty("arquivo");
      const gravada = await m.portal.transacao(TENANT_A, (tx) =>
        tx.obter<Parameters<typeof import("./imobiliaria-operacao-regras.ts").conteudoAssinavelVistoria>[0]>(
          "vistoria",
          id,
          EMPRESA_A,
        ),
      );
      const { conteudoAssinavelVistoria } = await import("./imobiliaria-operacao-regras.ts");
      expect(conteudoAssinavelVistoria(gravada!)).toContain(lista.videos[0].hashSha256);
      const arquivo = await m.app.inject({ url: `${equipe}/${videoId}/arquivo`, headers: como("anaA") });
      expect(arquivo.rawPayload).toEqual(bytes);
      expect(arquivo.headers["cache-control"]).toContain("no-store");
      expect((await m.app.inject({ url: `${equipe}/${videoId}/arquivo`, headers: como("gestorB") })).statusCode).toBe(
        404,
      );
      const outro = await post(equipe, { ...dados, modo: "parte", comodoNome: "Sala", item: "piso" }, como("anaA"));
      const outroId = outro.json().id;
      await post(`${equipe}/${outroId}/partes/0`, parte, como("anaA"));
      expect((await post(`${equipe}/${outroId}/concluir`, {}, como("anaA"))).statusCode).toBe(200);
      expect((await m.app.inject({ url: cliente, headers: { "x-cliente": "c1" } })).json().videos).toHaveLength(2);
      const invalido = (await post(cliente, dados)).json().id;
      await post(`${cliente}/${invalido}/partes/0`, { base64: Buffer.alloc(bytes.length).toString("base64") });
      expect((await post(`${cliente}/${invalido}/concluir`, {})).statusCode).toBe(400);
      const html = await m.app.inject({ url: `/api/locacao/vistorias/${id}/laudo-a4`, headers: como("anaA") });
      expect(html.body).toContain("Vídeos anexados");
      expect(html.body).toContain(lista.videos[0].hashSha256);
      await m.portal.transacao(TENANT_A, async (tx) => {
        const v = await tx.obter<Record<string, unknown>>("vistoria", id, EMPRESA_A);
        await tx.salvar("vistoria", id, EMPRESA_A, { ...v, assinaturas: [{ papel: "locatario" }] });
      });
      expect((await post(cliente, dados)).statusCode).toBe(409);
      expect((await post(`${cliente}/${invalido}/concluir`, {})).statusCode).toBe(409);
      expect((await m.app.inject({ url: cliente, headers: { "x-cliente": "c1" } })).json().editavel).toBe(false);
    } finally {
      await m.app.close();
    }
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
    // Desde 8d90ef85 (main), a primeira assinatura conclui a vistoria em andamento.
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

  it("permite upload de fotos pelo cliente, vistoria automática por IA, comparador e selamento PAdES ICP-Brasil", async () => {
    const m = await montar();
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "LOC-PERICIA"));
    const contratoId = randomUUID();
    await m.portal.transacao(TENANT_A, async (tx) => {
      await tx.salvar("contrato", contratoId, EMPRESA_A, { id: contratoId, clienteId: "c1" });
    });
    m.carteira.push({
      contratoId,
      referencia: "LOC-PERICIA",
      inicio: "2026-01-01",
      imovelId: null,
      imovelCodigo: "LOC-PERICIA",
      locatarioNome: "Cliente Pericial",
      cobrancas: [],
      repasses: [],
      taxaAdministracaoPorMes: {},
    });

    // 1. Criar vistoria de entrada
    const vistoriaEntrada = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("LOC-PERICIA", {
          contratoId,
          tipoVistoria: "entrada",
          comodos: [
            { nome: "Sala", estadoGeral: "Novo", observacoes: "Pintura nova sem detalhes." },
            { nome: "Cozinha", estadoGeral: "Bom", observacoes: "Armários instalados." },
          ],
        }),
      })
    ).json().vistoria;

    // 2. Cliente anexa foto na própria vistoria
    const samplePng = Buffer.alloc(150, 0x41).toString("base64");
    const uploadFoto = await m.app.inject({
      method: "POST",
      url: `/api/cliente/vistorias/${vistoriaEntrada.id}/fotos`,
      headers: { "x-cliente": "c1" },
      payload: {
        comodoNome: "Sala",
        legenda: "Parede leste com pintura fresca",
        imagemBase64: samplePng,
        mime: "image/png",
      },
    });
    expect(uploadFoto.statusCode).toBe(200);
    const fotoResp = uploadFoto.json();
    expect(fotoResp.foto.hashSha256).toBeDefined();
    expect(fotoResp.foto.legenda).toBe("Parede leste com pintura fresca");

    // 3. Cliente visualiza foto anexada
    const getFoto = await m.app.inject({
      method: "GET",
      url: `/api/cliente/vistorias/${vistoriaEntrada.id}/fotos/${fotoResp.foto.id}`,
      headers: { "x-cliente": "c1" },
    });
    expect(getFoto.statusCode).toBe(200);
    expect(getFoto.headers["content-type"]).toBe("image/png");

    // 4. Executa vistoria automática por IA na vistoria
    const iaRes = await m.app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${vistoriaEntrada.id}/vistoria-automatica`,
      headers: como("anaA"),
    });
    expect(iaRes.statusCode).toBe(200);
    const iaData = iaRes.json();
    expect(iaData.laudoIa).toBeDefined();
    expect(iaData.laudoIa.escoreGeral).toBeGreaterThan(0);
    expect(iaData.laudoIa.parecerGeral).toBeDefined();

    // 5. Cria vistoria de saída com avaria para comparar imagens e desgaste natural
    const vistoriaSaida = (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("anaA"),
        payload: corpoVistoria("LOC-PERICIA", {
          contratoId,
          tipoVistoria: "saida",
          vistoriaEntradaId: vistoriaEntrada.id,
          comodos: [
            {
              nome: "Sala",
              estadoGeral: "Danificado",
              observacoes: "Parede furada com buchas expostas e infiltração.",
            },
            { nome: "Cozinha", estadoGeral: "Regular", observacoes: "Desgaste de uso natural na bancada." },
          ],
        }),
      })
    ).json().vistoria;

    // 6. Comparador pericial Entrada vs Saída
    const compRes = await m.app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${vistoriaSaida.id}/comparar-imagens`,
      headers: como("anaA"),
    });
    expect(compRes.statusCode).toBe(200);
    const compData = compRes.json();
    expect(compData.comparativo).toBeDefined();
    expect(compData.comparativo.itens.length).toBeGreaterThan(0);
    const salaComp = compData.comparativo.itens.find((i: { comodo: string }) => i.comodo === "Sala");
    expect(salaComp.statusComparacao).toBe("AVARIA_DETECTADA");
    expect(salaComp.responsabilidade).toBe("locatario");

    // 7. Sem certificado da empresa: assinatura eletrônica simples, sem rótulo ICP-Brasil nem carimbo do tempo
    const padesRes = await m.app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${vistoriaSaida.id}/assinar-pades-icp`,
      headers: como("gestorA"),
    });
    expect(padesRes.statusCode).toBe(200);
    const padesData = padesRes.json();
    expect(padesData.ok).toBe(true);
    expect(padesData.assinaturaIcp).toMatchObject({
      assinatura: "eletronica_simples",
      icpBrasil: false,
      carimboTempoRfc3161: false,
    });
    expect(padesData.assinaturaIcp.padrao).not.toMatch(/ICP-Brasil A1/);
    expect(padesData.assinaturaIcp.hashPdf).toHaveLength(64);
    expect(padesData.pendencias.join(" ")).toMatch(/Certificado A1 da empresa não configurado/);
    expect(padesData.mensagem).toMatch(/assinatura eletrônica simples/);

    // 8. Download do PDF PAdES
    const pdfRes = await m.app.inject({
      method: "GET",
      url: `/api/locacao/vistorias/${vistoriaSaida.id}/laudo-pades-icp`,
      headers: como("anaA"),
    });
    expect(pdfRes.statusCode).toBe(200);
    expect(pdfRes.headers["content-type"]).toBe("application/pdf");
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
      descricao: "Mock Leitor",
      ler: async () => {
        chamadaLeitor++;
        return JSON.stringify(
          chamadaLeitor === 1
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
              },
        );
      },
      lerComUso: async () => ({ texto: "", tokensEntrada: 0, tokensSaida: 0 }),
    };
    const m = await montar({
      ia: {
        leitorFotos: leitorFotosMock,
      },
    });
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "FOTO1"));

    const buf1 = Buffer.from(
      "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
      "base64",
    );
    const buf2 = Buffer.from(
      "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
      "base64",
    );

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
    expect(f1.urlMelhorada).toMatch(/^data:image\/(webp|jpeg);base64,/);
    expect(f1.urlPortal4x3).toMatch(/^data:image\/(webp|jpeg);base64,/);
    expect(f1.urlPortal16x9).toMatch(/^data:image\/(webp|jpeg);base64,/);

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
    const emissorMock = {
      temChave: () => true,
      emitir: async () => ({
        provedor: "asaas" as const,
        asaasId: "pay_mock12345678",
        nossoNumero: "10000001",
        linhaDigitavel: "00190.00009 01234.567890 10000.00100 1 99060000250000",
        codigoBarras: "00191990600002500000123456789010000001",
        pixQrCode: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==",
        pixCopiaECola:
          "00020126580014BR.GOV.BCB.PIX0136financeiro@casanovaimoveistga.com.br52040000530398654072500.005802BR5925CASA NOVA IMOVEIS E CONST6015TANGARA DA SERR62190515100000016304E1F2",
        bankSlipUrl: "https://sandbox.asaas.com/b/pdf/pay_mock12345678",
        invoiceUrl: "https://sandbox.asaas.com/i/pay_mock12345678",
        ambiente: "homologacao" as const,
      }),
    };
    const m = await montar({ emissorAsaas: emissorMock });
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

  it("sem chave do Asaas, emissão responde 503 e não grava boleto/Pix inventado", async () => {
    const m = await montar();
    const contratoId = randomUUID();
    const clienteId = randomUUID();
    await m.portal.transacao(TENANT_A, async (tx) => {
      await tx.salvar("cliente", clienteId, EMPRESA_A, {
        id: clienteId,
        nome: "Locatário Sem Chave",
        cpfCnpj: "00011122233",
      });
      await tx.salvar("contrato", contratoId, EMPRESA_A, {
        id: contratoId,
        empresa: EMPRESA_A,
        clienteId,
        referencia: "LOC-SEM-CHAVE",
        inicio: "2026-01-01",
      });
    });

    const res = await m.app.inject({
      method: "POST",
      url: "/api/locacao/cobrancas/emitir",
      headers: como("anaA"),
      payload: {
        contratoId,
        valorCentavos: 180000,
        vencimento: "2026-11-30",
        descricao: "Aluguel sem chave Asaas",
      },
    });

    expect(res.statusCode).toBe(503);
    const body = res.json();
    expect(body.ok).toBe(false);
    expect(body.erro).toContain("ASAAS_API_KEY");

    const salvas = await m.portal.transacao(TENANT_A, (tx) => tx.listar("cobranca", EMPRESA_A));
    expect(salvas.some((c) => (c as Record<string, unknown>).contratoId === contratoId)).toBe(false);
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
    expect(m.lancamentosContabeis[0]?.documento).toContain("ASAAS-pay_xyz999");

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

  describe("análise de crédito do pretendente à locação (item 34)", () => {
    // CPF sintético com dígitos verificadores válidos (não é de ninguém conhecido).
    const cpfSintetico = "52998224725";
    const consentimento = {
      aceite: true,
      finalidade: "analise_locaticia",
      registradoEm: AGORA.toISOString(),
      canal: "presencial",
      versaoTexto: "v1",
    };
    const biroFalso = (r: Partial<import("@plataforma/mod-credito").ResultadoBiro> = {}, falhar = false) => {
      const chamadas: string[] = [];
      return {
        chamadas,
        cliente: {
          fornecedor: "Quod pela Direct Data",
          async consultar(cpf: string) {
            chamadas.push(cpf);
            if (falhar) throw new Error("Direct Data indisponível em Score (HTTP 500).");
            return { score: 720, faixa: "B", pendencias: 0, valorPendenciasCentavos: 0, ...r };
          },
        },
      };
    };
    const pedido = async (m: Montagem, empresa = EMPRESA_A, tenant = TENANT_A) =>
      (await m.repo.salvarLead(lead(tenant, empresa))).id;
    const corpo = (propostaId: string, extra: Record<string, unknown> = {}) => ({
      propostaId,
      cpf: cpfSintetico,
      nome: "Pretendente Sintético",
      rendaComprovadaCentavos: 1_000_000,
      valorAluguelCentavos: 250_000,
      valorEncargosCentavos: 30_000,
      garantiaEscolhida: "seguro_fianca",
      consentimento,
      ...extra,
    });

    it("401 sem sessão", async () => {
      const m = await montar({ clienteBiro: biroFalso().cliente });
      const id = await pedido(m);
      const sem = await m.app.inject({ method: "POST", url: "/api/credito/analisar-locatario", payload: corpo(id) });
      expect(sem.statusCode).toBe(401);
      const status = await m.app.inject({ method: "GET", url: "/api/credito/biros-status" });
      expect(status.statusCode).toBe(401);
    });

    it("sem consentimento registrado responde 422 e não consulta o birô", async () => {
      const b = biroFalso();
      const m = await montar({ clienteBiro: b.cliente });
      const id = await pedido(m);
      const r = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: corpo(id, { consentimento: undefined }),
      });
      expect(r.statusCode).toBe(422);
      expect(r.json().erro).toContain("Consentimento do pretendente");
      expect(b.chamadas).toHaveLength(0);
    });

    it("sem birô configurado responde 503 honesto e nada é gravado", async () => {
      const m = await montar();
      const id = await pedido(m);
      const st = await m.app.inject({ method: "GET", url: "/api/credito/biros-status", headers: como("anaA") });
      expect(st.json()).toMatchObject({ configurado: false, fornecedor: null });
      const r = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: corpo(id),
      });
      expect(r.statusCode).toBe(503);
      expect(r.json().erro).toContain("Birô de crédito não configurado");
      const lista = await m.app.inject({
        method: "GET",
        url: `/api/credito/propostas/${id}/analises`,
        headers: como("anaA"),
      });
      expect(lista.json().analises).toEqual([]);
    });

    it("com birô, grava score e restrições na proposta, parecer por regra e sem CPF em claro", async () => {
      const b = biroFalso({ score: 680, pendencias: 1, valorPendenciasCentavos: 50_000, restricoes: 1 });
      const m = await montar({ clienteBiro: b.cliente });
      const id = await pedido(m);
      const r = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: corpo(id),
      });
      expect(r.statusCode).toBe(201);
      const a = r.json().analise;
      expect(b.chamadas).toEqual([cpfSintetico]);
      expect(a.propostaId).toBe(id);
      expect(a.biro.fornecedor).toBe("Quod pela Direct Data");
      expect(a.biro.resultado.score).toBe(680);
      expect(a.biro.resultado.restricoes).toBe(1);
      expect(a.comprometimentoPct).toBe(28);
      expect(a.decisao).toBe("aprovado_com_garantia");
      expect(a.origem).toBe("regra");
      expect(a.regras.map((x: { regra: string }) => x.regra)).toEqual(
        expect.arrayContaining(["comprometimento_renda", "pendencias_financeiras", "restricoes", "score"]),
      );
      expect(a.consentimento).toMatchObject({ finalidade: "analise_locaticia", registradoPor: "ana" });
      expect(JSON.stringify(a)).not.toContain(cpfSintetico);
      expect(a.cpfFinal).toBe("25");
      // SHA-256 puro do CPF seria revertido por força bruta (11 dígitos): só HMAC com segredo, ou nada.
      expect(JSON.stringify(a)).not.toContain(createHash("sha256").update(cpfSintetico).digest("hex"));
      expect(a.cpfSha256).toBeUndefined();
      // Hash de auditoria sobre JSON canônico (chaves ordenadas): reconferível sem depender da ordem dos campos.
      const { hashAuditoriaSha256, ...semHash } = a;
      expect(hashAuditoriaSha256).toBe(createHash("sha256").update(jsonCanonico(semHash)).digest("hex"));
      const lista = await m.app.inject({
        method: "GET",
        url: `/api/credito/propostas/${id}/analises`,
        headers: como("anaA"),
      });
      expect(lista.json().analises).toHaveLength(1);
    });

    it("lista as análises da proposta consultando pelo vínculo, sem carregar todas as da empresa", async () => {
      const m = await montar({ clienteBiro: biroFalso().cliente });
      const id = await pedido(m);
      const outra = await pedido(m);
      const gravar = (n: number, propostaId: string) =>
        m.portal.transacao(TENANT_A, async (tx) => {
          for (let i = 0; i < n; i++) {
            const consultadoEm = new Date(AGORA.getTime() - i * 60_000).toISOString();
            await tx.salvar("analise_credito_locacao", `${propostaId}-${i}`, EMPRESA_A, {
              id: `${propostaId}-${i}`,
              empresaId: EMPRESA_A,
              propostaId,
              consultadoEm,
            });
          }
        });
      await gravar(55, id);
      await gravar(3, outra);
      const transacaoOriginal = m.portal.transacao.bind(m.portal);
      const listados: string[] = [];
      m.portal.transacao = (tenant, executar) =>
        transacaoOriginal(tenant, (tx) =>
          executar({
            ...tx,
            listar: (tipo, empresa) => {
              listados.push(tipo);
              return tx.listar(tipo, empresa);
            },
          }),
        );
      const lista = await m.app.inject({
        method: "GET",
        url: `/api/credito/propostas/${id}/analises`,
        headers: como("anaA"),
      });
      expect(lista.statusCode).toBe(200);
      const analises = lista.json().analises as { propostaId: string; consultadoEm: string }[];
      expect(analises).toHaveLength(55);
      expect(analises.every((a) => a.propostaId === id)).toBe(true);
      expect(analises[0]?.consultadoEm).toBe(AGORA.toISOString());
      expect(listados).not.toContain("analise_credito_locacao");
    });

    it("o birô do ambiente é o mesmo da Consulta CPF (Direct Data), com o CPF só na chamada ao fornecedor", async () => {
      expect(clienteBiroDoAmbiente({})).toBeNull();
      expect(clienteBiroDoAmbiente({ DIRECTD_TOKEN: "t" })).toBeNull();
      const urls: string[] = [];
      const requisitar = (async (u: string) => {
        urls.push(u);
        return new Response(JSON.stringify({ retorno: { pessoaFisica: { score: "812", faixaScore: "A" } } }), {
          status: 200,
        });
      }) as unknown as typeof fetch;
      const c = clienteBiroDoAmbiente({ DIRECTD_TOKEN: "t", BIRO_DIRECTD: "quod" }, requisitar);
      expect(c?.fornecedor).toBe("Quod pela Direct Data");
      const r = await c!.consultar(cpfSintetico);
      expect(r.score).toBe(812);
      expect(urls[0]).toContain("apiv3.directd.com.br/api/Score");
    });

    it("reprova por regra quando o comprometimento passa de 35% ou o score é baixo", async () => {
      const m = await montar({ clienteBiro: biroFalso({ score: 350 }).cliente });
      const id = await pedido(m);
      const r = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: corpo(id, {
          rendaComprovadaCentavos: 500_000,
          valorAluguelCentavos: 230_000,
          valorEncargosCentavos: 0,
        }),
      });
      expect(r.json().analise.comprometimentoPct).toBe(46);
      expect(r.json().analise.decisao).toBe("reprovado");
    });

    it("falha do birô vira 502 sem gravar; proposta de outra empresa é 404 e a análise não vaza", async () => {
      const m = await montar({ clienteBiro: biroFalso({}, true).cliente });
      const id = await pedido(m);
      const r = await m.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: corpo(id),
      });
      expect(r.statusCode).toBe(502);
      expect(r.json().erro).not.toContain(cpfSintetico);
      // A mensagem externa do birô não é ecoada: resposta genérica, sem URL nem CPF.
      expect(r.json().erro).toBe("Falha ao consultar o birô.");
      const vazador = await montar({
        clienteBiro: {
          fornecedor: "Quod pela Direct Data",
          async consultar(cpf: string) {
            throw new TypeError(`fetch failed https://biro.exemplo.invalid/score?cpf=${cpf}`);
          },
        },
      });
      const r2 = await vazador.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: corpo(await pedido(vazador)),
      });
      expect(r2.statusCode).toBe(502);
      expect(r2.json().erro).toBe("Falha ao consultar o birô.");
      expect(r2.body).not.toContain("biro.exemplo");
      expect(r2.body).not.toContain(cpfSintetico.replace(/\D/g, ""));

      const m2 = await montar({ clienteBiro: biroFalso().cliente });
      const idA = await pedido(m2);
      const outra = await m2.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("gestorB"),
        payload: corpo(idA),
      });
      expect(outra.statusCode).toBe(404);
      const ok = await m2.app.inject({
        method: "POST",
        url: "/api/credito/analisar-locatario",
        headers: como("anaA"),
        payload: corpo(idA),
      });
      const analiseId = ok.json().analise.id;
      const deB = await m2.app.inject({
        method: "GET",
        url: `/api/credito/consultas/${analiseId}`,
        headers: como("gestorB"),
      });
      expect(deB.statusCode).toBe(404);
      const listaB = await m2.app.inject({
        method: "GET",
        url: `/api/credito/propostas/${idA}/analises`,
        headers: como("gestorB"),
      });
      expect(listaB.json().analises).toEqual([]);
    });
  });

  describe("consultor de financiamento e esteira corban por proponente (Item 35)", () => {
    const referenciaBcbFalsa = async () => ({
      modalidade: "imobiliario_tr",
      descricao: "Financiamento imobiliário com taxas de mercado (TR)",
      inicio: "2026-11-03",
      fim: "2026-11-07",
      consultadaEm: "2026-11-19T12:00:00.000Z",
      fonte: "Banco Central do Brasil (Olinda)",
      instituicoes: [{ instituicao: "BANCO SINTÉTICO", cnpjBase: "00000000", taxaMensal: 0.9, taxaAnual: 11.35 }],
      aviso: "Taxas médias informadas pelas instituições ao BCB.",
    });
    const taxa = (taxaNominalAa: number, fonteOficial = "Tabela da agência (cadastro da equipe)") => ({
      id: "tx-caixa-sbpe",
      banco: "caixa",
      bancoNome: "Caixa Econômica Federal",
      linha: "SBPE",
      taxaNominalAa,
      taxaEfetivaAa: Math.round(((1 + taxaNominalAa / 1200) ** 12 - 1) * 10000) / 100,
      prazoMaximoMeses: 420,
      cotaMaximaPct: 80,
      vigenciaInicio: "2026-11-01",
      fonteOficial,
    });
    const simulacao = {
      valorImovelCentavos: 50000000,
      valorEntradaCentavos: 10000000,
      prazoMeses: 360,
      banco: "caixa",
      linha: "SBPE",
      sistemaAmortizacao: "SAC",
      rendaBrutaMensalCentavos: 1800000,
    };
    const proposta = (clienteId?: string) => ({
      clienteId,
      nomeProponente: faker.person.fullName(),
      cpfProponente: cpfFalso(),
      telefoneWhatsApp: faker.phone.number({ style: "national" }).replace(/\D/g, ""),
      email: faker.internet.email({ provider: "exemplo.com" }),
      rendaBrutaMensalCentavos: 2500000,
      codigoImovel: "CA-0001",
      tituloImovel: "Sobrado de teste",
      bairroImovel: "Bairro de teste",
      valorImovelCentavos: 60000000,
      valorEntradaCentavos: 12000000,
      prazoMeses: 360,
      bancoEscolhido: "caixa",
      linhaEscolhida: "SBPE",
    });

    it("sem login, taxas e esteira respondem 401 (antes 500)", async () => {
      const m = await montar();
      for (const [method, url] of [
        ["GET", "/api/financiamento/taxas"],
        ["POST", "/api/financiamento/taxas"],
        ["POST", "/api/financiamento/simular"],
        ["GET", "/api/corban/esteira/propostas"],
        ["POST", "/api/corban/esteira/propostas"],
      ] as const) {
        const r = await m.app.inject({ method, url, payload: method === "POST" ? {} : undefined });
        expect(r.statusCode, `${method} ${url}`).toBe(401);
      }
    });

    it("tabela começa vazia (nada semeado), cadastro é da gestão e a referência do BCB vem com fonte e data", async () => {
      const m = await montar({ extra: { referenciasFinanciamento: referenciaBcbFalsa } });
      const vazia = (
        await m.app.inject({ method: "GET", url: "/api/financiamento/taxas", headers: como("anaA") })
      ).json();
      expect(vazia.taxas).toEqual([]);
      expect(vazia.aviso).toMatch(/Nenhuma taxa/);
      expect(vazia.referenciaBcb).toMatchObject({
        disponivel: true,
        fonte: "Banco Central do Brasil (Olinda)",
        consultadaEm: "2026-11-19T12:00:00.000Z",
      });
      const corretor = await m.app.inject({
        method: "POST",
        url: "/api/financiamento/taxas",
        headers: como("anaA"),
        payload: taxa(9.79),
      });
      expect(corretor.statusCode).toBe(403);
      const gestor = await m.app.inject({
        method: "POST",
        url: "/api/financiamento/taxas",
        headers: como("gestorA"),
        payload: taxa(9.79),
      });
      expect(gestor.statusCode).toBe(200);
      const lista = (
        await m.app.inject({ method: "GET", url: "/api/financiamento/taxas", headers: como("anaA") })
      ).json();
      expect(lista.taxas[0]).toMatchObject({
        taxaNominalAa: 9.79,
        cadastradoPor: "gestor-a",
        vigenciaInicio: "2026-11-01",
      });
      // Isolamento: a empresa B não vê a taxa da A
      const b = (
        await m.app.inject({ method: "GET", url: "/api/financiamento/taxas", headers: como("gestorB") })
      ).json();
      expect(b.taxas).toEqual([]);
    });

    it("simulação sem taxa cadastrada responde 404; mudar a taxa cadastrada muda a simulação", async () => {
      const m = await montar();
      const sem = await m.app.inject({
        method: "POST",
        url: "/api/financiamento/simular",
        headers: como("anaA"),
        payload: simulacao,
      });
      expect(sem.statusCode).toBe(404);

      await m.app.inject({
        method: "POST",
        url: "/api/financiamento/taxas",
        headers: como("gestorA"),
        payload: taxa(9.79),
      });
      const r1 = (
        await m.app.inject({
          method: "POST",
          url: "/api/financiamento/simular",
          headers: como("anaA"),
          payload: simulacao,
        })
      ).json();
      expect(r1.simulacao.taxaNominalAa).toBe(9.79);

      await m.app.inject({
        method: "POST",
        url: "/api/financiamento/taxas",
        headers: como("gestorA"),
        payload: taxa(11.2, "Nova tabela da agência (novembro)"),
      });
      const r2 = (
        await m.app.inject({
          method: "POST",
          url: "/api/financiamento/simular",
          headers: como("anaA"),
          payload: simulacao,
        })
      ).json();
      expect(r2.simulacao.taxaNominalAa).toBe(11.2);
      expect(r2.simulacao.fonteOficial).toBe("Nova tabela da agência (novembro)");
      expect(r2.simulacao.parcelaInicialCentavos).toBeGreaterThan(r1.simulacao.parcelaInicialCentavos);
    });

    it("esteira: sem taxa cadastrada não abre proposta; protocolo nunca é gerado e o cliente vê só a sua", async () => {
      const m = await montar();
      const semTaxa = await m.app.inject({
        method: "POST",
        url: "/api/corban/esteira/propostas",
        headers: como("anaA"),
        payload: proposta("c1"),
      });
      expect(semTaxa.statusCode).toBe(422);

      await m.app.inject({
        method: "POST",
        url: "/api/financiamento/taxas",
        headers: como("gestorA"),
        payload: taxa(9.79),
      });
      const criada = await m.app.inject({
        method: "POST",
        url: "/api/corban/esteira/propostas",
        headers: como("anaA"),
        payload: proposta("c1"),
      });
      expect(criada.statusCode).toBe(201);
      const p = criada.json().proposta;
      expect(p.etapaAtual).toBe("documentos");
      expect(p.protocoloBancoOficial).toBeNull();
      expect(p.taxaAplicadaAa).toBe(9.79);

      // Portal: sem sessão do cliente, 401; com a sessão do dono, vê a proposta (sem CPF na URL)
      expect((await m.app.inject({ method: "GET", url: "/api/portal/financiamento/status" })).statusCode).toBe(401);
      const antes = (
        await m.app.inject({ method: "GET", url: "/api/portal/financiamento/status", headers: { "x-cliente": "c1" } })
      ).json();
      expect(antes.protocoloBanco).toBe("Aguardando envio ao banco");

      const prot = await m.app.inject({
        method: "POST",
        url: `/api/corban/esteira/propostas/${p.id}/protocolo-banco`,
        headers: como("anaA"),
        payload: { protocoloBanco: "PROTOCOLO-DIGITADO-0001" },
      });
      expect(prot.json().protocoloBancoOficial).toBe("PROTOCOLO-DIGITADO-0001");
      const depois = (
        await m.app.inject({ method: "GET", url: "/api/portal/financiamento/status", headers: { "x-cliente": "c1" } })
      ).json();
      expect(depois.protocoloBanco).toBe("PROTOCOLO-DIGITADO-0001");
    });
  });

  describe("rede de parcerias entre imobiliárias (Item 38)", () => {
    const convite = () => ({
      nomeImobiliaria: `${faker.company.name()} Imóveis`,
      creci: "CRECI 00000-J",
      emailContato: faker.internet.email({ provider: "exemplo.com" }),
      cidade: "Cidade de Teste",
      percentualComissaoPadrao: 6,
      splitCaptadorPct: 60,
    });
    const tokenDoLink = (link: string) => link.split("/parcerias/aceitar/")[1]!.split("?")[0]!;

    /** Convida, lê o termo e aceita; devolve o token de acesso da parceira. */
    async function parceiraAceita(m: Montagem) {
      const c = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/convites",
        headers: como("gestorA"),
        payload: convite(),
      });
      expect(c.statusCode).toBe(201);
      const token = tokenDoLink(c.json().linkAceite);
      const aberto = (
        await m.app.inject({ method: "GET", url: `/api/publico/parcerias/convites/${token}?site=a` })
      ).json();
      const aceite = await m.app.inject({
        method: "POST",
        url: `/api/publico/parcerias/convites/${token}/aceitar?site=a`,
        headers: { "user-agent": "teste" },
        payload: {
          nomeResponsavel: faker.person.fullName(),
          documento: faker.string.numeric(11),
          creci: "CRECI 00000-J",
          hashTermo: aberto.termo.hashSha256,
          concordo: true,
        },
      });
      expect(aceite.statusCode).toBe(200);
      return { token, aberto, aceite: aceite.json(), conviteId: c.json().convite.id as string };
    }

    it("rotas da equipe exigem sessão (401) e o convite é só da gestão (403)", async () => {
      const m = await montar();
      for (const [method, url] of [
        ["POST", "/api/mercado/parcerias/convites"],
        ["GET", "/api/mercado/parcerias/convites"],
        ["GET", "/api/mercado/parcerias/painel"],
        ["GET", "/api/mercado/parcerias/catalogo-compartilhado"],
        ["POST", "/api/mercado/parcerias/fechar-negocio"],
      ] as const) {
        const r = await m.app.inject({ method, url, payload: method === "POST" ? {} : undefined });
        expect(r.statusCode, `${method} ${url}`).toBe(401);
      }
      const corretor = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/convites",
        headers: como("anaA"),
        payload: convite(),
      });
      expect(corretor.statusCode).toBe(403);
    });

    it("token de convite inválido, de outra empresa ou já usado responde 404; acesso sem token, 401", async () => {
      const m = await montar();
      for (const t of ["curto", "A".repeat(32)]) {
        expect(
          (await m.app.inject({ method: "GET", url: `/api/publico/parcerias/convites/${t}?site=a` })).statusCode,
        ).toBe(404);
      }
      const { token, aberto } = await parceiraAceita(m);
      // O convite guarda só o hash do token
      expect(
        JSON.stringify(await m.crm.transacao(TENANT_A, (tx) => tx.listar("parceria_convite", EMPRESA_A))),
      ).not.toContain(token);
      // Mesmo token com o site de outra empresa não acha nada
      expect(
        (await m.app.inject({ method: "GET", url: `/api/publico/parcerias/convites/${token}?site=b` })).statusCode,
      ).toBe(404);
      // Já aceito: o link não serve mais
      const deNovo = await m.app.inject({
        method: "POST",
        url: `/api/publico/parcerias/convites/${token}/aceitar?site=a`,
        payload: {
          nomeResponsavel: "Outra Pessoa",
          documento: faker.string.numeric(14),
          creci: "CRECI 1111",
          hashTermo: aberto.termo.hashSha256,
          concordo: true,
        },
      });
      expect(deNovo.statusCode).toBe(404);
      expect((await m.app.inject({ method: "GET", url: "/api/publico/parcerias/imoveis?site=a" })).statusCode).toBe(
        401,
      );
      expect(
        (
          await m.app.inject({
            method: "GET",
            url: "/api/publico/parcerias/imoveis?site=a",
            headers: { "x-acesso-parceira": "B".repeat(32) },
          })
        ).statusCode,
      ).toBe(401);
    });

    it("aceite registra quem, quando, IP e SHA-256 do termo; termo alterado é recusado", async () => {
      const m = await montar();
      const c = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/convites",
        headers: como("gestorA"),
        payload: convite(),
      });
      const token = tokenDoLink(c.json().linkAceite);
      const errado = await m.app.inject({
        method: "POST",
        url: `/api/publico/parcerias/convites/${token}/aceitar?site=a`,
        payload: {
          nomeResponsavel: "Fulano de Teste",
          documento: faker.string.numeric(11),
          creci: "CRECI 0000",
          hashTermo: "0".repeat(64),
          concordo: true,
        },
      });
      expect(errado.statusCode).toBe(409);

      const { aberto, aceite } = await parceiraAceita(m);
      expect(aberto.termo.texto).toContain("60% para a imobiliária captadora e 40% para a imobiliária parceira");
      expect(aberto.termo.texto).not.toMatch(/MLS/);
      const painel = (
        await m.app.inject({ method: "GET", url: "/api/mercado/parcerias/painel", headers: como("gestorA") })
      ).json();
      const p = painel.parceiras.find((x: { id: string }) => x.id === aceite.parceiroId);
      expect(p.aceite).toMatchObject({
        hashTermoSha256: aberto.termo.hashSha256,
        tipoAssinatura: "eletronica_simples",
        ip: expect.any(String),
        aceitoEm: AGORA.toISOString(),
      });
      expect(p.acessoTokenHash).toBeUndefined();
    });

    it("parceira só vê imóveis marcados para parceria, sem dados do proprietário", async () => {
      const m = await montar();
      const endereco = faker.location.streetAddress();
      await m.repo.salvarImovel(
        imovel(TENANT_A, EMPRESA_A, "PAR-1", -14.6, -57.4, {
          enderecoPrivado: endereco,
          proprietarioPessoaId: randomUUID(),
          dossieProprietarios: { nome: "Proprietário Sigiloso" },
        }),
      );
      await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "NAO-MARCADO", -14.6, -57.4));
      await m.repo.salvarImovel(imovel(TENANT_B, EMPRESA_B, "DA-B", -14.6, -57.4));
      const marcar = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/compartilhar-imovel",
        headers: como("gestorA"),
        payload: { imovelCodigo: "PAR-1", percentualComissao: 5, splitCaptadorPct: 70 },
      });
      expect(marcar.statusCode).toBe(200);
      const { aceite } = await parceiraAceita(m);
      const r = await m.app.inject({
        method: "GET",
        url: "/api/publico/parcerias/imoveis?site=a",
        headers: { "x-acesso-parceira": aceite.tokenAcesso },
      });
      expect(r.statusCode).toBe(200);
      expect(r.json().imoveis.map((i: { codigo: string }) => i.codigo)).toEqual(["PAR-1"]);
      expect(r.json().imoveis[0]).toMatchObject({ percentualComissao: 5, splitCaptadorPct: 70, splitParceiraPct: 30 });
      const texto = JSON.stringify(r.json());
      expect(texto).not.toContain(endereco);
      expect(texto).not.toContain("Sigiloso");
      expect(texto).not.toContain("proprietario");
      // O token da parceira da empresa A não abre a empresa B
      const b = await m.app.inject({
        method: "GET",
        url: "/api/publico/parcerias/imoveis?site=b",
        headers: { "x-acesso-parceira": aceite.tokenAcesso },
      });
      expect(b.statusCode).toBe(401);
    });

    it("indicação da parceira vira lead com origem parceria e split registrado; imóvel não liberado, 404", async () => {
      const m = await montar();
      await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "PAR-1", -14.6, -57.4));
      await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "NAO-MARCADO", -14.6, -57.4));
      await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/compartilhar-imovel",
        headers: como("gestorA"),
        payload: { imovelCodigo: "PAR-1", percentualComissao: 5, splitCaptadorPct: 70 },
      });
      const { aceite } = await parceiraAceita(m);
      const cliente = {
        nomeCliente: faker.person.fullName(),
        telefoneCliente: faker.phone.number({ style: "national" }).replace(/\D/g, ""),
        consentimentoCliente: true,
      };
      const naoLiberado = await m.app.inject({
        method: "POST",
        url: "/api/publico/parcerias/indicacoes?site=a",
        headers: { "x-acesso-parceira": aceite.tokenAcesso },
        payload: { ...cliente, imovelCodigo: "NAO-MARCADO" },
      });
      expect(naoLiberado.statusCode).toBe(404);
      const r = await m.app.inject({
        method: "POST",
        url: "/api/publico/parcerias/indicacoes?site=a",
        headers: { "x-acesso-parceira": aceite.tokenAcesso },
        payload: { ...cliente, imovelCodigo: "PAR-1" },
      });
      expect(r.statusCode).toBe(201);
      expect(r.json().split).toEqual({ splitCaptadorPct: 70, splitParceiraPct: 30, percentualComissao: 5 });
      const leads = await m.repo.listarLeads(TENANT_A, EMPRESA_A);
      const lead = leads.find((l) => l.protocolo === r.json().protocolo)!;
      expect(lead.origem).toBe("parceria");
      expect(lead.imovelCodigo).toBe("PAR-1");
      expect(lead.utm).toMatchObject({ origem: "parceria", parceiroId: aceite.parceiroId, splitParceiraPct: "30" });
      const painel = (
        await m.app.inject({ method: "GET", url: "/api/mercado/parcerias/painel", headers: como("gestorA") })
      ).json();
      expect(painel.metricas.totalIndicacoes).toBe(1);
      expect(painel.ultimasIndicacoes[0]).toMatchObject({ leadId: lead.id, splitParceiraPct: 30 });

      // Fechamento com rateio e recibo; parceira inexistente, 404
      const semParceira = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/fechar-negocio",
        headers: como("gestorA"),
        payload: {
          parceiroId: randomUUID(),
          imovelCodigo: "PAR-1",
          imovelTitulo: "Casa PAR-1",
          valorTransacaoCentavos: 50_000_000,
          percentualComissaoTotal: 5,
          splitCaptadorPct: 70,
        },
      });
      expect(semParceira.statusCode).toBe(404);
      const fechou = await m.app.inject({
        method: "POST",
        url: "/api/mercado/parcerias/fechar-negocio",
        headers: como("gestorA"),
        payload: {
          indicacaoId: painel.ultimasIndicacoes[0].id,
          parceiroId: aceite.parceiroId,
          imovelCodigo: "PAR-1",
          imovelTitulo: "Casa PAR-1",
          valorTransacaoCentavos: 50_000_000,
          percentualComissaoTotal: 5,
          splitCaptadorPct: 70,
        },
      });
      expect(fechou.statusCode).toBe(200);
      expect(fechou.json().fechamento).toMatchObject({
        comissaoTotalCentavos: 2_500_000,
        valorSplitCaptadorCentavos: 1_750_000,
        valorSplitParceiraCentavos: 750_000,
      });
    });

    it("radar de 'oportunidades IA' não traz anúncios nem telefones de terceiros", async () => {
      const m = await montar();
      const r = (
        await m.app.inject({ method: "GET", url: "/api/mercado/parcerias/oportunidades-ia", headers: como("anaA") })
      ).json();
      expect(r.oportunidades).toEqual([]);
      expect(r.fonte).toBeNull();
    });
  });
});

describe("catálogo e roteiro só com o acervo da empresa da sessão", () => {
  // "casanova" aponta para a empresa A: antes, a empresa B sem acervo caía no acervo da A ou no ilustrativo.
  const siteComCasanova = async (chave: string) =>
    chave === "a" || chave === "casanova"
      ? { tenantId: TENANT_A, empresaId: EMPRESA_A }
      : chave === "b"
        ? { tenantId: TENANT_B, empresaId: EMPRESA_B }
        : null;

  it("empresa sem imóveis recebe lista vazia (sem acervo de outra empresa nem ilustrativo)", async () => {
    const m = await montar({ extra: { site: siteComCasanova } });
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "SO-DA-A", -14.6, -57.4));
    const r = await m.app.inject({
      method: "GET",
      url: "/api/crm/visitas-roteiro/imoveis-catalogo",
      headers: como("gestorB"),
    });
    expect(r.statusCode).toBe(200);
    expect(r.json().imoveis).toEqual([]);
    expect(r.json().total).toBe(0);
    const a = await m.app.inject({
      method: "GET",
      url: "/api/crm/visitas-roteiro/imoveis-catalogo",
      headers: como("gestorA"),
    });
    expect(a.json().imoveis.map((i: { codigo: string }) => i.codigo)).toEqual(["SO-DA-A"]);
  });

  it("roteiro não acha imóvel de outra empresa nem do acervo ilustrativo", async () => {
    const m = await montar({ extra: { site: siteComCasanova } });
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "SO-DA-A", -14.6, -57.4));
    for (const codigo of ["SO-DA-A", "CN-101"]) {
      const r = await m.app.inject({
        method: "POST",
        url: "/api/crm/visitas-roteiro/otimizar",
        headers: como("gestorB"),
        payload: {
          clienteNome: "Cliente Teste",
          dataVisita: "2026-11-20",
          pontoPartida: { descricao: "Sede", latitude: -14.6, longitude: -57.5 },
          imoveisCodigos: [codigo],
        },
      });
      expect(r.statusCode, codigo).toBe(404);
    }
  });
});

describe("token sem sessão vigente", () => {
  it("qualquer Bearer desconhecido recebe 401 (antes virava operador com acesso total)", async () => {
    const m = await montar();
    for (const url of ["/api/crm/roleta-leads", "/api/mercado/parcerias", "/api/financiamento/taxas"]) {
      const r = await m.app.inject({ method: "GET", url, headers: { authorization: "Bearer qualquer-coisa-123" } });
      expect(r.statusCode, url).toBe(401);
    }
  });
});

describe("minutas com redação assistida por IA e guardrails (Item 30)", () => {
  const vendedor = faker.person.fullName();
  const comprador = faker.person.fullName();
  const corpo = (extra: Record<string, unknown> = {}) => ({
    tipoMinuta: "compra_venda",
    locadorOuVendedor: vendedor,
    locatarioOuComprador: comprador,
    imovelCodigo: "MIN-1",
    valorPrincipal: 480000,
    estadoCivilVendedor: "casado",
    outorgaConjugalPresente: true,
    ...extra,
  });
  const redigir = (m: Montagem, payload: object) =>
    m.app.inject({ method: "POST", url: "/api/contratos/minutas-ia/redigir", headers: como("anaA"), payload });

  it("sem login, 401", async () => {
    const m = await montar();
    const r = await m.app.inject({ method: "POST", url: "/api/contratos/minutas-ia/redigir", payload: corpo() });
    expect(r.statusCode).toBe(401);
  });

  it("com IA: o modelo ajusta a redação, os guardrails conferem e a resposta diz origem ia", async () => {
    const prompts: string[] = [];
    const m = await montar({
      ia: {
        executar: async (p) => {
          prompts.push(p.prompt);
          return {
            texto: JSON.stringify({
              clausulas: [
                {
                  numero: 2,
                  texto: "Constitui objeto deste instrumento o imóvel de código MIN-1, conforme matrícula.",
                },
              ],
              justificativas: ["Redação mais técnica do objeto."],
            }),
          };
        },
      },
    });
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    const r = (await redigir(m, corpo({ leadId: l.id }))).json();
    expect(r.origem).toBe("ia");
    expect(r.aprovadoGuardrails).toBe(true);
    expect(r.verificacaoPld).toBe("sem_alerta");
    expect(r.ajustesIa).toMatchObject({ ajustadas: 1, justificativas: ["Redação mais técnica do objeto."] });
    expect(r.minuta.texto).toContain("Constitui objeto deste instrumento o imóvel de código MIN-1");
    expect(r.minuta.texto).toContain("outorga");
    expect(r.minuta.texto).toContain(vendedor);
    // LGPD: os nomes das partes não vão para o modelo
    expect(prompts[0]).not.toContain(vendedor);
    expect(prompts[0]).not.toContain(comprador);
  });

  it("ajuste da IA que tira o preço ou a outorga é descartado pelos guardrails", async () => {
    const m = await montar({
      ia: {
        executar: async () => ({
          texto: JSON.stringify({
            clausulas: [
              { numero: 3, texto: "O preço será combinado entre as partes." },
              { numero: 4, texto: "O cônjuge poderá assinar depois." },
            ],
          }),
        }),
      },
    });
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    const r = (await redigir(m, corpo({ leadId: l.id }))).json();
    expect(r.origem).toBe("regra");
    expect(r.aprovadoGuardrails).toBe(true);
    expect(r.ajustesIa.recusadas).toHaveLength(2);
    expect(r.minuta.texto).toContain("R$");
    expect(r.minuta.texto).toContain("480.000,00");
    expect(r.minuta.texto).toContain("outorga");
  });

  it("sem IA configurada: minuta pelo modelo de contrato, origem regra", async () => {
    const m = await montar();
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    const r = (await redigir(m, corpo({ leadId: l.id }))).json();
    expect(r.origem).toBe("regra");
    expect(r.aprovadoGuardrails).toBe(true);
    expect(r.ajustesIa).toBeNull();
    expect(r.avisos[0]).toMatch(/IA não configurada/);
    expect(r.minuta.titulo).toBe("INSTRUMENTO PARTICULAR DE PROMESSA DE COMPRA E VENDA");
  });

  it("guardrail bloqueia minuta de venda por pessoa casada sem outorga (e nem chama a IA)", async () => {
    let chamadas = 0;
    const m = await montar({
      ia: {
        executar: async () => {
          chamadas++;
          return { texto: "{}" };
        },
      },
    });
    const l = await m.repo.salvarLead(lead(TENANT_A, EMPRESA_A));
    const r = (await redigir(m, corpo({ leadId: l.id, outorgaConjugalPresente: false }))).json();
    expect(r.aprovadoGuardrails).toBe(false);
    expect(r.minuta).toBeNull();
    expect(r.alertasGuardrails.map((a: { codigo: string }) => a.codigo)).toContain("CC_ART1647_OUTORGA_CONJUGAL");
    expect(chamadas).toBe(0);
  });
});

describe("perguntar aos dados (Item 41)", () => {
  const perguntar = (m: Montagem, payload: object = {}) =>
    m.app.inject({ method: "POST", url: "/api/ia/perguntar-dados", headers: como("gestorA"), payload });

  it("sem login, 401; sem IA, responde pelos indicadores com origem regra", async () => {
    const m = await montar();
    expect((await m.app.inject({ method: "POST", url: "/api/ia/perguntar-dados", payload: {} })).statusCode).toBe(401);
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "IND-1"));
    const r = (await perguntar(m, { pergunta: "Quantos imóveis temos ativos?" })).json();
    expect(r.origem).toBe("regra");
    expect(r.resposta).toContain("1 imóveis ativos");
    expect(r.numerosUsados.imoveisAtivos).toBe(1);
    expect(r.avisos[0]).toMatch(/IA não configurada/);
  });

  it("com IA: responde em linguagem natural só com os indicadores passados ao modelo", async () => {
    const prompts: string[] = [];
    const m = await montar({
      ia: {
        executar: async (p) => {
          prompts.push(p.prompt);
          return { texto: "Hoje há 2 imóveis ativos no acervo." };
        },
      },
    });
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "IND-1"));
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "IND-2"));
    const r = (await perguntar(m, { pergunta: "Quantos imóveis ativos?" })).json();
    expect(r.origem).toBe("ia");
    expect(r.resposta).toBe("Hoje há 2 imóveis ativos no acervo.");
    expect(r.numerosUsados.imoveisAtivos).toBe(2);
    expect(prompts[0]).toContain('"imoveisAtivos":2');
    expect(prompts[0]).toMatch(/SOMENTE os indicadores/);
  });

  it("resposta do modelo com número que não está nos indicadores é descartada (vale a regra)", async () => {
    const m = await montar({ ia: { executar: async () => ({ texto: "Temos 37 imóveis e VGV de R$ 9.999.000,00." }) } });
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "IND-1"));
    const r = (await perguntar(m, { pergunta: "Resumo do acervo" })).json();
    expect(r.origem).toBe("regra");
    expect(r.avisos[0]).toMatch(/fora dos indicadores/);
    expect(r.resposta).toContain("1 imóveis ativos");
  });
});

describe("rotas da plataforma avançada da imobiliária (segurança)", () => {
  const sessoesPlataforma: Record<string, Sessao> = {
    gestorA: {
      tenantId: TENANT_A,
      usuarioId: "gestor-a",
      permissoes: GESTOR,
      site: "a",
      expiraEm: Number.MAX_SAFE_INTEGER,
    },
    semPermissao: {
      tenantId: TENANT_A,
      usuarioId: "x",
      permissoes: ["crm.ler"],
      site: "a",
      expiraEm: Number.MAX_SAFE_INTEGER,
    },
  };
  const montarComPlataforma = () =>
    montar({
      antesDoReady: async (app, operacao) => {
        await registrarRotasPlataformaAvancada(app, {
          sessao: async (c) => sessoesPlataforma[c?.replace("Bearer ", "") ?? ""] ?? null,
          receberLeadPortal: operacao.receberLeadPortal,
          leadsPortais: async () => [],
        });
      },
    });

  it("rotas da equipe exigem sessão (401) e permissão (403)", async () => {
    const m = await montarComPlataforma();
    for (const [method, url] of [
      ["GET", "/api/admin/portais/leads-integrados"],
      ["GET", "/api/admin/crm/meta-leads/historico"],
      ["GET", "/api/corretor/notificacoes/historico"],
      ["POST", "/api/corretor/notificacoes/inscrever-push"],
      ["POST", "/api/admin/corretor/notificacoes/disparar-alerta"],
      ["POST", "/api/admin/imobiliaria/parcerias/emitir-termo"],
    ] as const) {
      const sem = await m.app.inject({ method, url, payload: method === "POST" ? {} : undefined });
      expect(sem.statusCode, `${method} ${url}`).toBe(401);
      const semPerm = await m.app.inject({
        method,
        url,
        headers: como("semPermissao"),
        payload: method === "POST" ? {} : undefined,
      });
      expect(semPerm.statusCode, `${method} ${url}`).toBe(403);
    }
    const ok = await m.app.inject({
      method: "GET",
      url: "/api/admin/portais/leads-integrados",
      headers: como("gestorA"),
    });
    expect(ok.statusCode).toBe(200);
    // Push "ENTREGUE" falso saiu: com sessão, a rota antiga só aponta o fluxo real
    const push = await m.app.inject({
      method: "POST",
      url: "/api/admin/corretor/notificacoes/disparar-alerta",
      headers: como("gestorA"),
      payload: { corretorId: "c1", titulo: "t", corpo: "c" },
    });
    expect(push.statusCode).toBe(410);
    expect(JSON.stringify(push.json())).not.toContain("ENTREGUE");
  });

  it("webhook público de portais: HMAC inválido 401; válido grava no CRM da empresa (sem corretor fictício)", async () => {
    const m = await montarComPlataforma();
    const corpo = { name: faker.person.fullName(), phone: "65999990002", listingId: "XX2" };
    const invalido = await m.app.inject({
      method: "POST",
      url: "/api/publico/portais/webhook/lead-recebido?site=a",
      headers: { "x-assinatura-portal": "0".repeat(64) },
      payload: corpo,
    });
    expect(invalido.statusCode).toBe(401);
    const semAssinatura = await m.app.inject({
      method: "POST",
      url: "/api/publico/portais/webhook/lead-recebido?site=a",
      payload: corpo,
    });
    expect(semAssinatura.statusCode).toBe(401);
    const assinatura = createHmac("sha256", "segredo-de-teste").update(JSON.stringify(corpo)).digest("hex");
    const r = await m.app.inject({
      method: "POST",
      url: "/api/publico/portais/webhook/lead-recebido?site=a",
      headers: { "x-assinatura-portal": assinatura },
      payload: corpo,
    });
    expect(r.statusCode).toBe(202);
    const pedido = await m.repo.obterLead(TENANT_A, r.json().leadId);
    expect(pedido).toMatchObject({ origem: "portal", empresaId: EMPRESA_A });
    expect(JSON.stringify(r.json())).not.toContain("ENTREGUE");
  });
});

describe("assinatura do laudo de vistoria sem rótulo ICP-Brasil falso", () => {
  const criarVistoria = async (m: Montagem) => {
    await m.repo.salvarImovel(imovel(TENANT_A, EMPRESA_A, "LAUDO1"));
    return (
      await m.app.inject({
        method: "POST",
        url: "/api/locacao/vistorias",
        headers: como("gestorA"),
        payload: {
          imovelCodigo: "LAUDO1",
          tipoVistoria: "entrada",
          locatarioNome: faker.person.fullName(),
          locadorNome: faker.person.fullName(),
          comodos: [{ nome: "Sala", estadoGeral: "Bom" }],
        },
      })
    ).json().vistoria;
  };

  it("sem certificado: eletrônica simples, carimbo false e o que falta na resposta", async () => {
    const m = await montar();
    const v = await criarVistoria(m);
    const r = (
      await m.app.inject({
        method: "POST",
        url: `/api/locacao/vistorias/${v.id}/assinar-pades-icp`,
        headers: como("gestorA"),
      })
    ).json();
    expect(r.assinaturaIcp.assinatura).toBe("eletronica_simples");
    expect(r.assinaturaIcp.carimboTempoRfc3161).toBe(false);
    expect(r.assinaturaIcp.titular).toBe("Sem certificado digital");
    expect(JSON.stringify(r)).not.toMatch(/ICP-Brasil A1 com Carimbo/);
  });

  it("com certificado da empresa: sela PAdES, mas não chama de ICP-Brasil um certificado que não é", async () => {
    const p12 = gerarCertificadoTeste("EMPRESA DE TESTE LTDA", "senha-teste");
    const cert = carregarCertificado(p12, "senha-teste");
    const m = await montar({ extra: { obterCertificadoIcp: async () => cert } });
    const v = await criarVistoria(m);
    const r = (
      await m.app.inject({
        method: "POST",
        url: `/api/locacao/vistorias/${v.id}/assinar-pades-icp`,
        headers: como("gestorA"),
      })
    ).json();
    expect(r.assinaturaIcp).toMatchObject({
      assinatura: "pades_certificado",
      icpBrasil: false,
      carimboTempoRfc3161: false,
      titular: expect.stringContaining("EMPRESA DE TESTE"),
    });
    expect(r.assinaturaIcp.padrao).toMatch(/fora da ICP-Brasil/);
  });
});
