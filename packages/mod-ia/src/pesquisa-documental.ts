import { type Banco, comTenant } from "@plataforma/db";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { normalizarPesquisaDocumental, type PesquisadorDocumental } from "./conhecimento.ts";
import { escopoIASchema } from "./escopo-documental.ts";

/** Filtro de autorização antes da ordenação/limite; nenhuma entrada vira identificador SQL. */
export function pesquisaDocumentalPostgres(banco: Banco): PesquisadorDocumental {
  return async (escopo, consulta, restritos, limite) => {
    escopoIASchema.parse(escopo);
    const texto = normalizarPesquisaDocumental(z.string().trim().min(2).max(300).parse(consulta));
    const quantidade = z.number().int().min(1).max(8).parse(limite);
    return comTenant(banco, escopo.tenantId, async (tx) => {
      const r = await tx.execute(sql`
        SELECT t.id FROM ia.registro t
        JOIN ia.registro v ON v.tenant_id=t.tenant_id AND v.empresa_id=t.empresa_id
          AND v.tipo='documento_versao' AND v.id=t.payload->>'versaoId'
        JOIN ia.registro d ON d.tenant_id=t.tenant_id AND d.empresa_id=t.empresa_id
          AND d.tipo='documento_base' AND d.id=t.payload->>'documentoId'
        CROSS JOIN (SELECT plainto_tsquery('portuguese',${texto}) AS q) c
        WHERE t.tenant_id=${escopo.tenantId}::uuid AND t.empresa_id=${escopo.empresaId}::uuid
          AND t.tipo='trecho_documental' AND v.payload->>'estado'='aprovado'
          AND d.payload->>'versaoAtivaId'=v.id
          AND (${restritos}::boolean OR v.payload->>'visibilidade'='equipe')
          AND to_tsvector('portuguese',coalesce(t.payload->>'busca','')) @@ c.q
        ORDER BY ts_rank_cd(to_tsvector('portuguese',coalesce(t.payload->>'busca','')),c.q) DESC,t.id
        LIMIT ${quantidade}`);
      return r.rows.map((r) => String(r.id));
    });
  };
}
