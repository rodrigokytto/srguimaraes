import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/**
 * Rotas exclusivas do domínio da Ótica (isolamento de dados de saúde).
 * A leitura real de receitas oftalmológicas ocorre estritamente dentro de @plataforma/mod-otica
 * (`otica.receitas.ler` com permissão `otica.receita.gravar`).
 */
export async function registrarOticaIsolamentoRotas(
  app: FastifyInstance,
  exigirSessao: (req: FastifyRequest, reply: FastifyReply) => Promise<boolean>,
): Promise<void> {
  app.post("/api/otica/receita/analisar-foto", async (req, reply) => {
    if (!(await exigirSessao(req, reply))) return;
    return reply.code(501).send({
      ok: false,
      codigo: "OCR_OFTALMOLOGICO_NAO_IMPLEMENTADO",
      mensagem:
        "Leitura automática de receita oftalmológica desabilitada nesta rota (501): dados de saúde são restritos ao módulo @plataforma/mod-otica (otica.receitas.ler) com validação humana de técnico óptico responsável.",
    });
  });

  app.get("/api/otica/estoque/especialista-ia", async (req, reply) => {
    if (!(await exigirSessao(req, reply))) return;
    return reply.code(501).send({
      ok: false,
      codigo: "ESTOQUE_OTICA_NAO_MIGRADO",
      mensagem: "Aguardando migração do estoque real das 4 lojas da ótica para cálculo de curva ABC e giro.",
      analiseGiroEstoque: null,
    });
  });
}
