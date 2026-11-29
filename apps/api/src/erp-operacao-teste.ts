/** Apoio dos testes do ERP operacional: sessões e empresas sintéticas, sem dado pessoal. */
import type { Sessao } from "./acesso.ts";

export const TENANT_ERP = "33333333-3333-4333-8333-333333333333";

/** Sessões sintéticas usadas pelos testes do ERP operacional. */
export function sessoesErp(cab?: string): Promise<Sessao | null> {
  const s = (usuarioId: string, permissoes: string[], site = "casanova"): Sessao => ({
    tenantId: TENANT_ERP,
    usuarioId,
    permissoes,
    site,
    expiraEm: 0,
  });
  const mapa: Record<string, Sessao> = {
    "Bearer adm": s("u-adm", ["*"]),
    "Bearer fin": s("u-fin", ["financeiro.operar"]),
    "Bearer leitor": s("u-leitor", ["financeiro.ler"]),
    "Bearer sem": s("u-sem", ["imoveis.ver"]),
    "Bearer outra": s("u-outra", ["*"], "outra"),
  };
  return Promise.resolve(cab ? (mapa[cab] ?? null) : null);
}

export const resolverSiteErp = async (chave: string) =>
  chave === "casanova"
    ? { tenantId: TENANT_ERP, empresaId: "emp-a" }
    : chave === "outra"
      ? { tenantId: TENANT_ERP, empresaId: "emp-b" }
      : null;
