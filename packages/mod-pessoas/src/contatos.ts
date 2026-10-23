/**
 * Telefone e e-mail para o Cliente 360.
 *  - Telefone: libphonenumber-js (MIT) valida o número e diz se é celular ou fixo; o 9º dígito dos
 *    celulares antigos é incluído antes (normalizarTelefoneBR), para casar cadastros de épocas diferentes.
 *  - E-mail: regras de formato no espírito do isEmail do validator.js (MIT) e uma lista pequena,
 *    embutida, de domínios descartáveis no espírito do FGRibreau/mailchecker (MIT).
 */
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import { normalizarTelefoneBR, somenteDigitos } from "./documentos.ts";

export interface TelefoneNormalizado {
  e164: string;
  tipo: "celular" | "fixo" | "outro";
  /** true quando o número veio sem o 9 e a normalização o acrescentou. */
  nonoDigitoIncluido: boolean;
}

/** Normaliza para E.164 e valida pelo plano de numeração; null quando o número não existe. */
export function normalizarTelefone(valor: string): TelefoneNormalizado | null {
  const base = normalizarTelefoneBR(valor);
  if (!base) return null;
  const numero = parsePhoneNumberFromString(base, "BR");
  if (!numero?.isValid()) return null;
  const tipo = numero.getType();
  let digitos = somenteDigitos(valor);
  if (digitos.startsWith("55") && digitos.length >= 12) digitos = digitos.slice(2);
  if (digitos.startsWith("0")) digitos = digitos.slice(1);
  return {
    e164: numero.number,
    tipo: tipo === "MOBILE" ? "celular" : tipo === "FIXED_LINE" ? "fixo" : "outro",
    nonoDigitoIncluido: digitos.length === 10 && base.length === 14,
  };
}

/**
 * Domínios de e-mail temporário mais vistos em cadastros. A lista completa do mailchecker tem dezenas de
 * milhares de domínios; aqui fica só a amostra que importa para não tratar e-mail descartável como identidade forte.
 */
const DESCARTAVEIS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamail.net",
  "guerrillamail.org",
  "sharklasers.com",
  "grr.la",
  "10minutemail.com",
  "10minutemail.net",
  "tempmail.com",
  "temp-mail.org",
  "temp-mail.io",
  "tempmail.net",
  "tempr.email",
  "yopmail.com",
  "yopmail.net",
  "yopmail.fr",
  "trashmail.com",
  "trashmail.de",
  "getnada.com",
  "nada.email",
  "dispostable.com",
  "maildrop.cc",
  "throwawaymail.com",
  "mintemail.com",
  "fakeinbox.com",
  "emailondeck.com",
  "mohmal.com",
  "mailnesia.com",
  "moakt.com",
  "spamgourmet.com",
  "burnermail.io",
  "mailcatch.com",
  "discard.email",
  "mytemp.email",
  "tempinbox.com",
  "spambox.us",
  "33mail.com",
  "inboxkitten.com",
  "emailfake.com",
  "crazymailing.com",
]);

/** Erros de digitação comuns nos domínios brasileiros: só sugestão, nunca correção automática. */
const DOMINIOS_COMUNS: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.com.br": "gmail.com",
  "gmail.co": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmail.co": "hotmail.com",
  "hotmail.com.b": "hotmail.com.br",
  "outlok.com": "outlook.com",
  "yahoo.com.b": "yahoo.com.br",
  "yaho.com.br": "yahoo.com.br",
  "bol.com": "bol.com.br",
  "uol.com": "uol.com.br",
};

export interface EmailAnalisado {
  email: string;
  dominio: string;
  descartavel: boolean;
  sugestao: string | null;
}

const LOCAL = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const ROTULO = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;

/** Valida o formato (RFC 5321 simplificado) e marca domínios descartáveis; null se inválido. */
export function analisarEmail(valor: string): EmailAnalisado | null {
  const email = valor.trim().toLowerCase();
  if (email.length > 254) return null;
  const arroba = email.lastIndexOf("@");
  if (arroba <= 0) return null;
  const local = email.slice(0, arroba);
  const dominio = email.slice(arroba + 1);
  if (local.length > 64 || !LOCAL.test(local)) return null;
  const rotulos = dominio.split(".");
  if (rotulos.length < 2 || !rotulos.every((r) => ROTULO.test(r))) return null;
  const tld = rotulos[rotulos.length - 1]!;
  if (!/^([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(tld)) return null;
  const descartavel = rotulos.some((_, i) => DESCARTAVEIS.has(rotulos.slice(i).join(".")));
  const corrigido = DOMINIOS_COMUNS[dominio];
  return { email, dominio, descartavel, sugestao: corrigido ? `${local}@${corrigido}` : null };
}

export function emailDescartavel(valor: string): boolean {
  return analisarEmail(valor)?.descartavel ?? false;
}
