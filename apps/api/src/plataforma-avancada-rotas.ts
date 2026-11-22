/**
 * ROTAS FASTIFY DA PLATAFORMA AVANÇADA (IA, IMOBILIÁRIA E CONSTRUTORA)
 * Endpoints oficiais de alta completude com conformidade legal e pericial.
 */

import {
  analisarControleTecnologicoConcreto,
  apurarPocContabilERet,
  auditarMinutaContratualConstrutora,
  gerarCurvaSFisicoFinanceira,
  simularVendaNaPlanta,
} from "@plataforma/mod-construtora";
import {
  buscarImoveisPorSimilaridadeMulticriterio,
  emitirTermoCoCorretagem,
  extrairDadosImovelPorTextoOuMatricula,
  type ImovelVetorizavel,
} from "@plataforma/mod-imobiliaria";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import {
  consolidarAtendimentoPosVendaIa,
  consultarBaseCanonicaComCitacao,
  deliberarMesaCreditoColegiada,
} from "./plataforma-ia-avancada.js";

export async function registrarRotasPlataformaAvancada(app: FastifyInstance) {
  // --------------------------------------------------------------------------
  // 1. PÓS-VENDA UNIFICADO POR IA (Público / WhatsApp Casito)
  // --------------------------------------------------------------------------
  app.post("/api/publico/ia/pos-venda/consultar", async (req: FastifyRequest, reply: FastifyReply) => {
    const { cpfCnpj, telefone } = (req.body || {}) as { cpfCnpj?: string; telefone?: string };
    if (!cpfCnpj) {
      return reply.code(400).send({ ok: false, erro: "Informe o CPF ou CNPJ para consulta de pós-venda." });
    }

    const relatorio = consolidarAtendimentoPosVendaIa({ cpfCnpjCliente: cpfCnpj, telefoneCliente: telefone }, [], []);
    return reply.send({ ok: true, relatorio });
  });

  // --------------------------------------------------------------------------
  // 2. BASE CANÔNICA DE CONHECIMENTO REGULATÓRIO COM CITAÇÃO EXATA
  // --------------------------------------------------------------------------
  app.post("/api/publico/ia/conhecimento/consultar-canonico", async (req: FastifyRequest, reply: FastifyReply) => {
    const { pergunta } = (req.body || {}) as { pergunta?: string };
    if (!pergunta) {
      return reply.code(400).send({ ok: false, erro: "O parâmetro 'pergunta' é obrigatório." });
    }

    const resultado = consultarBaseCanonicaComCitacao(pergunta);
    return reply.send({ ok: true, resultado });
  });

  // --------------------------------------------------------------------------
  // 3. MESA DE CRÉDITO COLEGIADA (1º E 2º VOTO)
  // --------------------------------------------------------------------------
  app.post("/api/admin/credito/mesa/deliberar-colegiada", async (req: FastifyRequest, reply: FastifyReply) => {
    const dados = req.body as any;
    if (!dados || !dados.propostaId || !dados.rendaLiquidaFamiliarCentavos) {
      return reply
        .code(400)
        .send({ ok: false, erro: "Dados insuficientes para deliberação colegiada da mesa de crédito." });
    }

    const parecer = deliberarMesaCreditoColegiada(dados);
    return reply.send({ ok: true, parecer });
  });

  // --------------------------------------------------------------------------
  // 4. IMOBILIÁRIA: BUSCA POR SIMILARIDADE DE COSSENO E GEO
  // --------------------------------------------------------------------------
  app.post("/api/publico/imoveis/busca-similaridade-cosseno", async (req: FastifyRequest, reply: FastifyReply) => {
    const { acervo, criterios, limite } = (req.body || {}) as {
      acervo?: ImovelVetorizavel[];
      criterios?: any;
      limite?: number;
    };

    const lista = acervo || [
      {
        id: "CA-101",
        codigoReferencia: "CA-101",
        titulo: "Casa no Jardim Tarumã",
        tipo: "casa" as const,
        bairro: "Jardim Tarumã",
        precoVendaCentavos: 55000000,
        areaPrivativaM2: 155,
        quartos: 3,
        suites: 1,
        vagas: 2,
      },
      {
        id: "SO-202",
        codigoReferencia: "SO-202",
        titulo: "Sobrado no Jardim Buritis",
        tipo: "sobrado" as const,
        bairro: "Jardim Buritis",
        precoVendaCentavos: 85000000,
        areaPrivativaM2: 240,
        quartos: 4,
        suites: 2,
        vagas: 3,
      },
    ];

    const resultados = buscarImoveisPorSimilaridadeMulticriterio(lista, criterios || {}, limite || 5);
    return reply.send({ ok: true, totalEncontrados: resultados.length, resultados });
  });

  // --------------------------------------------------------------------------
  // 5. IMOBILIÁRIA: PARSER SEMÂNTICO DE CADASTRO DE IMÓVEIS
  // --------------------------------------------------------------------------
  app.post("/api/publico/imoveis/parser-cadastro-texto", async (req: FastifyRequest, reply: FastifyReply) => {
    const { texto } = (req.body || {}) as { texto?: string };
    if (!texto) {
      return reply.code(400).send({ ok: false, erro: "Texto de anúncio ou matrícula é obrigatório." });
    }

    const extraido = extrairDadosImovelPorTextoOuMatricula(texto);
    return reply.send({ ok: true, extraido });
  });

  // --------------------------------------------------------------------------
  // 6. IMOBILIÁRIA: REDE DE PARCERIAS E CO-CORRETAGEM (CRECI-MT)
  // --------------------------------------------------------------------------
  app.post("/api/admin/imobiliaria/parcerias/emitir-termo", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params || !params.imovelCodigo || !params.valorTransacaoCentavos) {
      return reply.code(400).send({ ok: false, erro: "Dados insuficientes para emitir o termo de co-corretagem." });
    }

    const termo = emitirTermoCoCorretagem(params);
    return reply.send({ ok: true, termo });
  });

  // --------------------------------------------------------------------------
  // 7. CONSTRUTORA: RECONHECIMENTO DE RECEITA POC (CPC 17) E RET 4%
  // --------------------------------------------------------------------------
  app.post("/api/admin/construtora/avancado/poc-ret", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params || !params.obraId || !params.custoTotalOrcadoCentavos) {
      return reply.code(400).send({ ok: false, erro: "Parâmetros de POC da obra incompletos." });
    }

    const resultado = apurarPocContabilERet(params);
    return reply.send({ ok: true, resultado });
  });

  // --------------------------------------------------------------------------
  // 8. CONSTRUTORA: SIMULADOR DE VENDAS NA PLANTA (INCC, SAC E PRICE)
  // --------------------------------------------------------------------------
  app.post("/api/publico/construtora/avancado/vendas-planta", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params || !params.valorImovelCentavos || !params.valorEntradaCentavos) {
      return reply.code(400).send({ ok: false, erro: "Dados da simulação de venda na planta incompletos." });
    }

    const simulacao = simularVendaNaPlanta(params);
    return reply.send({ ok: true, simulacao });
  });

  // --------------------------------------------------------------------------
  // 9. CONSTRUTORA: AUDITORIA DE MINUTA DE CONTRATO (LEI 13.786/2018)
  // --------------------------------------------------------------------------
  app.post("/api/admin/construtora/avancado/auditoria-contrato", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params || !params.textoContrato) {
      return reply
        .code(400)
        .send({ ok: false, erro: "O texto do contrato deve ser fornecido para auditoria jurídica." });
    }

    const auditoria = auditarMinutaContratualConstrutora(params);
    return reply.send({ ok: true, auditoria });
  });

  // --------------------------------------------------------------------------
  // 10. CONSTRUTORA: CONTROLE TECNOLÓGICO DE CONCRETO (NBR 5739)
  // --------------------------------------------------------------------------
  app.post("/api/admin/construtora/avancado/concreto-ensaio", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params || !params.loteUsina || !params.corposDeProva) {
      return reply
        .code(400)
        .send({ ok: false, erro: "Dados dos ensaios de compressão de corpos de prova incompletos." });
    }

    const resultado = analisarControleTecnologicoConcreto(params);
    return reply.send({ ok: true, resultado });
  });

  // --------------------------------------------------------------------------
  // 11. CONSTRUTORA: CURVA S FÍSICO-FINANCEIRA COM SINAPI-MT
  // --------------------------------------------------------------------------
  app.post("/api/admin/construtora/avancado/curva-s", async (req: FastifyRequest, reply: FastifyReply) => {
    const params = req.body as any;
    if (!params || !params.obraId || !params.itensEtapas) {
      return reply.code(400).send({ ok: false, erro: "Dados do orçamento SINAPI da obra incompletos." });
    }

    const curvaS = gerarCurvaSFisicoFinanceira(params);
    return reply.send({ ok: true, curvaS });
  });
}
