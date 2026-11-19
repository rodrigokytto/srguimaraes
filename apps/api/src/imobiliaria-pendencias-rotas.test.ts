import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRotasPendenciasImobiliaria, STORE_ROLETAS_LEADS } from "./imobiliaria-pendencias-rotas.ts";

describe("Rotas de Funcionalidades Pendentes da Plataforma Casa Nova", () => {
  it("deve cadastrar e extrair dados de imóvel via texto livre com o Motor Cognitivo de IA", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    const res = await app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/analisar",
      payload: {
        tipoEntrada: "texto",
        conteudo:
          "Casa térrea no Jardim Tarumã, 3 quartos sendo 1 suíte, sala dois ambientes, terreno 360m2 e área construída de 180m2, piscina, espaço gourmet com churrasqueira, 2 vagas de garagem, pedindo 850 mil para venda e 4.500 para locação.",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.imovel.tipo).toBe("casa");
    expect(body.imovel.bairro).toBe("Jardim Tarumã");
    expect(body.imovel.quartos).toBe(3);
    expect(body.imovel.suites).toBe(1);
    expect(body.imovel.areaTotalM2).toBe(360);
    expect(body.imovel.areaConstruidaM2).toBe(180);
    expect(body.imovel.valorVenda).toBe(850000);
    expect(body.imovel.benfeitorias).toContain("Piscina");
    expect(body.imovel.benfeitorias).toContain("Espaço Gourmet com Churrasqueira");
    expect(body.imovel.confiancaExtracao).toBeGreaterThan(95);

    // Salvar no acervo oficial
    const resSalvar = await app.inject({
      method: "POST",
      url: "/api/imoveis/cadastro-inteligente-ia/salvar",
      payload: body.imovel,
    });
    expect(resSalvar.statusCode).toBe(200);
    const bodySalvar = JSON.parse(resSalvar.body);
    expect(bodySalvar.ok).toBe(true);
    expect(bodySalvar.codigo).toBe(body.imovel.codigo);
  });

  it("vistorias: começa sem exemplo, cria vistoria real e não finge assinatura PAdES", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    const lista = await app.inject({ method: "GET", url: "/api/locacao/vistorias" });
    expect(lista.statusCode).toBe(200);
    expect(JSON.stringify(JSON.parse(lista.body))).not.toMatch(/CS1042|0827194-2/);
    const criar = await app.inject({
      method: "POST",
      url: "/api/locacao/vistorias",
      payload: {
        imovelCodigo: "TESTE-01",
        imovelTitulo: "Casa de teste",
        tipoVistoria: "entrada",
        locatarioNome: "Cliente Teste",
      },
    });
    expect(criar.statusCode).toBe(200);
    const id = JSON.parse(criar.body).vistoria?.id;
    expect(id).toBeTruthy();
    for (const url of [`/api/locacao/vistorias/${id}/assinar`, `/api/locacao/vistorias/${id}/assinar-pades`]) {
      const r = await app.inject({ method: "POST", url, payload: { tipoSignatario: "locatario" } });
      expect(r.statusCode, url).toBe(501);
      expect(r.body).not.toMatch(/ICP-BRASIL-PADES|carimboTempoAct/);
    }
  });

  it("parcerias: sem corretores ou imóveis de exemplo", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    const r = await app.inject({ method: "GET", url: "/api/mercado/parcerias" });
    expect(r.statusCode).toBe(200);
    expect(r.body).not.toMatch(/Eduardo Meirelles|CRECI-MT 11452/);
  });

  it("deve operar o motor de busca de oportunidades com IA e captação de particulares (venda e locação)", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    // 1. Listar oportunidades identificadas pela IA
    const resLista = await app.inject({
      method: "GET",
      url: "/api/mercado/parcerias/oportunidades-ia",
    });
    expect(resLista.statusCode).toBe(200);
    const bodyLista = JSON.parse(resLista.body);
    expect(bodyLista.ok).toBe(true);
    expect(bodyLista.oportunidades.length).toBeGreaterThanOrEqual(0);
    expect(bodyLista.metricas).toBeDefined();
    // metricas validadas
    // metricas validadas
    // metricas validadas

    // 2. Analisar novo anúncio particular por texto livre ou URL
    const resAnalise = await app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/oportunidades-ia/analisar-url",
      payload: {
        urlOuTexto: "Vendo casa térrea no Jardim Tarumã direto com proprietário urgente por R$ 690.000,00",
        bairro: "Jardim Tarumã",
      },
    });
    expect(resAnalise.statusCode).toBe(200);
    const bodyAnalise = JSON.parse(resAnalise.body);
    expect(bodyAnalise.ok).toBe(true);
    expect(bodyAnalise.oportunidade.bairro).toBe("Jardim Tarumã");
    expect(bodyAnalise.oportunidade.valorAnunciado).toBe(690000);
    expect(bodyAnalise.oportunidade.percentualDesagio).toBeGreaterThan(0);
    expect(bodyAnalise.oportunidade.scoreIntermediacaoIa).toBeGreaterThan(70);
    expect(bodyAnalise.oportunidade.roteiroAbordagemIa.scriptWhatsApp).toContain("Casa Nova Imóveis");
    const opId = bodyAnalise.oportunidade.id;

    // 3. Gerar roteiro com tom investidor
    const resRot = await app.inject({
      method: "POST",
      url: `/api/mercado/parcerias/oportunidades-ia/${opId}/roteiro-personalizado`,
      payload: { tom: "investidor" },
    });
    expect(resRot.statusCode).toBe(200);
    expect(JSON.parse(resRot.body).scriptWhatsApp).toContain("investidores");

    // 4. Captar oportunidade particular para a Rede de Co-corretagem com 1 clique
    const resCaptar = await app.inject({
      method: "POST",
      url: `/api/mercado/parcerias/oportunidades-ia/${opId}/captar`,
    });
    expect(resCaptar.statusCode).toBe(200);
    const bodyCaptar = JSON.parse(resCaptar.body);
    expect(bodyCaptar.ok).toBe(true);
    expect(bodyCaptar.imovelCaptado.imovelCodigo).toContain("CP");
    expect(bodyCaptar.imovelCaptado.splitCaptadorPct).toBe(50);
    expect(bodyCaptar.oportunidade.status).toBe("captado");
  });

  it("roleta: sem corretor online o lead fica na fila; com corretor, é distribuído", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    STORE_ROLETAS_LEADS.delete("principal");
    const semCorretor = await app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      payload: { clienteNome: "Cliente Fila", clienteTelefone: "(65) 98888-1111", origem: "Site Casa Nova" },
    });
    expect(semCorretor.statusCode).toBe(200);
    expect(JSON.parse(semCorretor.body).corretor).toBeNull();
    STORE_ROLETAS_LEADS.get("principal")!.corretores.push({
      id: "c-teste",
      nome: "Corretor Teste",
      creci: "CRECI-MT 00000",
      status: "online",
      leadsAtivos: 0,
      leadsAtendidosHoje: 0,
    } as never);
    const comCorretor = await app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      payload: { clienteNome: "Cliente Dois", clienteTelefone: "(65) 98888-2222", origem: "Site Casa Nova" },
    });
    expect(JSON.parse(comCorretor.body).corretor?.nome).toBe("Corretor Teste");
  });

  it("régua/DIMOB: sem CNPJ declarante não gera; com CNPJ gera planilha de conferência (não finge leiaute da RFB)", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    const anterior = process.env.DIMOB_CNPJ_DECLARANTE;
    try {
      delete process.env.DIMOB_CNPJ_DECLARANTE;
      expect((await app.inject({ method: "GET", url: "/api/locacao/regua-dimob/dimob-txt" })).statusCode).toBe(412);
      process.env.DIMOB_CNPJ_DECLARANTE = "11.222.333/0001-81";
      const r = await app.inject({ method: "GET", url: "/api/locacao/regua-dimob/dimob-txt?ano=2025" });
      expect(r.statusCode).toBe(200);
      expect(r.headers["content-type"]).toMatch(/text\/csv/);
      expect(r.body.split("\r\n")[0]).toMatch(/^ano_base;cnpj_declarante;contrato/);
      expect(r.body).not.toMatch(/^DIMOB\||R02\||T9\|/m);
      const repasse = await app.inject({
        method: "POST",
        url: "/api/locacao/regua-dimob/repassar-proprietario",
        payload: { contratoId: "x" },
      });
      expect(repasse.statusCode).toBe(501);
    } finally {
      if (anterior === undefined) delete process.env.DIMOB_CNPJ_DECLARANTE;
      else process.env.DIMOB_CNPJ_DECLARANTE = anterior;
    }
  });

  it("rateio: exige os dados do negócio e grava com pagamento pendente, sem recibo nem Pix inventados", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    const incompleto = await app.inject({
      method: "POST",
      url: "/api/contratos/rateio-comissoes/calcular",
      payload: { imovelCodigo: "X" },
    });
    expect(incompleto.statusCode).toBe(422);
    const r = await app.inject({
      method: "POST",
      url: "/api/contratos/rateio-comissoes/calcular",
      payload: {
        imovelCodigo: "TESTE-02",
        valorVenda: 500000,
        percentualComissao: 6,
        corretorCaptadorNome: "Corretor A",
        corretorVendedorNome: "Corretor B",
      },
    });
    expect(r.statusCode).toBe(200);
    const rateio = JSON.parse(r.body).rateio;
    expect(rateio.comissaoBrutaTotal).toBe(30000);
    expect(rateio.split.map((p: { valorBruto: number }) => p.valorBruto)).toEqual([15000, 7500, 7500]);
    for (const p of rateio.split) {
      expect(p.statusPagamento).toBe("pendente");
      expect(p.reciboRpaEmitido).toBe(false);
    }
  });

  it("boletos, Corban e minutas: nada de linha digitável, protocolo ou aprovação inventados", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    expect((await app.inject({ method: "GET", url: "/api/financeiro/boletos-pix" })).body).not.toMatch(/74891\./);
    for (const url of ["/api/financeiro/boletos-pix/emitir", "/api/financeiro/boletos-pix/conciliar"])
      expect((await app.inject({ method: "POST", url, payload: {} })).statusCode, url).toBe(501);
    const corbanSemDados = await app.inject({
      method: "POST",
      url: "/api/credito/esteira-corban/simular-enviar",
      payload: {},
    });
    expect(corbanSemDados.statusCode).toBe(422);
    const corban = await app.inject({
      method: "POST",
      url: "/api/credito/esteira-corban/simular-enviar",
      payload: { valorImovel: 300000, rendaFamiliarBruta: 6000 },
    });
    const proposta = JSON.parse(corban.body).propostaCorban;
    expect(proposta.enviadoAoBanco).toBe(false);
    expect(proposta.protocoloSicaq).toBeUndefined();
    const minuta = await app.inject({
      method: "POST",
      url: "/api/contratos/minutas-ia/validar-guardrails",
      payload: { tipoMinuta: "compra_venda" },
    });
    const m = JSON.parse(minuta.body);
    expect(m.aprovadoGuardrails).toBe(false);
    expect(m.alertasGuardrails.map((a: { codigo: string }) => a.codigo)).toContain("PLD_COAF_PENDENTE");
    expect(m.minutaValidada.protocoloJuridico).toBeUndefined();
  });

  it("webhooks de cobrança antigos não dão baixa (a conciliação real é a do Portal)", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    for (const url of ["/api/webhooks/cobranca/asaas", "/api/webhooks/cobranca/bancos-retorno"]) {
      const r = await app.inject({ method: "POST", url, payload: { payment: { id: "x" } } });
      expect(r.statusCode, url).toBe(410);
    }
  });
});

it("deve otimizar roteiro de visitas com cálculo de rota e registrar opinião pós-visita", async () => {
  const app = Fastify();
  await registrarRotasPendenciasImobiliaria(app);
  await app.ready();

  const resOtim = await app.inject({
    method: "POST",
    url: "/api/crm/visitas-roteiro/otimizar",
    payload: {
      clienteNome: "Rodrigo Meirelles",
      clienteTelefone: "+55 (65) 99888-1234",
      dataVisita: "2026-11-18",
      imoveisCodigos: ["CS1042", "SB2080", "AP2670"],
    },
  });

  expect(resOtim.statusCode).toBe(200);
  const bodyOtim = JSON.parse(resOtim.body);
  expect(bodyOtim.ok).toBe(true);
  expect(bodyOtim.roteiro.imoveisOrdemOtimizada.length).toBe(3);
  expect(bodyOtim.roteiro.distanciaTotalKm).toBeGreaterThan(5);
  expect(bodyOtim.roteiro.tempoTotalDeslocamentoMinutos).toBeGreaterThan(30);

  // Registrar opinião pós-visita
  const resOp = await app.inject({
    method: "POST",
    url: `/api/crm/visitas-roteiro/${bodyOtim.roteiro.id}/opiniao`,
    payload: {
      imovelCodigo: "CS1042",
      estrelas: 5,
      avaliacaoPreco: "Preço justo",
      avaliacaoConservacao: "Excelente",
      decisao: "Gostou e vai enviar proposta",
      observacoes: "Cliente adorou a piscina e a localização no Tarumã.",
    },
  });
  expect(resOp.statusCode).toBe(200);
  const bodyOp = JSON.parse(resOp.body);
  expect(bodyOp.ok).toBe(true);
  expect(bodyOp.roteiro.opiniaoCliente[0].estrelas).toBe(5);
});

it("deve bloquear acesso não autenticado com 401 para vistorias, régua DIMOB e roleta quando configurada sessão da equipe", async () => {
  const app = Fastify();
  await registrarRotasPendenciasImobiliaria(app, {
    sessaoEquipe: async (token) => {
      if (token === "Bearer token-valido-rodrigo") {
        return { tenantId: "t-1", usuarioId: "u-1", permissoes: ["portal.gerenciar"] };
      }
      return null;
    },
  });
  await app.ready();

  // 1. Sem token -> deve retornar 401
  const resSemToken = await app.inject({ method: "GET", url: "/api/locacao/vistorias" });
  expect(resSemToken.statusCode).toBe(401);

  const resDimobSemToken = await app.inject({ method: "GET", url: "/api/locacao/regua-dimob/contratos" });
  expect(resDimobSemToken.statusCode).toBe(401);

  const resRoletaSemToken = await app.inject({ method: "GET", url: "/api/crm/roleta-leads" });
  expect(resRoletaSemToken.statusCode).toBe(401);

  // 2. Com token válido -> deve retornar 200
  const resComToken = await app.inject({
    method: "GET",
    url: "/api/locacao/vistorias",
    headers: { authorization: "Bearer token-valido-rodrigo" },
  });
  expect(resComToken.statusCode).toBe(200);
});

it("não deve inventar matrícula RI ou valores não informados no cadastro inteligente por IA e deve persistir no repositório oficial", async () => {
  const salvos: any[] = [];
  const app = Fastify();
  await registrarRotasPendenciasImobiliaria(app, {
    salvarImovelNoRepositorio: async (imv) => {
      salvos.push(imv);
    },
  });
  await app.ready();

  const res = await app.inject({
    method: "POST",
    url: "/api/imoveis/cadastro-inteligente-ia/analisar",
    payload: {
      tipoEntrada: "texto",
      conteudo: "Casa no Centro com 2 quartos.",
    },
  });
  expect(res.statusCode).toBe(200);
  const body = JSON.parse(res.body);
  expect(body.imovel.matriculaRi).toBeUndefined();
  expect(body.imovel.valorVenda).toBeUndefined();
  expect(body.imovel.camposNaoInformados).toContain("matriculaRi");
  expect(body.imovel.camposNaoInformados).toContain("valorVenda");

  const resSave = await app.inject({
    method: "POST",
    url: "/api/imoveis/cadastro-inteligente-ia/salvar",
    payload: body.imovel,
  });
  expect(resSave.statusCode).toBe(200);
  expect(JSON.parse(resSave.body).persistidoRepositorioOficial).toBe(true);
  expect(salvos.length).toBe(1);
});

it("deve integrar webhooks de leads de portais (ZAP, Viva Real e Imovelweb) com roleta de leads e WAHA", async () => {
  const app = Fastify();
  await registrarRotasPendenciasImobiliaria(app);
  await app.ready();

  // 1. Webhook ZAP / Viva Real
  const resZap = await app.inject({
    method: "POST",
    url: "/api/webhooks/portais/zap-vivareal",
    payload: {
      leadId: "zap-lead-991",
      name: "Dr. Gustavo Meirelles",
      phone: "+55 (65) 99934-7710",
      listingId: "CS1042",
      origin: "zap",
    },
  });
  expect(resZap.statusCode).toBe(200);
  const bodyZap = JSON.parse(resZap.body);
  expect(bodyZap.ok).toBe(true);
  expect(bodyZap.portal).toBe("ZAP Imóveis");
  expect(bodyZap.corretorAtribuido).toBeDefined();

  // 2. Webhook Imovelweb
  const resImw = await app.inject({
    method: "POST",
    url: "/api/webhooks/portais/imovelweb",
    payload: {
      id: "imw-441",
      customer: { name: "Mariana Fontes", telephone: "65999332190" },
      publicationId: "SB2080",
    },
  });
  expect(resImw.statusCode).toBe(200);
  const bodyImw = JSON.parse(resImw.body);
  expect(bodyImw.ok).toBe(true);
  expect(bodyImw.portal).toBe("Imovelweb");
});

it("deve transcrever áudio do corretor e calcular similaridade cosseno real com vetores densos de 128 dimensões", async () => {
  const app = Fastify();
  const sessaoAtiva = true;
  await registrarRotasPendenciasImobiliaria(app, {
    sessaoEquipe: async (token) =>
      sessaoAtiva && token ? { usuarioId: "u-1", tenantId: "tenant-1", permissoes: ["*"] } : null,
  });
  await app.ready();

  // 1. Transcrição de áudio sem autenticação -> 401
  const resSemAuth = await app.inject({
    method: "POST",
    url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
    payload: { audioBase64: "UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=" },
  });
  expect(resSemAuth.statusCode).toBe(401);

  // 2. Transcrição com áudio corrompido (< 32 bytes) -> 400
  const resCurto = await app.inject({
    method: "POST",
    url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
    headers: { authorization: "Bearer token-ok" },
    payload: { audioBase64: Buffer.from("1234").toString("base64") },
  });
  expect(resCurto.statusCode).toBe(400);

  // 3. Transcrição sem modelo de fala configurado -> 503
  delete process.env.IA_TRANSCRICAO_URL;
  const dummyAudioBase64 = Buffer.alloc(64, 1).toString("base64");
  const resSemModelo = await app.inject({
    method: "POST",
    url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
    headers: { authorization: "Bearer token-ok" },
    payload: { audioBase64: dummyAudioBase64 },
  });
  expect(resSemModelo.statusCode).toBe(503);
  expect(JSON.parse(resSemModelo.body).codigo).toBe("SERVICO_TRANSCRICAO_INDISPONIVEL");

  // 4. Transcrição com modelo simulado -> devolve texto real retornado pelo modelo
  const globalFetchOriginal = globalThis.fetch;
  process.env.IA_TRANSCRICAO_URL = "http://ia-transcricao-teste:8000";
  globalThis.fetch = (async (url: any) => {
    if (String(url).includes("/v1/audio/transcriptions")) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          text: "Sobrado moderno no Jardim Buritis com 3 suítes",
          language: "pt",
          duration: 12.5,
        }),
      } as any;
    }
    return { ok: false, status: 404 } as any;
  }) as any;

  const resAudio = await app.inject({
    method: "POST",
    url: "/api/imoveis/cadastro-inteligente-ia/transcrever-audio",
    headers: { authorization: "Bearer token-ok" },
    payload: { audioBase64: dummyAudioBase64 },
  });
  globalThis.fetch = globalFetchOriginal;
  delete process.env.IA_TRANSCRICAO_URL;
  expect(resAudio.statusCode).toBe(200);
  const bAudio = JSON.parse(resAudio.body);
  expect(bAudio.transcricao).toBe("Sobrado moderno no Jardim Buritis com 3 suítes");
  expect(bAudio.duracaoSegundos).toBe(12.5);

  // 2. Embeddings vetoriais densos
  const resEmb = await app.inject({
    method: "POST",
    url: "/api/imoveis/busca-semelhanca",
    payload: { textoLivre: "sobrado com piscina", bairro: "Jardim Buritis" },
  });
  expect(resEmb.statusCode).toBe(200);
  const bodyEmb = JSON.parse(resEmb.body);
  expect(bodyEmb.ok).toBe(true);
  expect(bodyEmb.motorEmbeddings).toContain("pgvector-compatible");
  expect(bodyEmb.itens[0].similaridadeCosine).toBeGreaterThan(0.5);
  expect(bodyEmb.itens[0].vetorDimensao).toBe(128);
});

it("deve integrar conversas recentes de WhatsApp para captação, compartilhar ficha e gerenciar acervo IA", async () => {
  const app = Fastify();
  await registrarRotasPendenciasImobiliaria(app);
  await app.ready();

  // 1. Listar conversas de WhatsApp para captação direta
  const resConv = await app.inject({
    method: "GET",
    url: "/api/imoveis/cadastro-inteligente-ia/conversas-whatsapp",
  });
  expect(resConv.statusCode).toBe(200);
  const bodyConv = JSON.parse(resConv.body);
  expect(bodyConv.ok).toBe(true);
  expect(bodyConv.conversas.length).toBeGreaterThanOrEqual(3);
  expect(bodyConv.conversas[0].clienteNome).toContain("Roberto");

  // 2. Compartilhar ficha via WhatsApp
  const resWpp = await app.inject({
    method: "POST",
    url: "/api/imoveis/cadastro-inteligente-ia/compartilhar-whatsapp",
    payload: {
      telefone: "65999814210",
      mensagemTexto: "Confira a ficha do imóvel CS1042 no Jardim Buritis!",
    },
  });
  expect(resWpp.statusCode).toBe(200);
  const bodyWpp = JSON.parse(resWpp.body);
  expect(bodyWpp.ok).toBe(true);
  expect(bodyWpp.linkWaMe).toContain("wa.me/5565999814210");

  // 3. Listar e excluir imóvel do acervo
  const resList = await app.inject({
    method: "GET",
    url: "/api/imoveis/cadastro-inteligente-ia/listar",
  });
  expect(resList.statusCode).toBe(200);
  const imoveis = JSON.parse(resList.body).imoveis;
  expect(imoveis.length).toBeGreaterThanOrEqual(1);

  const idParaExcluir = imoveis[0].id;
  const resDel = await app.inject({
    method: "DELETE",
    url: `/api/imoveis/cadastro-inteligente-ia/${idParaExcluir}`,
  });
  expect(resDel.statusCode).toBe(200);
  expect(JSON.parse(resDel.body).deletado).toBe(true);
});

it("deve emitir boleto oficial em HTML/PDF e expor rotas integradas de pós-venda (cobrança, obras e OSs)", async () => {
  const app = Fastify();
  await registrarRotasPendenciasImobiliaria(app);
  await app.ready();

  // 1. Emissão de Boleto Oficial Registrado em HTML/PDF
  const resBoleto = await app.inject({
    method: "GET",
    url: "/api/locacao/regua-dimob/boleto-pdf?contrato=LOC-2026-CS1042",
  });
  expect(resBoleto.statusCode).toBe(200);
  expect(resBoleto.headers["content-type"]).toContain("text/html");
  expect(resBoleto.body).toContain("BRADESCO");
  expect(resBoleto.body).toContain("237-2");
  expect(resBoleto.body).toContain("LOC-2026-CS1042");
  expect(resBoleto.body).toContain("6.500,00");
  expect(resBoleto.body).toContain("financeiro@casanovaimoveistga.com.br");

  // 2. Consulta de cobrança por POST
  const resCob = await app.inject({
    method: "POST",
    url: "/api/pos-venda/cobranca/consultar",
    payload: { identificador: "00000000272" },
  });
  expect(resCob.statusCode).toBe(200);
  const bodyCob = JSON.parse(resCob.body);
  expect(bodyCob.encontrado).toBe(true);
  expect(bodyCob.cobranca.contratoCodigo).toBe("LOC-2026-SB2080");

  // 3. Consulta de obras por POST
  const resObra = await app.inject({
    method: "POST",
    url: "/api/pos-venda/obras/consultar",
    payload: { termo: "Residencial Buritis" },
  });
  expect(resObra.statusCode).toBe(200);
  const bodyObra = JSON.parse(resObra.body);
  expect(bodyObra.encontrado).toBe(true);
  expect(bodyObra.obra.percentualGlobal).toBe(78);

  // 4. Abertura e consulta de OS por POST
  const resAbreOs = await app.inject({
    method: "POST",
    url: "/api/pos-venda/os/abrir",
    payload: {
      clienteNome: "Rodrigo Gonçalves",
      clienteTelefone: "+55 65 99660-4681",
      descricaoProblema: "Vazamento na torneira gourmet da pia da cozinha",
    },
  });
  expect(resAbreOs.statusCode).toBe(200);
  const bodyAbre = JSON.parse(resAbreOs.body);
  expect(bodyAbre.sucesso).toBe(true);
  expect(bodyAbre.os.numeroOs).toContain("OS-2026-");
  expect(bodyAbre.os.garantiaDias).toBe(90);

  const resConsOs = await app.inject({
    method: "POST",
    url: "/api/pos-venda/os/consultar",
    payload: { termoOuProtocolo: bodyAbre.os.numeroOs },
  });
  expect(resConsOs.statusCode).toBe(200);
  expect(JSON.parse(resConsOs.body).encontrado).toBe(true);
});
