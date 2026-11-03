import { FONTES_PUBLICAS, FONTES_TERRITORIO, interpretarTerritorio } from "@plataforma/mod-integracoes";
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
  app.get<{ Params: { camada: string } }>("/ibge/territorio/:camada", async (req, reply) => {
    if (!Object.hasOwn(FONTES_TERRITORIO, req.params.camada))
      return reply.code(404).send({ erro: "Camada não encontrada." });
    const camada = req.params.camada as keyof typeof FONTES_TERRITORIO;
    try {
      const r = await requisitar(FONTES_TERRITORIO[camada], {
        signal: AbortSignal.timeout(20000),
        redirect: "error",
        headers: { accept: "application/json" },
      });
      if (!r.ok || !r.body) throw Error("Fonte indisponível.");
      const leitor = r.body.getReader(),
        partes: Uint8Array[] = [];
      let tamanho = 0;
      try {
        while (true) {
          const p = await leitor.read();
          if (p.done) break;
          tamanho += p.value.length;
          if (tamanho > 600000) {
            await leitor.cancel();
            throw Error("Resposta acima do limite.");
          }
          partes.push(p.value);
        }
      } finally {
        leitor.releaseLock();
      }
      const bruto = JSON.parse(new TextDecoder().decode(Buffer.concat(partes)));
      interpretarTerritorio(camada, bruto, new Date());
      return reply.header("cache-control", "no-store").send(bruto);
    } catch {
      return reply.code(503).send({ erro: "Camada territorial indisponível; última leitura preservada pelo sistema." });
    }
  });
  return app;
}
