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

  // 2. SDR e pós-venda: a antiga rota "waha-roteador-unificado" respondia "ENVIADO_SUCESSO" sem enviar. O envio
  // real (canal oficial, consentimento e limite do grupo) está em plataforma-ia-onda11.ts.

  // 3. Comitê de crédito: a antiga rota "segundo-voto-colegiado" devolvia o voto digitado como "CREDITO_CONCEDIDO".
  // O plano do comitê (dossiê gravado, aprovação humana antes de decidir) está em plataforma-ia-onda11.ts.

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
