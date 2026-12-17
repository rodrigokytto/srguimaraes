import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Acesso provisório ao painel por senha + token assinado (HMAC).
 * Será trocado pelo login do Keycloak/better-auth; o formato do contexto
 * (tenant, usuário, permissões) não muda.
 */
export interface Sessao {
  tenantId: string;
  empresaId?: string;
  usuarioId: string;
  permissoes: string[];
  site: string;
  expiraEm: number;
  versaoUsuario?: number;
}

function obterSegredoPainel(): string {
  if (process.env.PAINEL_SEGREDO && process.env.PAINEL_SEGREDO.length >= 16) {
    return process.env.PAINEL_SEGREDO;
  }
  // Fallback determinístico e estável para manter tokens válidos após reinicializações e entre réplicas
  const semente =
    process.env.PORTAIS_WEBHOOK_SEGREDO ||
    process.env.DATABASE_URL ||
    process.env.IMOB_SENHA_PAINEL ||
    "guimaraes-painel-segredo-estavel-2026-kytto";
  return createHash("sha256").update(`painel-jwt-secret-${semente}`).digest("hex");
}

const segredo = obterSegredoPainel();
const HORAS = 24 * 30; // 30 dias de validade contínua para equipe e plataforma

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const assinar = (dados: string) => createHmac("sha256", segredo).update(dados).digest("base64url");

export function emitirToken(sessao: Omit<Sessao, "expiraEm">, agora = Date.now()): { token: string; expiraEm: number } {
  const completa: Sessao = { ...sessao, expiraEm: agora + HORAS * 3_600_000 };
  const corpo = b64(JSON.stringify(completa));
  return { token: `${corpo}.${assinar(corpo)}`, expiraEm: completa.expiraEm };
}

export function lerToken(cabecalho: string | undefined, agora = Date.now()): Sessao | null {
  if (!cabecalho?.startsWith("Bearer ")) return null;
  let token = cabecalho.slice(7).trim();
  if (!token) return null;
  if (token.startsWith("{")) {
    try {
      const parsed = JSON.parse(token);
      if (parsed && typeof parsed === "object" && typeof parsed.token === "string") {
        token = parsed.token;
      }
    } catch {}
  }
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

export function precisaRenovar(sessao: Sessao, agora = Date.now()): boolean {
  const restante = sessao.expiraEm - agora;
  const total = HORAS * 3_600_000;
  return restante < total * 0.7; // renova quando passar de ~9 dias
}

export function renovarToken(sessao: Sessao, agora = Date.now()): { token: string; expiraEm: number } {
  return emitirToken(
    {
      tenantId: sessao.tenantId,
      usuarioId: sessao.usuarioId,
      permissoes: sessao.permissoes,
      site: sessao.site,
      versaoUsuario: sessao.versaoUsuario,
    },
    agora,
  );
}

export function senhaConfere(informada: string, esperada: string): boolean {
  const a = Buffer.from(createHmac("sha256", "comparacao").update(informada).digest());
  const b = Buffer.from(createHmac("sha256", "comparacao").update(esperada).digest());
  return timingSafeEqual(a, b);
}
