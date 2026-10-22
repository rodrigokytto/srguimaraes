/** Validação de CPF, CNPJ e datas dos campos extraídos (sem dependência externa). */

const digitos = (v: string) => v.replace(/\D/g, "");

export function cpfValido(valor: string): boolean {
  const d = digitos(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const calc = (n: number) => {
    let soma = 0;
    for (let i = 0; i < n; i++) soma += Number(d[i]) * (n + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return calc(9) === Number(d[9]) && calc(10) === Number(d[10]);
}

export function cnpjValido(valor: string): boolean {
  const d = digitos(valor);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const calc = (n: number) => {
    const pesos = n === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const soma = pesos.reduce((s, p, i) => s + p * Number(d[i]), 0);
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return calc(12) === Number(d[12]) && calc(13) === Number(d[13]);
}

/** Aceita DD/MM/AAAA ou AAAA-MM-DD; devolve AAAA-MM-DD ou null se a data não existe. */
export function normalizarData(valor: string): string | null {
  const v = valor.trim();
  let a: number;
  let m: number;
  let d: number;
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v);
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (br) [d, m, a] = [Number(br[1]), Number(br[2]), Number(br[3])];
  else if (iso) [a, m, d] = [Number(iso[1]), Number(iso[2]), Number(iso[3])];
  else return null;
  const data = new Date(Date.UTC(a, m - 1, d));
  if (data.getUTCFullYear() !== a || data.getUTCMonth() !== m - 1 || data.getUTCDate() !== d) return null;
  if (a < 1900 || a > 2200) return null;
  return data.toISOString().slice(0, 10);
}

/** Abaixo disso o campo aparece marcado para conferência obrigatória na revisão. */
export const CONFIANCA_MINIMA = 0.8;

/**
 * Problema do valor de um campo, pelo nome: CPF/CNPJ com dígito verificador, datas existentes e,
 * para emissão/nascimento, não posteriores a hoje. Devolve null quando está tudo certo.
 */
export function problemaCampo(nome: string, valor: string, hoje: string): string | null {
  if (!valor.trim()) return "Campo vazio.";
  if (nome === "cpf" || nome.endsWith("_cpf")) return cpfValido(valor) ? null : "CPF inválido (dígito verificador).";
  if (nome === "cnpj" || nome.startsWith("cnpj"))
    return cnpjValido(valor) ? null : "CNPJ inválido (dígito verificador).";
  if (nome.startsWith("data_") || nome === "validade" || nome.startsWith("periodo_")) {
    const d = normalizarData(valor);
    if (!d) return "Data inválida.";
    if ((nome === "data_emissao" || nome === "data_nascimento") && d > hoje) return "Data no futuro.";
  }
  return null;
}
