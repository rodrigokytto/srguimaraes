import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { validarCnpj } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { ErroConstrutora } from "./tipos.ts";

export const entradaFornecedorRegional = z
  .object({
    nome: z.string().trim().min(2).max(160),
    documento: z
      .string()
      .transform((s) => s.toUpperCase().replace(/[^0-9A-Z]/g, ""))
      .pipe(z.string().regex(/^[0-9A-Z]{12}[0-9]{2}$/, "Informe os 14 caracteres do CNPJ (numérico ou alfanumérico).")),
    cidade: z.string().trim().min(2).max(100),
    uf: z.string().regex(/^[A-Z]{2}$/),
    categorias: z.array(z.string().trim().min(2).max(80)).min(1).max(20),
    email: z.union([z.email(), z.literal("")]),
    telefone: z.string().trim().max(30),
    versao: z.number().int().nonnegative(),
  })
  .strict()
  .refine((i) => i.email || i.telefone, "Informe ao menos um contato do fornecedor.");
type FornecedorRegional = z.infer<typeof entradaFornecedorRegional> & {
  id: string;
  status: "pendente_verificacao";
  alteradoEm: string;
};
export function criarFornecedoresRegionais(
  repo: RepositorioRegistros,
  empresa: (t: string) => Promise<{ id: string }>,
  agora = () => new Date(),
) {
  return {
    async listar(tenant: string) {
      const e = await empresa(tenant);
      return repo.transacao(tenant, (tx) => tx.listar<FornecedorRegional>("fornecedor_regional", e.id));
    },
    async salvar(tenant: string, entrada: z.infer<typeof entradaFornecedorRegional>, ator: string) {
      const i = entradaFornecedorRegional.parse(entrada),
        e = await empresa(tenant);
      const id = createHash("sha256").update(`${e.id}:${i.documento}`).digest("hex");
      return repo.transacao(tenant, async (tx) => {
        const anterior = await tx.obter<FornecedorRegional>("fornecedor_regional", id, e.id);
        if (!anterior && !validarCnpj(i.documento)) throw new ErroConstrutora("Informe um CNPJ válido.");
        if ((anterior?.versao ?? 0) !== i.versao)
          throw Error("Fornecedor já cadastrado ou versão alterada. Atualize a lista.");
        const registro: FornecedorRegional = {
          ...i,
          id,
          versao: i.versao + 1,
          status: "pendente_verificacao",
          alteradoEm: agora().toISOString(),
        };
        await tx.salvar("fornecedor_regional", id, e.id, registro);
        await tx.salvar("fornecedor_regional_auditoria", randomUUID(), e.id, {
          fornecedorId: id,
          versao: registro.versao,
          ator,
          em: registro.alteradoEm,
        });
        return registro;
      });
    },
  };
}
