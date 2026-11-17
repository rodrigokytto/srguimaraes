import type { ServicoConsulta360 } from "@plataforma/mod-consulta360";
import { EntradaConsulta360Schema } from "@plataforma/mod-consulta360";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

/**
 * Endpoints RESTful de Alta Disponibilidade para o Módulo Consulta360 / DataGraph Brasil
 * Conecta o ecossistema imobiliário (Casa Nova Imóveis & Ultra Construtora)
 */
export function registrarConsulta360Rotas(app: FastifyInstance, servico: ServicoConsulta360): void {
  // 1. Health check e status das integrações
  app.get("/api/consulta360/saude", async () => {
    return {
      status: "ONLINE",
      modulo: "mod-consulta360",
      versao: "1.0.0",
      motorIaGcp: "Google Gemini 2.5 Flash (rodrigo.goncalves@kytto.com.br)",
      grafos: "Cascata Multinível 1º, 2º e 3º Graus (Graphology)",
      exportadores: ["Excel Corporativo 6 Abas (ExcelJS)", "PDF Pericial SHA-256 (PDF-Lib)"],
      fontesAtivas: [
        "Receita Federal do Brasil (Módulo 11 Oficial)",
        "BrasilAPI & CNPJ.ws (QSA & CNAE)",
        "DataJud CNJ (Tribunais e Processos)",
        "TSE DivulgaCand (Doações Eleitorais)",
        "INPI (Marcas e Patentes)",
        "CENPROT (Protestos em Cartório)",
        "ESG & IBAMA (Embargos Ambientais)",
      ],
      tempoServidor: new Date().toISOString(),
    };
  });

  // 2. Consulta Completa por CPF, CNPJ ou Nome
  app.post("/api/consulta360/consultar", async (req: FastifyRequest, reply) => {
    try {
      const entrada = EntradaConsulta360Schema.parse(req.body);
      const tenantId = (req.headers["x-tenant-id"] as string) || "casanova-ultra";
      const dossie = await servico.consultar(entrada, tenantId);
      return reply.send(dossie);
    } catch (erro: any) {
      req.log.error(erro);
      return reply.status(400).send({
        erro: "FALHA_CONSULTA_360",
        mensagem: erro.message || "Parâmetros inválidos para consulta 360",
      });
    }
  });

  // 3. Obter Dossiê Resumido por Documento
  app.get(
    "/api/consulta360/dossie/:documento",
    async (req: FastifyRequest<{ Params: { documento: string } }>, reply) => {
      try {
        const { documento } = req.params;
        const tenantId = (req.headers["x-tenant-id"] as string) || "casanova-ultra";
        const dossie = await servico.consultar({ documentoOuNome: documento }, tenantId);
        return reply.send(dossie);
      } catch (erro: any) {
        req.log.error(erro);
        return reply.status(400).send({ erro: "FALHA_OBTER_DOSSIE", mensagem: erro.message });
      }
    },
  );

  // 4. Obter Apenas o Grafo e Métricas
  app.get(
    "/api/consulta360/grafo/:documento",
    async (req: FastifyRequest<{ Params: { documento: string }; Querystring: { profundidade?: string } }>, reply) => {
      try {
        const { documento } = req.params;
        const profundidade = parseInt(req.query.profundidade || "2", 10);
        const tenantId = (req.headers["x-tenant-id"] as string) || "casanova-ultra";
        const dossie = await servico.consultar(
          { documentoOuNome: documento, profundidadeGrafo: profundidade },
          tenantId,
        );
        return reply.send(dossie.grafo);
      } catch (erro: any) {
        req.log.error(erro);
        return reply.status(400).send({ erro: "FALHA_GRAFO", mensagem: erro.message });
      }
    },
  );

  // 5. Download da Planilha Excel (.xlsx) em 6 Abas
  app.post("/api/consulta360/exportar/excel", async (req: FastifyRequest, reply) => {
    try {
      const entrada = EntradaConsulta360Schema.parse(req.body);
      const tenantId = (req.headers["x-tenant-id"] as string) || "casanova-ultra";
      const dossie = await servico.consultar(entrada, tenantId);
      const buffer = await servico.exportarExcel(dossie);

      const nomeArquivo = `dossie_consulta360_${dossie.identificacao.documentoLimpo}.xlsx`;
      reply.header("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      reply.header("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
      reply.header("X-Dossie-SHA256", dossie.conformidadeLgpd.hashIntegridadeSha256);
      return reply.send(buffer);
    } catch (erro: any) {
      req.log.error(erro);
      return reply.status(400).send({ erro: "FALHA_EXPORTAR_EXCEL", mensagem: erro.message });
    }
  });

  // 6. Download do Relatório Pericial em PDF
  app.post("/api/consulta360/exportar/pdf", async (req: FastifyRequest, reply) => {
    try {
      const entrada = EntradaConsulta360Schema.parse(req.body);
      const tenantId = (req.headers["x-tenant-id"] as string) || "casanova-ultra";
      const dossie = await servico.consultar(entrada, tenantId);
      const buffer = await servico.exportarPdf(dossie);

      const nomeArquivo = `dossie_pericial_360_${dossie.identificacao.documentoLimpo}.pdf`;
      reply.header("Content-Type", "application/pdf");
      reply.header("Content-Disposition", `attachment; filename="${nomeArquivo}"`);
      reply.header("X-Dossie-SHA256", dossie.conformidadeLgpd.hashIntegridadeSha256);
      return reply.send(buffer);
    } catch (erro: any) {
      req.log.error(erro);
      return reply.status(400).send({ erro: "FALHA_EXPORTAR_PDF", mensagem: erro.message });
    }
  });
}
