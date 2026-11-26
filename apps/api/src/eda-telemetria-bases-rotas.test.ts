import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarBarramentoEventosEdaRotas } from "./barramento-eventos-eda-rotas.ts";
import { registrarPortal } from "./portal.ts";

describe("Endpoints de EDA, Telemetria e Bases de Dados Conectadas", () => {
  const criarAppTeste = async () => {
    const app = Fastify();
    await registrarPortal(app, {
      portal: {} as any,
      producao: false,
      habilitado: () => true,
      resolverSite: async () => ({ tenantId: "t-casanova", empresaId: "e-casanova", chave: "casanova" }),
      sessaoEquipe: async (h?: string) =>
        h === "Bearer equipe"
          ? {
              tenantId: "t-casanova",
              site: "casanova",
              usuarioId: "equipe-ficticia",
              permissoes: ["portal.gerenciar"],
              expiraEm: Date.now() + 60_000,
            }
          : null,
    } as never);
    await registrarBarramentoEventosEdaRotas(app, {
      sessaoEquipe: async () => null,
    });
    return app;
  };

  const headersPortal = { "x-portal-request": "1", authorization: "Bearer equipe" };

  it("retorna status e topologia do barramento EDA (Nossa Gente ⇄ Ultra)", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/status",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.ativo).toBe(true);
    expect(corpo.arquitetura).toBe("EVENT_DRIVEN_INTERNAL_BUS");
    expect(corpo.circuitosInternos.nossaGente).toBeDefined();
    expect(corpo.circuitosInternos.ultraConstrutora).toBeDefined();
    expect(corpo.circuitosInternos.nossaGente.status).toBe("SINCRONIZADO_ONLINE");
  });

  it("lista eventos trafegados no barramento EDA com HMAC-SHA-256", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/eventos",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.total).toBeGreaterThanOrEqual(1);
    expect(corpo.eventos[0].hmacSha256).toMatch(/^[a-f0-9]{64}$/);
    expect(corpo.eventos[0].estado).toBe("entregue");
  });

  it("publica novo evento assinado no barramento EDA", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/publicar",
      headers: headersPortal,
      payload: {
        tipo: "nossa_gente.beneficiario.credito_aprovado",
        origem: "nossa_gente",
        destino: "ultra_construtora",
        payload: {
          beneficiarioId: "ben_test_123",
          renda: 25000,
          potencialMcmvOuSbpe: "SBPE_SAC",
        },
      },
    });

    expect(resp.statusCode).toBe(201);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.evento.tipo).toBe("nossa_gente.beneficiario.credito_aprovado");
    expect(corpo.evento.hmacSha256).toBeDefined();
    expect(corpo.ackToken).toContain("ACK-ULTRA_CONSTRUTORA-CONFIRMADO");
  });

  it("executa sincronizacao bilateral por evento interno entre Nossa Gente e Ultra", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/sincronizar-nossagente-ultra",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.eventosEmitidos.length).toBe(2);
    expect(corpo.resumo.statusNossaGente).toBe("SINCRONIZADO_OPERACIONAL");
    expect(corpo.resumo.statusUltra).toBe("SINCRONIZADO_OPERACIONAL");
  });

  it("reconecta os 56 circuitos ativos com medicao de latencia real incluindo expansao MT/SFN", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/telemetria/reconectar",
      headers: headersPortal,
      payload: { todos: true },
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.totalCircuitos).toBe(56);
    expect(corpo.totalConectados).toBeGreaterThanOrEqual(50);
    expect(typeof corpo.latenciasReaisMs.rfb_mod11).toBe("number");
    expect(corpo.latenciasReaisMs.rfb_mod11).toBeGreaterThanOrEqual(0);
    expect(typeof corpo.latenciasReaisMs.eventbus_eda).toBe("number");
    expect(typeof corpo.latenciasReaisMs.inmet_estacao_clima_tga).toBe("number");
    expect(corpo.latenciasReaisMs.inmet_estacao_clima_tga).toBeGreaterThan(0);
    expect(typeof corpo.latenciasReaisMs.brasilapi_cep_geocodificacao).toBe("number");
    expect(corpo.latenciasReaisMs.brasilapi_cep_geocodificacao).toBeGreaterThan(0);
    expect(corpo.ipsReais).toBeDefined();
    expect(corpo.ipsReais.rfb_mod11).toContain("127.0.0.1");
    expect(corpo.ipsReais.brasilapi_cep_geocodificacao).toMatch(/^[0-9.]+/);
    expect(corpo.resultadosDetalhados.length).toBe(56);
  }, 90000);

  it("executa cenarios avancados de sincronizacao por evento interno (EDA) entre Nossa Gente e Ultra", async () => {
    const app = await criarAppTeste();

    // Cenario 1: Demanda Habitacional
    const respDemanda = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/sincronizar-nossagente-ultra",
      headers: headersPortal,
      payload: { cenario: "habitacional", colaboradorId: "colab_teste_agro_01" },
    });
    expect(respDemanda.statusCode).toBe(200);
    const corpoDemanda = JSON.parse(respDemanda.body);
    expect(corpoDemanda.ok).toBe(true);
    expect(corpoDemanda.cenario).toBe("habitacional");
    expect(corpoDemanda.eventosEmitidos[0].tipo).toBe("nossa_gente.colaborador.demanda_habitacional");
    expect(corpoDemanda.eventosEmitidos[1].tipo).toBe("ultra.loteamento.disponibilidade_atualizada");

    // Cenario 2: Subsidio Consignado Agro
    const respSubsidio = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/sincronizar-nossagente-ultra",
      headers: headersPortal,
      payload: { cenario: "subsidio", colaboradorId: "colab_teste_agro_02" },
    });
    expect(respSubsidio.statusCode).toBe(200);
    const corpoSubsidio = JSON.parse(respSubsidio.body);
    expect(corpoSubsidio.ok).toBe(true);
    expect(corpoSubsidio.cenario).toBe("subsidio");
    expect(corpoSubsidio.eventosEmitidos[0].tipo).toBe("nossa_gente.convenio_credito.subsidio_concedido");
    expect(corpoSubsidio.eventosEmitidos[1].tipo).toBe("ultra.obra.medicao_etapa_concluida");
  });

  it("as rotas da central de telemetria, do barramento e das bases pedem login da equipe", async () => {
    const app = await criarAppTeste();
    const rotas = [
      ["GET", "/api/gestao-portal/consulta-cpf/telemetria-integracoes"],
      ["GET", "/api/gestao-portal/atendimento/waha/observabilidade"],
      ["GET", "/api/gestao-portal/eda/status"],
      ["GET", "/api/gestao-portal/eda/eventos"],
      ["POST", "/api/gestao-portal/eda/publicar"],
      ["GET", "/api/gestao-portal/eda/rede/simulacao"],
      ["POST", "/api/gestao-portal/eda/rede/simulacao"],
      ["GET", "/api/gestao-portal/eda/dlq"],
      ["POST", "/api/gestao-portal/eda/dlq/redrive"],
      ["POST", "/api/gestao-portal/eda/simular-cenario-indisponibilidade"],
      ["POST", "/api/gestao-portal/eda/eventos/reprocessar/evt-1"],
      ["GET", "/api/gestao-portal/eda/circuit-breaker"],
      ["POST", "/api/gestao-portal/eda/circuit-breaker/reset"],
      ["POST", "/api/gestao-portal/eda/circuit-breaker/disparar"],
      ["POST", "/api/gestao-portal/eda/sincronizar-nossagente-ultra"],
      ["POST", "/api/gestao-portal/telemetria/reconectar"],
      ["GET", "/api/gestao-portal/telemetria/detalhes-circuito/rfb_mod11"],
      ["GET", "/api/gestao-portal/telemetria/historico-sla"],
      ["GET", "/api/gestao-portal/bases-dados/catalogo"],
      ["POST", "/api/gestao-portal/bases-dados/consultar-avancada"],
    ] as const;
    for (const [method, url] of rotas) {
      const r = await app.inject({ method, url, headers: { "x-portal-request": "1" }, payload: {} });
      expect(r.statusCode, `${method} ${url}`).toBe(401);
    }
  });

  it("não inventa histórico de disponibilidade", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/telemetria/historico-sla",
      headers: headersPortal,
    });
    expect(resp.statusCode).toBe(501);
    expect(resp.body).not.toMatch(/99[.,]9/);
  });

  it("o catálogo de bases só marca como consultadas as que a plataforma consulta de verdade", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/bases-dados/catalogo",
      headers: headersPortal,
    });
    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    const consultadas = corpo.bases.filter((b: any) => b.statusConexao === "CONSULTA_PUBLICA").map((b: any) => b.id);
    expect(consultadas.sort()).toEqual(["base_brasilapi_cep", "base_brasilapi_fipe", "base_rfb"]);
    expect(corpo.totalBasesConectadas).toBe(3);
    expect(resp.body).not.toContain("OPERACIONAL_ONLINE");
    expect(corpo.bases.every((b: any) => b.latenciaMediaMs === null)).toBe(true);
  });

  it("a consulta avançada de bases não devolve certidão nem cadastro escrito no código", async () => {
    const app = await criarAppTeste();
    for (const baseId of [
      "base_tst_bndt",
      "base_tjmt_pje",
      "base_tse_eleitoral",
      "base_cadastros_locais",
      "base_rfb",
    ]) {
      const resp = await app.inject({
        method: "POST",
        url: "/api/gestao-portal/bases-dados/consultar-avancada",
        headers: headersPortal,
        payload: { baseId, parametro: "52998224725" },
      });
      expect(resp.statusCode, baseId).toBe(410);
      expect(resp.body).not.toMatch(/NADA_CONSTA|CERTIDAO_NEGATIVA|QUITACAO|52998224725/);
      expect(JSON.parse(resp.body).ondeConsultar).toContain("Consulta CPF");
    }
  });

  it("a telemetria de integrações não devolve situação fixa de certidão, SCR ou biometria", async () => {
    const app = await criarAppTeste();
    const original = globalThis.fetch;
    globalThis.fetch = (async () => {
      throw new Error("sem rede no teste");
    }) as typeof fetch;
    try {
      const resp = await app.inject({
        method: "GET",
        url: "/api/gestao-portal/consulta-cpf/telemetria-integracoes",
        headers: headersPortal,
      });
      expect(resp.statusCode).toBe(200);
      const corpo = JSON.parse(resp.body);
      expect(corpo.totalRespondendo).toBe(0);
      expect(corpo.resumoAoVivo.selic).toBeNull();
      expect(corpo.resumoAoVivo.latenciasReaisMs.bacenSgs).toBeNull();
      expect(resp.body).not.toMatch(/CNDT|RISCO AA|BIOMETRIA|SIMCAR|WORKING|13[.,]75/);
    } finally {
      globalThis.fetch = original;
    }
  });

  it("simula indisponibilidade de rede no barramento EDA e valida retencao de eventos com estado pendente", async () => {
    const app = await criarAppTeste();

    // 1. Ativa a simulação de indisponibilidade de rede para o destino ultra_construtora
    const respAtivarQueda = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/rede/simulacao",
      headers: headersPortal,
      payload: {
        ativa: true,
        destinoAfetado: "ultra_construtora",
        motivo: "Timeout de rota e indisponibilidade de rede simulada no polo Tangará",
      },
    });
    expect(respAtivarQueda.statusCode).toBe(200);
    const corpoQueda = JSON.parse(respAtivarQueda.body);
    expect(corpoQueda.conectividade.simulacaoIndisponibilidadeAtiva).toBe(true);
    expect(corpoQueda.conectividade.destinoAfetado).toBe("ultra_construtora");

    // 2. Publica evento no barramento destinado à ultra_construtora durante a queda de rede
    const chaveIdempotencia = `idem_teste_retencao_${Date.now()}`;
    const respPub = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/publicar",
      headers: headersPortal,
      payload: {
        tipo: "nossa_gente.colaborador.demanda_habitacional",
        origem: "nossa_gente",
        destino: "ultra_construtora",
        idempotencyKey: chaveIdempotencia,
        payload: {
          colaboradorId: "colab_teste_retido_01",
          renda: 28000,
          loteDesejado: "Quadra 19 Lote 04",
        },
      },
    });

    // Deve retornar 202 com evento retido e estado pendente
    expect(respPub.statusCode).toBe(202);
    const corpoPub = JSON.parse(respPub.body);
    expect(corpoPub.retido).toBe(true);
    expect(corpoPub.evento.estado).toBe("pendente");
    expect(corpoPub.evento.ackToken).toBe("PENDENTE_AGUARDANDO_REDE");
    expect(corpoPub.evento.tentativasEntrega).toBe(1);

    // 3. Testa Idempotência durante a indisponibilidade: reenvio com mesma chave não duplica
    const respReenvio = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/publicar",
      headers: headersPortal,
      payload: {
        tipo: "nossa_gente.colaborador.demanda_habitacional",
        origem: "nossa_gente",
        destino: "ultra_construtora",
        idempotencyKey: chaveIdempotencia,
        payload: { colaboradorId: "colab_teste_retido_01" },
      },
    });
    expect(respReenvio.statusCode).toBe(200);
    const corpoReenvio = JSON.parse(respReenvio.body);
    expect(corpoReenvio.idempotente).toBe(true);
    expect(corpoReenvio.duplicadoBloqueado).toBe(true);
    expect(corpoReenvio.evento.id).toBe(corpoPub.evento.id);

    // Restabelece rede
    await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/rede/simulacao",
      headers: headersPortal,
      payload: { ativa: false },
    });
  });

  it("valida politica de Dead Letter Queue (DLQ) apos 3 tentativas de entrega sem ACK", async () => {
    const app = await criarAppTeste();

    // 1. Ativa indisponibilidade de rede
    await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/rede/simulacao",
      headers: headersPortal,
      payload: { ativa: true, destinoAfetado: "ultra_construtora" },
    });

    // 2. Publica novo evento que ficará retido (Tentativa 1)
    const respPub = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/publicar",
      headers: headersPortal,
      payload: {
        tipo: "nossa_gente.convenio_credito.subsidio_concedido",
        origem: "nossa_gente",
        destino: "ultra_construtora",
        idempotencyKey: `idem_teste_dlq_${Date.now()}`,
        payload: { valorSubsidio: 3500000 },
      },
    });
    const eventoId = JSON.parse(respPub.body).evento.id;

    // 3. Força Tentativa 2 de reprocessamento (ainda com rede indisponível)
    const respRetry2 = await app.inject({
      method: "POST",
      url: `/api/gestao-portal/eda/eventos/reprocessar/${eventoId}`,
      headers: headersPortal,
    });
    expect(respRetry2.statusCode).toBe(200);
    const corpoRetry2 = JSON.parse(respRetry2.body);
    expect(corpoRetry2.retido).toBe(true);
    expect(corpoRetry2.tentativas).toBe(2);
    expect(corpoRetry2.evento.estado).toBe("pendente");

    // 4. Força Tentativa 3 (esgota política de retries max=3 -> encaminha para DLQ)
    const respRetry3 = await app.inject({
      method: "POST",
      url: `/api/gestao-portal/eda/eventos/reprocessar/${eventoId}`,
      headers: headersPortal,
    });
    expect(respRetry3.statusCode).toBe(200);
    const corpoRetry3 = JSON.parse(respRetry3.body);
    expect(corpoRetry3.encaminhadoDlq).toBe(true);
    expect(corpoRetry3.evento.estado).toBe("falhou");
    expect(corpoRetry3.evento.ackToken).toBe("ENCAMINHADO_PARA_DLQ");

    // 5. Consulta a Dead Letter Queue (DLQ) e valida quarentena do evento
    const respDlq = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/dlq",
      headers: headersPortal,
    });
    expect(respDlq.statusCode).toBe(200);
    const corpoDlq = JSON.parse(respDlq.body);
    const itemEncontrado = corpoDlq.dlq.find((d: any) => d.eventoOriginalId === eventoId);
    expect(itemEncontrado).toBeDefined();
    expect(itemEncontrado.statusDlq).toBe("em_quarentena");
    expect(itemEncontrado.tentativasRealizadas).toBe(3);

    // Restabelece rede
    await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/rede/simulacao",
      headers: headersPortal,
      payload: { ativa: false },
    });
  });

  it("restabelece conectividade de rede e executa redrive da DLQ com garantia de idempotencia estrita", async () => {
    const app = await criarAppTeste();

    // Garante rede online
    await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/rede/simulacao",
      headers: headersPortal,
      payload: { ativa: false },
    });

    // Executa redrive da Dead Letter Queue
    const respRedrive = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/dlq/redrive",
      headers: headersPortal,
      payload: { todos: true },
    });
    expect(respRedrive.statusCode).toBe(200);
    const corpoRedrive = JSON.parse(respRedrive.body);
    expect(corpoRedrive.ok).toBe(true);
    expect(corpoRedrive.idempotenciaPreservada).toBe(true);

    // Valida status geral da telemetria EDA após restabelecimento
    const respStatus = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/status",
      headers: headersPortal,
    });
    expect(respStatus.statusCode).toBe(200);
    const corpoStatus = JSON.parse(respStatus.body);
    expect(corpoStatus.deadLetterQueueCount).toBe(0); // Quarentena zerada após redrive
    expect(corpoStatus.circuitosInternos.ultraConstrutora.status).toBe("SINCRONIZADO_ONLINE");
  });

  it("executa cenario ponta a ponta automatizado de queda, retencao, DLQ e redrive com idempotencia", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/simular-cenario-indisponibilidade",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.fasesExecutadas.length).toBe(9);
    expect(corpo.resumoExecutivo.retencaoValidada).toBe(true);
    expect(corpo.resumoExecutivo.backoffExponencialComJitterValidado).toBe(true);
    expect(corpo.resumoExecutivo.circuitBreakerValidado).toBe(true);
    expect(corpo.resumoExecutivo.fastFailProtegido).toBe(true);
    expect(corpo.resumoExecutivo.deadLetterQueueValidada).toBe(true);
    expect(corpo.resumoExecutivo.reprocessamentoIdempotenteValidado).toBe(true);
    expect(corpo.resumoExecutivo.zeroPerdaDados).toBe(true);
    expect(corpo.resumoExecutivo.zeroDuplicidades).toBe(true);
    expect(corpo.ackTokenFinal).toContain("ACK-ULTRA_CONSTRUTORA-CONFIRMADO");
  });

  it("valida calculo matematico de backoff exponencial com Full Jitter, Equal Jitter e Decorrelated Jitter", async () => {
    const { calcularBackoffComJitter } = await import("./barramento-eventos-eda-rotas.ts");

    // Full Jitter: tentativa 1 (base 200ms -> teto 200ms)
    const resFull1 = calcularBackoffComJitter(1, { baseMs: 200, maxDelayCapMs: 4000, tipoJitter: "full_jitter" });
    expect(resFull1.delayCalculadoMs).toBeGreaterThanOrEqual(0);
    expect(resFull1.delayCalculadoMs).toBeLessThanOrEqual(200);
    expect(resFull1.tetoExponencialMs).toBe(200);

    // Full Jitter: tentativa 3 (base 200ms * 2^2 = 800ms)
    const resFull3 = calcularBackoffComJitter(3, { baseMs: 200, maxDelayCapMs: 4000, tipoJitter: "full_jitter" });
    expect(resFull3.delayCalculadoMs).toBeGreaterThanOrEqual(0);
    expect(resFull3.delayCalculadoMs).toBeLessThanOrEqual(800);
    expect(resFull3.tetoExponencialMs).toBe(800);

    // Cap de 4000ms respeitado mesmo em retentativas altas (ex: tentativa 10)
    const resFullCap = calcularBackoffComJitter(10, { baseMs: 200, maxDelayCapMs: 4000, tipoJitter: "full_jitter" });
    expect(resFullCap.delayCalculadoMs).toBeLessThanOrEqual(4000);
    expect(resFullCap.tetoExponencialMs).toBe(4000);

    // Equal Jitter: base / 2 + random(0, base / 2)
    const resEqual = calcularBackoffComJitter(2, { baseMs: 200, maxDelayCapMs: 4000, tipoJitter: "equal_jitter" });
    expect(resEqual.delayCalculadoMs).toBeGreaterThanOrEqual(200); // 400/2
    expect(resEqual.delayCalculadoMs).toBeLessThanOrEqual(400);

    // Decorrelated Jitter: sempre >= baseMs e <= capMs
    const resDecorrelated = calcularBackoffComJitter(2, {
      baseMs: 200,
      maxDelayCapMs: 4000,
      tipoJitter: "decorrelated",
    });
    expect(resDecorrelated.delayCalculadoMs).toBeGreaterThanOrEqual(200);
    expect(resDecorrelated.delayCalculadoMs).toBeLessThanOrEqual(4000);
  });

  it("valida maquina de estados do Circuit Breaker: FECHADO -> ABERTO -> Fast-Fail (503) -> RESET", async () => {
    const app = await criarAppTeste();

    // 1. Reseta o circuito para garantir estado FECHADO inicial
    const respResetInicial = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/circuit-breaker/reset",
      headers: headersPortal,
    });
    expect(respResetInicial.statusCode).toBe(200);
    expect(JSON.parse(respResetInicial.body).circuitBreaker.estado).toBe("FECHADO");

    // 2. Consulta telemetria do Circuit Breaker
    const respConsulta = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/circuit-breaker",
      headers: headersPortal,
    });
    expect(respConsulta.statusCode).toBe(200);
    const corpoConsulta = JSON.parse(respConsulta.body);
    expect(corpoConsulta.ok).toBe(true);
    expect(corpoConsulta.circuitBreaker.estado).toBe("FECHADO");
    expect(corpoConsulta.circuitBreaker.limiarFalhasAbertura).toBe(3);
    expect(corpoConsulta.circuitBreaker.politicaBackoff.tipoJitter).toBe("full_jitter");

    // 3. Força abertura do Circuit Breaker (Disparo / Teste de Caos)
    const respDisparar = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/circuit-breaker/disparar",
      headers: headersPortal,
      payload: { motivo: "Teste de resiliencia Fast-Fail automatizado" },
    });
    expect(respDisparar.statusCode).toBe(200);
    const corpoDisparar = JSON.parse(respDisparar.body);
    expect(corpoDisparar.circuitBreaker.estado).toBe("ABERTO");
    expect(corpoDisparar.circuitBreaker.historicoTransicoes[0].motivo).toContain(
      "Teste de resiliencia Fast-Fail automatizado",
    );

    // 4. Valida proteção Fast-Fail: publicação é imediatamente rejeitada com 503
    const respPubBloqueada = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/publicar",
      headers: headersPortal,
      payload: {
        tipo: "nossa_gente.colaborador.demanda_habitacional",
        origem: "nossa_gente",
        destino: "ultra_construtora",
        payload: { colaboradorId: "colab_fastfail_01" },
      },
    });
    expect(respPubBloqueada.statusCode).toBe(503);
    const corpoFastFail = JSON.parse(respPubBloqueada.body);
    expect(corpoFastFail.ok).toBe(false);
    expect(corpoFastFail.fastFail).toBe(true);
    expect(corpoFastFail.codigo).toBe("CIRCUIT_BREAKER_ABERTO");
    expect(corpoFastFail.circuitBreaker.estado).toBe("ABERTO");

    // 5. Verifica se o contador de chamadas bloqueadas foi incrementado
    const respConsultaPosBloqueio = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/eda/circuit-breaker",
      headers: headersPortal,
    });
    const corpoPosBloqueio = JSON.parse(respConsultaPosBloqueio.body);
    expect(corpoPosBloqueio.circuitBreaker.totalChamadasBloqueadasFastFail).toBeGreaterThanOrEqual(1);

    // 6. Reseta o circuito para FECHADO e valida recuperação
    const respResetFinal = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/eda/circuit-breaker/reset",
      headers: headersPortal,
    });
    expect(respResetFinal.statusCode).toBe(200);
    const corpoResetFinal = JSON.parse(respResetFinal.body);
    expect(corpoResetFinal.circuitBreaker.estado).toBe("FECHADO");
    expect(corpoResetFinal.circuitBreaker.falhasConsecutivas).toBe(0);

    // 7. Valida que a rota no barramento principal /api/eda/circuit-breaker também responde
    const respRotaEdaRaiz = await app.inject({
      method: "GET",
      url: "/api/eda/circuit-breaker",
      headers: headersPortal,
    });
    expect(respRotaEdaRaiz.statusCode).toBe(200);
    expect(JSON.parse(respRotaEdaRaiz.body).circuitBreaker.estado).toBe("FECHADO");
  });
});
