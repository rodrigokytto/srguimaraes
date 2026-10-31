import { z } from "zod";

/**
 * Cadastro público de empresa (CNPJ) pela BrasilAPI, que espelha os dados abertos da Receita Federal.
 * Só dado de empresa: o quadro de sócios (QSA) traz pessoas físicas e fica de fora (minimização).
 */
const BASE = "https://brasilapi.com.br/api/cnpj/v1/";

export type MotivoErroCnpj = "cnpj_invalido" | "nao_encontrado" | "indisponivel" | "resposta_invalida";

export class ErroCnpjPublico extends Error {
  constructor(readonly motivo: MotivoErroCnpj) {
    super(`Consulta pública de CNPJ: ${motivo}.`);
  }
}

/** Mesmo cálculo de @plataforma/mod-pessoas; repetido para o módulo não depender de pessoas. */
function cnpjValido(cnpj: string): boolean {
  if (!/^\d{14}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const digito = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const resto = [...base].reduce((s, d, i) => s + Number(d) * pesos[i]!, 0) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  const d1 = digito(cnpj.slice(0, 12));
  return cnpj.endsWith(`${d1}${digito(cnpj.slice(0, 12) + d1)}`);
}

const texto = z
  .string()
  .nullish()
  .transform((v) => (v ?? "").replace(/\s+/g, " ").trim() || undefined);

const respostaCnpj = z.object({
  razao_social: texto,
  nome_fantasia: texto,
  descricao_situacao_cadastral: texto,
  cnae_fiscal_descricao: texto,
  logradouro: texto,
  numero: texto,
  complemento: texto,
  bairro: texto,
  municipio: texto,
  uf: texto,
  cep: texto,
  ddd_telefone_1: texto,
  ddd_telefone_2: texto,
  email: texto,
});

export interface CnpjPublico {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia?: string;
  situacao?: string;
  atividade?: string;
  endereco?: Partial<Record<"logradouro" | "numero" | "complemento" | "bairro" | "cidade" | "uf" | "cep", string>>;
  telefones: string[];
  emails: string[];
}

export async function consultarCnpjPublico(documento: string, requisitar: typeof fetch = fetch): Promise<CnpjPublico> {
  const cnpj = documento.replace(/\D/g, "");
  if (!cnpjValido(cnpj)) throw new ErroCnpjPublico("cnpj_invalido");
  let r: Response;
  try {
    r = await requisitar(BASE + cnpj, {
      headers: { accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ErroCnpjPublico("indisponivel");
  }
  if (r.status === 404) throw new ErroCnpjPublico("nao_encontrado");
  if (!r.ok) throw new ErroCnpjPublico("indisponivel");
  const corpo = await r.text();
  if (corpo.length > 200_000) throw new ErroCnpjPublico("resposta_invalida");
  let lido: z.infer<typeof respostaCnpj>;
  try {
    lido = respostaCnpj.parse(JSON.parse(corpo));
  } catch {
    throw new ErroCnpjPublico("resposta_invalida");
  }
  if (!lido.razao_social) throw new ErroCnpjPublico("resposta_invalida");
  const endereco = Object.fromEntries(
    Object.entries({
      logradouro: lido.logradouro,
      numero: lido.numero,
      complemento: lido.complemento,
      bairro: lido.bairro,
      cidade: lido.municipio,
      uf: lido.uf,
      cep: lido.cep?.replace(/\D/g, ""),
    }).filter(([, v]) => v),
  );
  return {
    cnpj,
    razaoSocial: lido.razao_social,
    ...(lido.nome_fantasia ? { nomeFantasia: lido.nome_fantasia } : {}),
    ...(lido.descricao_situacao_cadastral ? { situacao: lido.descricao_situacao_cadastral } : {}),
    ...(lido.cnae_fiscal_descricao ? { atividade: lido.cnae_fiscal_descricao } : {}),
    ...(Object.keys(endereco).length ? { endereco } : {}),
    telefones: [lido.ddd_telefone_1, lido.ddd_telefone_2].filter((t): t is string => !!t),
    emails: lido.email ? [lido.email.toLowerCase()] : [],
  };
}
