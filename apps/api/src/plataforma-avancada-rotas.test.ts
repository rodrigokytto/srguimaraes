import fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarRotasPlataformaAvancada } from "./plataforma-avancada-rotas.js";

const equipe = { authorization: "Bearer equipe" };
const sessaoEquipe = async (h?: string) =>
  h === equipe.authorization
    ? {
        tenantId: "00000000-0000-4000-8000-000000000001",
        usuarioId: "u1",
        site: "a",
        permissoes: ["construtora.ler", "credito.analisar"],
        expiraEm: Date.now() + 60_000,
      }
    : h === "Bearer admin"
      ? {
          tenantId: "00000000-0000-4000-8000-000000000001",
          usuarioId: "u0",
          site: "a",
          permissoes: ["*"],
          expiraEm: Date.now() + 60_000,
        }
      : h === "Bearer sem-permissao"
        ? {
            tenantId: "00000000-0000-4000-8000-000000000001",
            usuarioId: "u2",
            site: "a",
            permissoes: [],
            expiraEm: Date.now() + 60_000,
          }
        : null;

describe("Rotas Fastify da Plataforma Avançada (IA, Imobiliária e Construtora)", () => {
  it("rotas /api/admin/* exigem sessão da equipe", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    for (const [method, url] of [
      ["POST", "/api/admin/credito/mesa/deliberar-colegiada"],
      ["POST", "/api/admin/construtora/avancado/poc-ret"],
      ["POST", "/api/admin/ia/automacoes/gerar-plano"],
      ["GET", "/api/admin/ia/automacoes/listar-planos"],
      ["POST", "/api/admin/marketing/redes/publicar-agendar"],
      ["GET", "/api/admin/construtora/campo/diario-obra/listar"],
    ] as const) {
      const r = await app.inject({ method, url, payload: method === "POST" ? {} : undefined });
      expect(r.statusCode, `${method} ${url}`).toBe(401);
    }
  });

  it("rotas de crédito e construtora exigem a permissão do módulo (403 sem ela)", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    for (const url of ["/api/admin/credito/mesa/deliberar-colegiada", "/api/admin/construtora/avancado/curva-s"]) {
      const r = await app.inject({
        method: "POST",
        url,
        headers: { authorization: "Bearer sem-permissao" },
        payload: {},
      });
      expect(r.statusCode, url).toBe(403);
    }
  });

  it("1. Consulta pós-venda unificado via endpoint público", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/pos-venda/consultar",
      payload: { cpfCnpj: "000.111.222-33" },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.relatorio.cpfCnpjCliente).toBe("000.111.222-33");
  });

  it("2. Consulta base canônica regulatória com citação formal", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/conhecimento/consultar-canonico",
      payload: { pergunta: "Qual o recuo obrigatório nas construções em Tangará da Serra?" },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.resultado.documentoTitulo).toContain("Código de Obras");
    expect(body.resultado.paginaCitada).toBe(34);
  });

  it("3. Busca imóveis por similaridade de cosseno", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/imoveis/busca-similaridade-cosseno",
      payload: {
        acervo: [
          {
            id: "T-1",
            codigoReferencia: "T-1",
            titulo: "Casa de teste",
            tipo: "casa",
            bairro: "Bairro A",
            precoVendaCentavos: 50000000,
            areaPrivativaM2: 150,
            quartos: 3,
            suites: 1,
            vagas: 2,
          },
        ],
        criterios: { precoAlvoCentavos: 50000000, bairroPreferencia: "Bairro A" },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.totalEncontrados).toBeGreaterThan(0);
  });

  it("3b. Sem acervo enviado, não compara com lista fixa", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    const res = await app.inject({
      method: "POST",
      url: "/api/publico/imoveis/busca-similaridade-cosseno",
      payload: { criterios: { precoAlvoCentavos: 50000000 } },
    });
    expect(res.statusCode).toBe(400);
  });

  it("4. Simula vendas na planta da construtora com Tabela SAC", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/construtora/avancado/vendas-planta",
      payload: {
        valorImovelCentavos: 60000000,
        valorEntradaCentavos: 12000000,
        mesesAteChaves: 18,
        projecaoInccAnualPct: 5.5,
        prazoFinanciamentoMeses: 180,
        taxaJurosAnualPosChavesPct: 11.0,
        sistemaAmortizacao: "SAC",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.simulacao.sistemaAmortizacao).toBe("SAC");
  });

  it("5. Audita minuta de contrato da construtora conforme Lei 13.786/2018", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/admin/construtora/avancado/auditoria-contrato",
      headers: equipe,
      payload: {
        textoContrato: "Minuta de venda na planta. Quadro-resumo. Tolerância de 180 dias. Retenção de 50%.",
        aderePatrimonioAfetacao: true,
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.auditoria.toleranciaAtrasoPrazoDias).toBe(180);
  });

  it("6. Planos de automação da lista do processo (comum a todas as empresas) estão desativados", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    for (const [method, url] of [
      ["POST", "/api/admin/ia/automacoes/gerar-plano"],
      ["POST", "/api/admin/ia/automacoes/deliberar-plano"],
      ["GET", "/api/admin/ia/automacoes/listar-planos"],
    ] as const) {
      // Sem permissão própria: só administrador (fail-closed); para ele, a rota aponta o fluxo real.
      const negado = await app.inject({ method, url, headers: equipe, payload: method === "POST" ? {} : undefined });
      expect(negado.statusCode, url).toBe(403);
      const r = await app.inject({
        method,
        url,
        headers: { authorization: "Bearer admin" },
        payload: method === "POST" ? {} : undefined,
      });
      expect(r.statusCode, url).toBe(410);
      expect(r.json().erro).toContain("Automações");
    }
  });

  it("7. Inferência, catálogo e validação usam o roteador real (sem texto simulado)", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    // Sem roteador ligado: 503, nunca texto fixo.
    const sem = await app.inject({ method: "GET", url: "/api/publico/ia/modelos-abertos/catalogo-status" });
    expect(sem.statusCode).toBe(503);

    const { RoteadorMotores, armazemMemoria } = await import("@plataforma/mod-ia");
    const chamadas: Array<{ prompt: string; system: string }> = [];
    const roteador = new RoteadorMotores({
      armazem: armazemMemoria(),
      env: { GEMINI_API_KEY: "chave-teste-123" },
      gerar: (async (args: { prompt: string; system: string }) => {
        chamadas.push({ prompt: args.prompt, system: args.system });
        return { text: "Resposta real do motor de teste", usage: { inputTokens: 7, outputTokens: 9 } };
      }) as never,
    });
    const app2 = fastify();
    await registrarRotasPlataformaAvancada(app2, {
      sessao: sessaoEquipe,
      roteador,
      resolverSite: async () => ({ tenantId: "11111111-1111-1111-1111-111111111111" }),
    });
    const resInf = await app2.inject({
      method: "POST",
      url: "/api/publico/ia/modelos-abertos/inferencia",
      headers: equipe,
      payload: { prompt: "Vocação imobiliária para condomínios no Jardim Tarumã" },
    });
    expect(resInf.statusCode).toBe(200);
    const inf = resInf.json();
    expect(inf.resultado.conteudoGerado).toBe("Resposta real do motor de teste");
    expect(inf.resultado.motorRespondido).toBe("gemini");
    expect(inf.resultado.metricasExecucao.tokensGerados).toBe(9);
    expect(chamadas).toHaveLength(1);

    const val = await app2.inject({ method: "GET", url: "/api/publico/ia/validacao-todas-ias", headers: equipe });
    expect(val.statusCode).toBe(200);
    const relatorio = val.json().relatorio;
    expect(relatorio.aprovados).toBe(2);
    expect(relatorio.semCredencial).toBe(13);
    expect(relatorio.resultados.filter((motor: { ok: boolean }) => motor.ok)).toEqual([
      expect.objectContaining({ motorId: "gemini" }),
      expect.objectContaining({ motorId: "pollinations" }),
    ]);
  });

  it("8. Extrai dados periciais de documento por visão (Matrícula RGI)", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/visao/extrair-documento",
      payload: {
        tipoDocumento: "MATRICULA_IMOVEL_RGI",
        conteudoTextoOuBase64: "LIVRO 2 REGISTRO GERAL MATRICULA 42890 1 OFICIO TANGARA DA SERRA MT",
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.resultado.camposExtraidos.numeroMatricula).toBe("42.890");
  });

  it("9. Webhook antigo do Meta Lead Ads não grava nada sem assinatura e aponta para a recepção real", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    const desafio = await app.inject({
      method: "GET",
      url: "/api/publico/integracoes/meta-leads/webhook?hub.mode=subscribe&hub.verify_token=qualquer&hub.challenge=123",
    });
    expect(desafio.statusCode).toBe(410);
    expect(desafio.body).not.toBe("123");
    const res = await app.inject({
      method: "POST",
      url: "/api/publico/integracoes/meta-leads/webhook",
      payload: { leadgenId: "LEAD-SINTETICO", nomeCompleto: "Pessoa sintética", telefoneWhatsapp: "65900000000" },
    });
    expect(res.statusCode).toBe(410);
    expect(res.json().erro).toContain("/integracoes/meta/webhook");
    expect(res.body).not.toMatch(/telefoneWhatsappNormalizado/);
    const historico = await app.inject({
      url: "/api/admin/crm/meta-leads/historico",
      headers: { authorization: "Bearer x" },
    });
    expect(historico.statusCode).toBe(401);
  });

  it("10. Renderiza vídeo de marketing; agendar publicação aponta para o Estúdio", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const resVid = await app.inject({
      method: "POST",
      url: "/api/publico/marketing/estudio/renderizar-video",
      payload: {
        projetoOuImovelId: "IMOV-101",
        titulo: "Guimarães no Jardim Tarumã",
        descricao: "Sobrado com 3 suítes",
        valorFormatado: "R$ 750.000,00",
        bairroTangaraMt: "Jardim Tarumã",
        fotosUrls: ["/foto1.jpg"],
        vozLocucaoSotaqueMt: true,
      },
    });

    expect(resVid.statusCode).toBe(200);
    const videoUrl = resVid.json().video.urlVideoCompilado;

    const resPub = await app.inject({
      method: "POST",
      url: "/api/admin/marketing/redes/publicar-agendar",
      headers: { authorization: "Bearer admin" },
      payload: {
        canal: "TIKTOK_VIDEO",
        videoUrl,
        legendaPost: "Sobrado dos sonhos em Tangará da Serra MT!",
        hashtags: ["#guimaraes", "#tangará"],
        dataHoraPublicacaoIso: "2026-11-22T20:00:00Z",
      },
    });

    // A fila em memória (comum a todas as empresas) saiu: a publicação real é a do Estúdio.
    expect(resPub.statusCode).toBe(410);
  });

  it("11. Realiza curadoria de fotos imobiliárias por IA", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/imoveis/fotos/analisar-qualidade",
      payload: {
        fotos: [
          {
            id: "F1",
            nomeArquivo: "fachada_sol.jpg",
            larguraPx: 1920,
            alturaPx: 1080,
            tamanhoBytes: 2000000,
            brilhoMedio: 150,
            contraste: 80,
            nitidez: 85,
          },
        ],
      },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().curadoria.totalFotos).toBe(1);
    expect(res.json().curadoria.fotoCapaSugerida?.fotoId).toBe("F1");
  });

  it("12. Webhook de portais sem a recepção real configurada responde 503 (sem corretor fictício)", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    const res = await app.inject({
      method: "POST",
      url: "/api/publico/portais/webhook/lead-recebido",
      payload: {
        portal: "VIVA_REAL",
        codigoImovelPortal: "IMOV-200",
        nomeLead: "Cliente",
        telefoneLead: "65900000000",
      },
    });
    expect(res.statusCode).toBe(503);
  });

  it("13. Rotas da equipe de portais e notificações exigem sessão", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    for (const [method, url] of [
      ["GET", "/api/admin/portais/leads-integrados"],
      ["GET", "/api/admin/crm/meta-leads/historico"],
      ["GET", "/api/corretor/notificacoes/historico"],
      ["POST", "/api/corretor/notificacoes/inscrever-push"],
      ["POST", "/api/admin/corretor/notificacoes/disparar-alerta"],
    ] as const) {
      const res = await app.inject({ method, url, payload: method === "POST" ? {} : undefined });
      expect(res.statusCode, `${method} ${url}`).toBe(401);
    }
  });

  it("14. Diário de obra em memória desativado; timeline de evolução calculada", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const resDiario = await app.inject({
      method: "POST",
      url: "/api/admin/construtora/campo/diario-obra/registrar",
      headers: equipe,
      payload: {
        obraId: "OBRA-01",
        nomeEmpreendimento: "Residencial Tarumã",
        dataRegistroIso: "2026-11-22",
        engenheiroResponsavel: { nome: "Lucas", registroCreaCau: "CREA-MT 123", artNumero: "ART-1" },
        climaManha: "ENSOLARADO",
        climaTarde: "ENSOLARADO",
        maoDeObra: [{ funcao: "Pedreiro", quantidadePropria: 5, quantidadeTerceirizada: 0, horasTrabalhadasDia: 8 }],
        equipamentos: [],
        atividadesRealizadas: ["Armação de vigas"],
        ocorrenciasSegurancaNr18: [],
        fotosGeorreferenciadas: [],
      },
    });
    // O diário em memória (comum a todas as empresas) saiu: vale o diário do módulo da Construtora.
    expect(resDiario.statusCode).toBe(410);

    const resTimeline = await app.inject({
      method: "POST",
      url: "/api/publico/construtora/campo/gerar-timeline-obra",
      payload: {
        obraId: "OBRA-01",
        nomeEmpreendimento: "Residencial Tarumã",
        dataBaseMesAno: "2026-11",
        previsaoEntregaChaves: "2027-12",
        etapas: [{ nomeDisciplina: "Fundações", pesoCronogramaPct: 100, avancoRealizadoPct: 100 }],
      },
    });
    expect(resTimeline.statusCode).toBe(200);
    expect(resTimeline.json().timeline.percentualGlobalObraPct).toBe(100);
  });

  it("15. Portal do adquirente sem fonte real não recebe CPF nem guarda chamado", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });
    for (const url of [
      "/api/publico/construtora/portal-cliente/consultar-posicao",
      "/api/publico/construtora/portal-cliente/abrir-chamado-garantia",
    ]) {
      const r = await app.inject({ method: "POST", url, payload: { obraId: "OBRA-01" } });
      expect(r.statusCode, url).toBe(410);
    }
  });
  it("16. Executa ferramenta MCP SINAPI com dados reais da Caixa e IBGE", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/mcp/executar",
      payload: {
        ferramenta: "sinapi_consultar_composicao",
        parametros: { codigoComposicao: "88316", uf: "MT" },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.sucesso).toBe(true);
    expect(body.dadosEstruturados.codigo).toBe("88316");
    expect(body.dadosEstruturados.custoHorarioBRL).toBe(24.8);
    expect(body.dadosEstruturados.ibgeAgregado2296).toBeDefined();
    expect(body.dadosEstruturados.ibgeAgregado2296.custoMedioM2BRL).toBeGreaterThan(2000);
  });

  it("17. Executa ferramenta MCP CUB com dados reais do Sinduscon-MT e Banco Central SGS", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/mcp/executar",
      payload: {
        ferramenta: "cub_consultar_indice",
        parametros: { padrao: "R1-N" },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.dadosEstruturados.padrao).toBe("R1-N");
    expect(body.dadosEstruturados.valorPorM2BRL).toBe(2894.5);
    expect(body.dadosEstruturados.bancoCentralSgs).toBeDefined();
  });

  it("18. Executa ferramenta MCP DIFAL com regras das Resoluções do Senado 22/1989 e 13/2012", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    // Teste 1: Origem SP -> Destino MT (7% interestadual, 17% MT -> 10% DIFAL)
    const resSp = await app.inject({
      method: "POST",
      url: "/api/publico/ia/mcp/executar",
      payload: {
        ferramenta: "fiscal_calcular_difal",
        parametros: { valorOperacao: 100000, ufOrigem: "SP", ufDestino: "MT" },
      },
    });

    expect(resSp.statusCode).toBe(200);
    const bodySp = resSp.json();
    expect(bodySp.dadosEstruturados.aliquotaOrigemPct).toBe(7);
    expect(bodySp.dadosEstruturados.difalPct).toBe(10);
    expect(bodySp.dadosEstruturados.valorDifalBRL).toBe(10000);

    // Teste 2: Mercadoria Importada (4% interestadual, 17% MT -> 13% DIFAL)
    const resImp = await app.inject({
      method: "POST",
      url: "/api/publico/ia/mcp/executar",
      payload: {
        ferramenta: "fiscal_calcular_difal",
        parametros: { valorOperacao: 100000, ufOrigem: "SP", ufDestino: "MT", mercadoriaImportada: true },
      },
    });
    expect(resImp.json().dadosEstruturados.difalPct).toBe(13);
    expect(resImp.json().dadosEstruturados.valorDifalBRL).toBe(13000);
  });

  it("19. Executa ferramenta MCP RDO com assinatura digital avançada SHA-256", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/mcp/executar",
      payload: {
        ferramenta: "obras_registrar_diario",
        parametros: {
          obraId: "OBRA-01-TARUMA",
          clima: "Ensolarado",
          efetivoTotal: 22,
          engenheiroResponsavel: "Lucas Guimarães - CREA-MT 12048/D",
        },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.dadosEstruturados.hashAssinaturaSha256).toHaveLength(64);
    expect(body.dadosEstruturados.conformidadeLegal).toContain("14.063/2020");
  });

  it("20. Valida Chave NF-e via cálculo oficial do dígito verificador Módulo 11", async () => {
    const app = fastify();
    await registrarRotasPlataformaAvancada(app, { sessao: sessaoEquipe });

    const res = await app.inject({
      method: "POST",
      url: "/api/publico/ia/mcp/executar",
      payload: {
        ferramenta: "fiscal_validar_xml_nfe",
        parametros: { chaveNFe: "51261100000000000191550010000001001234567890" },
      },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.dadosEstruturados).toHaveProperty("valida");
    expect(body.dadosEstruturados.ufEmissora).toBe("51");
  });
});

describe("Servidores MCP: lista real, sem catálogo fixo", () => {
  it("sonda o servidor MCP da plataforma e mostra as ferramentas que ele respondeu", async () => {
    const app = fastify();
    app.post("/api/mcp/rpc", async (req, reply) => {
      if (req.headers.authorization !== equipe.authorization) return reply.code(401).send({ ok: false });
      return { jsonrpc: "2.0", id: "sondagem", result: { tools: [{ name: "consultar_indicadores_operacao" }] } };
    });
    await registrarRotasPlataformaAvancada(app, {
      sessao: sessaoEquipe,
      resolverSite: async () => ({ tenantId: "00000000-0000-4000-8000-000000000001" }),
    });
    const semSessao = await app.inject({ method: "GET", url: "/api/publico/ia/mcp/servidores" });
    expect(semSessao.statusCode).toBe(401);
    const r = await app.inject({ method: "GET", url: "/api/publico/ia/mcp/servidores", headers: equipe });
    expect(r.statusCode).toBe(200);
    const corpo = r.json();
    expect(corpo.servidores).toHaveLength(1);
    expect(corpo.servidores[0].status).toBe("ativo");
    expect(corpo.servidores[0].ferramentas).toEqual(["consultar_indicadores_operacao"]);
    expect(corpo.externosLigados).toBe(0);
  });

  it("marca indisponivel quando o servidor MCP nao responde", async () => {
    const app = fastify();
    app.post("/api/mcp/rpc", async (_req, reply) => reply.code(500).send({ ok: false }));
    await registrarRotasPlataformaAvancada(app, {
      sessao: sessaoEquipe,
      resolverSite: async () => ({ tenantId: "00000000-0000-4000-8000-000000000001" }),
    });
    const r = await app.inject({ method: "GET", url: "/api/publico/ia/mcp/servidores", headers: equipe });
    expect(r.json().servidores[0].status).toBe("indisponivel");
  });
});
