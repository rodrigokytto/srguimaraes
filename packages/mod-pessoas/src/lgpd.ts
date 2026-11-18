/**
 * LGPD no Cliente 360: mascaramento por permissão e barreira contra dado de saúde.
 * A receita oftalmológica (LGPD art. 11) fica no schema otica; nada dela entra aqui, nem por nome de campo,
 * nem por texto livre de evento.
 */

/** "00000001244" → "***.000.012-**" (CPF); CNPJ é dado público da empresa e aparece inteiro. */
export function mascararDocumento(documento: string | null): string | null {
  if (!documento) return null;
  if (documento.length === 14) return documento.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");
  return `***.${documento.slice(3, 6)}.${documento.slice(6, 9)}-**`;
}

/** "+5565999991234" → "(65) 9****-1234". */
export function mascararTelefone(e164: string): string {
  const d = e164.replace(/\D/g, "").replace(/^55/, "");
  const ddd = d.slice(0, 2);
  const numero = d.slice(2);
  return `(${ddd}) ${numero.length === 9 ? "9****" : "****"}-${numero.slice(-4)}`;
}

/** "mariana@exemplo.com" → "m******@exemplo.com". */
export function mascararEmail(email: string): string {
  const [local = "", dominio = ""] = email.split("@");
  return `${local.slice(0, 1)}${"*".repeat(Math.max(local.length - 1, 3))}@${dominio}`;
}

/** Só o ano: "1985-04-12" → "**\/**\/1985". */
export function mascararNascimento(data: string | null): string | null {
  return data ? `**/**/${data.slice(0, 4)}` : null;
}

export function formatarTelefone(e164: string): string {
  const d = e164.replace(/\D/g, "").replace(/^55/, "");
  const numero = d.slice(2);
  return `(${d.slice(0, 2)}) ${numero.slice(0, numero.length - 4)}-${numero.slice(-4)}`;
}

export function formatarDocumento(documento: string): string {
  return documento.length === 14
    ? documento.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5")
    : documento.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
}

/** Nomes de campo que denunciam dado de saúde ou da receita. */
const CAMPO_SAUDE =
  /(receita|esferic|cilindric|^eixo$|adicao|^dnp$|dioptria|diagnost|^cid$|laudo|saude|exame|oftalm|optometr|prescri|^grau|olho_?(direito|esquerdo)|acuidade)/i;
/** Texto livre que denuncia dado de saúde (mesma lista da constraint do Postgres). */
export const TEXTO_SAUDE =
  /(receita|dioptria|diagn[oó]stic|oftalm|laudo|miopia|astigmat|hipermetrop|presbiop|catarata|glaucoma)/i;

export class ErroDadoSaude extends Error {
  constructor(onde: string) {
    super(`Dado de saúde não entra no Cliente 360 (${onde}). A receita fica isolada no módulo da ótica.`);
    this.name = "ErroDadoSaude";
  }
}

/** Procura campo ou texto de saúde em qualquer profundidade; devolve o caminho encontrado. */
export function encontrarDadoSaude(valor: unknown, caminho = "$"): string | null {
  if (typeof valor === "string") return TEXTO_SAUDE.test(valor) ? caminho : null;
  if (Array.isArray(valor)) {
    for (let i = 0; i < valor.length; i++) {
      const r = encontrarDadoSaude(valor[i], `${caminho}[${i}]`);
      if (r) return r;
    }
    return null;
  }
  if (valor && typeof valor === "object") {
    for (const [k, v] of Object.entries(valor)) {
      if (CAMPO_SAUDE.test(k)) return `${caminho}.${k}`;
      const r = encontrarDadoSaude(v, `${caminho}.${k}`);
      if (r) return r;
    }
  }
  return null;
}

export function garantirSemSaude(valor: unknown, onde: string): void {
  const achado = encontrarDadoSaude(valor);
  if (achado) throw new ErroDadoSaude(`${onde}: ${achado}`);
}
