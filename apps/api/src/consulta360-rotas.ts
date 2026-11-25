import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/**
 * Rotas legadas do antigo módulo Consulta 360 (removido em 25/11/2026). O dossiê deste módulo montava família,
 * imóveis, veículos, IRPF e FGTS de qualquer CPF ou nome, sem login e com dado escrito no código. As rotas seguem
 * respondendo 410 por 30 dias, para os logs mostrarem quem ainda chama; depois saem. Consulta de pessoa: dossiê de
 * crédito (mod-credito), com consentimento `analise_credito`, trilha e fontes reais.
 */
export function registrarConsulta360Rotas(app: FastifyInstance): void {
  const desativada = (_req: FastifyRequest, reply: FastifyReply) =>
    reply.code(410).send({
      ok: false,
      erro: "Consulta desativada.",
      motivo: "Esta rota montava dossiê de pessoa sem fonte real e sem consentimento.",
      ondeConsultar: "Plataforma › Consulta CPF (dossiê com consentimento e fontes oficiais).",
    });

  app.get("/api/consulta360/saude", async () => ({
    status: "ONLINE",
    modulo: "mod-consulta360",
    consultaDesativada: true,
    ondeConsultar: "Plataforma › Consulta CPF",
  }));
  app.get("/api/consulta360/integracoes/validar", desativada);
  app.get("/api/consulta360/apis-publicas/avancadas", desativada);
  app.post("/api/consulta360/consultar", desativada);
  app.get("/api/consulta360/dossie/:documento", desativada);
  app.get("/api/consulta360/grafo/:documento", desativada);
  app.post("/api/consulta360/exportar/excel", desativada);
  app.post("/api/consulta360/exportar/pdf", desativada);
}
