/**
 * Chave simples de endereço para comparar cadastros (sem libpostal).
 * O libpostal (openvenues/libpostal, MIT) fica documentado como serviço futuro no Cloud Run;
 * aqui padronizamos só o que mais varia nos cadastros de MT: tipo de logradouro, quadra, lote, número e CEP.
 */
import { limparTexto } from "./texto.ts";

export interface Endereco {
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  uf?: string;
  cep?: string;
}

const TIPOS: [RegExp, string][] = [
  [/^(r|rua)$/, "rua"],
  [/^(av|avd|avda|avenida)$/, "av"],
  [/^(al|alameda)$/, "al"],
  [/^(tv|trav|travessa)$/, "tv"],
  [/^(rod|rodovia)$/, "rod"],
  [/^(est|estr|estrada)$/, "est"],
  [/^(pc|pca|praca)$/, "pc"],
  [/^(q|qd|qda|quadra)$/, "q"],
  [/^(l|lt|lote)$/, "lt"],
  [/^(cj|conj|conjunto)$/, "cj"],
  [/^(res|resid|residencial)$/, "res"],
  [/^(jd|jardim)$/, "jd"],
  [/^(n|no|num|numero|nro)$/, ""],
  [/^(sn|s n)$/, "sn"],
];

function padronizar(texto: string): string {
  return limparTexto(texto)
    .split(" ")
    .map((p) => {
      for (const [re, v] of TIPOS) if (re.test(p)) return v;
      return p;
    })
    .filter(Boolean)
    .join(" ");
}

export function normalizarCep(cep: string | undefined): string | null {
  const d = (cep ?? "").replace(/\D/g, "");
  return d.length === 8 ? d : null;
}

/**
 * "R. das Flores, 120 - Qd. 3 Lt. 4, 78300-000" e "Rua das Flores nº 120 Quadra 3 Lote 4" geram a mesma chave.
 * Sem logradouro não há chave: só CEP não identifica uma casa.
 */
export function chaveEndereco(e: Endereco | null | undefined): string | null {
  if (!e?.logradouro) return null;
  const rua = padronizar(e.logradouro)
    .split(" ")
    .filter((p) => !["de", "da", "do", "das", "dos"].includes(p))
    .join(" ");
  const resto = padronizar(e.complemento ?? "");
  const numero = padronizar(e.numero ?? "").match(/\d+[a-z]?|sn/)?.[0] ?? "";
  const tudo = `${rua} ${padronizar(e.numero ?? "")} ${resto}`;
  const quadra = tudo.match(/(^|\s)q (\w+)/)?.[2] ?? "";
  const lote = tudo.match(/(^|\s)lt (\w+)/)?.[2] ?? "";
  const ruaSemQuadra = rua.replace(/\s(q|lt) \w+/g, "").trim();
  const cep = normalizarCep(e.cep) ?? limparTexto(`${e.cidade ?? ""} ${e.uf ?? ""}`);
  return [ruaSemQuadra, numero, quadra && `q${quadra}`, lote && `lt${lote}`, cep].filter(Boolean).join("|");
}
