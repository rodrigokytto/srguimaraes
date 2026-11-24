/**
 * Baixa a foto do acervo para o modelo de visão, com as travas contra uso indevido do servidor (SSRF):
 * só https, sem redirecionamento, sem endereço interno (localhost, rede privada, metadados do GCP),
 * só imagem JPEG, PNG ou WebP, até 8 MB e 8 segundos.
 */

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const LIMITE_BYTES = 8 * 1024 * 1024;
const TIPOS = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Endereço que não pode ser alvo de requisição do servidor. */
export function enderecoInterno(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v.startsWith("::ffff:")) return enderecoInterno(v.slice(7));
    return v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80");
  }
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => !Number.isInteger(n))) return true;
  const [a, b] = p as [number, number, number, number];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    a >= 224
  );
}

export async function urlPermitida(
  url: string,
  resolver: (host: string) => Promise<string[]> = async (h) => (await lookup(h, { all: true })).map((r) => r.address),
): Promise<boolean> {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:" || u.username || u.password) return false;
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || host.endsWith(".internal") || host.endsWith(".local")) return false;
  if (isIP(host)) return !enderecoInterno(host);
  try {
    const ips = await resolver(host);
    return ips.length > 0 && ips.every((ip) => !enderecoInterno(ip));
  } catch {
    return false;
  }
}

export async function baixarImagemAcervo(url: string): Promise<{ dados: Uint8Array; mime: string } | null> {
  if (!(await urlPermitida(url))) return null;
  const resp = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8000) });
  if (!resp.ok) return null;
  const mime = (resp.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
  if (!TIPOS.has(mime)) return null;
  const tamanho = Number(resp.headers.get("content-length") ?? 0);
  if (tamanho > LIMITE_BYTES) return null;
  const dados = new Uint8Array(await resp.arrayBuffer());
  return dados.byteLength > LIMITE_BYTES ? null : { dados, mime };
}
