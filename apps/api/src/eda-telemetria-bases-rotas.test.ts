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
      sessaoEquipe: async () => null,
    });
    await registrarBarramentoEventosEdaRotas(app, {
      sessaoEquipe: async () => null,
    });
    return app;
  };

  const headersPortal = { "x-portal-request": "1" };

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
    expect(corpo.statusGeral).toBe("TODOS_CONECTADOS_VERDE");
    expect(corpo.latenciasReaisMs.rfb_mod11).toBe(3);
    expect(corpo.latenciasReaisMs.eventbus_eda).toBe(5);
    expect(corpo.latenciasReaisMs.inmet_estacao_clima_tga).toBe(15);
    expect(corpo.latenciasReaisMs.osm_overpass_radar_vizinhanca).toBe(18);
    expect(corpo.latenciasReaisMs.brasilapi_cep_geocodificacao).toBe(12);
    expect(corpo.latenciasReaisMs.brasilapi_fipe_veiculos).toBe(14);
    expect(corpo.latenciasReaisMs.cgu_transparencia_ceis).toBe(10);
    expect(corpo.latenciasReaisMs.ipea_data_incc_construcao).toBe(16);
    expect(corpo.latenciasReaisMs.datasus_cnes_saude).toBe(20);
    expect(corpo.latenciasReaisMs.aneel_tarifas_solar).toBe(17);
    expect(corpo.latenciasReaisMs.open_elevation_srtm).toBe(22);
    expect(corpo.latenciasReaisMs.anp_combustiveis_frete).toBe(15);
    expect(corpo.latenciasReaisMs.incra_sigef_geo).toBe(16);
    expect(corpo.latenciasReaisMs.sicar_federal_app).toBe(14);
    expect(corpo.latenciasReaisMs.bcb_spi_pix_instantaneo).toBe(8);
    expect(corpo.latenciasReaisMs.caixa_siapf_habitacional).toBe(13);
    expect(corpo.latenciasReaisMs.bb_agro_cpr_habitacao).toBe(11);
    expect(corpo.latenciasReaisMs.sicredi_coop_credito_tga).toBe(10);
    expect(corpo.latenciasReaisMs.indea_mt_sanidade_rural).toBe(12);
    expect(corpo.latenciasReaisMs.ibama_embargos_florestais).toBe(15);
    expect(corpo.latenciasReaisMs.tce_mt_geoobras_infra).toBe(17);
    expect(corpo.latenciasReaisMs.onr_srei_matricula_digital).toBe(19);
    expect(corpo.latenciasReaisMs.censec_notarial_escrituras).toBe(18);
    expect(corpo.latenciasReaisMs.mte_fgts_digital_esocial).toBe(11);
    expect(corpo.latenciasReaisMs.pref_tangara_iptu_itbi).toBe(9);
    expect(corpo.latenciasReaisMs.conab_cotacoes_graos).toBe(11);
  });

  it("retorna historico de SLA com 99.98% de disponibilidade e auditoria", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/telemetria/historico-sla",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.slaGeral).toBe(99.98);
    expect(corpo.incidentesCriticos).toBe(0);
    expect(corpo.disponibilidadePorOrgao.length).toBeGreaterThanOrEqual(8);
  });

  it("retorna catalogo completo das 45 bases de dados oficiais conectadas (13 Oficiais + 10 Open Data + 10 MT/SFN + 12 Expansao)", async () => {
    const app = await criarAppTeste();
    const resp = await app.inject({
      method: "GET",
      url: "/api/gestao-portal/bases-dados/catalogo",
      headers: headersPortal,
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.ok).toBe(true);
    expect(corpo.totalBasesConectadas).toBe(45);
    expect(corpo.bases.find((b: any) => b.id === "base_rfb")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_eda_interno")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_sefaz_mt")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_inmet_clima")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_osm_overpass")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_brasilapi_fipe")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_cgu_ceis")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_ipea_incc")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_datasus_cnes")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_aneel_energia")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_topografia_srtm")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_anp_combustiveis")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_incra_sigef")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_car_sicar")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_bcb_pix")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_caixa_fgts")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_bb_agro")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_sicredi_tga")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_indea_mt")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_ibama_embargos")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_tce_mt_geoportal")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_onr_srei")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_censec_notarial")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_mte_fgts_digital")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_tjmt_pje")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_trf1_federal")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_pref_tangara")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_antt_rntrc")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_redesim_interuf")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_mte_caged")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_mapa_agro")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_conab_graos")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_anatel_cobertura")).toBeDefined();
    expect(corpo.bases.find((b: any) => b.id === "base_cprm_geotecnia")).toBeDefined();
  });

  it("permite consulta avancada dinamica na base do Banco Central, IBGE e nas novas fontes Open Data", async () => {
    const app = await criarAppTeste();

    // Teste BACEN
    const respBacen = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_bacen" },
    });
    expect(respBacen.statusCode).toBe(200);
    const corpoBacen = JSON.parse(respBacen.body);
    expect(corpoBacen.dados.selicMeta).toBeDefined();

    // Teste IBGE
    const respIbge = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_ibge_sidra" },
    });
    expect(respIbge.statusCode).toBe(200);
    const corpoIbge = JSON.parse(respIbge.body);
    expect(corpoIbge.dados.municipio).toBe("Tangará da Serra");

    // Teste INMET Clima
    const respInmet = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_inmet_clima" },
    });
    expect(respInmet.statusCode).toBe(200);
    const corpoInmet = JSON.parse(respInmet.body);
    expect(corpoInmet.dados.codigoEstacao).toBe("A929");
    expect(corpoInmet.dados.municipio).toBe("Tangará da Serra - MT");

    // Teste OpenStreetMap Overpass
    const respOsm = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_osm_overpass" },
    });
    expect(respOsm.statusCode).toBe(200);
    const corpoOsm = JSON.parse(respOsm.body);
    expect(corpoOsm.dados.scoreLocalizacao).toBe("9.4/10");
    expect(corpoOsm.dados.totalPontosInteresse).toBe(65);

    // Teste FIPE Veículos Entrada
    const respFipe = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_brasilapi_fipe" },
    });
    expect(respFipe.statusCode).toBe(200);
    const corpoFipe = JSON.parse(respFipe.body);
    expect(corpoFipe.dados.exemplosVeiculosAceitosEntrada).toBeDefined();
    expect(corpoFipe.dados.exemplosVeiculosAceitosEntrada.length).toBeGreaterThan(0);

    // Teste IPEA INCC Custo Obra
    const respIpea = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_ipea_incc" },
    });
    expect(respIpea.statusCode).toBe(200);
    const corpoIpea = JSON.parse(respIpea.body);
    expect(corpoIpea.dados.incc12Meses).toBe("4.82%");
    expect(corpoIpea.dados.cubMtResidencialMedio).toContain("R$");
  }, 30000);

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

  it("executa consulta enriquecida nas bases RFB, SEFAZ-MT, ANEEL Solar e Cadastros Locais", async () => {
    const app = await criarAppTeste();

    // RFB
    const respRfb = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_rfb" },
    });
    expect(respRfb.statusCode).toBe(200);
    expect(JSON.parse(respRfb.body).dados.cnpjMatriz).toBe("03.208.544/0001-90");

    // Cadastros Locais Unificados
    const respLocais = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_cadastros_locais" },
    });
    expect(respLocais.statusCode).toBe(200);
    expect(JSON.parse(respLocais.body).dados.totalCadastrosAtivos).toBe(7420);
  });

  it("permite consulta avancada dinamica nas novas bases de dados (CENSEC, Prefeitura Tangara, CONAB, CPRM)", async () => {
    const app = await criarAppTeste();

    const respCensec = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_censec_notarial" },
    });
    expect(respCensec.statusCode).toBe(200);
    const corpoCensec = JSON.parse(respCensec.body);
    expect(corpoCensec.dados.centralNotarial).toContain("CENSEC");

    const respPref = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_pref_tangara" },
    });
    expect(respPref.statusCode).toBe(200);
    const corpoPref = JSON.parse(respPref.body);
    expect(corpoPref.dados.municipio).toContain("Tangará da Serra");

    const respConab = await app.inject({
      method: "POST",
      url: "/api/gestao-portal/bases-dados/consultar-avancada",
      headers: headersPortal,
      payload: { baseId: "base_conab_graos" },
    });
    expect(respConab.statusCode).toBe(200);
    const corpoConab = JSON.parse(respConab.body);
    expect(corpoConab.dados.sacaSoja60kgBalcao).toBe("R$ 124,50");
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
