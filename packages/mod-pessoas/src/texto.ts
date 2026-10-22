/**
 * Normalização de nomes de pessoas e empresas para a unificação do Cliente 360.
 *
 * Regras reimplementadas em TypeScript a partir das ideias de:
 *  - opensanctions/rigour (MIT): limpeza de nomes e remoção das formas jurídicas de empresas;
 *  - anyascii/anyascii (ISC): transliteração para ASCII (aqui só a parte latina que aparece em cadastros do Brasil).
 * Nenhum código foi copiado; as tabelas abaixo são próprias e cobrem os casos de cadastro brasileiro.
 */

/** Letras que a decomposição Unicode (NFD) não resolve sozinha. */
const TRANSLITERACAO: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  Æ: "AE",
  œ: "oe",
  Œ: "OE",
  ø: "o",
  Ø: "O",
  ł: "l",
  Ł: "L",
  đ: "d",
  Đ: "D",
  ð: "d",
  þ: "th",
  ı: "i",
  "’": "'",
  "‘": "'",
  "´": "'",
  "`": "'",
  "–": "-",
  "—": "-",
  ª: "a",
  º: "o",
};

/** Remove acentos e transforma letras latinas especiais em ASCII ("João Ñúñez" → "Joao Nunez"). */
export function removerAcentos(valor: string): string {
  return valor
    .replace(/[ßæÆœŒøØłŁđĐðþı’‘´`–—ªº]/g, (c) => TRANSLITERACAO[c] ?? c)
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Minúsculas, sem acento, sem pontuação e com um espaço só entre as palavras. */
export function limparTexto(valor: string): string {
  return removerAcentos(valor)
    .toLowerCase()
    .replace(/['"]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Tratamentos que não fazem parte do nome. */
const TRATAMENTOS = new Set(["sr", "sra", "srta", "dr", "dra", "prof", "profa", "eng", "dona", "d"]);
/** Partículas que não ajudam a distinguir pessoas ("Maria da Silva" = "Maria Silva"). */
export const PARTICULAS = new Set(["de", "da", "do", "das", "dos", "e", "del", "di", "du", "van", "von"]);
/** Sufixos de geração: mantidos à parte, porque distinguem pai e filho ("Filho", "Júnior"). */
export const SUFIXOS_GERACAO = new Set([
  "filho",
  "filha",
  "neto",
  "neta",
  "junior",
  "jr",
  "sobrinho",
  "segundo",
  "terceiro",
]);

/** Nome de pessoa normalizado: sem acento, sem tratamento ("Dr.") e com espaços únicos. */
export function normalizarNomePessoa(nome: string): string {
  const palavras = limparTexto(nome).split(" ").filter(Boolean);
  while (palavras.length > 1 && TRATAMENTOS.has(palavras[0]!)) palavras.shift();
  return palavras.join(" ");
}

/** Palavras significativas do nome (sem partículas), na ordem original. */
export function tokensNome(nome: string): string[] {
  return normalizarNomePessoa(nome)
    .split(" ")
    .filter((p) => p && !PARTICULAS.has(p));
}

/**
 * Formas jurídicas e termos societários removidos do nome de empresa, já limpos (sem acento/pontuação).
 * "Comercial Silva LTDA", "Comercial Silva - ME" e "COMERCIAL SILVA EIRELI" viram "comercial silva".
 */
const FORMAS_JURIDICAS = [
  "sociedade limitada unipessoal",
  "sociedade anonima",
  "sociedade simples",
  "microempreendedor individual",
  "empresa individual de responsabilidade limitada",
  "microempresa",
  "empresa de pequeno porte",
  "limitada",
  "ltda me",
  "ltda epp",
  "ltda",
  "eireli",
  "s a",
  "sa",
  "s s",
  "me",
  "epp",
  "mei",
  "slu",
  "cia",
  "e cia",
  "e filhos",
];

export function normalizarNomeEmpresa(nome: string): string {
  let texto = ` ${limparTexto(nome.replace(/&/g, " e "))} `;
  // Remove as formas jurídicas no fim do nome (podem vir encadeadas: "LTDA - ME").
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const forma of FORMAS_JURIDICAS) {
      const fim = ` ${forma} `;
      if (texto.endsWith(fim) && texto.trim() !== forma) {
        texto = texto.slice(0, texto.length - fim.length + 1);
        mudou = true;
      }
    }
  }
  return texto.trim().replace(/\s+/g, " ");
}

/** Primeiro nome significativo (sem tratamento). */
export function primeiroNome(nome: string): string {
  return normalizarNomePessoa(nome).split(" ")[0] ?? "";
}
