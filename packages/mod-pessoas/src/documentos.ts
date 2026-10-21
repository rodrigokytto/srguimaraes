/** Normalização e validação de CPF, CNPJ, telefone e e-mail — a base do match do Cliente 360. */

export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

export function cpfValido(valor: string): boolean {
  const cpf = somenteDigitos(valor);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  const digito = (base: string, pesoInicial: number) => {
    let soma = 0;
    for (let i = 0; i < base.length; i++) soma += Number(base[i]) * (pesoInicial - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  const d1 = digito(cpf.slice(0, 9), 10);
  const d2 = digito(cpf.slice(0, 10), 11);
  return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

/** CNPJ só com letras maiúsculas e dígitos (aceita o formato alfanumérico, IN RFB 2.229/2024). */
export function limparCnpj(valor: string): string {
  return valor.toUpperCase().replace(/[^0-9A-Z]/g, "");
}

/**
 * Valida o CNPJ numérico e o alfanumérico (em uso a partir de julho de 2026):
 * as 12 primeiras posições podem ter letras; cada caractere vale o código ASCII − 48
 * e os dois dígitos verificadores continuam numéricos, pelo mesmo módulo 11.
 */
export function cnpjValido(valor: string): boolean {
  const cnpj = limparCnpj(valor);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || /^(\d)\1{13}$/.test(cnpj)) return false;
  const digito = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((acc, peso, i) => acc + (base.charCodeAt(i) - 48) * peso, 0);
    const resto = soma % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return digito(cnpj.slice(0, 12)) === Number(cnpj[12]) && digito(cnpj.slice(0, 13)) === Number(cnpj[13]);
}

export type TipoPessoa = "PF" | "PJ";

/** Identifica o tipo e devolve o documento só com dígitos, ou null se inválido. */
export function normalizarDocumento(valor: string): { tipo: TipoPessoa; documento: string } | null {
  const digitos = somenteDigitos(valor);
  if (digitos.length === 11 && cpfValido(digitos)) return { tipo: "PF", documento: digitos };
  const cnpj = limparCnpj(valor);
  if (cnpj.length === 14 && cnpjValido(cnpj)) return { tipo: "PJ", documento: cnpj };
  return null;
}

/**
 * Normaliza telefone brasileiro para E.164 (+55DDNNNNNNNNN).
 * Celulares antigos com 8 dígitos ganham o 9 na frente — essencial para casar o
 * mesmo cliente vindo do WhatsApp, do PDV da ótica e do CRM da imobiliária.
 */
export function normalizarTelefoneBR(valor: string): string | null {
  let d = somenteDigitos(valor);
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) {
    const ddd = d.slice(0, 2);
    const numero = d.slice(2);
    if (/^[6-9]/.test(numero)) d = `${ddd}9${numero}`;
  }
  if (d.length !== 10 && d.length !== 11) return null;
  if (!/^[1-9][1-9]/.test(d)) return null;
  return `+55${d}`;
}

export function normalizarEmail(valor: string): string | null {
  const email = valor.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}
