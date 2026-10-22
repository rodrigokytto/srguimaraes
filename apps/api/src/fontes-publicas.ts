import { FONTES_PUBLICAS } from "@plataforma/mod-integracoes";
import Fastify from "fastify";
import { z } from "zod";

/** Conector regional sem banco ou segredos; IAM do Cloud Run exige identidade do chamador. */
export function criarServidorFontes(requisitar: typeof fetch = fetch) {
  const app = Fastify({ logger: false, bodyLimit: 1024 });
  const municipios = z
    .array(z.object({ id: z.number().int().positive(), nome: z.string().min(1).max(200) }))
    .min(1)
    .max(1000);
  app.get("/saude", async () => ({ ok: true, fonte: "IBGE", escopo: "somente_dados_publicos" }));
  app.get("/ibge/municipios-mt", async (_req, reply) => {
    try {
      const r = await requisitar(FONTES_PUBLICAS.ibge.url, {
        signal: AbortSignal.timeout(10_000),
        redirect: "error",
        headers: { accept: "application/json" },
      });
      if (!r.ok) throw new Error("Fonte indisponível.");
      const texto = await r.text();
      if (texto.length > 1_000_000) throw new Error("Resposta fora do limite.");
      const dados = municipios.parse(JSON.parse(texto));
      return reply.header("cache-control", "no-store").send(dados);
    } catch {
      return reply.code(503).send({ erro: "Fonte pública indisponível." });
    }
  });
  return app;
}
