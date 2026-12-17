/** Apoio dos testes do ERP operacional: sessões e empresas sintéticas, sem dado pessoal. */
import { fakerPT_BR as faker } from "@faker-js/faker";
import { calcularDigitosCnpj } from "@plataforma/modulo-sdk";
import type { Sessao } from "./acesso.ts";

/** CPF sintético (fakerPT_BR) com dígitos verificadores corretos; nunca dado real. */
export function cpfSintetico() {
  const n = faker.string.numeric(9).split("").map(Number);
  const dv = (base: number[]) => {
    const s = base.reduce((acc, d, i) => acc + d * (base.length + 1 - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  n.push(dv(n));
  n.push(dv(n));
  return n.join("");
}

/** CNPJ sintético com dígitos verificadores corretos. */
export const cnpjSintetico = () => {
  const b = faker.string.numeric(12);
  return b + calcularDigitosCnpj(b);
};

export const TENANT_ERP = "33333333-3333-4333-8333-333333333333";

/** Sessões sintéticas usadas pelos testes do ERP operacional. */
export function sessoesErp(cab?: string): Promise<Sessao | null> {
  const s = (usuarioId: string, permissoes: string[], site = "guimaraes"): Sessao => ({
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
  chave === "guimaraes"
    ? { tenantId: TENANT_ERP, empresaId: "emp-a" }
    : chave === "outra"
      ? { tenantId: TENANT_ERP, empresaId: "emp-b" }
      : null;
