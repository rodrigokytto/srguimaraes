import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import type { Lead, SiteImobiliaria } from "@plataforma/mod-imobiliaria";
import fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import type { Sessao } from "./acesso.ts";
import {
  type DepsPlataformaIaOnda11,
  depsPosVendaDoServidor,
  registrarPlataformaIaOnda11,
} from "./plataforma-ia-onda11.ts";

const TENANT = "00000000-0000-4000-8000-000000000001";
const E1 = "00000000-0000-4000-8000-0000000000e1";
const E2 = "00000000-0000-4000-8000-0000000000e2";

const sessoes: Record<string, Sessao> = {
  "Bearer a": { tenantId: TENANT, usuarioId: "ana", permissoes: ["*"], site: "guimaraes", expiraEm: 0 },
  "Bearer b": { tenantId: TENANT, usuarioId: "bia", permissoes: ["*"], site: "outra", expiraEm: 0 },
  "Bearer carla": { tenantId: TENANT, usuarioId: "carla", permissoes: ["*"], site: "guimaraes", expiraEm: 0 },
  "Bearer leitor": {
    tenantId: TENANT,
    usuarioId: "leo",
    permissoes: ["imobiliaria.ler"],
    site: "guimaraes",
    expiraEm: 0,
  },
};
const sites: Record<string, Pick<SiteImobiliaria, "tenantId" | "empresaId" | "chave">> = {
  guimaraes: { tenantId: TENANT, empresaId: E1, chave: "guimaraes" },
  outra: { tenantId: TENANT, empresaId: E2, chave: "outra" },
};

function leadFalso(empresaId = E1): Lead {
  return {
    id: faker.string.uuid(),
    empresaId,
    tenantId: TENANT,
    nome: faker.person.firstName(),
    telefone: faker.phone.number({ style: "national" }),
    consentimentoContato: true,
  } as unknown as Lead;
}

async function montar(extra: Partial<DepsPlataformaIaOnda11> = {}) {
  const app = fastify();
  const registros = new RegistrosMemoria();
  await registrarPlataformaIaOnda11(app, {
    sessao: async (c) => (c ? (sessoes[c] ?? null) : null),
    site: async (chave) => (sites[chave] as SiteImobiliaria) ?? null,
    registros,
    agora: () => new Date("2026-11-29T12:00:00Z"),
    ...extra,
  });
  return { app, registros };
}

describe("SDR no WhatsApp pelo canal oficial", () => {
  const lead = leadFalso();
  const base = () => {
    const enviar = vi.fn(async () => ({ canal: "whatsapp_waha", idMensagem: "msg-1" }));
    const diario = {
      reservar: vi.fn(async () => ({ permitido: true })),
      confirmar: vi.fn(async () => undefined),
      cancelar: vi.fn(async () => undefined),
    };
    return {
      enviar,
      diario,
      deps: {
        leads: { obterLead: async (_t: string, id: string) => (id === lead.id ? lead : null) },
        canalWhatsapp: { disponivel: async (_t: string, e: string) => e === E1, enviar },
        pessoaDoLead: async () => "pessoa-1",
        consentimentoCore: async () => true,
        diarioContatos: diario,
      } satisfies Partial<DepsPlataformaIaOnda11>,
    };
  };
  const pedir = (app: Awaited<ReturnType<typeof montar>>["app"], token?: string, corpo?: Record<string, unknown>) =>
    app.inject({
      method: "POST",
      url: "/api/plataforma/atendimento/sdr/enviar",
      headers: token ? { authorization: token } : {},
      payload: corpo ?? { leadId: lead.id, mensagem: "Olá! Ainda procura imóvel?" },
    });

  it("401 sem sessão e 403 sem permissão", async () => {
    const { app } = await montar(base().deps);
    expect((await pedir(app)).statusCode).toBe(401);
    expect((await pedir(app, "Bearer leitor")).statusCode).toBe(403);
  });

  it("caminho feliz: reserva no diário do grupo, envia pelo WAHA, confirma e grava sem telefone", async () => {
    const { enviar, diario, deps } = base();
    const { app, registros } = await montar(deps);
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(200);
    expect(r.json().envio).toMatchObject({ canal: "whatsapp_waha", idMensagem: "msg-1", leadId: lead.id });
    expect(diario.reservar).toHaveBeenCalledWith(
      TENANT,
      expect.objectContaining({ pessoaId: "pessoa-1", empresaId: E1 }),
    );
    expect(diario.confirmar).toHaveBeenCalled();
    expect(enviar).toHaveBeenCalledTimes(1);
    const gravados = await registros.transacao(TENANT, (tx) => tx.listar("plataforma_sdr_envio", E1));
    expect(gravados).toHaveLength(1);
    expect(JSON.stringify(gravados)).not.toContain(lead.telefone);
    const lista = await app.inject({
      method: "GET",
      url: "/api/plataforma/atendimento/sdr/envios",
      headers: { authorization: "Bearer a" },
    });
    expect(lista.json().envios).toHaveLength(1);
  });

  it("isolamento: outra empresa não envia para o pedido nem vê o histórico", async () => {
    const { deps, enviar } = base();
    const { app } = await montar(deps);
    await pedir(app, "Bearer a");
    expect((await pedir(app, "Bearer b")).statusCode).toBe(404);
    const lista = await app.inject({
      method: "GET",
      url: "/api/plataforma/atendimento/sdr/envios",
      headers: { authorization: "Bearer b" },
    });
    expect(lista.json().envios).toEqual([]);
    expect(enviar).toHaveBeenCalledTimes(1);
  });

  it("sem canal oficial: 503 e nada enviado", async () => {
    const { deps } = base();
    const { app } = await montar({ ...deps, canalWhatsapp: undefined });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(503);
    expect(r.json().erro).toMatch(/não configurado/);
  });

  it("sem consentimento vigente no Cliente 360: 409", async () => {
    const { deps, enviar } = base();
    const { app } = await montar({ ...deps, consentimentoCore: async () => false });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(409);
    expect(r.json().bloqueio).toBe("consentimento");
    expect(enviar).not.toHaveBeenCalled();
  });

  it("limite do grupo atingido: 409 com a data de liberação; sem diário, 503", async () => {
    const { deps, enviar } = base();
    const liberadoEm = new Date("2026-12-01T12:00:00Z");
    const { app } = await montar({
      ...deps,
      diarioContatos: {
        ...deps.diarioContatos,
        reservar: async () => ({ permitido: false, motivo: "48 h", liberadoEm }),
      },
    });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(409);
    expect(r.json()).toMatchObject({ bloqueio: "limite", liberadoEm: liberadoEm.toISOString() });
    const sem = await montar({ ...deps, diarioContatos: undefined });
    expect((await pedir(sem.app, "Bearer a")).statusCode).toBe(503);
    expect(enviar).not.toHaveBeenCalled();
  });

  it("falha do canal: 502, reserva cancelada e nada gravado", async () => {
    const { deps, diario } = base();
    const { app, registros } = await montar({
      ...deps,
      canalWhatsapp: {
        disponivel: async () => true,
        enviar: async () => {
          throw new Error("Envio não confirmado: Servidor Kytto (WAHA) fora do ar.");
        },
      },
    });
    const r = await pedir(app, "Bearer a");
    expect(r.statusCode).toBe(502);
    expect(diario.cancelar).toHaveBeenCalled();
    expect(await registros.transacao(TENANT, (tx) => tx.listar("plataforma_sdr_envio", E1))).toEqual([]);
  });
});

describe("Pós-venda pela IA com ferramentas reais", () => {
  const os = {
    protocolo: "OS-2026-000123",
    loja: "Loja Centro",
    laboratorio: "Lab A",
    status: "no_laboratorio",
    prazoPrometido: "2026-12-02",
    atrasada: false,
    diasAtraso: 0,
  };
  const ferramentas = {
    statusOsOtica: vi.fn(async (_t: string, p: string) => (p === os.protocolo ? os : null)),
    andamentoResolve: vi.fn(async () => null),
    segundaVia: vi.fn(async (_t: string, empresa: string, id: string) =>
      empresa === E1 && id === "cob-1"
        ? {
            cobrancaId: "cob-1",
            vencimento: "2026-12-10",
            valorCentavos: 150000,
            pago: false,
            boletoUrl: "https://sandbox.asaas.com/b/1",
            faturaUrl: null,
          }
        : null,
    ),
  };
  const perguntar = (
    app: Awaited<ReturnType<typeof montar>>["app"],
    token: string | undefined,
    corpo: Record<string, unknown>,
  ) =>
    app.inject({
      method: "POST",
      url: "/api/plataforma/atendimento/pos-venda/perguntar",
      headers: token ? { authorization: token } : {},
      payload: corpo,
    });

  it("401 sem sessão", async () => {
    const { app } = await montar({ posVenda: ferramentas });
    expect((await perguntar(app, undefined, { pergunta: "Cadê minha OS-2026-000123?" })).statusCode).toBe(401);
  });

  it("sem IA: consulta a OS gravada e responde por regra marcada", async () => {
    const { app, registros } = await montar({ posVenda: ferramentas });
    const r = await perguntar(app, "Bearer a", { pergunta: "Meus óculos da OS-2026-000123 ficam prontos quando?" });
    expect(r.statusCode).toBe(200);
    expect(r.json()).toMatchObject({ origem: "regra", ferramenta: "otica_status_os", resultado: os });
    expect(r.json().resposta).toContain("02/12/2026");
    const outro = await perguntar(app, "Bearer a", { pergunta: "E a OS-2026-999999?" });
    expect(outro.json().resposta).toMatch(/Não encontramos/);
    expect(await registros.transacao(TENANT, (tx) => tx.listar("plataforma_pos_venda", E1))).toHaveLength(2);
  });

  it("com IA: o Cérebro redige só com o resultado da ferramenta", async () => {
    const cerebro = vi.fn(async () => ({ texto: "Sua OS está no laboratório, prazo 02/12." }));
    const { app } = await montar({ posVenda: ferramentas, cerebro });
    const r = await perguntar(app, "Bearer a", { pergunta: "status", protocolo: "OS-2026-000123" });
    expect(r.json()).toMatchObject({ origem: "ia", resposta: "Sua OS está no laboratório, prazo 02/12." });
    expect(cerebro).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: TENANT,
        tarefa: "atendimento_whatsapp",
        prompt: expect.stringContaining("Lab A"),
      }),
    );
  });

  it("segunda via pelo Asaas respeita a empresa da sessão", async () => {
    const { app } = await montar({ posVenda: ferramentas });
    const r = await perguntar(app, "Bearer a", { pergunta: "Quero a segunda via do boleto", cobrancaId: "cob-1" });
    expect(r.json().resposta).toContain("https://sandbox.asaas.com/b/1");
    const b = await perguntar(app, "Bearer b", { pergunta: "Quero a segunda via do boleto", cobrancaId: "cob-1" });
    expect(b.json()).toMatchObject({ resultado: null });
    expect(b.json().resposta).toMatch(/Não encontramos/);
  });

  it("sem a ferramenta configurada: 503, nada inventado", async () => {
    const { app } = await montar({});
    const r = await perguntar(app, "Bearer a", { pergunta: "Segunda via", cobrancaId: "cob-1" });
    expect(r.statusCode).toBe(503);
  });
});

describe("ferramentas do pós-venda montadas do servidor", () => {
  it("segunda via lê a cobrança da empresa, confere pagamento e consulta o Asaas na hora", async () => {
    const cobrancas = new RegistrosMemoria();
    await cobrancas.transacao(TENANT, async (tx) => {
      await tx.salvar("cobranca", "c1", E1, {
        id: "c1",
        valorCentavos: 1000,
        vencimento: "2026-12-10",
        cancelada: false,
        dadosProvedor: { asaasId: "pay_1", bankSlipUrl: "https://antigo", invoiceUrl: "" },
      });
      await tx.salvar("cobranca", "c2", E1, {
        id: "c2",
        valorCentavos: 500,
        vencimento: "2026-11-10",
        cancelada: false,
      });
      await tx.salvar("movimento", "m1", E1, { cobrancaId: "c2", tipo: "liquidacao", valorCentavos: 500 });
    });
    const consultar = vi.fn(async () => ({ bankSlipUrl: "https://atual", invoiceUrl: "https://fatura" }));
    const f = depsPosVendaDoServidor({
      statusOs: async () => null,
      ordensResolve: async () => [
        { protocolo: "RES-2026-000001", status: "agendada", agendamento: null, pagamento: null },
      ],
      cobrancas,
      asaas: { consultar },
    });
    expect(await f.segundaVia!(TENANT, E1, "c1")).toMatchObject({ pago: false, boletoUrl: "https://atual" });
    expect(await f.segundaVia!(TENANT, E1, "c2")).toMatchObject({ pago: true, boletoUrl: null });
    expect(await f.segundaVia!(TENANT, E2, "c1")).toBeNull();
    expect(consultar).toHaveBeenCalledTimes(1);
    expect(await f.andamentoResolve!(TENANT, "RES-2026-000001")).toMatchObject({ status: "agendada", pago: false });
    expect(await f.andamentoResolve!(TENANT, "RES-2026-000002")).toBeNull();
  });
});

describe("especialistas com plano e aprovação humana", () => {
  const L1 = faker.string.uuid();
  const L2 = faker.string.uuid();
  const P1 = faker.string.uuid();
  const estoque = {
    itens: [
      {
        lojaId: L1,
        produtoId: P1,
        codigo: "LEN-01",
        descricao: "Lente monofocal 1.56",
        saldo: 2,
        pontoPedido: 8,
        comprarSugerido: 10,
        diasSemVenda: 3,
        valorParadoCentavos: 0,
        situacao: "falta" as const,
      },
    ],
    transferencias: [
      {
        produtoId: P1,
        codigo: "LEN-01",
        descricao: "Lente monofocal 1.56",
        origemId: L2,
        destinoId: L1,
        quantidade: 3,
        motivo: "sobra na outra loja",
      },
    ],
  };
  const inj = (
    app: Awaited<ReturnType<typeof montar>>["app"],
    method: "GET" | "POST",
    url: string,
    token?: string,
    payload?: Record<string, unknown>,
  ) => app.inject({ method, url, headers: token ? { authorization: token } : {}, ...(payload ? { payload } : {}) });

  it("401 sem sessão em todas as rotas e 403 sem permissão do especialista", async () => {
    const { app } = await montar({ especialistas: { otica: { estoque: async () => estoque } } });
    for (const [m, u] of [
      ["GET", "/api/otica/estoque/especialista-ia"],
      ["POST", "/api/otica/estoque/perguntar-ia"],
      ["POST", "/api/plataforma/ia/especialistas/otica_estoque/planos"],
      ["GET", "/api/plataforma/ia/especialistas/planos"],
      ["POST", "/api/plataforma/ia/especialistas/planos/x/decidir"],
    ] as const)
      expect((await inj(app, m, u)).statusCode).toBe(401);
    expect(
      (await inj(app, "POST", "/api/plataforma/ia/especialistas/otica_estoque/planos", "Bearer leitor")).statusCode,
    ).toBe(403);
  });

  it("painel da ótica vem do estoque gravado; sem IA a resposta é regra marcada", async () => {
    const { app } = await montar({ especialistas: { otica: { estoque: async () => estoque } } });
    const painel = (await inj(app, "GET", "/api/otica/estoque/especialista-ia", "Bearer a")).json();
    expect(painel.analiseGiroEstoque.alertaReposicaoLentesGiroRapido).toEqual([
      expect.objectContaining({ estoqueAtual: 2, estoqueMinimo: 8, status: "COMPRAR_URGENTE" }),
    ]);
    expect(painel.analiseGiroEstoque.marcasMaisVendidasCurvaA).toEqual([]);
    const vazio = await montar({
      especialistas: { otica: { estoque: async () => ({ itens: [], transferencias: [] }) } },
    });
    const p2 = (await inj(vazio.app, "GET", "/api/otica/estoque/especialista-ia", "Bearer a")).json();
    expect(p2.analiseGiroEstoque.armaçoesParadasMais90Dias).toEqual([]);
    const r = (
      await inj(app, "POST", "/api/otica/estoque/perguntar-ia", "Bearer a", { pergunta: "O que repor?" })
    ).json();
    expect(r).toMatchObject({ origem: "regra" });
    expect(r.resposta).toContain("1 em falta");
    const sem = await montar({});
    expect((await inj(sem.app, "GET", "/api/otica/estoque/especialista-ia", "Bearer a")).statusCode).toBe(503);
  });

  it("plano da ótica só executa depois da aprovação de outra pessoa", async () => {
    const transferir = vi.fn(async () => ({}));
    const cerebro = vi.fn(async () => ({ texto: "Transferir antes de comprar evita capital parado." }));
    const { app } = await montar({ cerebro, especialistas: { otica: { estoque: async () => estoque, transferir } } });
    const criado = (await inj(app, "POST", "/api/plataforma/ia/especialistas/otica_estoque/planos", "Bearer a")).json();
    expect(criado.plano).toMatchObject({ estado: "aguardando_aprovacao", origem: "ia", autor: "ana" });
    expect(criado.plano.acoes.map((a: { tipo: string }) => a.tipo)).toEqual(["transferir", "comprar"]);
    expect(transferir).not.toHaveBeenCalled();
    const url = `/api/plataforma/ia/especialistas/planos/${criado.plano.id}/decidir`;
    expect((await inj(app, "POST", url, "Bearer a", { decisao: "aprovar" })).statusCode).toBe(409);
    // Outra empresa não enxerga nem decide o plano.
    expect((await inj(app, "POST", url, "Bearer b", { decisao: "aprovar" })).statusCode).toBe(404);
    expect((await inj(app, "GET", "/api/plataforma/ia/especialistas/planos", "Bearer b")).json().planos).toEqual([]);
    const ok = (await inj(app, "POST", url, "Bearer carla", { decisao: "aprovar", motivo: "conferido" })).json();
    expect(ok.plano.estado).toBe("executado_parcial");
    expect(ok.plano.execucao.resultados).toEqual([
      expect.objectContaining({ ok: true }),
      expect.objectContaining({ ok: false, detalhe: expect.stringContaining("equipe") }),
    ]);
    expect(transferir).toHaveBeenCalledWith(
      TENANT,
      "carla",
      expect.objectContaining({ origemId: L2, destinoId: L1, produtoId: P1, quantidade: 3 }),
    );
    expect((await inj(app, "POST", url, "Bearer carla", { decisao: "aprovar" })).statusCode).toBe(409);
  });

  it("comitê de crédito: recomendação pelas regras e decisão no dossiê só após aprovação", async () => {
    const decidir = vi.fn(async () => ({}));
    const analise = {
      numero: "CR-2026-0001",
      etapa: "analise",
      operacao: "financiamento",
      versaoRegistro: 4,
      alcada: "simples",
      impedimentos: [],
      checklistCompleto: true,
      documentosDisponiveis: true,
      indicadores: { comprometimentoRenda: 0.25 },
    };
    const { app } = await montar({
      especialistas: { comite: { analisar: async (_t, id) => (id === "d1" ? analise : null), decidir } },
    });
    expect(
      (await inj(app, "POST", "/api/plataforma/ia/especialistas/comite_credito/planos", "Bearer a", { dossieId: "zz" }))
        .statusCode,
    ).toBe(404);
    const criado = (
      await inj(app, "POST", "/api/plataforma/ia/especialistas/comite_credito/planos", "Bearer a", { dossieId: "d1" })
    ).json();
    expect(criado.plano).toMatchObject({ origem: "regra", estado: "aguardando_aprovacao" });
    expect(criado.plano.acoes[0].parametros).toMatchObject({ resultado: "aprovar", versaoRegistro: 4 });
    const url = `/api/plataforma/ia/especialistas/planos/${criado.plano.id}/decidir`;
    expect((await inj(app, "POST", url, "Bearer carla", { decisao: "aprovar", motivo: "curto" })).statusCode).toBe(400);
    const ok = (
      await inj(app, "POST", url, "Bearer carla", { decisao: "aprovar", motivo: "Renda e documentos conferidos." })
    ).json();
    expect(ok.plano.estado).toBe("executado");
    expect(decidir).toHaveBeenCalledWith(TENANT, "carla", {
      id: "d1",
      versaoRegistro: 4,
      resultado: "aprovar",
      motivo: "Renda e documentos conferidos.",
    });
  });
});

describe("agentes declarados e Fotógrafo de acervo", () => {
  it("a lista de agentes vem só dos módulos ligados; 401 sem sessão", async () => {
    const { app } = await montar({
      modulos: () => [
        {
          nome: "imobiliaria",
          agentes: [{ id: "redator", nome: "Redator", resumo: "r", gatilho: "g", aprovacao: "a", ferramentas: ["x"] }],
        },
        { nome: "core" },
      ],
    });
    expect((await app.inject({ method: "GET", url: "/api/plataforma/ia/agentes" })).statusCode).toBe(401);
    const r = (
      await app.inject({ method: "GET", url: "/api/plataforma/ia/agentes", headers: { authorization: "Bearer a" } })
    ).json();
    expect(r).toMatchObject({ total: 1, agentes: [{ id: "redator", modulo: "imobiliaria" }] });
  });

  it("o módulo da imobiliária declara os agentes que executa", async () => {
    const { CATALOGO_AGENTES, criarModuloImobiliaria, RepositorioMemoria } = await import(
      "@plataforma/mod-imobiliaria"
    );
    const m = criarModuloImobiliaria({
      validarResponsavel: async () => true,
      repositorio: new RepositorioMemoria({ sites: [], imoveis: [] }),
    });
    expect(m.modulo.agentes?.map((a) => a.id)).toEqual(CATALOGO_AGENTES.map((a) => a.id));
  });

  it("acervo do Fotógrafo lista só análises gravadas, por empresa; capa aceita fica registrada", async () => {
    const imovel = {
      id: "i1",
      empresaId: E1,
      codigo: "CN-1",
      titulo: "Casa",
      analiseFotos: {
        modelo: "visao-teste",
        versao: "1.0",
        em: "2026-11-28T10:00:00Z",
        fotoCapaSugeridaId: "f2",
        fotos: [
          {
            id: "f1",
            nota: 61,
            ambiente: "sala",
            problemas: ["escura"],
            sugestaoCapa: false,
            legenda: "Sala",
            melhoriasAplicadas: [],
          },
          {
            id: "f2",
            nota: 83,
            ambiente: "fachada",
            problemas: [],
            sugestaoCapa: true,
            legenda: "Fachada",
            melhoriasAplicadas: ["nitidez_leve"],
          },
        ],
      },
    } as unknown as import("@plataforma/mod-imobiliaria").Imovel;
    let salvo: unknown = null;
    const acervo = {
      listarImoveis: async (_t: string, e: string) =>
        e === E1 ? [imovel, { ...imovel, id: "i2", analiseFotos: undefined }] : [],
      obterImovelPorChave: async (_t: string, e: string, c: string) => (e === E1 && c === "CN-1" ? imovel : null),
      salvarImovel: async (i: unknown) => {
        salvo = i;
        return i;
      },
    } as unknown as DepsPlataformaIaOnda11["acervo"];
    const { app } = await montar({ acervo, leitorFotos: null });
    expect((await app.inject({ method: "GET", url: "/api/imoveis/fotografo-ia/acervo" })).statusCode).toBe(401);
    const r = (
      await app.inject({
        method: "GET",
        url: "/api/imoveis/fotografo-ia/acervo",
        headers: { authorization: "Bearer a" },
      })
    ).json();
    expect(r.motorAtivo).toBeNull();
    expect(r.resumoQualidade).toEqual({
      totalFotosAuditadas: 2,
      mediaNotaAntes: 72,
      mediaNotaDepois: 72,
      aumentoCliquesAnunciosPct: null,
    });
    expect(r.fotos.map((f: { id: string; ehCapaRecomendada: boolean }) => [f.id, f.ehCapaRecomendada])).toEqual([
      ["f1", false],
      ["f2", true],
    ]);
    const b = (
      await app.inject({
        method: "GET",
        url: "/api/imoveis/fotografo-ia/acervo",
        headers: { authorization: "Bearer b" },
      })
    ).json();
    expect(b.fotos).toEqual([]);
    const capa = await app.inject({
      method: "POST",
      url: "/api/imoveis/fotografo-ia/definir-capa",
      headers: { authorization: "Bearer a" },
      payload: { fotoId: "f1", imovelCodigo: "CN-1" },
    });
    expect(capa.statusCode).toBe(200);
    expect(salvo).toMatchObject({ analiseFotos: { fotoCapaAceitaId: "f1", capaAceitaPor: "ana" } });
    const outra = await app.inject({
      method: "POST",
      url: "/api/imoveis/fotografo-ia/definir-capa",
      headers: { authorization: "Bearer b" },
      payload: { fotoId: "f1", imovelCodigo: "CN-1" },
    });
    expect(outra.statusCode).toBe(404);
  });
});

describe("modelos abertos próprios: catálogo e saúde medida", () => {
  const tsv = [
    "# comentário",
    "llm\tQwen/Qwen3.5-9B\tc202236235762e1c\tApache-2.0\tModelo principal\t-",
    "embeddings\tBAAI/bge-m3\t5617a9f61b02\tMIT\tBusca semântica\t-",
    "visao\tQwen/Qwen3-VL-8B-Instruct\t0c351dd0\tApache-2.0\tLeitura de documentos\treceita fica na ótica",
  ].join("\n");

  it("401 sem sessão; sem endpoint, não configurado; com endpoint, sonda com latência medida e gravada", async () => {
    const requisitar = vi.fn(async (url: string | URL | Request) =>
      String(url).startsWith("http://llm") ? new Response("{}", { status: 200 }) : new Response("x", { status: 503 }),
    ) as unknown as typeof fetch;
    const { app, registros } = await montar({
      modelosAbertos: {
        catalogo: async () => tsv,
        endpoints: [
          { papel: "llm", variavel: "IA_COMPATIVEL_URL", url: "http://llm:8080/v1", caminhoSaude: "/models" },
          { papel: "embeddings", variavel: "IA_EMBEDDINGS_URL", url: "http://emb", caminhoSaude: "/health" },
          { papel: "voz", variavel: "IA_TRANSCRICAO_URL", url: undefined, caminhoSaude: "/health" },
        ],
        requisitar,
      },
    });
    expect((await app.inject({ method: "GET", url: "/api/ia/governanca/modelos-abertos" })).statusCode).toBe(401);
    const r = (
      await app.inject({
        method: "GET",
        url: "/api/ia/governanca/modelos-abertos",
        headers: { authorization: "Bearer a" },
      })
    ).json();
    expect(r.totalModelos).toBe(3);
    expect(r.endpoints.map((x: { papel: string; estado: string }) => [x.papel, x.estado])).toEqual([
      ["llm", "no_ar"],
      ["embeddings", "fora_do_ar"],
      ["voz", "nao_configurado"],
    ]);
    const llm = r.modelos.find((m: { familia: string }) => m.familia === "llm");
    expect(llm).toMatchObject({ licencaPesos: "Apache-2.0", status: "no_ar", custoPorToken: null });
    expect(typeof llm.latenciaMediaMs).toBe("number");
    expect(r.modelos.find((m: { familia: string }) => m.familia === "visao").status).toBe("nao_configurado");
    expect(JSON.stringify(r)).not.toMatch(/R\$ 0,00|412|DeepSeek|Llama/);
    expect(requisitar).toHaveBeenCalledWith("http://llm:8080/v1/models", expect.anything());
    expect(await registros.transacao(TENANT, (tx) => tx.listar("plataforma_ia_saude_modelo", E1))).toHaveLength(2);
    expect(await registros.transacao(TENANT, (tx) => tx.listar("plataforma_ia_saude_modelo", E2))).toHaveLength(0);
  });

  it("inferência de teste vai ao Cérebro; sem IA, 503", async () => {
    const sem = await montar({});
    const r503 = await sem.app.inject({
      method: "POST",
      url: "/api/ia/governanca/inferencia",
      headers: { authorization: "Bearer a" },
      payload: { prompt: "Olá" },
    });
    expect(r503.statusCode).toBe(503);
    const cerebro = vi.fn(async () => ({ texto: "Resposta do modelo." }));
    const com = await montar({ cerebro });
    const r = await com.app.inject({
      method: "POST",
      url: "/api/ia/governanca/inferencia",
      headers: { authorization: "Bearer a" },
      payload: { prompt: "Olá" },
    });
    expect(r.json()).toMatchObject({ ok: true, resposta: "Resposta do modelo." });
    expect(cerebro).toHaveBeenCalledWith({ tenantId: TENANT, tarefa: "copiloto", prompt: "Olá" });
  });
});

describe("Meta Lead Ads com score real do Cliente 360", () => {
  it("lista leads da empresa com o score gravado; sem score, null; 401 sem sessão", async () => {
    const entradas = new RegistrosMemoria();
    const id1 = "a".repeat(64);
    const id2 = "b".repeat(64);
    await entradas.transacao(TENANT, async (tx) => {
      await tx.salvar("meta_lead_entrada", id1, E1, {
        id: id1,
        estado: "entregue",
        formularioId: "123",
        atualizadoEm: "2026-11-28T10:00:00Z",
      });
      await tx.salvar("meta_lead_entrada", id2, E1, {
        id: id2,
        estado: "sem_consentimento",
        formularioId: "123",
        atualizadoEm: "2026-11-28T09:00:00Z",
      });
      await tx.salvar("meta_lead_entrada", "c".repeat(64), E2, {
        id: "c".repeat(64),
        estado: "entregue",
        formularioId: "9",
        atualizadoEm: "2026-11-28T08:00:00Z",
      });
    });
    const pessoaDaFonte = vi.fn(async (_t: string, _e: string, sistema: string, idExterno: string) =>
      sistema === "meta-leads" && idExterno.startsWith("aaaaaaaa-") ? "pessoa-1" : null,
    );
    const { app } = await montar({
      metaLeads: {
        entradas,
        pessoaDaFonte,
        scores: async () => [
          { tipo: "propensao_compra", escopo: E1, valor: 63, faixa: "media", calculadoEm: "2026-11-28T11:00:00Z" },
          { tipo: "risco_churn", escopo: E2, valor: 90, faixa: "alta", calculadoEm: "2026-11-28T11:00:00Z" },
        ],
      },
    });
    expect((await app.inject({ method: "GET", url: "/api/plataforma/leads/meta/recentes" })).statusCode).toBe(401);
    const r = (
      await app.inject({
        method: "GET",
        url: "/api/plataforma/leads/meta/recentes",
        headers: { authorization: "Bearer a" },
      })
    ).json();
    expect(r.leads).toHaveLength(2);
    expect(r.leads[0]).toMatchObject({
      estado: "entregue",
      pessoaId: "pessoa-1",
      score: { valor: 63, faixa: "media" },
    });
    expect(r.leads[1]).toMatchObject({ estado: "sem_consentimento", score: null });
    expect(JSON.stringify(r)).not.toContain("88");
    const b = (
      await app.inject({
        method: "GET",
        url: "/api/plataforma/leads/meta/recentes",
        headers: { authorization: "Bearer b" },
      })
    ).json();
    expect(b.leads).toHaveLength(1);
  });
});

describe("publicação nas redes pelo Estúdio real", () => {
  const visao = (meta: boolean) => async (_t: string, empresa: string) => ({
    aplicativos: { meta: { configurado: meta }, tiktok: { configurado: false } },
    contas: empresa === E1 ? [{ id: "c1", rede: "instagram", nome: "@casa" }] : [],
    publicacoes:
      empresa === E1
        ? [
            {
              id: "j1",
              rede: "instagram",
              estado: "publicado",
              post: "17890001",
              url: "https://instagram.com/p/x",
              criadoEm: "2026-11-28T10:00:00Z",
              atualizadoEm: "2026-11-28T10:05:00Z",
            },
          ]
        : [],
  });
  const publicar = (app: Awaited<ReturnType<typeof montar>>["app"], token?: string) =>
    app.inject({
      method: "POST",
      url: "/api/plataforma/marketing/publicacao-social-multiplataforma",
      headers: token ? { authorization: token } : {},
      payload: { redesDestino: ["instagram", "tiktok"] },
    });

  it("401 sem sessão; sem aplicativo aprovado, 503", async () => {
    const { app } = await montar({ redes: { visao: visao(false) } });
    expect((await publicar(app)).statusCode).toBe(401);
    expect((await publicar(app, "Bearer a")).statusCode).toBe(503);
  });

  it("com aplicativo: só IDs de post devolvidos pela rede, por empresa", async () => {
    const { app } = await montar({ redes: { visao: visao(true) } });
    const r = (await publicar(app, "Bearer a")).json();
    expect(r.redes[0]).toMatchObject({
      rede: "instagram",
      aplicativoConfigurado: true,
      publicacoes: [{ idPostagemExterna: "17890001", estado: "publicado" }],
    });
    expect(r.redes[1]).toMatchObject({ rede: "tiktok", aplicativoConfigurado: false, publicacoes: [] });
    const b = (await publicar(app, "Bearer b")).json();
    expect(b.semConta).toEqual(["instagram"]);
    expect(b.redes[0].publicacoes).toEqual([]);
  });
});

describe("radar de mercado calculado da rotina gravada", () => {
  it("401 sem sessão; sem rotina, sem dados; com rotina, números do snapshot e por empresa", async () => {
    const repositorio = new RegistrosMemoria();
    const { app } = await montar({ rotinaMercado: { repositorio } });
    const pedir = (token?: string) =>
      app.inject({
        method: "GET",
        url: "/api/inteligencia/competitiva/radar-brechas",
        headers: token ? { authorization: token } : {},
      });
    expect((await pedir()).statusCode).toBe(401);
    expect((await pedir("Bearer a")).json()).toMatchObject({ ok: true, semDados: true });
    const unidade = (posicao: "acima" | "dentro" | null, diasAcima = 0) => ({
      chave: faker.string.uuid(),
      imovelId: faker.string.uuid(),
      titulo: "Casa",
      url: "https://exemplo.invalid/x",
      operacao: "venda",
      bairro: "Centro",
      preco: 500000,
      area: 100,
      precoM2: 5000,
      posicao,
      diferencaMedianaPct: posicao === "acima" ? 18 : 0,
      amostra: 6,
      faixa: null,
      diasAcima,
    });
    await repositorio.transacao(TENANT, async (tx) => {
      await tx.salvar("mercado_rotina", `${E1}:2026-11-27`, E1, {
        dia: "2026-11-27",
        executadaEm: "2026-11-27T10:00:00Z",
        snapshot: {
          dia: "2026-11-27",
          unidades: [],
          mercado: { anuncios: 1, novosHoje: 0, quedasHoje: 0, porFonte: {} },
        },
      });
      await tx.salvar("mercado_rotina", `${E1}:2026-11-28`, E1, {
        dia: "2026-11-28",
        executadaEm: "2026-11-28T10:00:00Z",
        snapshot: {
          dia: "2026-11-28",
          unidades: [unidade("acima", 9), unidade("dentro"), unidade(null)],
          mercado: { anuncios: 140, novosHoje: 4, quedasHoje: 2, porFonte: { olx: 90, chaves: 50 } },
        },
      });
      await tx.salvar("mercado_tarefa", `${E1}:t1`, E1, { id: "t1", estado: "pendente" });
    });
    const r = (await pedir("Bearer a")).json();
    expect(r).toMatchObject({
      semDados: false,
      dia: "2026-11-28",
      mercado: { anunciosMonitorados: 140, quedasDePrecoNoDia: 2, fontesMonitoradas: 2 },
      nossoAcervo: { unidadesComparadas: 3, acimaDaFaixa: 1, dentroDaFaixa: 1, semAmostra: 1 },
      tarefasDePrecoPendentes: 1,
    });
    expect(r.unidadesAcimaDaFaixa[0]).toMatchObject({ diasAcima: 9, diferencaMedianaPct: 18 });
    expect(JSON.stringify(r)).not.toMatch(/15\.6|"28"/);
    expect((await pedir("Bearer b")).json()).toMatchObject({ semDados: true });
  });
});
