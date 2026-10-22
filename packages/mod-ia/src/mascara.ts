/**
 * Mascaramento de dado pessoal em textos de rastro, moderação e avaliação (LGPD).
 * Cobre CPF, CNPJ, e-mail e telefone brasileiro. É uma rede de proteção por padrão de texto:
 * não reconhece nome, endereço ou dado escrito por extenso.
 */

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const CNPJ = /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g;
const CPF = /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g;
const TELEFONE = /(?:\+?55[\s-]?)?(?:\(?\d{2}\)?[\s-]?)?9?\d{4}[\s-]?\d{4}\b/g;

export function mascarar(texto: string): string {
  return texto.replace(EMAIL, "[e-mail]").replace(CNPJ, "[CNPJ]").replace(CPF, "[CPF]").replace(TELEFONE, "[telefone]");
}

/** true quando o texto parece conter CPF, CNPJ, e-mail ou telefone. */
export function temDadoPessoal(texto: string): boolean {
  return mascarar(texto) !== texto;
}
