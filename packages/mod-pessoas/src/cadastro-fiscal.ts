import { type Banco, comTenant } from "@plataforma/db";
import { and, eq, ilike, inArray, or } from "drizzle-orm";
import { normalizarDocumento } from "./documentos.ts";
import { contatos, pessoas, vinculos } from "./schema.ts";

export type CadastroFiscal = {
  id: string;
  nome: string;
  documento: string | null;
  papeis: string[];
  emails: { id: string; valor: string }[];
};
export interface FonteCadastrosFiscal {
  buscar(tenant: string, empresa: string, termo: string): Promise<CadastroFiscal[]>;
  obter(tenant: string, empresa: string, pessoaId: string): Promise<CadastroFiscal | null>;
}

/** Serviço público: outros módulos não acessam as tabelas cadastrais diretamente. */
export function fonteCadastrosFiscal(banco: Banco): FonteCadastrosFiscal {
  const consultar = (tenant: string, empresa: string, filtro: ReturnType<typeof eq> | undefined) =>
    comTenant(banco, tenant, async (tx) => {
      const vinculadas = tx
        .select({ id: vinculos.pessoaId })
        .from(vinculos)
        .where(and(eq(vinculos.tenantId, tenant), eq(vinculos.empresaId, empresa)));
      const lista = await tx
        .select({ id: pessoas.id, nome: pessoas.nome, documento: pessoas.documento })
        .from(pessoas)
        .where(and(eq(pessoas.tenantId, tenant), inArray(pessoas.id, vinculadas), filtro))
        .orderBy(pessoas.nome)
        .limit(30);
      if (!lista.length) return [];
      const ids = lista.map((p) => p.id);
      const emails = await tx
        .select({ id: contatos.id, pessoaId: contatos.pessoaId, valor: contatos.valor })
        .from(contatos)
        .where(and(eq(contatos.tenantId, tenant), eq(contatos.tipo, "email"), inArray(contatos.pessoaId, ids)));
      const papeis = await tx
        .select({ pessoaId: vinculos.pessoaId, papel: vinculos.papel })
        .from(vinculos)
        .where(and(eq(vinculos.tenantId, tenant), eq(vinculos.empresaId, empresa), inArray(vinculos.pessoaId, ids)));
      return lista.map((p) => ({
        ...p,
        emails: emails.filter((e) => e.pessoaId === p.id).map(({ id, valor }) => ({ id, valor })),
        papeis: papeis.filter((v) => v.pessoaId === p.id).map((v) => v.papel),
      }));
    });
  return {
    buscar(tenant, empresa, termo) {
      const doc = normalizarDocumento(termo);
      const busca = termo.replace(/[\\%_]/g, "\\$&");
      return consultar(
        tenant,
        empresa,
        doc
          ? eq(pessoas.documento, doc.documento)
          : or(ilike(pessoas.nome, `%${busca}%`), eq(pessoas.documento, termo)),
      );
    },
    async obter(tenant, empresa, id) {
      return (await consultar(tenant, empresa, eq(pessoas.id, id)))[0] ?? null;
    },
  };
}
