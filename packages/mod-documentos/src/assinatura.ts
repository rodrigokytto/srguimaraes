/**
 * Regras puras da assinatura eletrônica própria (mesmo desenho do provedor do NossaGente, adaptado à imobiliária).
 *
 * O serviço registra assinatura eletrônica com código e evidências; não certifica classificação AVANÇADA (Lei 14.063/2020, art. 4º, II; MP 2.200-2/2001, art. 10, § 2º):
 *  - identificação: CPF conferido por hash + código de uso único enviado ao e-mail cadastrado (ou entregue em mãos
 *    pelo corretor, registrado como tal na evidência);
 *  - integridade: SHA-256 do PDF original no envio e do PDF final; manifesto com a verificação pública;
 *  - trilha: cada evento leva o hash do anterior (cadeia verificável).
 * No fim, o PDF recebe o selo PAdES com o certificado ICP-Brasil da imobiliária (selo-icp.ts), quando configurado.
 */
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export const BASE_LEGAL_ASSINATURA =
  "Assinatura eletrônica com código e trilha de evidências. Referências: Lei 14.063/2020 e MP 2.200-2/2001, art. 10, § 2º. A classificação jurídica não é certificada automaticamente pela plataforma.";
export const VERSAO_CONSENTIMENTO = "2026-10-29-v2";
export const TEXTO_CONSENTIMENTO =
  "Declaro que li o documento, que sou a pessoa identificada pelo CPF informado e que concordo em assiná-lo " +
  "eletronicamente mediante o código de uso único. Reconheço os registros de autoria e integridade desta assinatura, " +
  "nos termos da Lei 14.063/2020 e da MP 2.200-2/2001 (art. 10, § 2º). Autorizo o registro do meu IP, do navegador " +
  "e da data e hora como evidência. Este procedimento não é assinatura qualificada com certificado pessoal ICP-Brasil.";
/** Mantém o termo dos envios antigos; não substitui silenciosamente o texto enviado às partes. */
export const CONSENTIMENTO_LEGADO = {
  versao: "2026-10-29",
  texto:
    "Declaro que li o documento, que sou a pessoa identificada pelo CPF informado e que concordo em assiná-lo " +
    "eletronicamente. Reconheço esta assinatura eletrônica avançada como meio válido de comprovação de autoria e " +
    "integridade, nos termos da Lei 14.063/2020 e da MP 2.200-2/2001 (art. 10, § 2º). Autorizo o registro do meu IP, " +
    "do navegador e da data e hora como evidência desta assinatura.",
};

export const HASH_INICIAL = "0".repeat(64);
export const CODIGO_VALIDADE_MS = 10 * 60 * 1000;
export const CODIGO_TENTATIVAS = 5;
export const CODIGO_ENVIOS = 5;
export const MAX_SIGNATARIOS = 12;
export const PRAZO_PADRAO_DIAS = 15;

export type EstadoEnvelope = "enviado" | "concluido" | "cancelado" | "recusado" | "expirado";
export type EstadoSignatario = "pendente" | "visualizado" | "assinado" | "recusado";
export type CanalCodigo = "email" | "presencial" | "whatsapp";

export class ErroAssinatura extends Error {
  readonly regra: string;
  constructor(regra: string, mensagem: string) {
    super(mensagem);
    this.regra = regra;
    this.name = "ErroAssinatura";
  }
}

export const sha256 = (v: string | Uint8Array) => createHash("sha256").update(v).digest("hex");

/** Código público de 12 caracteres sem letras ambíguas (0/O, 1/I/L). */
const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function gerarCodigoEnvelope(): string {
  let c = "";
  for (let i = 0; i < 12; i++) c += ALFABETO[randomInt(ALFABETO.length)];
  return c;
}
export const formatarCodigo = (c: string) => c.replace(/(.{4})(?=.)/g, "$1-");
export function normalizarCodigo(v: string): string | null {
  const raw = String(v ?? "").toUpperCase();
  const c = raw.replace(/[^A-Z0-9]/g, "");
  if (c.length === 12 && [...c].every((x) => ALFABETO.includes(x))) return c;
  if (c.length >= 8 && c.length <= 32 && /^[A-Z0-9]+$/.test(c)) {
    return c;
  }
  return null;
}

export const gerarToken = () => randomBytes(32).toString("base64url");
export const tokenValido = (t: unknown): t is string => typeof t === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(t);
export const hashToken = (t: string) => sha256(`assinatura-acesso:${t}`);

export const gerarCodigoUnico = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
export function hashCodigo(pimenta: string, signatarioId: string, codigo: string) {
  return sha256(`${pimenta}:assinatura-codigo:${signatarioId}:${codigo}`);
}
export function codigoConfere(pimenta: string, esperado: string | null, signatarioId: string, codigo: string) {
  if (!esperado || !/^\d{6}$/.test(codigo)) return false;
  const a = Buffer.from(hashCodigo(pimenta, signatarioId, codigo), "hex");
  const b = Buffer.from(esperado, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}
export const hashCpf = (pimenta: string, cpf: string) => sha256(`${pimenta}:cpf:${cpf.replace(/\D/g, "")}`);

export function mascararCpf(v: string) {
  const d = v.replace(/\D/g, "");
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : "***";
}
export function mascararEmail(v: string) {
  const [u, dom] = v.trim().toLowerCase().split("@");
  if (!u || !dom) return "—";
  return `${u[0]}${"*".repeat(Math.max(2, Math.min(6, u.length - 1)))}@${dom}`;
}
export function mascararNome(v: string) {
  const p = v.trim().split(/\s+/).filter(Boolean);
  if (!p.length) return "—";
  const ult = p.length > 1 ? (p[p.length - 1] ?? "") : "";
  return ult ? `${p[0]} ${ult[0]}${"*".repeat(Math.max(2, Math.min(6, ult.length - 1)))}` : (p[0] ?? "—");
}
export const emailValido = (v: string) => /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,24}$/.test(v.trim());

/** JSON canônico (chaves ordenadas): o hash da trilha não depende da ordem das chaves. */
export function jsonCanonico(v: unknown): string {
  if (v === null || typeof v !== "object") return JSON.stringify(v ?? null);
  if (Array.isArray(v)) return `[${v.map(jsonCanonico).join(",")}]`;
  const e = Object.entries(v as Record<string, unknown>)
    .filter(([, x]) => x !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return `{${e.map(([k, x]) => `${JSON.stringify(k)}:${jsonCanonico(x)}`).join(",")}}`;
}

export interface EventoAssinatura {
  sequencia: number;
  tipo: string;
  ator: string;
  signatarioId: string | null;
  em: string;
  detalhes: Record<string, unknown> | null;
  hashAnterior: string;
  hash: string;
}
export function hashEvento(anterior: string, e: Omit<EventoAssinatura, "hash" | "hashAnterior">) {
  return sha256(`${anterior}|${jsonCanonico(e)}`);
}
export function novoEvento(
  lista: EventoAssinatura[],
  e: Omit<EventoAssinatura, "hash" | "hashAnterior" | "sequencia">,
): EventoAssinatura {
  const anterior = lista[lista.length - 1]?.hash ?? HASH_INICIAL;
  const base = { ...e, sequencia: lista.length + 1 };
  return { ...base, hashAnterior: anterior, hash: hashEvento(anterior, base) };
}
/** Recalcula a cadeia: evento alterado, removido ou fora de ordem quebra a verificação. */
export function verificarCadeia(eventos: readonly EventoAssinatura[]) {
  let anterior = HASH_INICIAL;
  for (const [i, e] of eventos.entries()) {
    const { hash, hashAnterior, ...base } = e;
    if (e.sequencia !== i + 1 || hashAnterior !== anterior || hashEvento(anterior, base) !== hash)
      return { valida: false, quebraEm: e.sequencia };
    anterior = hash;
  }
  return { valida: true, quebraEm: null as number | null };
}

export function estadoDoEnvelope(atual: EstadoEnvelope, s: { estado: EstadoSignatario }[]): EstadoEnvelope {
  if (atual !== "enviado") return atual;
  if (s.some((x) => x.estado === "recusado")) return "recusado";
  if (s.length && s.every((x) => x.estado === "assinado")) return "concluido";
  return "enviado";
}
/** Em ordem sequencial, só assina quem tem todos os de ordem menor já assinados. */
export function podeAssinarAgora(
  ordem: "paralela" | "sequencial",
  s: { ordem: number; estado: EstadoSignatario },
  todos: { ordem: number; estado: EstadoSignatario }[],
) {
  if (s.estado === "assinado" || s.estado === "recusado") return false;
  return ordem === "paralela" || todos.filter((o) => o.ordem < s.ordem).every((o) => o.estado === "assinado");
}
export function conferirAberto(env: { estado: EstadoEnvelope; expiraEm: string }, agora: Date) {
  if (env.estado === "concluido") throw new ErroAssinatura("concluido", "Este documento já foi assinado por todos.");
  if (env.estado === "cancelado")
    throw new ErroAssinatura("cancelado", "Este documento foi cancelado por quem enviou.");
  if (env.estado === "recusado")
    throw new ErroAssinatura("recusado", "Este documento foi recusado por um dos signatários.");
  if (Date.parse(env.expiraEm) < agora.getTime())
    throw new ErroAssinatura("expirado", "O prazo para assinar este documento terminou.");
}

export function hashEvidencia(e: {
  codigoEnvelope: string;
  sha256Original: string;
  signatarioId: string;
  cpfHash: string;
  assinadoEm: string;
  ip: string | null;
  navegador: string | null;
  codigoVerificadoEm: string | null;
  canal: CanalCodigo;
  posicao?: { latitude: number; longitude: number; precisaoMetros: number };
}) {
  return sha256(
    jsonCanonico({
      versaoConsentimento: VERSAO_CONSENTIMENTO,
      hashConsentimento: sha256(TEXTO_CONSENTIMENTO),
      ...e,
    }),
  );
}
