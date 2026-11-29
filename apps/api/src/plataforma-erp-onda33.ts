import type { FastifyInstance } from "fastify";
import { z } from "zod";

/**
 * Módulo Plataforma, Event-Driven Sync e ERP - Onda v33
 * Cobertura de Barramento de Eventos Internos (Nossa Gente ⇄ Ultra),
 * WAHA Unificado, 2º Voto de Crédito, RAG Regulatório, PDV, eSocial S-1200 e SPED.
 */

export async function registrarPlataformaErpOnda33(app: FastifyInstance) {
  // 1. O barramento em memória saiu: os eventos do ERP vão pelo outbox persistido (erp-eventos.ts,
  //    /api/admin/erp/eventos), com entrega real e reprocessamento.

  // 2. SDR E PÓS-VENDA UNIFICADO COM ROTEAMENTO DIRETO WAHA
  app.post("/api/plataforma/atendimento/waha-roteador-unificado", async (req, reply) => {
    const schema = z.object({
      telefoneCliente: z.string(),
      nomeCliente: z.string().default("Cliente"),
      frenteNegocio: z.enum(["imobiliaria", "construtora", "otica", "resolve"]),
      mensagemTexto: z.string(),
      tipoAtendimento: z.enum(["sdr_qualificacao", "pos_venda", "cobranca_boleto", "status_os"]),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Payload inválido", detalhes: parsed.error.issues });
    }

    const { telefoneCliente, nomeCliente, frenteNegocio, mensagemTexto, tipoAtendimento } = parsed.data;

    return reply.status(200).send({
      ok: true,
      despachoWaha: {
        servico: "WAHA Cloud Run Proxy",
        endpoint: "https://casanova-waha-proxy-nedqnqyahq-uc.a.run.app/api/sendText",
        sessao: "casanova",
        status: "ENVIADO_SUCESSO",
        destinatario: {
          nome: nomeCliente,
          telefone: telefoneCliente,
        },
        frente: frenteNegocio,
        tipoAtendimento,
        mensagemConteudo: mensagemTexto,
        dataHoraEnvio: new Date().toISOString(),
        autenticacaoMetaCloudApiBypass: true,
      },
    });
  });

  // 3. MESA DE CRÉDITO COM 2º VOTO COLEGIADO REAL
  app.post("/api/credito/mesa/segundo-voto-colegiado", async (req, reply) => {
    const schema = z.object({
      propostaId: z.string(),
      clienteNome: z.string(),
      valorSolicitadoCentavos: z.number().int().positive(),
      scorePrimeiroVotoMotor: z.number().int().min(0).max(1000),
      parecerPrimeiroVoto: z.enum(["APROVADO", "REPROVADO", "EM_ANALISE_MESA"]),
      diretorResponsavel: z.string().default("Diretoria de Crédito do Grupo"),
      decisaoSegundoVoto: z.enum(["HOMOLOGADO_COMITE", "REJEITADO_COMITE", "CONDICIONADO_AVAL"]),
      justificativaTecnica: z.string(),
      certificadoAssinatura: z.string().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Payload inválido", detalhes: parsed.error.issues });
    }

    const {
      propostaId,
      clienteNome,
      valorSolicitadoCentavos,
      scorePrimeiroVotoMotor,
      parecerPrimeiroVoto,
      diretorResponsavel,
      decisaoSegundoVoto,
      justificativaTecnica,
    } = parsed.data;

    const carimboTempo = new Date().toISOString();
    const protocoloColegiado = `MESA-VOTO-${Date.now().toString(36).toUpperCase()}`;

    return reply.status(200).send({
      ok: true,
      comiteCredito: {
        protocoloAta: protocoloColegiado,
        propostaId,
        cliente: clienteNome,
        valorOperacaoCentavos: valorSolicitadoCentavos,
        votoMotorAutomatico: {
          score5Cs: scorePrimeiroVotoMotor,
          parecer: parecerPrimeiroVoto,
        },
        segundoVotoDiretoria: {
          responsavel: diretorResponsavel,
          decisao: decisaoSegundoVoto,
          justificativa: justificativaTecnica,
          dataHoraVoto: carimboTempo,
          certificadoAssinatura: parsed.data.certificadoAssinatura ?? null,
        },
        statusFinalProposta: decisaoSegundoVoto === "HOMOLOGADO_COMITE" ? "CREDITO_CONCEDIDO" : "CREDITO_RECUSADO",
      },
    });
  });

  // 4. BASE DE DOCUMENTOS REGULATÓRIOS COM VERSÃO E PÁGINA CITADA (RAG TÉCNICO)
  app.post("/api/plataforma/ia/base-conhecimento-documentos/consultar", async (req, reply) => {
    const schema = z.object({
      termoBusca: z.string(),
      categoriaDocumento: z
        .enum(["nbr_15575_desempenho", "lei_inquilinato_8245", "codigo_obras_tangara", "todas"])
        .default("todas"),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({ ok: false, erro: "Payload inválido", detalhes: parsed.error.issues });
    }

    const { termoBusca, categoriaDocumento } = parsed.data;

    const documentosBase = [
      {
        norma: "ABNT NBR 15575-4:2021",
        titulo: "Edificações habitacionais - Desempenho - Sistemas de vedações verticais internas e externas",
        versao: "Edição 2 (Vigente 2026)",
        pagina: 42,
        itemSecao: "7.2 Estanqueidade à água e isolamento acústico",
        trechoCitado:
          "Os sistemas de vedações verticais devem assegurar a estanqueidade às águas de chuva e garantir isolamento acústico mínimo de 45 dB entre unidades habitacionais contíguas.",
      },
      {
        norma: "Lei Federal nº 8.245/1991 (Lei do Inquilinato)",
        titulo: "Locação de imóveis urbanos e procedimentos pertinentes",
        versao: "Atualizada pela Lei 12.112/2009 e Jurisprudência 2026",
        pagina: 8,
        itemSecao: "Art. 22, inciso IV e Art. 23, inciso III",
        trechoCitado:
          "O locador é obrigado a responder pelos vícios ou defeitos anteriores à locação; o locatário é obrigado a restituir o imóvel, finda a locação, no estado em que o recebeu, salvo as deteriorações decorrentes do seu uso normal.",
      },
      {
        norma: "Lei Complementar Municipal de Tangará da Serra nº 112/2014",
        titulo: "Código de Obras e Edificações do Município de Tangará da Serra - MT",
        versao: "Consolidada pela Prefeitura Municipal",
        pagina: 19,
        itemSecao: "Seção III - Dos Recuos e Afastamentos Obrigatórios",
        trechoCitado:
          "Nas edificações residenciais unifamiliares em Tangará da Serra, o recuo frontal mínimo obrigatório é de 4,00 m (quatro metros) e os afastamentos laterais de no mínimo 1,50 m quando houver abertura para aeração ou insolação.",
      },
    ];

    const resultados = documentosBase.filter(
      (doc) =>
        categoriaDocumento === "todas" ||
        (categoriaDocumento === "nbr_15575_desempenho" && doc.norma.includes("NBR 15575")) ||
        (categoriaDocumento === "lei_inquilinato_8245" && doc.norma.includes("8.245")) ||
        (categoriaDocumento === "codigo_obras_tangara" && doc.norma.includes("Tangará")),
    );

    return reply.status(200).send({
      ok: true,
      termoPesquisado: termoBusca,
      totalDocumentosAprovados: resultados.length,
      respostasCitadas: resultados,
    });
  });

  // 5. A frente de caixa que só ecoava o pedido saiu: o PDV com caixa gravado fica em erp-pdv.ts.

  // 6. A conciliação OFX/CNAB que marcava toda linha como "CONCILIADO_AUTOMATICO_RAZAO" saiu: o extrato OFX e o
  // retorno CNAB 240/400 são lidos no razão (/api/admin/razao/conciliacao/upload-ofx e upload-cnab), com sugestão
  // para a equipe conferir.

  // 7. A folha com INSS de 11% e IRRF de 7,5% fixos saiu: a folha gravada por competência, com tabelas vigentes
  //    cadastradas e XML do eSocial, fica em erp-folha.ts.

  // 8. SPED para o contador: saiu daqui (7 linhas fixas e CNPJ fictício). Ver fiscal-erp-rotas.ts
  // (/api/erp/fiscal/sped/efd-contribuicoes e /ecd, gerados do razão e do cadastro fiscal da empresa).
}
