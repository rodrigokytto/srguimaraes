/** Somente o conteúdo cifrado persiste. Senha e chave ficam na memória desta tela. */
export type Rascunho = {
  v: 1;
  contexto: string;
  criado: number;
  expira: number;
  salt: string;
  iv: string;
  cifra: string;
};
const PREFIXO = "casanova-rascunho-v1:";
const enc = new TextEncoder();
const b64 = (a: Uint8Array) => btoa(String.fromCharCode(...a));
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const vedados = /^(banco|agencia|conta|pix)$|consent|autorizacao|assinatura|token|senha|arquivo|documentoLido/i;
export function limparDadosOffline(d: unknown): unknown {
  if (Array.isArray(d)) return d.map(limparDadosOffline);
  if (d && typeof d === "object")
    return Object.fromEntries(
      Object.entries(d)
        .filter(([k]) => !vedados.test(k) && !["__proto__", "constructor", "prototype"].includes(k))
        .map(([k, v]) => [k, limparDadosOffline(v)]),
    );
  return d;
}
async function chave(senha: string, salt: Uint8Array<ArrayBuffer>) {
  if (senha.length < 12) throw Error("Use uma senha exclusiva com pelo menos 12 caracteres.");
  const base = await crypto.subtle.importKey("raw", enc.encode(senha), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 310000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function contextoRascunho(texto: string) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(texto)))]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");
}
export async function cifrarRascunho(contexto: string, dados: unknown, senha: string): Promise<Rascunho> {
  const texto = JSON.stringify(limparDadosOffline(dados));
  if (texto.length > 100000) throw Error("Rascunho acima do limite de texto.");
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const criado = Date.now(),
    expira = criado + 86400000;
  const cifra = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: enc.encode(`${contexto}:${criado}:${expira}`) },
    await chave(senha, salt),
    enc.encode(texto),
  );
  return { v: 1, contexto, criado, expira, salt: b64(salt), iv: b64(iv), cifra: b64(new Uint8Array(cifra)) };
}
export async function abrirRascunho(r: Rascunho, senha: string, contexto: string): Promise<unknown> {
  if (
    r.v !== 1 ||
    r.contexto !== contexto ||
    r.expira <= Date.now() ||
    r.expira - r.criado !== 86400000 ||
    r.cifra.length > 200000
  )
    throw Error("Rascunho expirado ou de outro atendimento.");
  try {
    const bruto = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes(r.iv), additionalData: enc.encode(`${contexto}:${r.criado}:${r.expira}`) },
      await chave(senha, bytes(r.salt)),
      bytes(r.cifra),
    );
    return limparDadosOffline(JSON.parse(new TextDecoder().decode(bruto)));
  } catch {
    throw Error("Não foi possível abrir. Confira a senha do rascunho.");
  }
}
export function listarRascunhos(): Rascunho[] {
  const lista: Rascunho[] = [];
  for (const k of Object.keys(localStorage).filter((k) => k.startsWith(PREFIXO))) {
    try {
      const r = JSON.parse(localStorage.getItem(k)!) as Rascunho;
      if (r.v === 1 && r.expira > Date.now()) lista.push(r);
      else localStorage.removeItem(k);
    } catch {
      localStorage.removeItem(k);
    }
  }
  return lista.sort((a, b) => b.criado - a.criado);
}
export function guardarRascunho(r: Rascunho) {
  const lista = listarRascunhos();
  if (lista.length >= 10 && !lista.some((a) => a.contexto === r.contexto))
    throw Error("Limite de 10 rascunhos. Apague os já recuperados.");
  localStorage.setItem(PREFIXO + r.contexto, JSON.stringify(r));
}
export function apagarRascunhos(contexto?: string) {
  for (const k of Object.keys(localStorage).filter(
    (k) => k.startsWith(PREFIXO) && (!contexto || k === PREFIXO + contexto),
  ))
    localStorage.removeItem(k);
}
