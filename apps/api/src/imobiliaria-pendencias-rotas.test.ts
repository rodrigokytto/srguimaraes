import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRotasPendenciasImobiliaria } from "./imobiliaria-pendencias-rotas.ts";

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
    expect(bodyList.vistorias.length).toBeGreaterThanOrEqual(1);
    expect(bodyList.vistorias[0].imovelCodigo).toBe("CS1042");
    expect(bodyList.vistorias[0].medidorEnergisaUc).toBe("0827194-2");

    // 2. Criar nova vistoria
    const resCriar = await app.inject({
      method: "POST",
      url: "/api/locacao/vistorias",
      payload: {
        imovelCodigo: "SB2080",
        imovelTitulo: "Sobrado no Jardim Buritis",
        tipoVistoria: "entrada",
        locatarioNome: "Lucas Dias da Silva",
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
    expect(resAssinar.statusCode).toBe(200);
    const bodyAssinar = JSON.parse(resAssinar.body);
    expect(bodyAssinar.vistoria.assinaturaLocatario?.hashSha256).toContain("ICP-BRASIL-PADES");

    // 4. Testar upload de fotos mobile com carimbo pericial e GPS
    const resFotoMobile = await app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${bodyCriar.vistoria.id}/fotos-mobile`,
      payload: {
        comodoNome: "Sala de Estar",
        url: "/storage/vistorias/mobile_sala_01.jpg",
        legenda: "Janela Blindex com pequena avaria na trava",
        gps: "-14.6228, -57.4912 Tangará da Serra/MT",
        avariaDetectada: true,
        tipoAvaria: "Fechadura/Trava Danificada",
      },
    });
    expect(resFotoMobile.statusCode).toBe(200);
    const bodyFotoMobile = JSON.parse(resFotoMobile.body);
    expect(bodyFotoMobile.ok).toBe(true);
    expect(bodyFotoMobile.foto.avariaDetectada).toBe(true);
    expect(bodyFotoMobile.foto.gps).toContain("Tangará da Serra/MT");

    // 5. Testar contestação do inquilino no prazo legal de 48h
    const resContestar = await app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${bodyCriar.vistoria.id}/contestar`,
      payload: {
        comodoNome: "Sala de Estar",
        relato: "Piso porcelanato apresenta risco de 15cm próximo à porta de entrada não apontado no laudo original.",
        fotoUrl: "/storage/contestacoes/foto_risco_piso.jpg",
        locatarioCpf: "000.000.002-72",
      },
    });
    expect(resContestar.statusCode).toBe(200);
    const bodyContestar = JSON.parse(resContestar.body);
    expect(bodyContestar.ok).toBe(true);
    expect(bodyContestar.contestacao.status).toBe("em_analise");

    // 6. Julgar contestação pela imobiliária
    const resJulgar = await app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${bodyCriar.vistoria.id}/contestacoes/${bodyContestar.contestacao.id}/julgar`,
      payload: {
        decisao: "deferida",
        parecerImobiliaria:
          "Acolhido pelo vistoriador Rodrigo Gonçalves (CRECI J 6949). Risco anotado como pré-existente.",
      },
    });
    expect(resJulgar.statusCode).toBe(200);
    const bodyJulgar = JSON.parse(resJulgar.body);
    expect(bodyJulgar.contestacao.status).toBe("deferida");

    // 7. Assinatura PAdES Mobile com WhatsApp OTP e carimbo de tempo
    const resAssinarPades = await app.inject({
      method: "POST",
      url: `/api/locacao/vistorias/${bodyCriar.vistoria.id}/assinar-pades`,
      payload: {
        tipoSignatario: "locatario",
        otpCodigo: "884129",
        canal: "whatsapp",
        rubricaBase64: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA...",
      },
    });
    expect(resAssinarPades.statusCode).toBe(200);
    const bodyAssinarPades = JSON.parse(resAssinarPades.body);
    expect(bodyAssinarPades.envelopePades.padrao).toContain("ICP-Brasil PAdES-B-LT");
    expect(bodyAssinarPades.vistoria.assinaturaLocatario.otpValidado).toBe(true);

    // 8. Sincronização em Lote Offline-First
    const resSyncOffline = await app.inject({
      method: "POST",
      url: "/api/locacao/vistorias/sincronizar-lote",
      payload: {
        vistorias: [
          {
            ...bodyCriar.vistoria,
            id: "vis-offline-field-99",
            protocolo: "VIST-2026-TGA-OFF99",
            status: "concluida",
          },
        ],
      },
    });
    expect(resSyncOffline.statusCode).toBe(200);
    const bodySync = JSON.parse(resSyncOffline.body);
    expect(bodySync.totalSincronizado).toBe(1);

    // 9. Emissão de Laudo Oficial A4
    const resLaudoA4 = await app.inject({
      method: "GET",
      url: `/api/locacao/vistorias/${bodyCriar.vistoria.id}/laudo-a4`,
    });
    expect(resLaudoA4.statusCode).toBe(200);
    expect(resLaudoA4.headers["content-type"]).toContain("text/html");
    expect(resLaudoA4.body).toContain("CASA NOVA IMÓVEIS & CONSTRUTORA");
    expect(resLaudoA4.body).toContain("ICP-Brasil PAdES-B-LT");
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
    expect(body.corretores.length).toBeGreaterThanOrEqual(2);
    expect(body.imoveisCompartilhados.length).toBeGreaterThanOrEqual(2);
    expect(body.imoveisCompartilhados[0].splitCaptadorPct).toBe(50);
    expect(body.imoveisCompartilhados[0].splitVendedorPct).toBe(50);
    expect(body.metricas).toBeDefined();
    expect(body.metricas.totalImoveis).toBeGreaterThanOrEqual(2);
    expect(body.metricas.vgvTotalEmParceria).toBeGreaterThan(0);

    // 1. Cadastrar novo imóvel completo em parceria com fotos e valores
    const resCriarImovel = await app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/imoveis",
      payload: {
        imovelCodigo: "AP9900",
        titulo: "Apartamento Luxo no Jardim Europa com Varanda Gourmet",
        tipo: "Apartamento",
        finalidade: "venda",
        bairro: "Jardim Europa",
        cidade: "Tangará da Serra/MT",
        endereco: "Rua das Camélias, 100",
        valor: 920000,
        percentualComissaoTotal: 6,
        splitCaptadorPct: 50,
        splitVendedorPct: 50,
        corretorCaptador: "Rodrigo Gonçalves (CRECI J 6949)",
        fotos: ["/videos/fachada_patricia.jpg"],
        fotoCapa: "/videos/fachada_patricia.jpg",
        areaM2: 145,
        quartos: 3,
        suites: 2,
        vagas: 2,
        status: "disponivel",
      },
    });
    expect(resCriarImovel.statusCode).toBe(200);
    const bodyCriarImovel = JSON.parse(resCriarImovel.body);
    expect(bodyCriarImovel.ok).toBe(true);
    expect(bodyCriarImovel.item.imovelCodigo).toBe("AP9900");
    expect(bodyCriarImovel.item.comissaoTotal).toBe(55200);
    expect(bodyCriarImovel.item.valorSplitCaptador).toBe(27600);
    expect(bodyCriarImovel.item.valorSplitVendedor).toBe(27600);
    const imovelId = bodyCriarImovel.item.id;

    // 2. Modificar / Editar imóvel em parceria (atualizar valor e status)
    const resEditarImovel = await app.inject({
      method: "PUT",
      url: `/api/mercado/parcerias/imoveis/${imovelId}`,
      payload: {
        valor: 950000,
        status: "proposta_em_analise",
      },
    });
    expect(resEditarImovel.statusCode).toBe(200);
    const bodyEditar = JSON.parse(resEditarImovel.body);
    expect(bodyEditar.ok).toBe(true);
    expect(bodyEditar.item.valor).toBe(950000);
    expect(bodyEditar.item.status).toBe("proposta_em_analise");
    expect(bodyEditar.item.comissaoTotal).toBe(57000);

    // 3. Cadastrar Corretor Parceiro
    const resCriarCorretor = await app.inject({
      method: "POST",
      url: "/api/mercado/parcerias/corretores",
      payload: {
        nome: "Marcio Rezende",
        creci: "CRECI-MT 18990",
        telefone: "+55 (65) 99877-1122",
        email: "marcio.rezende@corretor.com.br",
        cidade: "Tangará da Serra/MT",
        splitCaptadorPct: 50,
        splitVendedorPct: 50,
      },
    });
    expect(resCriarCorretor.statusCode).toBe(200);
    const bodyCorretor = JSON.parse(resCriarCorretor.body);
    const corretorId = bodyCorretor.corretor.id;

    // 4. Excluir imóvel cadastrado
    const resDeletarImovel = await app.inject({
      method: "DELETE",
      url: `/api/mercado/parcerias/imoveis/${imovelId}`,
    });
    expect(resDeletarImovel.statusCode).toBe(200);

    // 5. Excluir corretor cadastrado
    const resDeletarCorretor = await app.inject({
      method: "DELETE",
      url: `/api/mercado/parcerias/corretores/${corretorId}`,
    });
    expect(resDeletarCorretor.statusCode).toBe(200);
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
    expect(bodyLista.oportunidades.length).toBeGreaterThanOrEqual(5);
    expect(bodyLista.metricas.totalVenda).toBeGreaterThan(0);
    expect(bodyLista.metricas.totalLocacao).toBeGreaterThan(0);
    expect(bodyLista.metricas.desagioMedioPct).toBeGreaterThan(10);
    expect(bodyLista.metricas.scoreMedioIa).toBeGreaterThan(80);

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

  it("deve operar a roleta de distribuição de leads com SLA e servidor em tempo real", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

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
        clienteNome: "Juliana Andrade",
        clienteTelefone: "+55 (65) 99988-7766",
        origem: "WhatsApp",
        imovelInteresse: "CS1042",
      },
    });
    expect(resDist.statusCode).toBe(200);
    const bodyDist = JSON.parse(resDist.body);
    expect(bodyDist.ok).toBe(true);
    expect(bodyDist.lead.corretorAtribuidoNome).toBeDefined();
    expect(bodyDist.lead.slaSegundosRestantes).toBe(300); // 5 min

    // 3. Enviar mensagem pelo WhatsApp Integrado (WAHA)
    const resZap = await app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/enviar-whatsapp",
      payload: {
        leadId: bodyDist.lead.id,
        telefone: "+55 (65) 99988-7766",
        mensagem: "Olá Juliana! Sou especialista da Casa Nova Imóveis...",
        corretorNome: bodyDist.lead.corretorAtribuidoNome,
      },
    });
    expect(resZap.statusCode).toBe(200);
    const bodyZap = JSON.parse(resZap.body);
    expect(bodyZap.ok).toBe(true);
    expect(bodyZap.wamid).toBeDefined();

    // 4. Reatribuir lead para outro corretor
    const resReatrib = await app.inject({
      method: "POST",
      url: "/api/crm/roleta-leads/reatribuir",
      payload: {
        leadId: bodyDist.lead.id,
        novoCorretorId: "c2",
      },
    });
    expect(resReatrib.statusCode).toBe(200);
    const bodyReatrib = JSON.parse(resReatrib.body);
    expect(bodyReatrib.ok).toBe(true);
    expect(bodyReatrib.lead.corretorAtribuidoId).toBe("c2");

    // 5. Excluir lead
    const resDelLead = await app.inject({
      method: "DELETE",
      url: `/api/crm/roleta-leads/leads/${bodyDist.lead.id}`,
    });
    expect(resDelLead.statusCode).toBe(200);
    expect(JSON.parse(resDelLead.body).ok).toBe(true);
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
    expect(bodyRegua.contratos.length).toBeGreaterThanOrEqual(2);
    expect(bodyRegua.contratos[0].valorTaxaAdm).toBeGreaterThan(0);
    expect(bodyRegua.contratos[0].valorRepasseLiquido).toBeGreaterThan(0);

    // 2. Exportar DIMOB oficial TXT
    const resDimob = await app.inject({
      method: "GET",
      url: "/api/locacao/regua-dimob/dimob-txt",
    });
    expect(resDimob.statusCode).toBe(200);
    expect(resDimob.headers["content-type"]).toContain("text/plain");
    expect(resDimob.body).toContain("DIMOB|2026|");
    expect(resDimob.body).toContain("CASA NOVA IMOVEIS E CONSTRUTORA LTDA");
    expect(resDimob.body).toContain("R02|"); // Registro de locação
    expect(resDimob.body).toContain("T9|"); // Totalizador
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
        pagadorCpfCnpj: "000.000.002-72",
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
    expect(JSON.parse(resPergunta.body).dadosEstruturados.contratosLocacaoAtivos).toBeGreaterThanOrEqual(2);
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

  it("deve processar webhooks de conciliação bancária Asaas e bancos conveniados e expor status de credenciais", async () => {
    const app = Fastify();
    await registrarRotasPendenciasImobiliaria(app);
    await app.ready();

    // 1. Webhook Asaas
    const resAsaas = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/asaas",
      payload: {
        event: "PAYMENT_RECEIVED",
        payment: { id: "pay_99812", value: 6500, externalReference: "c-1042" },
      },
    });
    expect(resAsaas.statusCode).toBe(200);
    expect(JSON.parse(resAsaas.body).ok).toBe(true);

    // 2. Retorno Bancário (BB / Sicredi / Sicoob)
    const resBanco = await app.inject({
      method: "POST",
      url: "/api/webhooks/cobranca/bancos-retorno",
      payload: {
        banco: "sicredi",
        valorLiquidado: 8200,
        contratoId: "c-2080",
      },
    });
    expect(resBanco.statusCode).toBe(200);
    expect(JSON.parse(resBanco.body).banco).toBe("Sicredi");

    // 3. Status de credenciais em produção
    const resStatus = await app.inject({
      method: "GET",
      url: "/api/financeiro/bancos-status-producao",
    });
    expect(resStatus.statusCode).toBe(200);
    const bancos = JSON.parse(resStatus.body).bancos;
    expect(bancos.length).toBe(4);
    expect(bancos.some((b: any) => b.id === "bb")).toBe(true);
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
});
