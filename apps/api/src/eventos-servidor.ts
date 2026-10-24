import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { senhaConfere } from "./acesso.ts";

/** Consumidores auditados: identidade, qualificação e projeção de oportunidade; nenhum disparo de canal. */
export const TIPOS_REPLAY_PEDIDOS = [
  "imobiliaria.lead.recebido",
  "imobiliaria.lead.qualificado",
  "pessoas.lead.vinculado",
  "crm.oportunidade.criada",
] as const;
type Resultado = { selecionados: number; entregues: number; falhas: number };
type Dependencias = {
  segredo: () => string | undefined;
  resolverSite: (site: string) => Promise<{ tenantId: string } | null>;
  pedidos: (tenant: string, limite: number) => Promise<Resultado>;
  barramento: (tenant: string, limite: number, tipos?: readonly string[]) => Promise<Resultado>;
};
const limite = z.number().int().min(1).max(100).default(50);
const entrada = z.union([
  z.strictObject({ site: z.string().min(1).max(200), escopo: z.literal("pedidos"), limite }),
  z.strictObject({ tenantId: z.string().uuid(), limite }),
]);
export function registrarRecuperacaoEventos(app: FastifyInstance, deps: Dependencias) {
  app.post("/interno/eventos/reprocessar", async (req, reply) => {
    const esperado = deps.segredo();
    const recebido = req.headers["x-agendador-token"];
    if (!esperado || typeof recebido !== "string" || !senhaConfere(recebido, esperado))
      return reply.code(404).send({ erro: "Não encontrado." });
    const corpo = entrada.safeParse(req.body ?? {});
    if (!corpo.success)
      return reply.code(400).send({ erro: "Informe o site com escopo pedidos ou tenantId, e limite entre 1 e 100." });
    const d = corpo.data;
    const tenant = "site" in d ? (await deps.resolverSite(d.site))?.tenantId : d.tenantId;
    if (!tenant) return reply.code(404).send({ erro: "Não encontrado." });
    const pedidos = await deps.pedidos(tenant, d.limite);
    const barramento = await deps.barramento(tenant, d.limite, "site" in d ? TIPOS_REPLAY_PEDIDOS : undefined);
    // Só contagens: nunca retornar payload, erro do consumidor, nome ou contato do cliente.
    return { pedidos, barramento };
  });
}
