import type { FastifyInstance, FastifyReply } from "fastify";

/**
 * Ótica da onda 33: todas as rotas saíram (410). Elas devolviam lojas, CNPJs, gerentes, faturamento, NFC-e,
 * estoque e OS fixos no código, com telefone e nome de exemplo. O que é real está no módulo da ótica
 * (`otica.*`, tela /plataforma/otica) e nas rotas de otica-avancada-rotas.ts.
 */
const desativada = (destino: string) => async (_req: unknown, reply: FastifyReply) =>
  reply.code(410).send({ erro: `Rota desativada. Use ${destino}.` });

export async function registrarOticaOnda33(app: FastifyInstance) {
  app.post("/api/otica/vendas/pdv-balcao", desativada("otica.vendas.registrar (tela da Ótica, aba Balcão)"));
  // Receita é dado de saúde e fica só no módulo da ótica (tRPC otica.receitas.*), com tenant, permissão e trilha.
  app.post("/api/otica/receitas/registro-sensivel-lgpd", async (_req, reply) =>
    reply.code(410).send({ erro: "Rota desativada. Registre a receita na tela da Ótica." }),
  );
  app.post(
    "/api/otica/relacionamento/regua-disparo-recompra-weibull",
    desativada("a aba Recompra da tela da Ótica (otica.recompra.previsao)"),
  );
  app.post(
    "/api/otica/ia/especialista-estoque",
    desativada("GET /api/otica/estoque/transferencias ou a aba Estoque inteligente"),
  );
  app.post("/api/otica/laboratorio/ordem-servico-os", desativada("otica.os.abrir (tela da Ótica, aba Laboratório)"));
  app.get("/api/otica/gestao/indicadores-reais-lojas", desativada("otica.metricas (tela da Ótica, aba Indicadores)"));
}
