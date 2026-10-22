/**
 * Máscara de dado pessoal para tudo o que o cérebro guarda (rastros, decisões de moderação,
 * casos de teste salvos do playground). O texto original segue só para o modelo; o que fica
 * gravado nunca tem CPF, CNPJ, telefone, e-mail ou número de cartão em claro.
 */

const PADROES: Array<{ nome: string; re: RegExp; troca: string }> = [
  { nome: "email", re: /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, troca: "[e-mail]" },
  // CNPJ antes do CPF (é mais longo) — aceita o CNPJ alfanumérico de 2026.
  { nome: "cnpj", re: /\b[0-9A-Z]{2}\.?[0-9A-Z]{3}\.?[0-9A-Z]{3}\/?[0-9A-Z]{4}-?\d{2}\b/g, troca: "[cnpj]" },
  { nome: "cpf", re: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, troca: "[cpf]" },
  { nome: "cartao", re: /\b(?:\d[ -]?){13,19}\b/g, troca: "[cartão]" },
  {
    nome: "telefone",
    re: /(?:\+?55[\s-]?)?(?:\(?\d{2}\)?[\s-]?)?9?\d{4}[\s-]?\d{4}\b/g,
    troca: "[telefone]",
  },
];

/** Troca os dados pessoais reconhecidos por rótulos. Texto sem dado pessoal volta igual. */
export function mascararPII(texto: string): string {
  let saida = texto;
  for (const p of PADROES) {
    saida = saida.replace(p.re, (trecho) => {
      // Telefone: exige ao menos 8 dígitos, para não mascarar anos, valores e quantidades.
      if (p.nome === "telefone" && trecho.replace(/\D/g, "").length < 8) return trecho;
      // CNPJ alfanumérico: só quando há dígitos suficientes (evita pegar palavras em maiúsculas).
      if (p.nome === "cnpj" && trecho.replace(/\D/g, "").length < 8) return trecho;
      return p.troca;
    });
  }
  return saida;
}

/** Máscara + corte, para guardar trechos curtos. */
export function trechoSeguro(texto: string, max = 500): string {
  const m = mascararPII(texto);
  return m.length > max ? `${m.slice(0, max)}…` : m;
}
