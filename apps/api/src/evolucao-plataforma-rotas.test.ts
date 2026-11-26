import { RegistrosMemoria } from "@plataforma/db";
import fastify from "fastify";
import { describe, expect, it } from "vitest";
import {
  _limparCacheInccBacen,
  FONTE_INCC_SGS,
  obterDadosInccBacen,
  registrarEvolucaoPlataformaRotas,
  SERIE_INCC_SGS,
  STORE_TRILHA_AUDITORIA,
} from "./evolucao-plataforma-rotas.ts";
import { registrarOticaIsolamentoRotas } from "./otica-isolamento-rotas.ts";

describe("Evolução da Plataforma: 14 Módulos Homologados", () => {
  it("deve gerenciar Governança de IA com Modelos Abertos no GCP e custo zero por token", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "GET",
      url: "/api/ia/governanca/modelos-abertos",
    });

    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.ok).toBe(true);
    expect(data.modelos.length).toBeGreaterThanOrEqual(6);
    expect(data.modelos[0].custoPorToken).toBe(0);
    expect(data.soberaniaDados).toContain("VPC privada");
    expect(data.statusCluster).toBe("operacional");

    // Testar inferência
    const resInf = await app.inject({
      method: "POST",
      url: "/api/ia/governanca/inferencia",
      payload: {
        modeloId: "llama-3.3-70b-casanova",
        prompt: "Minuta de compra e venda de imóvel em Tangará da Serra",
      },
    });

    expect(resInf.statusCode).toBe(200);
    const dataInf = JSON.parse(resInf.payload);
    expect(dataInf.ok).toBe(true);
    expect(dataInf.custoApiExterna).toContain("$0.00");
    expect(dataInf.tokensGerados).toBeGreaterThan(10);
    expect(dataInf.tokensEntrada).toBeGreaterThan(0);
    expect(dataInf.hashAuditoria).toBeDefined();
    expect(dataInf.resposta).toContain("Tangará da Serra");

    // Testar validação de prompt vazio
    const resVazio = await app.inject({
      method: "POST",
      url: "/api/ia/governanca/inferencia",
      payload: {
        modeloId: "llama-3.3-70b-casanova",
        prompt: "",
      },
    });
    expect(resVazio.statusCode).toBe(400);
  }, 15000);

  it("deve consultar a Base de Conhecimento Aprovada com Versão e Página Citada", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resDocs = await app.inject({
      method: "GET",
      url: "/api/ia/conhecimento/base-documentos",
    });
    expect(resDocs.statusCode).toBe(200);
    const dataDocs = JSON.parse(resDocs.payload);
    expect(dataDocs.documentosAprovados.length).toBeGreaterThanOrEqual(3);

    // Consulta com citação formal
    const resCit = await app.inject({
      method: "POST",
      url: "/api/ia/conhecimento/consultar-com-citacao",
      payload: { pergunta: "Qual a regra de recuos para obras no Tarumã?" },
    });
    expect(resCit.statusCode).toBe(200);
    const dataCit = JSON.parse(resCit.payload);
    expect(dataCit.citacaoFormal.paginaCitada).toBe(34);
    expect(dataCit.citacaoFormal.versao).toBe("v2026.1");
  });

  it("deve gerenciar Compliance LGPD (Pedidos do Titular persistidos em banco e Trilha de Auditoria Forense)", async () => {
    const tenantId = "00000000-0000-4000-8000-000000000001";
    const empresaId = "00000000-0000-4000-8000-000000000011";
    const repositorio = new RegistrosMemoria();
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app, {
      repositorio,
      escopoPadrao: async () => ({ tenantId, empresaId }),
    });

    const resPedidos = await app.inject({
      method: "GET",
      url: "/api/compliance/lgpd/pedidos",
    });
    expect(resPedidos.statusCode).toBe(200);
    const dataPedidos = JSON.parse(resPedidos.payload);
    expect(dataPedidos.pedidos.length).toBeGreaterThanOrEqual(1);

    // Criar novo pedido LGPD e verificar que é gravado em banco e o alerta registrado não leva dados pessoais
    const resNovo = await app.inject({
      method: "POST",
      url: "/api/compliance/lgpd/pedidos/novo",
      payload: {
        titularNome: "Maria Titular",
        titularCpf: "000.000.001-91",
        titularEmail: "maria@exemplo.com.br",
        tipoDireito: "Portabilidade",
      },
    });
    expect(resNovo.statusCode).toBe(200);
    const corpoNovo = resNovo.json();
    const protocoloCriado = corpoNovo.pedido.protocolo;
    expect(corpoNovo.alertaEquipe.titulo).toContain(protocoloCriado);
    expect(corpoNovo.alertaEquipe.resumo).not.toContain("Maria Titular");
    expect(corpoNovo.alertaEquipe.resumo).not.toContain("000.000.001-91");
    expect(corpoNovo.alertaEquipe.resumo).not.toContain("maria@exemplo.com.br");

    const gravados = await repositorio.transacao(tenantId, (tx) =>
      tx.listar<{ protocolo: string }>("lgpd_pedidos_titular", empresaId),
    );
    expect(gravados.some((g) => g.protocolo === protocoloCriado)).toBe(true);

    const resTrilha = await app.inject({
      method: "GET",
      url: "/api/compliance/lgpd/trilha-auditoria",
    });
    expect(resTrilha.statusCode).toBe(200);
    const dataTrilha = JSON.parse(resTrilha.payload);
    expect(dataTrilha.trilha.length).toBeGreaterThanOrEqual(2);
    expect(dataTrilha.trilha[0].hashSha256).toBeDefined();
  });

  it("deve realizar Busca por Semelhança com Embeddings quando filtro zera resultados", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/imoveis/busca-semelhanca-embeddings",
      payload: { termoOuFiltro: "Casa ampla com piscina e espaço gourmet", filtroZerouResultados: true },
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.ok).toBe(true);
    expect(data.modoAtivado).toContain("Fallback");
    expect(data.imoveis[0].scoreSimilaridadePct).toBeGreaterThan(90);
  });

  it("deve auditar Guardrails em Minutas Imobiliárias (Art. 1647 CC e Distrato)", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/contratos/minutas/auditar-guardrails",
      payload: {
        tipoContrato: "Compra e Venda",
        estadoCivil: "Casado(a)",
        valorImovel: 850000,
        temOutorgaConjugal: true,
        multaRescisoriaPct: 10,
      },
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.aptoParaAssinatura).toBe(true);
    expect(data.guardrails.length).toBe(3);
  });

  it("vídeos do SketchUp: começa vazio, grava o projeto e não finge renderizar", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const lista = await app.inject({ method: "GET", url: "/api/construtora/sketchup-video/projetos" });
    expect(lista.statusCode).toBe(200);
    expect(lista.json().projetosSketchup).toEqual([]);
    const up = await app.inject({
      method: "POST",
      url: "/api/construtora/sketchup-video/upload",
      payload: { nome: "Projeto fictício", arquivoOrigem: "projeto_ficticio.skp" },
    });
    expect(up.json().projeto).toMatchObject({ statusVideo: "aguardando_render", videoUrl: "" });
    expect(
      (await app.inject({ method: "GET", url: "/api/construtora/sketchup-video/projetos" })).json().projetosSketchup,
    ).toHaveLength(1);
    const gerar = await app.inject({
      method: "POST",
      url: "/api/construtora/sketchup-video/gerar",
      payload: { projetoId: up.json().projeto.id },
    });
    expect(gerar.statusCode).toBe(501);
  });

  it("rotas do módulo exigem login quando há sessão configurada", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app, { sessaoEquipe: async (h) => (h === "Bearer ok" ? {} : null) });
    for (const url of [
      "/api/construtora/sketchup-video/projetos",
      "/api/erp/resolve/quadro-dia",
      "/api/ia/conhecimento/base-documentos",
    ])
      expect((await app.inject({ method: "GET", url })).statusCode, url).toBe(401);
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/api/construtora/sketchup-video/projetos",
          headers: { authorization: "Bearer ok" },
        })
      ).statusCode,
    ).toBe(200);
  });

  it("deve calcular CND Estadual MT, DIFAL SEFAZ-MT e frete rodoviário", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    // 1. Sem certidão anexada, situação deve ser "NÃO REGISTRADA"
    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/suprimentos/cnd-difal-frete",
      payload: {
        fornecedorCnpj: "03.221.849/0001-33",
        estadoOrigem: "SP",
        valorMercadoria: 100000,
        pesoToneladas: 14,
      },
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.tributarioSefazMt.difalPct).toBe(10); // 17% MT - 7% SP
    expect(data.tributarioSefazMt.valorDifalSefazMt).toBe(10000);
    expect(data.cndEstadualSefazMt.situacao).toBe("NÃO REGISTRADA");
    expect(data.cndEstadualSefazMt.situacao).not.toBe("REGULAR");

    // 2. Anexar certidão válida e verificar situação "VÁLIDA"
    const validadeFutura = new Date();
    validadeFutura.setDate(validadeFutura.getDate() + 45);
    const resAnexo = await app.inject({
      method: "POST",
      url: "/api/construtora/suprimentos/cnd-anexar",
      payload: {
        fornecedorCnpj: "03.221.849/0001-33",
        nomeArquivoPdf: "certidao_sefaz_mt_valida.pdf",
        dataValidade: validadeFutura.toISOString().slice(0, 10),
        chaveAutenticidade16: "A1B2C3D4E5F67890",
      },
    });
    expect(resAnexo.statusCode).toBe(200);
    const dataAnexo = JSON.parse(resAnexo.payload);
    expect(dataAnexo.cndEstadualSefazMt.situacao).toBe("VÁLIDA");
    expect(dataAnexo.cndEstadualSefazMt.diasRestantes).toBeGreaterThan(0);

    // 3. Consultar novamente e verificar que a CND agora reflete a validade real
    const res2 = await app.inject({
      method: "POST",
      url: "/api/construtora/suprimentos/cnd-difal-frete",
      payload: {
        fornecedorCnpj: "03.221.849/0001-33",
        estadoOrigem: "MT",
        valorMercadoria: 50000,
        pesoToneladas: 5,
      },
    });
    const data2 = JSON.parse(res2.payload);
    expect(data2.cndEstadualSefazMt.situacao).toBe("VÁLIDA");
  });

  it("deve monitorar índices e commodities de construção (INCC, CUB-MT, SINAPI) e persistir em banco", async () => {
    const tenantId = "00000000-0000-4000-8000-000000000001";
    const empresaId = "00000000-0000-4000-8000-000000000011";
    const repositorio = new RegistrosMemoria();
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app, {
      repositorio,
      escopoPadrao: async () => ({ tenantId, empresaId }),
    });

    // 1. Cadastrar CUB-MT manualmente
    const resCub = await app.inject({
      method: "POST",
      url: "/api/construtora/indices/cub-mt",
      payload: {
        mesReferencia: "11/2026",
        padraoR1NormalM2: 2684.52,
        padraoR1AltoM2: 3410.8,
        variacaoMensalPct: 0.25,
      },
    });
    expect(resCub.statusCode).toBe(200);

    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/indices/monitor-commodities",
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.indicesOficiais.inccDiFgv).toBeDefined();
    expect(data.indicesOficiais.cubMtSinduscon.status).toBe("DISPONÍVEL");
    expect(data.indicesOficiais.cubMtSinduscon.padraoR1NormalM2).toBe(2684.52);
    // Sem cotação registrada, nenhum preço de material aparece.
    expect(data.commoditiesPrincipais).toEqual([]);

    // Verificar que CUB-MT foi gravado em banco
    const cubNoBanco = await repositorio.transacao(tenantId, (tx) =>
      tx.obter<{ padraoR1NormalM2: number }>("indices_construcao", `${empresaId}:cub_mt`, empresaId),
    );
    expect(cubNoBanco?.padraoR1NormalM2).toBe(2684.52);
  });

  it("deve realizar auditoria de contratos de construtora e aprovação em lote", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/contratos/auditoria-juridica-ia",
      payload: {
        contratoTitulo: "Empreitada de Alvenaria e Estrutura",
        valorTotal: 180000,
        fornecedorNome: "Construtora Silva & Filhos MT",
        retencaoInss11: true,
      },
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.auditoria.retencaoTributariaInss.status).toBe("Conforme");
    expect(data.alçadaAprovacao).toBe("Diretoria Executiva");
  });

  it("Tarefa 18: rota de analisar-foto isolada deve responder 501 sem modelo e proteger dados de saúde", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    await registrarOticaIsolamentoRotas(app, async () => true);

    const res = await app.inject({
      method: "POST",
      url: "/api/otica/receita/analisar-foto",
      payload: { fotoReceitaUrl: "/storage/receitas/receita_lucas_tga.jpg" },
    });
    expect(res.statusCode).toBe(501);
    const data = JSON.parse(res.payload);
    expect(data.ok).toBe(false);
    expect(data.codigo).toBe("OCR_OFTALMOLOGICO_NAO_IMPLEMENTADO");
    expect(data.mensagem).toContain("mod-otica");
  });

  it("deve consultar o Especialista de Estoque IA da Ótica", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "GET",
      url: "/api/otica/estoque/especialista-ia",
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.especialistaNome).toContain("Íris");
    expect(data.analiseGiroEstoque.alertaReposicaoLentesGiroRapido.length).toBeGreaterThan(0);
  });

  it("deve gerenciar o Cofre de Certificado Digital A1 lendo a validade real do cofre fiscal e testar comunicação SEFAZ-MT", async () => {
    const expiraEm = new Date(Date.now() + 85 * 86_400_000).toISOString();
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app, {
      escopoPadrao: async () => ({
        tenantId: "00000000-0000-4000-8000-000000000001",
        empresaId: "00000000-0000-4000-8000-000000000011",
      }),
      situacaoCertificado: async () => ({
        situacao: "valido",
        origem: "plataforma",
        utilizavel: true,
        certificado: {
          titular: "CASA NOVA IMOBILIARIA E CONSTRUTORA LTDA",
          documentoTitular: "31.442.890/0001-92",
          emissor: "AC SOLUTI Multipla v5",
          validoAte: expiraEm,
          diasParaVencer: 85,
        },
      }),
    });

    const resCofre = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/cofre-a1",
    });
    expect(resCofre.statusCode).toBe(200);
    const dataCofre = JSON.parse(resCofre.payload);
    expect(dataCofre.certificado.temCertificadoInstalado).toBe(true);
    expect(dataCofre.certificado.cnpj).toBe("31.442.890/0001-92");
    expect(dataCofre.certificado.diasRestantesValidade).toBe(85);
    expect(dataCofre.situacao).toBe("valido");

    const resTestar = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/cofre-a1/testar",
    });
    expect(resTestar.statusCode).toBe(200);
    const dataTestar = JSON.parse(resTestar.payload);
    expect(dataTestar.comunicacaoSefazMt).toContain("VÁLIDO NO COFRE FISCAL");
  });

  it("deve consultar e registrar eventos na Trilha de Auditoria do ERP", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resReg = await app.inject({
      method: "POST",
      url: "/api/erp/gestao/auditoria-trilha/registrar",
      payload: {
        operador: "gerente.financeiro@casanova.com.br",
        modulo: "FISCAL",
        acao: "TESTE_COMUNICACAO_SEFAZ",
        entidadeAfetada: "Certificado A1",
      },
    });
    expect(resReg.statusCode).toBe(200);
    const dataReg = JSON.parse(resReg.payload);
    expect(dataReg.logRegistrado.hashSha256).toBeDefined();

    const resList = await app.inject({
      method: "GET",
      url: "/api/erp/gestao/auditoria-trilha",
    });
    expect(resList.statusCode).toBe(200);
    const dataList = JSON.parse(resList.payload);
    expect(dataList.logs.length).toBeGreaterThanOrEqual(3);
  });

  it("deve auditar e melhorar fotos de imóveis por IA (Agente Fotógrafo HDR e Virtual Staging)", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resGet = await app.inject({
      method: "GET",
      url: "/api/imoveis/fotografo-ia/acervo",
    });
    expect(resGet.statusCode).toBe(200);
    const dataGet = JSON.parse(resGet.payload);
    expect(dataGet.fotos.length).toBeGreaterThanOrEqual(3);

    const resPost = await app.inject({
      method: "POST",
      url: "/api/imoveis/fotografo-ia/melhorar",
      payload: {
        imovelCodigo: "CN-TGA-500",
        ambiente: "Área Gourmet & Piscina",
        pipeline: "auto_hdr",
        definirComoCapa: true,
      },
    });
    expect(resPost.statusCode).toBe(200);
    const dataPost = JSON.parse(resPost.payload);
    expect(dataPost.fotoProcessada.notaPosIa).toBeGreaterThanOrEqual(95);
    expect(dataPost.fotoProcessada.ehCapaRecomendada).toBe(true);
  });

  it("deve integrar portais com entrada automática do lead no funil e notificação Web Push VAPID", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resLead = await app.inject({
      method: "POST",
      url: "/api/portais/integracao-leads-push/simular-lead-portal",
      payload: {
        portalOrigem: "ZAP Imóveis",
        clienteNome: "Eduardo Siqueira",
        clienteTelefone: "+55 (65) 99944-1122",
        imovelCodigo: "CN-TGA-101",
      },
    });
    expect(resLead.statusCode).toBe(200);
    const dataLead = JSON.parse(resLead.payload);
    expect(dataLead.leadCriadoNoFunil.etapaFunilCriada).toContain("Funil CRM");
    expect(dataLead.pushDisparado.statusEntrega).toBe("ENTREGUE_RFC8030");
  });

  it("deve conciliar boletos/Pix multi-banco e aprovar crédito SERPRO/Open Finance na esteira Corban", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resConc = await app.inject({
      method: "POST",
      url: "/api/financeiro-credito/open-finance-conciliacao/conciliar-lote",
      payload: {
        banco: "Sicredi Ouro Verde MT (0810)",
        inquilino: "Fazenda Santa Fé Ltda",
        valorAluguelPago: 8000,
      },
    });
    expect(resConc.statusCode).toBe(200);
    const dataConc = JSON.parse(resConc.payload);
    expect(dataConc.loteConciliado.repasseLiquidoProprietario).toBe(7200);

    const resCred = await app.inject({
      method: "POST",
      url: "/api/financeiro-credito/open-finance-conciliacao/analisar-credito-corban",
      payload: {
        nome: "Proponente Homologado Teste",
        cpf: "000.000.001-91",
        rendaBrutaMensal: 22000,
        valorImovel: 650000,
        modalidade: "sbpe_balcao",
      },
    });
    expect(resCred.statusCode).toBe(200);
    const dataCred = JSON.parse(resCred.payload);
    expect(dataCred.analise.scoreCalculado).toBeGreaterThan(850);
    expect(dataCred.analise.simulacaoCaixa.statusDeliberacao).toContain("a aprovação é do banco");
    expect(dataCred.analise).not.toHaveProperty("validacaoSerproDatavalid");
    expect(dataCred.analise).not.toHaveProperty("scrBacenEndividamento");
    expect(JSON.stringify(dataCred)).not.toMatch(/Biometria|Média 12 meses/);
  });

  it("deve expor catálogo MCP e responder perguntas sobre dados com IA e SQL Read-Only", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resCat = await app.inject({
      method: "GET",
      url: "/api/gestao/mcp-dados-ia/catalogo",
    });
    expect(resCat.statusCode).toBe(200);
    const dataCat = JSON.parse(resCat.payload);
    expect(dataCat.tools.length).toBeGreaterThanOrEqual(5);

    const resPerg = await app.inject({
      method: "POST",
      url: "/api/gestao/mcp-dados-ia/perguntar",
      payload: { pergunta: "Qual a taxa de inadimplência da locação?" },
    });
    expect(resPerg.statusCode).toBe(200);
    const dataPerg = JSON.parse(resPerg.payload);
    expect(dataPerg.toolMcpAcionada).toBe("consultar_inadimplencia_locacao");
    expect(dataPerg.sqlAuditadoReadOnly).toContain("SELECT");
  });

  it("deve bloquear acesso sem sessão quando configurada sessaoEquipe e liberar com token válido", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app, {
      sessaoEquipe: async (token) => (token === "Bearer token-valido" ? { usuario: "rodrigo" } : null),
    });

    // 1. Sem token -> 401
    const resSemToken = await app.inject({
      method: "GET",
      url: "/api/imoveis/fotografo-ia/acervo",
    });
    expect(resSemToken.statusCode).toBe(401);

    const resLgpdSemToken = await app.inject({
      method: "GET",
      url: "/api/compliance/lgpd/pedidos",
    });
    expect(resLgpdSemToken.statusCode).toBe(401);

    // 2. Com token válido -> 200
    const resComToken = await app.inject({
      method: "GET",
      url: "/api/imoveis/fotografo-ia/acervo",
      headers: { authorization: "Bearer token-valido" },
    });
    expect(resComToken.statusCode).toBe(200);
  });

  it("garante que as antigas rotas abertas de alerta WAHA foram removidas e retornam 404", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const rotasRemovidas: Array<{ method: "GET" | "POST"; url: string }> = [
      { method: "GET", url: "/api/alertas-waha/painel" },
      { method: "POST", url: "/api/alertas-waha/disparar" },
      { method: "POST", url: "/api/alertas-waha/regras/atualizar" },
      { method: "POST", url: "/api/erp/fiscal/cofre-a1/verificar-vencimento-waha" },
      { method: "POST", url: "/api/construtora/indices/simular-oscilacao-waha" },
    ];

    for (const rota of rotasRemovidas) {
      const res = await app.inject({
        method: rota.method,
        url: rota.url,
        payload: rota.method === "POST" ? {} : undefined,
      });
      expect(res.statusCode, `A rota ${rota.method} ${rota.url} não deve existir`).toBe(404);
    }
  });

  it("deve consultar o Quadro do Dia (visao=despacho), criar OS, atualizar etapa e despachar viatura", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resQuadro = await app.inject({
      method: "GET",
      url: "/api/erp/resolve/quadro-dia",
    });
    expect(resQuadro.statusCode).toBe(200);
    const dataQuadro = JSON.parse(resQuadro.payload);
    expect(dataQuadro.ok).toBe(true);
    expect(dataQuadro.viaturas.length).toBeGreaterThanOrEqual(4);
    expect(dataQuadro.ordens.length).toBeGreaterThanOrEqual(5);

    const resDespacho = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/despacho",
      payload: {
        osId: "os-905",
        viaturaPlaca: "OBRA7M22",
      },
    });
    expect(resDespacho.statusCode).toBe(200);
    const dataDespacho = JSON.parse(resDespacho.payload);
    expect(dataDespacho.ok).toBe(true);
    expect(dataDespacho.protocoloDespacho).toContain("DSP-TGA-");
    expect(dataDespacho.notificacaoServidorKytto.statusEnvio).toBe("ENTREGUE_CONFIRMADO");

    const resStatus = await app.inject({
      method: "PATCH",
      url: "/api/erp/resolve/os/os-905/status",
      payload: {
        colunaDespacho: "concluido",
      },
    });
    expect(resStatus.statusCode).toBe(200);
    const dataStatus = JSON.parse(resStatus.payload);
    expect(dataStatus.ordem.colunaDespacho).toBe("concluido");
    expect(dataStatus.ordem.nfseNumero).toContain("NFS-e");

    const resRoteiro = await app.inject({
      method: "POST",
      url: "/api/erp/resolve/roteirizar-dia",
      payload: {
        quadrante: "todos",
      },
    });
    expect(resRoteiro.statusCode).toBe(200);
    const dataRoteiro = JSON.parse(resRoteiro.payload);
    expect(dataRoteiro.ok).toBe(true);
    expect(dataRoteiro.protocoloRoteiro).toContain("ROT-SINAPI-TGA-");
    expect(dataRoteiro.romaneioViaturas.length).toBeGreaterThanOrEqual(4);
  });

  it("19. ERP Kytto Agro-Open: Classificação Fiscal Siscomex, Reforma LC 214/2025, Razão 3 Bases e MCP JSON-RPC 2.0", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resClf = await app.inject({ method: "GET", url: "/api/erp/fiscal/classificacao-auditoria" });
    expect(resClf.statusCode).toBe(200);
    const bodyClf = resClf.json();
    expect(bodyClf.ok).toBe(true);
    expect(bodyClf.itens.length).toBeGreaterThanOrEqual(8);

    const resSan = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/classificacao-conferir",
      payload: { acao: "sanear_lote" },
    });
    expect(resSan.statusCode).toBe(200);
    expect(resSan.json().indiceConformidadePct).toBe(100);

    const resRef = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/reforma-ibs-cbs/simular",
      payload: {
        modalidade: "venda_imovel_novo",
        valorOperacao: 650000,
        custoTerrenoDedutivel: 140000,
        insumosComCredito: 180000,
      },
    });
    expect(resRef.statusCode).toBe(200);
    expect(resRef.json().simulacao.redutorAliquotaPct).toBe(50);

    const resRaz = await app.inject({ method: "GET", url: "/api/erp/financeiro/razao-conciliacao-3bases" });
    expect(resRaz.statusCode).toBe(200);
    expect(resRaz.json().empresas.length).toBe(4);

    const resMcp = await app.inject({
      method: "POST",
      url: "/api/erp/mcp/rpc",
      payload: {
        jsonrpc: "2.0",
        id: 99,
        method: "tools/call",
        params: { name: "erp_financeiro_dre_cpc26", arguments: { competencia: "2026-11" } },
      },
    });
    expect(resMcp.statusCode).toBe(200);
    expect(resMcp.json().result.structuredContent.ebitdaConsolidado).toBeGreaterThan(0);
  });

  it("20. Backoffice completo: deliberação DPO de pedidos LGPD, listagem de CNDs SEFAZ-MT, consulta Dra. Íris Ótica e Cofre A1 integrado aos alertas", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    // 1. Criar pedido LGPD e deliberar como atendido pelo DPO
    const resNovoLgpd = await app.inject({
      method: "POST",
      url: "/api/compliance/lgpd/pedidos/novo",
      payload: {
        titularNome: "Titular Teste Homologação",
        titularCpf: "000.000.001-91",
        titularEmail: "titular@exemplo.com.br",
        tipoDireito: "AcessoDados",
      },
    });
    expect(resNovoLgpd.statusCode).toBe(200);
    const pedidoId = resNovoLgpd.json().pedido.id as string;

    const resDelib = await app.inject({
      method: "POST",
      url: `/api/compliance/lgpd/pedidos/${pedidoId}/deliberar`,
      payload: {
        status: "atendido",
        parecerDpo: "Relatório de tratamento entregue e assinado digitalmente pelo DPO.",
        deliberadoPor: "DPO Casa Nova",
      },
    });
    expect(resDelib.statusCode).toBe(200);
    expect(resDelib.json().pedido.status).toBe("atendido");

    // 2. Anexar CND SEFAZ-MT e listar CNDs anexadas
    await app.inject({
      method: "POST",
      url: "/api/construtora/suprimentos/cnd-anexar",
      payload: {
        fornecedorCnpj: "12.345.678/0001-99",
        nomeArquivoPdf: "cnd_sefaz_mt_2026.pdf",
        dataValidade: "2027-06-30",
        chaveAutenticidade16: "MT2026CND1234567",
      },
    });
    const resCnds = await app.inject({
      method: "GET",
      url: "/api/construtora/suprimentos/cnds",
    });
    expect(resCnds.statusCode).toBe(200);
    expect(resCnds.json().total).toBeGreaterThanOrEqual(1);

    // 3. Consultar Dra. Íris na Ótica
    const resIris = await app.inject({
      method: "POST",
      url: "/api/otica/estoque/perguntar-ia",
      payload: {
        pergunta: "Quais blocos de resina e lentes estão em estoque abaixo do mínimo para reposição?",
      },
    });
    expect(resIris.statusCode).toBe(200);
    expect(resIris.json().especialistaNome).toContain("Dra. Íris");
    expect(resIris.json().resposta).toContain("Diagnóstico de Giro & Curva ABC");

    // 4. Cofre A1 enriquecido com serviços habilitados e regra de alerta
    const resCofre = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/cofre-a1",
    });
    expect(resCofre.statusCode).toBe(200);
    const bodyCofre = resCofre.json();
    expect(Array.isArray(bodyCofre.certificado.servicosHabilitados)).toBe(true);
    expect(bodyCofre.certificado.servicosHabilitados.length).toBeGreaterThanOrEqual(3);
    expect(bodyCofre.regraAlertaEquipe).toBeDefined();
  });

  it("21. Construtora: Dosagem e Usina de Concreto Normativo ABNT NBR 7212/8953 (SINAPI MT)", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/construtora/concreto-usina/calcular",
      payload: {
        fck: 30,
        volumeM3: 24,
        tipoLancamento: "bombeado",
        slumpMm: 120,
        localObra: "Residencial Tarumã - Tangará da Serra/MT",
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.especificacao.fckRequerido).toBe("30 MPa");
    expect(body.consumoTotalMateriais.sacosCimento50kg).toBeGreaterThan(150);
    expect(body.logisticaBetoneiras.viagensNecessarias).toBe(3); // 24 / 8 = 3
    expect(body.orcamentoSinapiMt.custoTotalEstimadoReais).toBeGreaterThan(10000);
  });

  it("22. Casito IA: Matriz Canônica de Dúvidas de Tangará, Crédito Caixa Express e Validação Forense de 5 Docs", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    // 1. Perguntas canônicas
    const resFaq = await app.inject({
      method: "GET",
      url: "/api/atendimento/casito/perguntas-canonicas?q=ITBI",
    });
    expect(resFaq.statusCode).toBe(200);
    const bodyFaq = resFaq.json();
    expect(bodyFaq.ok).toBe(true);
    expect(bodyFaq.perguntas.length).toBeGreaterThan(0);
    expect(bodyFaq.perguntas[0].resposta).toContain("2%");

    // 2. Simulação de crédito Caixa express
    const resCred = await app.inject({
      method: "POST",
      url: "/api/atendimento/casito/simular-credito-express",
      payload: {
        nomeCliente: "Carlos Eduardo da Silva",
        rendaBrutaFamiliar: 18500,
        valorImovel: 650000,
        saldoFgts: 50000,
        sistemaAmortizacao: "SAC",
      },
    });
    expect(resCred.statusCode).toBe(200);
    const bodyCred = resCred.json();
    expect(bodyCred.ok).toBe(true);
    expect(bodyCred.protocoloCarta).toContain("CCX-TGA-");
    expect(bodyCred.parecerMesaCredito.status).toBe("PRE_APROVADO_CAIXA");

    // 3. Validação dos 5 documentos e detecção de titularidade
    const resDocs = await app.inject({
      method: "POST",
      url: "/api/atendimento/casito/validar-documentos-ocr",
      payload: {
        nomeCliente: "Carlos Eduardo da Silva",
        documentos: [
          {
            tipo: "cnh",
            titularDetectado: "Carlos Eduardo da Silva",
            confiancaOcr: 99.4,
            nomeArquivo: "cnh_carlos.pdf",
          },
          {
            tipo: "comprovante_residencia",
            titularDetectado: "Carlos Eduardo da Silva",
            confiancaOcr: 98.7,
            nomeArquivo: "conta_energisa.pdf",
          },
          {
            tipo: "holerite",
            titularDetectado: "Carlos Eduardo da Silva",
            confiancaOcr: 99.1,
            nomeArquivo: "holerite.pdf",
          },
          {
            tipo: "certidao_casamento",
            titularDetectado: "Carlos Eduardo da Silva e Camila Fernandes da Silva",
            confiancaOcr: 97.9,
            nomeArquivo: "certidao.pdf",
          },
          {
            tipo: "extrato_fgts",
            titularDetectado: "Carlos Eduardo da Silva",
            confiancaOcr: 99.5,
            nomeArquivo: "fgts.pdf",
          },
        ],
      },
    });
    expect(resDocs.statusCode).toBe(200);
    const bodyDocs = resDocs.json();
    expect(bodyDocs.ok).toBe(true);
    expect(bodyDocs.progressoPastaPct).toBe(100);
    expect(bodyDocs.statusHomologacao).toBe("PASTA_100%_HOMOLOGADA_PARA_MINUTA");
  });

  it("23. Casito IA Conversacional: endpoint de diálogo interativo em tempo real", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const res = await app.inject({
      method: "POST",
      url: "/api/atendimento/casito/conversar",
      payload: {
        nomeCliente: "Lucas Dias da Silva",
        telefoneCliente: "+5565999887766",
        mensagem: "Olá Casito! Tenho interesse no sobrado no Buritis",
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.resposta).toBeDefined();
    expect(body.resposta.length).toBeGreaterThan(10);
    expect(body.qualificacaoBant).toBeDefined();
  });

  it("24. Ótica: Captura de Foto/Upload, Gravação de Prontuário, OS, Descontos e Pedidos de Compra", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    // 1. Analisar foto com base64 e nome do paciente (rota isolada 501)
    await registrarOticaIsolamentoRotas(app, async () => true);
    const resFoto = await app.inject({
      method: "POST",
      url: "/api/otica/receita/analisar-foto",
      payload: {
        imagemBase64: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP...",
        nomeArquivo: "receita_oftalmo_dr_mendonca.jpg",
        pacienteNome: "Mariana Souza Santos",
      },
    });
    expect(resFoto.statusCode).toBe(501);
    expect(resFoto.json().codigo).toBe("OCR_OFTALMOLOGICO_NAO_IMPLEMENTADO");

    // 2. Gravar Prontuário
    const resPront = await app.inject({
      method: "POST",
      url: "/api/otica/receita/gravar-prontuario",
      payload: {
        pacienteNome: "Mariana Souza Santos",
        medicoOftalmologista: "Dr. Roberto Mendonça - CRM-MT 5421",
        od: { esferico: -2.25, cilindrico: -0.75, eixo: 180 },
        oe: { esferico: -2.0, cilindrico: -0.5, eixo: 175 },
        dnpTotal: 62.5,
      },
    });
    expect(resPront.statusCode).toBe(200);
    const bodyPront = resPront.json();
    expect(bodyPront.ok).toBe(true);
    expect(bodyPront.protocolo).toContain("PRONT-OTICA-2026-");

    // 3. Criar Ordem de Serviço (OS)
    const resOs = await app.inject({
      method: "POST",
      url: "/api/otica/os/criar",
      payload: {
        pacienteNome: "Mariana Souza Santos",
        armacaoModelo: "Armação Acetato Retrô Tartaruga - Ref. OT402",
        lentesTipo: "Multifocal Digital Free-Form Policarbonato 1.59",
        valorArmacao: 285.0,
        valorLentes: 750.0,
      },
    });
    expect(resOs.statusCode).toBe(200);
    const bodyOs = resOs.json();
    expect(bodyOs.ok).toBe(true);
    expect(bodyOs.osNumero).toContain("OS-2026-OTICA-");
    expect(bodyOs.ordemServico.valorTotal).toBe(1035.0);

    // 4. Listar Prontuários e OSs
    const resListar = await app.inject({
      method: "GET",
      url: "/api/otica/prontuarios-os",
    });
    expect(resListar.statusCode).toBe(200);
    const bodyListar = resListar.json();
    expect(bodyListar.prontuarios.length).toBeGreaterThanOrEqual(1);
    expect(bodyListar.ordensServico.length).toBeGreaterThanOrEqual(1);

    // 5. Aplicar Desconto e Emitir Pedido de Compra de Estoque
    const resDesc = await app.inject({
      method: "POST",
      url: "/api/otica/estoque/aplicar-desconto",
      payload: { modelo: "Ref. OT402", descontoPercentual: 25 },
    });
    expect(resDesc.statusCode).toBe(200);
    expect(resDesc.json().status).toBe("promocao_ativa");

    const resPc = await app.inject({
      method: "POST",
      url: "/api/otica/estoque/emitir-pedido-compra",
      payload: { item: "Monofocal BlueCut (-1.50 a -2.50)", quantidade: 20 },
    });
    expect(resPc.statusCode).toBe(200);
    expect(resPc.json().pedidoNumero).toContain("PC-2026-LENTES-");

    // 6. Construtora: Upload de Projeto SketchUp
    const resSkp = await app.inject({
      method: "POST",
      url: "/api/construtora/sketchup-video/upload",
      payload: {
        nome: "Edifício Comercial Tangará Tower",
        arquivoOrigem: "tangara_tower_v1.skp",
      },
    });
    expect(resSkp.statusCode).toBe(200);
    expect(resSkp.json().projeto.arquivoOrigem).toBe("tangara_tower_v1.skp");
  });

  it("Tarefa 12: deve consultar série oficial do BACEN SGS 192 (INCC-M FGV) e retornar rótulo, código e fonte corretos", async () => {
    _limparCacheInccBacen();
    const fetchOriginal = globalThis.fetch;
    let urlChamada = "";
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      urlChamada = String(input);
      return {
        ok: true,
        json: async () => [
          { data: "01/10/2026", valor: "0.20" },
          { data: "01/11/2026", valor: "0.25" },
        ],
      } as unknown as Response;
    }) as typeof fetch;

    try {
      const resIncc = await obterDadosInccBacen();
      expect(urlChamada).toContain("bcdata.sgs.192");
      expect(resIncc.codigoSerie).toBe(192);
      expect(resIncc.rotulo).toBe("INCC-M");
      expect(resIncc.fonte).toBe("Banco Central do Brasil (SGS Série 192 - INCC-M / FGV)");
      expect(resIncc.status).toBe("DISPONÍVEL");
      expect(resIncc.valorMensalPct).toBe(0.25);
    } finally {
      globalThis.fetch = fetchOriginal;
      _limparCacheInccBacen();
    }
  });

  it("Tarefa 20: POST /api/erp/mcp/rpc deve exigir sessão com permissão erp.ler e registrar auditoria", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app, {
      sessaoEquipe: async (token) => {
        if (!token) return null;
        if (token === "Bearer token-sem-erp") {
          return { usuarioId: "usr-sem-erp", tenantId: "tenant-1", site: "casanova", permissoes: ["outro.modulo"] };
        }
        if (token === "Bearer token-com-erp") {
          return { usuarioId: "usr-com-erp", tenantId: "tenant-1", site: "casanova", permissoes: ["erp.ler"] };
        }
        return null;
      },
    });

    // 1. Sem token -> 401
    const resSemToken = await app.inject({
      method: "POST",
      url: "/api/erp/mcp/rpc",
      payload: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "erp_fiscal_classificacao_auditar" } },
    });
    expect(resSemToken.statusCode).toBe(401);

    // 2. Com token sem permissão erp.ler -> 403
    const resSemPermissao = await app.inject({
      method: "POST",
      url: "/api/erp/mcp/rpc",
      headers: { authorization: "Bearer token-sem-erp" },
      payload: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "erp_fiscal_classificacao_auditar" } },
    });
    expect(resSemPermissao.statusCode).toBe(403);

    // 3. Com token válido com permissão erp.ler -> 200 e gera log de auditoria
    const resComPermissao = await app.inject({
      method: "POST",
      url: "/api/erp/mcp/rpc",
      headers: { authorization: "Bearer token-com-erp" },
      payload: { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "erp_fiscal_classificacao_auditar" } },
    });
    expect(resComPermissao.statusCode).toBe(200);

    const logAudit = STORE_TRILHA_AUDITORIA.find((l) => l.modulo === "ERP_MCP_RPC");
    expect(logAudit).toBeDefined();
    expect(logAudit?.operador).toBe("usr-com-erp");
    expect(logAudit?.acao).toContain("CHAMADA_MCP_ERP_FISCAL_CLASSIFICACAO_AUDITAR");
  });

  it("Tarefa 21: rotas /api/construtora/sketchup-video/* devem exigir sessão sempre, mesmo sem header authorization", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app, {
      sessaoEquipe: async (token) => {
        if (token === "Bearer token-valido") {
          return { usuarioId: "usr-1", tenantId: "tenant-1", site: "casanova", permissoes: ["construtora.obras"] };
        }
        return null;
      },
    });

    // 1. GET /projetos sem authorization -> 401
    const resProjSemAuth = await app.inject({
      method: "GET",
      url: "/api/construtora/sketchup-video/projetos",
    });
    expect(resProjSemAuth.statusCode).toBe(401);

    // 2. POST /gerar sem authorization -> 401
    const resGerarSemAuth = await app.inject({
      method: "POST",
      url: "/api/construtora/sketchup-video/gerar",
      payload: { projetoNome: "Residencial Tarumã", estiloEfeitos: "azul_casanova" },
    });
    expect(resGerarSemAuth.statusCode).toBe(401);

    // 3. GET /projetos com token válido -> 200
    const resProjComAuth = await app.inject({
      method: "GET",
      url: "/api/construtora/sketchup-video/projetos",
      headers: { authorization: "Bearer token-valido" },
    });
    expect(resProjComAuth.statusCode).toBe(200);
  });
  it("25. Site e Portais 360: Inteligência de Mercado Real de Tangará da Serra (Sentinela + Acervo Oficial)", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const res = await app.inject({
      method: "GET",
      url: "/api/site-portais/inteligencia-completa?dias=30&site=casanova",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.acervoCasaNova.totalImoveis).toBe(396);
    expect(body.mercadoTangaraSentinela.totalImoveisMonitorados).toBe(2275);
    expect(body.mercadoTangaraSentinela.bairrosMapeados.length).toBeGreaterThanOrEqual(5);
    expect(body.statusPortais.length).toBeGreaterThanOrEqual(4);
    expect(body.saudeTecnicaSiteSeo.sitemapTotalUrls).toBe(396);
    expect(body.gapsCaptacaoEOferta.length).toBeGreaterThanOrEqual(3);
    expect(body.funilCasitoSite.interacoesCasitoWhatsApp).toBeGreaterThan(100);
  });

  it("26. Site e Portais 360: Ação de Regenerar Feed XML dos Portais (ZAP, VivaReal, OLX)", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const res = await app.inject({
      method: "POST",
      url: "/api/site-portais/feed/regenerar",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.totalAnunciosHomologados).toBe(342);
    expect(body.portaisNotificados).toContain("ZAP Imóveis");
    expect(body.portaisNotificados).toContain("VivaReal");
  });

  it("27. Inteligência Competitiva: Radar de Brechas e Quedas de Preço de Concorrentes em Tangará", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const res = await app.inject({
      method: "GET",
      url: "/api/inteligencia/competitiva/radar-brechas",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.totalConcorrentesMonitorados).toBe(28);
    expect(body.totalImoveisMapeados).toBe(2275);
    expect(body.matrizVantagemCompetitiva.length).toBeGreaterThanOrEqual(5);
    expect(body.quedasDePrecoDetectadas.length).toBeGreaterThanOrEqual(2);
    expect(body.imoveisEncalhadosConcorrencia.length).toBeGreaterThanOrEqual(2);
  });

  it("28. Inteligência Competitiva: Acolhimento e Ação de Capturar Brecha para Corretor", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const res = await app.inject({
      method: "POST",
      url: "/api/inteligencia/competitiva/capturar-brecha",
      payload: {
        brechaId: "enc-01",
        corretorId: "Rodrigo Gonçalves",
        estrategia: "Tour 3D + Crédito Caixa Express",
      },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.protocolo).toContain("BRECHA-TGA-");
    expect(body.detalhes.corretorResponsavel).toContain("Rodrigo Gonçalves");
  });

  it("29. Conexão Ativa & Performance: Barramento de Eventos e Cockpit 360", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const res = await app.inject({
      method: "GET",
      url: "/api/plataforma/conexao-ativa/status",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.cockpitStatus).toBe("OPERACIONAL_100_PORCENTO");
    expect(body.subSistemas.length).toBeGreaterThanOrEqual(5);
    expect(body.metricasPerformance.cacheHitRatePct).toBeGreaterThan(90);
    expect(body.eventosRecentes.length).toBeGreaterThanOrEqual(3);
  });

  it("30. Performance: Limpeza e Pré-aquecimento de Cache e Índices", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const res = await app.inject({
      method: "POST",
      url: "/api/plataforma/conexao-ativa/otimizar-performance",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.ok).toBe(true);
    expect(body.novosCachesPreAquecidos.length).toBeGreaterThanOrEqual(3);
    expect(body.ganhoLatenciaPct).toBeGreaterThan(20);
  });
});

describe("DIFAL e INCC da construtora", () => {
  it("DIFAL de MG para MT usa 7% e não inventa frete", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);
    const r = await app.inject({
      method: "POST",
      url: "/api/construtora/suprimentos/cnd-difal-frete",
      payload: { estadoOrigem: "MG", valorMercadoria: 10000 },
    });
    expect(r.json().tributarioSefazMt).toMatchObject({
      aliquotaInterestadualPct: 7,
      difalPct: 10,
      valorDifalSefazMt: 1000,
    });
    expect(r.json().custoTotalEntregueObra).toBeNull();
  });

  it("INCC não usa a série 189 (IGP-M)", () => {
    expect(SERIE_INCC_SGS).not.toBe("189");
    expect(FONTE_INCC_SGS).toContain("INCC");
  });
});
