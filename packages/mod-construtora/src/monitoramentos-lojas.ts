import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

const monitoramento = z
  .object({
    provedor: z.enum(["mercadolivre", "magalu"]),
    codigo: z
      .string()
      .trim()
      .min(3)
      .max(80)
      .regex(/^[A-Za-z0-9_-]+$/),
    rotulo: z.string().trim().min(3).max(120),
    cep: z.string().regex(/^\d{8}$/),
  })
  .strict()
  .refine(
    (v) => v.provedor !== "mercadolivre" || /^MLB\d{6,14}$/.test(v.codigo),
    "Informe o código MLB completo do anúncio.",
  );
export const monitoramentosLojas = z
  .array(monitoramento)
  .max(10)
  .refine(
    (v) => new Set(v.map((x) => `${x.provedor}:${x.codigo}:${x.cep}`)).size === v.length,
    "Monitoramentos duplicados.",
  );
export type MonitoramentoLoja = z.infer<typeof monitoramento>;
export function criarMonitoramentosLojas(
  repo: RepositorioRegistros,
  empresa: (tenant: string) => Promise<{ id: string }>,
  agora = () => new Date(),
) {
  return {
    async listar(tenant: string) {
      const e = await empresa(tenant);
      return repo.transacao(
        tenant,
        async (tx) => (await tx.obter<{ itens: MonitoramentoLoja[] }>("lojas_monitoradas", e.id, e.id))?.itens ?? [],
      );
    },
    async salvar(tenant: string, itens: MonitoramentoLoja[], ator: string) {
      const e = await empresa(tenant),
        validados = monitoramentosLojas.parse(itens);
      return repo.transacao(tenant, async (tx) => {
        const anterior = await tx.obter<{ itens: MonitoramentoLoja[] }>("lojas_monitoradas", e.id, e.id);
        const registro = { itens: validados, alteradoEm: agora().toISOString() };
        await tx.salvar("lojas_monitoradas", e.id, e.id, registro);
        await tx.salvar("lojas_monitoradas_auditoria", randomUUID(), e.id, {
          ...registro,
          anterior: anterior?.itens ?? [],
          ator,
        });
        return registro;
      });
    },
  };
}
