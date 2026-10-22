import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Acesso provisório ao painel por senha + token assinado (HMAC).
 * Será trocado pelo login do Keycloak/better-auth; o formato do contexto
 * (tenant, usuário, permissões) não muda.
 */
export interface Sessao {
  tenantId: string;
  usuarioId: string;
  permissoes: string[];
  site: string;
  expiraEm: number;
  versaoUsuario?: number;
}

export function resolverSegredoSessao(env: NodeJS.ProcessEnv = process.env): string {
  const configurado = env.PAINEL_SEGREDO?.trim();
  if (configurado) return configurado;
  if (env.NODE_ENV === "production")
    throw new Error("PAINEL_SEGREDO é obrigatório em produção e deve vir do Secret Manager.");
  return randomBytes(32).toString("hex");
}

const segredo = resolverSegredoSessao();
const HORAS = 12;

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const assinar = (dados: string) => createHmac("sha256", segredo).update(dados).digest("base64url");

export function emitirToken(sessao: Omit<Sessao, "expiraEm">, agora = Date.now()): { token: string; expiraEm: number } {
  const completa: Sessao = { ...sessao, expiraEm: agora + HORAS * 3_600_000 };
  const corpo = b64(JSON.stringify(completa));
  return { token: `${corpo}.${assinar(corpo)}`, expiraEm: completa.expiraEm };
}

export function lerToken(cabecalho: string | undefined, agora = Date.now()): Sessao | null {
  const token = cabecalho?.startsWith("Bearer ") ? cabecalho.slice(7) : null;
  if (!token) return null;
  const [corpo, assinatura] = token.split(".");
  if (!corpo || !assinatura) return null;
  const esperado = Buffer.from(assinar(corpo));
  const recebido = Buffer.from(assinatura);
  if (esperado.length !== recebido.length || !timingSafeEqual(esperado, recebido)) return null;
  try {
    const sessao = JSON.parse(Buffer.from(corpo, "base64url").toString()) as Sessao;
    return sessao.expiraEm > agora ? sessao : null;
  } catch {
    return null;
  }
}

export function senhaConfere(informada: string, esperada: string): boolean {
  const a = Buffer.from(createHmac("sha256", "comparacao").update(informada).digest());
  const b = Buffer.from(createHmac("sha256", "comparacao").update(esperada).digest());
  return timingSafeEqual(a, b);
}
