/**
 * Normalização das chaves de comparação do Cliente 360.
 *
 * Tudo aqui é função pura: recebe o dado como veio do sistema de origem e devolve
 * a chave usada na blocagem e nas regras de unificação. O dado bruto continua guardado
 * no registro de origem; a chave só serve para comparar.
 */
import { normalizarDocumento } from "@plataforma/mod-pessoas";
import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import MailChecker from "mailchecker";
import validator from "validator";

/** Remove acentos e cedilha (NFD + marcas combinantes). */
export function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

const SUFIXOS_SOCIETARIOS = new Set(["ltda", "sa", "me", "epp", "eireli", "mei", "limitada", "cia"]);
const PARTICULAS = new Set(["de", "da", "do", "dos", "das", "e", "di", "du"]);

/**
 * Nome pronto para comparar: minúsculo, sem acento, sem pontuação, sem sufixo societário
 * (LTDA, S/A, ME, EPP, EIRELI, MEI) e sem partículas (de, da, do, dos, das, e).
 */
export function normalizarNome(nome: string): string {
  const base = semAcento(nome)
    .toLowerCase()
    // "S/A", "S.A." e "S. A." viram "sa" antes de tirar a pontuação.
    .replace(/\bs\s*[/.]\s*a\b\.?/g, " sa ")
    .replace(/[^a-z0-9\s]/g, " ");
  return base
    .split(/\s+/)
    .filter((p) => p && !SUFIXOS_SOCIETARIOS.has(p) && !PARTICULAS.has(p))
    .join(" ");
}

const VOGAIS = new Set(["a", "e", "i", "o", "u"]);

/**
 * Chave fonética de uma palavra em português do Brasil (regras próprias deste projeto).
 * Junta grafias que soam igual: Souza/Sousa, Luiz/Luis, Thiago/Tiago, Felipe/Philipe,
 * Walter/Valter, Cristina/Christina, Rodrigues/Rodriguez.
 */
export function foneticaPalavra(palavra: string): string {
  let p = semAcento(palavra)
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  if (!p) return "";
  p = p
    .replace(/y/g, "i")
    .replace(/w/g, "v")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/ch(?=[rl])/g, "k")
    .replace(/sch/g, "x")
    .replace(/sh|ch/g, "x")
    .replace(/lh/g, "l")
    .replace(/nh/g, "n")
    .replace(/qu(?=[ei])/g, "k")
    .replace(/qu/g, "k")
    .replace(/q/g, "k")
    .replace(/gu(?=[ei])/g, "g")
    .replace(/g(?=[ei])/g, "j")
    .replace(/(?:sc|xc)(?=[ei])/g, "s")
    .replace(/c(?=[ei])/g, "s")
    .replace(/c/g, "k")
    .replace(/ss/g, "s")
    .replace(/(?<=[aeiou])s(?=[aeiou])/g, "z")
    .replace(/z$/g, "s")
    .replace(/h/g, "")
    .replace(/m$/g, "n")
    .replace(/n(?=[bp])/g, "m")
    // L em fim de sílaba soa como U no Brasil (Raul/Rau, Alves/Auves).
    .replace(/l(?=[^aeiou]|$)/g, "u");
  if (!p) return "";
  // Mantém a primeira letra (vogal ou não) e só as consoantes depois dela.
  const primeira = p[0] as string;
  let resto = "";
  for (const c of p.slice(1)) if (!VOGAIS.has(c)) resto += c;
  let chave = primeira + resto;
  chave = chave.replace(/(.)\1+/g, "$1");
  return chave.toUpperCase();
}

/** Chave fonética do nome inteiro (palavras já normalizadas, na ordem). */
export function foneticaNome(nome: string): string {
  return normalizarNome(nome).split(" ").filter(Boolean).map(foneticaPalavra).filter(Boolean).join(" ");
}

export function primeiroNomeFonetico(nome: string): string {
  return foneticaNome(nome).split(" ")[0] ?? "";
}

/**
 * Telefone em E.164 pela libphonenumber-js (metadados completos).
 * Celular antigo de 8 dígitos (começando por 6–9) ganha o 9º dígito antes de validar,
 * para casar o mesmo cliente vindo do WhatsApp, do PDV da ótica e do CRM.
 */
export function normalizarTelefone(valor: string): { e164: string; tipo: "celular" | "fixo" | "outro" } | null {
  let d = valor.replace(/\D/g, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.startsWith("0")) d = d.slice(1);
  if (d.length === 10 && /^[6-9]/.test(d.slice(2))) d = `${d.slice(0, 2)}9${d.slice(2)}`;
  const n = parsePhoneNumberFromString(d, "BR");
  if (!n?.isValid()) return null;
  const t = n.getType();
  return {
    e164: n.number,
    tipo: t === "MOBILE" ? "celular" : t === "FIXED_LINE" ? "fixo" : "outro",
  };
}

/**
 * E-mail válido (validator) e marcado como descartável (mailchecker).
 * Descartável é guardado, mas nunca usado para unificar pessoas.
 */
export function normalizarEmailC360(valor: string): { email: string; descartavel: boolean } | null {
  const email = valor.trim().toLowerCase();
  if (!validator.isEmail(email, { allow_utf8_local_part: false, require_tld: true })) return null;
  return { email, descartavel: !MailChecker.isValid(email) };
}

const TIPOS_LOGRADOURO: Record<string, string> = {
  r: "rua",
  rua: "rua",
  av: "avenida",
  avenida: "avenida",
  al: "alameda",
  alameda: "alameda",
  tv: "travessa",
  travessa: "travessa",
  rod: "rodovia",
  rodovia: "rodovia",
  est: "estrada",
  estrada: "estrada",
  pc: "praca",
  praca: "praca",
};
const QUADRA = new Set(["q", "qd", "quadra"]);
const LOTE = new Set(["lt", "lote"]);
const NUMERO = new Set(["n", "no", "num", "numero", "nr"]);
const RUIDO = new Set(["cep", "bairro", "apto", "ap", "apartamento", "casa", "bloco", "bl", "sn", "s"]);

/**
 * Chave simples de endereço (substituto local do libpostal): tipo de logradouro por extenso,
 * nome sem acento, número, quadra e lote e CEP. "R. das Flores, 120" e "Rua Flores nº 120" casam.
 */
export function chaveEndereco(endereco: string): { chave: string; cep: string | null } | null {
  const bruto = semAcento(endereco).toLowerCase();
  const cep = /\b(\d{5})-?(\d{3})\b/.exec(bruto);
  const semCep = cep ? bruto.replace(cep[0], " ") : bruto;
  const tokens = semCep
    .replace(/n[º°o]\.?/g, " n ")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  let tipo = "";
  const nome: string[] = [];
  let numero = "";
  let quadra = "";
  let lote = "";
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i] as string;
    const prox = tokens[i + 1];
    if (!tipo && nome.length === 0 && TIPOS_LOGRADOURO[t]) tipo = TIPOS_LOGRADOURO[t] as string;
    else if (QUADRA.has(t) && prox) {
      quadra = prox;
      i++;
    } else if (LOTE.has(t) && prox) {
      lote = prox;
      i++;
    } else if (NUMERO.has(t) && prox && /^\d+$/.test(prox)) {
      numero = prox;
      i++;
    } else if (/^\d+$/.test(t)) {
      if (!numero) numero = t;
    } else if (!numero && !quadra && !PARTICULAS.has(t) && !RUIDO.has(t)) nome.push(t);
  }
  if (nome.length === 0 && !cep) return null;
  const partes = [
    tipo || "logradouro",
    nome.slice(0, 5).join(" "),
    numero && `n${numero}`,
    quadra && `q${quadra}`,
    lote && `l${lote}`,
  ];
  return {
    chave: partes.filter(Boolean).join("|"),
    cep: cep ? `${cep[1]}${cep[2]}` : null,
  };
}

/** Jaro-Winkler entre 0 e 1 (implementação própria, sem dependência). */
export function jaroWinkler(a: string, b: string): number {
  if (a === b) return a.length ? 1 : 0;
  if (!a.length || !b.length) return 0;
  const janela = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const casouA = new Array<boolean>(a.length).fill(false);
  const casouB = new Array<boolean>(b.length).fill(false);
  let iguais = 0;
  for (let i = 0; i < a.length; i++) {
    const ini = Math.max(0, i - janela);
    const fim = Math.min(i + janela + 1, b.length);
    for (let j = ini; j < fim; j++) {
      if (casouB[j] || a[i] !== b[j]) continue;
      casouA[i] = true;
      casouB[j] = true;
      iguais++;
      break;
    }
  }
  if (!iguais) return 0;
  let k = 0;
  let trocas = 0;
  for (let i = 0; i < a.length; i++) {
    if (!casouA[i]) continue;
    while (!casouB[k]) k++;
    if (a[i] !== b[k]) trocas++;
    k++;
  }
  const m = iguais;
  const jaro = (m / a.length + m / b.length + (m - trocas / 2) / m) / 3;
  let prefixo = 0;
  while (prefixo < 4 && a[prefixo] === b[prefixo]) prefixo++;
  return jaro + prefixo * 0.1 * (1 - jaro);
}

export interface DadosCadastro {
  nome: string;
  documento?: string | null;
  nascimento?: string | null;
  emails?: string[];
  telefones?: string[];
  endereco?: string | null;
}

export interface ChavesRegistro {
  documento: string | null;
  tipoPessoa: "PF" | "PJ" | null;
  /** Documento informado mas inválido: não casa com nada e aparece como pendência de qualidade. */
  documentoInvalido: boolean;
  emails: string[];
  emailsDescartaveis: string[];
  telefones: string[];
  celulares: string[];
  nome: string;
  fonetica: string;
  foneticaPrimeiro: string;
  nascimento: string | null;
  endereco: string | null;
  cep: string | null;
}

export function calcularChaves(d: DadosCadastro): ChavesRegistro {
  const doc = d.documento ? normalizarDocumento(d.documento) : null;
  const emails: string[] = [];
  const descartaveis: string[] = [];
  for (const e of d.emails ?? []) {
    const n = normalizarEmailC360(e);
    if (!n) continue;
    (n.descartavel ? descartaveis : emails).push(n.email);
  }
  const telefones: string[] = [];
  const celulares: string[] = [];
  for (const t of d.telefones ?? []) {
    const n = normalizarTelefone(t);
    if (!n || telefones.includes(n.e164)) continue;
    telefones.push(n.e164);
    if (n.tipo === "celular") celulares.push(n.e164);
  }
  const end = d.endereco ? chaveEndereco(d.endereco) : null;
  const nasc = d.nascimento && /^\d{4}-\d{2}-\d{2}$/.test(d.nascimento) ? d.nascimento : null;
  return {
    documento: doc?.documento ?? null,
    tipoPessoa: doc?.tipo ?? null,
    documentoInvalido: !!d.documento?.trim() && !doc,
    emails: [...new Set(emails)],
    emailsDescartaveis: [...new Set(descartaveis)],
    telefones,
    celulares,
    nome: normalizarNome(d.nome),
    fonetica: foneticaNome(d.nome),
    foneticaPrimeiro: primeiroNomeFonetico(d.nome),
    nascimento: nasc,
    endereco: end?.chave ?? null,
    cep: end?.cep ?? null,
  };
}
