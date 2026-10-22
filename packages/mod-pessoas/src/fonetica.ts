/**
 * Codificação fonética para nomes brasileiros (MetaphoneBR).
 *
 * Porte para TypeScript das regras do pacote ipeadata-lab/metaphonebr (MIT, Ipea — Rodrigo Borges e
 * Lucas Mation, 2025, doi:10.6082/uchicago.15104), que mantém as vogais finais (gênero) e simplifica
 * dígrafos e consoantes. Acréscimos nossos, marcados abaixo: "TH" → "T" (Thiago/Tiago) e "H" mudo
 * depois de consoante que não forma dígrafo (Thaís, Ruth).
 */
import { removerAcentos } from "./texto.ts";

function prepararPalavra(palavra: string): string {
  // Passo 1: maiúsculas, sem acento e só letras (o Ç vira S antes de perder a cedilha).
  return removerAcentos(palavra.replace(/[çÇ]/g, "S"))
    .toUpperCase()
    .replace(/[^A-Z]/g, "");
}

/** Codifica uma palavra. */
export function metaphoneBRPalavra(palavra: string): string {
  let x = prepararPalavra(palavra);
  if (!x) return "";
  // Passo 2: H mudo no começo da palavra.
  x = x.replace(/^H/, "");
  // Acréscimo: TH → T e H mudo depois de consoante que não forma dígrafo (RUTH, THAIS).
  x = x.replace(/TH/g, "T").replace(/([BDFGJKMRTVZ])H/g, "$1");
  // Passo 3: dígrafos.
  x = x
    .replace(/SCH/g, "X")
    .replace(/LH/g, "1")
    .replace(/NH/g, "3")
    .replace(/CH/g, "X")
    .replace(/SH/g, "X")
    .replace(/PH/g, "F")
    .replace(/SC(?=[EI])/g, "S")
    .replace(/SC(?=[AOU])/g, "SK")
    .replace(/QU(?=[EI])/g, "K")
    .replace(/QU/g, "K")
    .replace(/GU(?=[EI])/g, "G");
  // Passo 4: consoantes.
  x = x
    .replace(/C(?=[EI])/g, "S")
    .replace(/C/g, "K")
    .replace(/G(?=[EI])/g, "J")
    .replace(/Q/g, "K")
    .replace(/W/g, "V")
    .replace(/Y/g, "I")
    .replace(/Z/g, "S");
  // H que sobrou no meio da palavra é mudo.
  x = x.replace(/H/g, "");
  // Passo 5: N final soa como M.
  x = x.replace(/N$/, "M");
  // Passos 6 e 7: vogais e letras repetidas.
  x = x.replace(/([AEIOU])\1+/g, "$1").replace(/(.)\1+/g, "$1");
  return x;
}

/** Codifica um nome inteiro, palavra por palavra ("Thiago Souza" → "TIAGO SOUSA"). */
export function metaphoneBR(nome: string): string {
  return nome.split(/\s+/).map(metaphoneBRPalavra).filter(Boolean).join(" ");
}
