import { type Banco, comTenant } from "@plataforma/db";
import { and, eq } from "drizzle-orm";
import { empresas } from "./schema.ts";

export const NOME_SERVICO_EMPRESAS = "core.empresas";
export const NOME_FONTE_EMPRESAS_OPERACIONAIS = "core.empresas_operacionais";

/** Adaptador de composição: consulta apenas identidades verificadas no módulo de origem. */
export interface FonteEmpresasOperacionais {
  pertenceAoTenant(tenantId: string, empresaId: string): Promise<boolean>;
}

/** Consulta de pertencimento sem expor o cadastro de outra empresa. */
export interface ServicoEmpresas {
  pertenceAoTenant(tenantId: string, empresaId: string): Promise<boolean>;
}

export function servicoEmpresas(banco: Banco, fonte?: () => FonteEmpresasOperacionais | null): ServicoEmpresas {
  return {
    async pertenceAoTenant(tenantId, empresaId) {
      // Identidade já conferida pelo módulo de origem não exige duplicação no Core.
      if ((await fonte?.()?.pertenceAoTenant(tenantId, empresaId)) === true) return true;
      const cadastrada = await comTenant(banco, tenantId, async (tx) => {
        const [empresa] = await tx
          .select({ id: empresas.id })
          .from(empresas)
          .where(and(eq(empresas.tenantId, tenantId), eq(empresas.id, empresaId)))
          .limit(1);
        return Boolean(empresa);
      });
      return cadastrada;
    },
  };
}
