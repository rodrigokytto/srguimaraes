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

/**
 * Registro da CNH (11 dígitos): DV1 com pesos 2 a 10 sobre os 9 primeiros; DV2 com pesos 3 a 11 sobre os
 * 9 primeiros e peso 2 sobre o DV1. Resto menor que 2 vira 0; senão 11 menos o resto.
 */
export function cnhValida(valor: string): boolean {
  const d = digitos(valor);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (soma: number) => (soma % 11 < 2 ? 0 : 11 - (soma % 11));
  let s1 = 0;
  for (let i = 0; i < 9; i++) s1 += Number(d[i]) * (i + 2);
  const dv1 = dv(s1);
  let s2 = dv1 * 2;
  for (let i = 0; i < 9; i++) s2 += Number(d[i]) * (i + 3);
  return dv1 === Number(d[9]) && dv(s2) === Number(d[10]);
}

export const cepValido = (valor: string) => /^\d{8}$/.test(digitos(valor)) && !/^0{8}$/.test(digitos(valor));

/** Nome sem acento, sem pontuação, em maiúsculas e sem preposições (DE, DA, DOS...). */
export function normalizarNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z ]/g, " ")
    .split(/\s+/)
    .filter((p) => p && !["DE", "DA", "DO", "DAS", "DOS", "E"].includes(p))
    .join(" ");
}

/**
 * Mesmo nome entre documentos: iguais depois de normalizar, ou um contém todas as palavras do outro com
 * primeiro e último nome iguais (cobre abreviação do nome do meio e acréscimo do sobrenome de casada).
 */
export function mesmoNome(a: string, b: string): boolean {
  const x = normalizarNome(a).split(" ").filter(Boolean);
  const y = normalizarNome(b).split(" ").filter(Boolean);
  if (!x.length || !y.length) return false;
  if (x.join(" ") === y.join(" ")) return true;
  const [menor, maior] = x.length <= y.length ? [x, y] : [y, x];
  if (menor.length < 2 || menor[0] !== maior[0]) return false;
  const restante = new Set(maior);
  return menor.every((p) => restante.has(p) || (p.length === 1 && maior.some((m) => m.startsWith(p))));
}

/** Texto (ex.: matrícula) cita o nome: todas as palavras do nome aparecem no texto normalizado. */
export function textoCitaNome(texto: string, nome: string): boolean {
  const t = ` ${normalizarNome(texto)} `;
  const partes = normalizarNome(nome).split(" ").filter(Boolean);
  return partes.length >= 2 && partes.every((p) => t.includes(` ${p} `));
}

export const somenteDigitos = digitos;

/** Valor numérico de texto brasileiro ("1.234,56 m²" → 1234.56); null se não houver número. */
export function numeroBr(valor: string): number | null {
  const m = /-?[\d.]*\d(?:,\d+)?/.exec(valor.replace(/\s/g, ""));
  if (!m) return null;
  const n = Number(m[0].replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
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
  if (nome === "numero_registro") return cnhValida(valor) ? null : "Registro da CNH inválido (dígito verificador).";
  if (nome === "cep") return cepValido(valor) ? null : "CEP inválido.";
  if (nome === "cpf" || nome.endsWith("_cpf") || nome.startsWith("cpf_"))
    return cpfValido(valor) ? null : "CPF inválido (dígito verificador).";
  if (nome === "cnpj" || nome.startsWith("cnpj"))
    return cnpjValido(valor) ? null : "CNPJ inválido (dígito verificador).";
  if (nome.startsWith("data_") || nome === "validade" || nome.startsWith("periodo_")) {
    const d = normalizarData(valor);
    if (!d) return "Data inválida.";
    if ((nome === "data_emissao" || nome === "data_nascimento") && d > hoje) return "Data no futuro.";
  }
  return null;
}
