import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
export const entradaHabilitacaoCompras = z
  .object({
    provedor: z.enum(["mercadolivre", "magalu", "amazon", "fornecedores"]),
    etapa: z.enum(["pendente", "solicitado", "homologacao"]),
    versao: z.number().int().nonnegative(),
    evidencia: z.string().trim().min(5).max(160),
    confirmado: z.literal(true),
  })
  .strict();
type Andamento = Omit<z.infer<typeof entradaHabilitacaoCompras>, "confirmado"> & { alteradoEm: string };
export function criarHabilitacaoCompras(
  repo: RepositorioRegistros,
  empresa: (t: string) => Promise<{ id: string }>,
  agora = () => new Date(),
) {
  return {
    async listar(t: string) {
      const e = await empresa(t);
      return repo.transacao(t, (tx) => tx.listar<Andamento>("compras_habilitacao", e.id));
    },
    async salvar(t: string, entrada: z.infer<typeof entradaHabilitacaoCompras>, ator: string) {
      const i = entradaHabilitacaoCompras.parse(entrada),
        e = await empresa(t);
      return repo.transacao(t, async (tx) => {
        const a = await tx.obter<Andamento>("compras_habilitacao", i.provedor, e.id);
        if ((a?.versao ?? 0) !== i.versao) throw Error("A versão mudou. Atualize o andamento.");
        const r: Andamento = {
          provedor: i.provedor,
          etapa: i.etapa,
          versao: i.versao + 1,
          evidencia: i.evidencia,
          alteradoEm: agora().toISOString(),
        };
        await tx.salvar("compras_habilitacao", i.provedor, e.id, r);
        await tx.salvar("compras_habilitacao_auditoria", randomUUID(), e.id, { ...r, ator });
        return r;
      });
    },
  };
}
