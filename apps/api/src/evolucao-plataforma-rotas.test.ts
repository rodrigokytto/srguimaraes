import fastify from "fastify";
import { describe, expect, it } from "vitest";
import { registrarEvolucaoPlataformaRotas } from "./evolucao-plataforma-rotas.ts";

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
    expect(data.modelos.length).toBeGreaterThanOrEqual(4);
    expect(data.modelos[0].custoPorToken).toBe(0);
    expect(data.soberaniaDados).toContain("VPC privada");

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
  });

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

  it("deve gerenciar Compliance LGPD (Pedidos do Titular e Trilha de Auditoria Forense)", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resPedidos = await app.inject({
      method: "GET",
      url: "/api/compliance/lgpd/pedidos",
    });
    expect(resPedidos.statusCode).toBe(200);
    const dataPedidos = JSON.parse(resPedidos.payload);
    // Sem pedido de exemplo com pessoa real: a lista começa vazia e só tem o que for registrado.
    expect(Array.isArray(dataPedidos.pedidos)).toBe(true);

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

  it("deve gerenciar vídeos de obras a partir de modelos SketchUp 3D", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/sketchup-video/projetos",
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.projetosSketchup.length).toBeGreaterThanOrEqual(2);
  });

  it("deve calcular CND Estadual MT, DIFAL SEFAZ-MT e frete rodoviário", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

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
    expect(data.cndEstadualSefazMt.situacao).toContain("CERTIDÃO NEGATIVA");
  });

  it("deve monitorar índices e commodities de construção (INCC, CUB-MT, SINAPI)", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "GET",
      url: "/api/construtora/indices/monitor-commodities",
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.indicesOficiais.inccDiFgv).toBeDefined();
    expect(data.indicesOficiais.cubMtSinduscon.padraoR1NormalM2).toBeGreaterThan(2000);
    expect(data.commoditiesPrincipais.length).toBeGreaterThanOrEqual(4);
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

  it("deve ler receita oftalmológica pela foto com OCR e sugerir lentes", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const res = await app.inject({
      method: "POST",
      url: "/api/otica/receita/analisar-foto",
      payload: { fotoReceitaUrl: "/storage/receitas/receita_lucas_tga.jpg" },
    });
    expect(res.statusCode).toBe(200);
    const data = JSON.parse(res.payload);
    expect(data.dadosExtraidos.olhoDireitoOD.esferico).toBe(-2.25);
    expect(data.dadosExtraidos.dnpMilimetros.total).toBe(62.5);
    expect(data.lentesRecomendadasIa.length).toBeGreaterThanOrEqual(1);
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

  it("deve gerenciar o Cofre de Certificado Digital A1 e testar comunicação SEFAZ-MT", async () => {
    const app = fastify();
    await registrarEvolucaoPlataformaRotas(app);

    const resCofre = await app.inject({
      method: "GET",
      url: "/api/erp/fiscal/cofre-a1",
    });
    expect(resCofre.statusCode).toBe(200);
    const dataCofre = JSON.parse(resCofre.payload);
    expect(dataCofre.certificado.temCertificadoInstalado).toBe(true);
    expect(dataCofre.certificado.cnpj).toBe("31.442.890/0001-92");

    const resTestar = await app.inject({
      method: "POST",
      url: "/api/erp/fiscal/cofre-a1/testar",
    });
    expect(resTestar.statusCode).toBe(200);
    const dataTestar = JSON.parse(resTestar.payload);
    expect(dataTestar.comunicacaoSefazMt).toContain("HOMOLOGADA");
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
});
