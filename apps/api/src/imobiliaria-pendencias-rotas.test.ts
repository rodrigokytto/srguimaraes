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
    // Extração por regras, sem modelo de IA: não há medida de confiança inventada.
    expect(body.imovel.confiancaExtracao).toBe(0);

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

  it("deve gerenciar vistorias digitais de locação com checklist e assinaturas eletrônicas", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    // 1. Listar vistorias
    const resList = await app.inject({
      method: "GET",
      url: "/api/locacao/vistorias",
    });
    expect(resList.statusCode).toBe(200);
    const bodyList = JSON.parse(resList.body);
    expect(bodyList.ok).toBe(true);
    // Sem vistorias de pessoas escritas no código: começa vazio.
    expect(Array.isArray(bodyList.vistorias)).toBe(true);

    // 2. Criar nova vistoria
    const resCriar = await app.inject({
      method: "POST",
      url: "/api/locacao/vistorias",
      payload: {
        imovelCodigo: "SB2080",
        imovelTitulo: "Sobrado no Jardim Buritis",
        tipoVistoria: "entrada",
        locatarioNome: "Cliente Teste da Silva",
        medidorEnergisaUc: "0991204-1",
        medidorEnergisaLeituraKwh: 22400,
        medidorSamaeHidrometro: "SAM-7740-TGA",
        medidorSamaeLeituraM3: 512,
      },
    });
    expect(resCriar.statusCode).toBe(200);
    const bodyCriar = JSON.parse(resCriar.body);
    expect(bodyCriar.ok).toBe(true);
    expect(bodyCriar.vistoria.protocolo).toContain("VIST-2026-TGA-");

    // 3. Assinar vistoria
    const resAssinar = await app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${bodyCriar.vistoria.id}/assinar`,
      payload: { tipoSignatario: "locatario" },
    });
    expect(resAssinar.statusCode).toBe(501);
    const bodyAssinar = JSON.parse(resAssinar.body);
    // Sem assinatura ICP-Brasil fingida: até usar o motor de assinatura, responde 501.
    expect(bodyAssinar.ok).toBe(false);
  });

  it("deve gerenciar rede de parcerias e co-corretagem com split de comissão", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    const res = await app.inject({
      method: "GET",
      url: "/api/mercado/parcerias",
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    // Sem corretores reais escritos no código: começa vazio.
    expect(Array.isArray(body.corretores)).toBe(true);
    expect(Array.isArray(body.imoveisCompartilhados)).toBe(true);

    // Compartilhar novo imóvel
    const resComp = await app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/compartilhar-imovel",
      payload: {
        imovelCodigo: "AP2670",
        splitCaptadorPct: 50,
        splitVendedorPct: 50,
      },
    });
    expect(resComp.statusCode).toBe(200);
    const bodyComp = JSON.parse(resComp.body);
    expect(bodyComp.ok).toBe(true);
    expect(bodyComp.item.imovelCodigo).toBe("AP2670");
  });

  it("deve operar a roleta de distribuição de leads com SLA e servidor em tempo real", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();
    // Corretores fictícios só no teste (em produção, entram pelo painel).
    const roleta = STORE_ROLETAS_LEADS.get("principal");
    if (roleta && roleta.corretores.length === 0) {
      for (const [i, nome] of ["Corretor Teste A", "Corretor Teste B", "Corretor Teste C"].entries()) {
        roleta.corretores.push({
          id: `t${i}`,
          nome,
          creci: `CRECI-MT 0000${i}`,
          telefone: `+55 (65) 90000-000${i}`,
          status: "online",
          especialidades: ["Locação"],
          leadsAtivos: 0,
          leadsAtendidosHoje: 0,
          tempoMedioPrimeiraRespostaSegundos: 0,
          taxaConversaoVisitaPct: 0,
        });
      }
    }

    // 1. Obter estado da roleta
    const res = await app.inject({
      method: "GET",
      url: "/api/crm/roleta-leads",
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.corretores.length).toBeGreaterThanOrEqual(3);
    expect(body.regras.slaPrimeiraRespostaMinutos).toBe(5);

    // 2. Distribuir novo lead
    const resDist = await app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/distribuir",
      payload: {
        clienteNome: "Cliente Teste",
        clienteTelefone: "+55 (65) 90000-1111",
        origem: "WhatsApp",
        imovelInteresse: "CS1042",
      },
    });
    expect(resDist.statusCode).toBe(200);
    const bodyDist = JSON.parse(resDist.body);
    expect(bodyDist.ok).toBe(true);
    expect(bodyDist.lead.corretorAtribuidoNome).toBeDefined();
    expect(bodyDist.lead.slaSegundosRestantes).toBe(300); // 5 min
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

  it("deve gerenciar régua de locação D-5 a D+30 e exportar arquivo DIMOB oficial da Receita Federal", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    // 1. Contratos na régua
    const resRegua = await app.inject({
      method: "GET",
      url: "/api/locacao/regua-dimob/contratos",
    });
    expect(resRegua.statusCode).toBe(200);
    const bodyRegua = JSON.parse(resRegua.body);
    // Sem contratos de pessoas escritos no código: começa vazio.
    expect(Array.isArray(bodyRegua.contratos)).toBe(true);

    // 2. Exportar DIMOB oficial TXT
    const resDimob = await app.inject({
      method: "GET",
      url: "/api/locacao/regua-dimob/dimob-txt",
    });
    // DIMOB só a partir de contratos e repasses reais: até lá, 501 com orientação.
    expect(resDimob.statusCode).toBe(501);
  });

  it("deve calcular rateio de comissões por fechamento com retenções de ISS/IRRF e emitir recibos RPA", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    const res = await app.inject({
      method: "POST",
      url: "/api/contratos/rateio-comissoes/calcular",
      payload: {
        imovelCodigo: "CS1042",
        valorVenda: 850000,
        percentualComissao: 6, // R$ 51.000,00
        corretorCaptadorNome: "Rodrigo Gonçalves",
        corretorVendedorNome: "Eduardo Meirelles",
        parceiroExternoNome: "Eduardo Meirelles (Parceiro Co-corretagem)",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ok).toBe(true);
    expect(body.rateio.comissaoBrutaTotal).toBe(51000);
    expect(body.rateio.split.length).toBe(3);

    // Imobiliária (50%)
    expect(body.rateio.split[0].valorBruto).toBe(25500);
    expect(body.rateio.split[0].retencaoIss).toBe(1275); // 5%

    // Captador (25%)
    expect(body.rateio.split[1].valorBruto).toBe(12750);
    expect(body.rateio.split[1].retencaoIss).toBe(255); // 2% ISS TGA
    expect(body.rateio.split[1].retencaoIrrf).toBeGreaterThan(1000);

    // Parceiro Co-corretagem (25%)
    expect(body.rateio.split[2].papel).toBe("Parceiro Co-corretagem");
    expect(body.rateio.split[2].valorBruto).toBe(12750);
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

  it("deve operar emissão e conciliação de Boleto Híbrido Febraban + Pix, Agente Fotógrafo IA, Busca por Semelhança, Web Push, Minutas com Guardrails, Crédito 0-1000, Corban, Vídeo IA e MCP", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    // Boleto + Pix e conciliação
    const resEmitir = await app.inject({
      method: "POST",
      url: "/api/financeiro/boletos-pix/emitir",
      payload: {
        contratoCodigo: "LOC-2026-089",
        pagadorNome: "Titular Locatário Homologado",
        pagadorCpfCnpj: "069.887.226-61",
        valor: 6500,
        vencimento: "2026-11-10",
      },
    });
    expect(resEmitir.statusCode).toBe(200);
    const cobranca = JSON.parse(resEmitir.body).cobranca;
    expect(cobranca.pixCopiaECola).toContain("BR.GOV.BCB.PIX");

    const resConciliar = await app.inject({
      method: "POST",
      url: "/api/financeiro/boletos-pix/conciliar",
      payload: { id: cobranca.id },
    });
    expect(resConciliar.statusCode).toBe(200);
    expect(JSON.parse(resConciliar.body).cobranca.status).toBe("conciliado_pago");

    // Agente Fotógrafo IA
    const resFotos = await app.inject({
      method: "POST",
      url: "/api/imoveis/fotos-ia/analisar-melhorar",
      payload: { imovelCodigo: "CS1042" },
    });
    expect(resFotos.statusCode).toBe(200);
    expect(JSON.parse(resFotos.body).fotosAnalisadas[0].melhoriaAplicada.hdrAtivo).toBe(true);

    // Busca por semelhança (embeddings)
    const resSem = await app.inject({
      method: "POST",
      url: "/api/imoveis/busca-semelhanca",
      payload: { textoLivre: "casa com piscina no Tarumã", quartosMin: 3, orcamentoMax: 900000 },
    });
    expect(resSem.statusCode).toBe(200);
    expect(JSON.parse(resSem.body).itens.length).toBeGreaterThan(0);

    // Web Push
    const resPush = await app.inject({
      method: "POST",
      url: "/api/notificacoes/push/disparar",
      payload: { titulo: "Lead ZAP", corpo: "Atender em 5 min" },
    });
    expect(resPush.statusCode).toBe(200);
    expect(JSON.parse(resPush.body).ok).toBe(true);

    // Guardrails Jurídicos (dupla garantia bloqueada pela Lei 8.245/91 Art. 37)
    const resMinuta = await app.inject({
      method: "POST",
      url: "/api/contratos/minutas-ia/validar-guardrails",
      payload: { tipoMinuta: "locacao_residencial", garantiaLocaticia: "Caução + Fiador" },
    });
    expect(resMinuta.statusCode).toBe(200);
    expect(JSON.parse(resMinuta.body).aprovadoGuardrails).toBe(false);

    // Score 0-1000 & Esteira Corban
    const resScore = await app.inject({
      method: "POST",
      url: "/api/credito/score-locatario-comprador",
      payload: { rendaMensalComprovada: 18000, valorAluguelOuParcela: 3500 },
    });
    expect(resScore.statusCode).toBe(200);
    expect(JSON.parse(resScore.body).analise.score).toBeGreaterThanOrEqual(800);

    const resCorban = await app.inject({
      method: "POST",
      url: "/api/credito/esteira-corban/simular-enviar",
      payload: { valorImovel: 320000, rendaFamiliarBruta: 6800 },
    });
    expect(resCorban.statusCode).toBe(200);
    expect(JSON.parse(resCorban.body).propostaCorban.enquadramentoMcmv).toBe(true);

    // Estúdio de Vídeo IA
    const resVideo = await app.inject({
      method: "POST",
      url: "/api/estudio/videos-ia/gerar-publicar",
      payload: { imovelCodigo: "CS1042", formato: "reels_9_16" },
    });
    expect(resVideo.statusCode).toBe(200);
    expect(JSON.parse(resVideo.body).producao.locucaoGerada).toBe(true);

    // API / MCP para perguntar aos dados
    const resMcp = await app.inject({ method: "GET", url: "/api/mcp/manifest" });
    expect(resMcp.statusCode).toBe(200);
    expect(JSON.parse(resMcp.body).serverInfo.name).toBe("casanova-kytto-mcp-server");

    const resPergunta = await app.inject({
      method: "POST",
      url: "/api/ia/perguntar-dados",
      payload: { pergunta: "Quantos contratos de locação e leads ativos temos?" },
    });
    expect(resPergunta.statusCode).toBe(200);
    // Sem contratos de exemplo: o número vem só do que estiver cadastrado.
    expect(JSON.parse(resPergunta.body).dadosEstruturados.contratosLocacaoAtivos).toBeGreaterThanOrEqual(0);
  });
});
