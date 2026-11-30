import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

/**
 * Rotas exclusivas do domínio da Ótica (isolamento de dados de saúde).
 * A leitura real de receitas oftalmológicas ocorre estritamente dentro de @plataforma/mod-otica
 * (`otica.receitas.ler` com permissão `otica.receita.gravar`), exposta em POST /api/otica/receitas/extrair-ia.
 */
export async function registrarOticaIsolamentoRotas(
  app: FastifyInstance,
  exigirSessao: (req: FastifyRequest, reply: FastifyReply) => Promise<boolean>,
): Promise<void> {
  app.post("/api/otica/receita/analisar-foto", async (req, reply) => {
    if (!(await exigirSessao(req, reply))) return;
    return reply.code(410).send({
      ok: false,
      codigo: "ROTA_MOVIDA",
      mensagem:
        "Leitura de receita pela foto: use POST /api/otica/receitas/extrair-ia (módulo da ótica, trilha de acesso e conferência obrigatória do optometrista).",
    });
  });
}
