import type { ServicoConsulta360 } from "@plataforma/mod-consulta360";
import { ValidadorIntegracoesCompletas } from "@plataforma/mod-consulta360";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/**
 * Endpoints RESTful de Alta Disponibilidade para o Módulo Consulta360 / DataGraph Brasil
 * Conecta o ecossistema imobiliário (Casa Nova Imóveis & Ultra Construtora)
 */
export interface DependenciasConsulta360Rotas {
  sessaoEquipe?: (cabecalho?: string) => Promise<{
    usuarioId: string;
    tenantId: string;
    site?: string;
    permissoes?: string[];
  } | null>;
}

export function registrarConsulta360Rotas(
  app: FastifyInstance,
  _servico: ServicoConsulta360,
  deps?: DependenciasConsulta360Rotas,
): void {
  // Contenção de 25/11/2026 (LGPD): o dossiê deste módulo montava família, imóveis, veículos, IRPF e FGTS de
  // qualquer CPF ou nome, sem login e com dado escrito no código. Consulta de pessoa só pelo dossiê de crédito
  // (mod-credito), com consentimento `analise_credito`, trilha e fontes reais.
  const desativada = (_req: FastifyRequest, reply: FastifyReply) =>
    reply.code(410).send({
      ok: false,
      erro: "Consulta desativada.",
      motivo: "Esta rota montava dossiê de pessoa sem fonte real e sem consentimento.",
      ondeConsultar: "Plataforma › Análise de Crédito (dossiê com consentimento e fontes oficiais).",
    });

  app.get("/api/consulta360/saude", async () => ({
    status: "ONLINE",
    modulo: "mod-consulta360",
    consultaDesativada: true,
    ondeConsultar: "Plataforma › Análise de Crédito",
  }));

  // 1b. Validador Pericial das 48 Integrações em Tempo Real (exige sessão de administrador)
  app.get("/api/consulta360/integracoes/validar", async (req, reply) => {
    if (deps?.sessaoEquipe) {
      const sessao = await deps.sessaoEquipe(req.headers.authorization);
      if (!sessao) {
        return reply.code(401).send({ ok: false, erro: "Autenticação requerida. Faça login como administrador." });
      }
      const permissoes = sessao.permissoes ?? [];
      const ehAdmin = permissoes.includes("acesso.gerenciar") || permissoes.includes("administrador");
      if (!ehAdmin) {
        return reply
          .code(403)
          .send({ ok: false, erro: "Apenas administradores podem acionar a validação ao vivo das 48 integrações." });
      }
    }
    try {
      const validador = new ValidadorIntegracoesCompletas();
      const relatorio = await validador.validarTodas();
      return reply.send(relatorio);
    } catch (erro: any) {
      return reply.status(500).send({ erro: "FALHA_VALIDACAO_INTEGRACOES", mensagem: erro.message });
    }
  });

  app.get("/api/consulta360/apis-publicas/avancadas", desativada);
  app.post("/api/consulta360/consultar", desativada);
  app.get("/api/consulta360/dossie/:documento", desativada);
  app.get("/api/consulta360/grafo/:documento", desativada);
  app.post("/api/consulta360/exportar/excel", desativada);
  app.post("/api/consulta360/exportar/pdf", desativada);
}
