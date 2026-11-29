/**
 * Regras puras das exclusivas da Imobiliária (terceira leva): tour 360° com planta (E3), relatório de
 * investimento (E9), gêmeo digital do bairro (E10) e assistente de condomínio (E11). Sem rede e sem banco: as
 * rotas ficam em imobiliaria-exclusivas-3.ts.
 */
import { createHash } from "node:crypto";

export const sha256 = (dados: Uint8Array | string) => createHash("sha256").update(dados).digest("hex");

// ============================================================================================ E3 — tour 360°

export type MimeImagem = "image/jpeg" | "image/png";

/** O tipo declarado bate com a assinatura (magic bytes) do conteúdo? */
export function assinaturaConfere(bytes: Uint8Array, mime: MimeImagem): boolean {
  const comeca = (...b: number[]) => b.every((x, i) => bytes[i] === x);
  return mime === "image/png" ? comeca(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a) : comeca(0xff, 0xd8, 0xff);
}

/** Largura e altura lidas do cabeçalho (IHDR do PNG, marcador SOF do JPEG); null quando não dá para ler. */
export function dimensoesImagem(bytes: Uint8Array, mime: MimeImagem): { largura: number; altura: number } | null {
  if (mime === "image/png") {
    if (bytes.length < 24) return null;
    const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    return { largura: v.getUint32(16), altura: v.getUint32(20) };
  }
  let i = 2;
  while (i + 9 < bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marcador = bytes[i + 1]!;
    if (marcador === 0xd8 || (marcador >= 0xd0 && marcador <= 0xd7) || marcador === 0x01) {
      i += 2;
      continue;
    }
    const tamanho = (bytes[i + 2]! << 8) | bytes[i + 3]!;
    // SOF0..SOF15, exceto DHT (C4), JPG (C8) e DAC (CC).
    if (marcador >= 0xc0 && marcador <= 0xcf && marcador !== 0xc4 && marcador !== 0xc8 && marcador !== 0xcc) {
      const altura = (bytes[i + 5]! << 8) | bytes[i + 6]!;
      const largura = (bytes[i + 7]! << 8) | bytes[i + 8]!;
      return largura > 0 && altura > 0 ? { largura, altura } : null;
    }
    i += 2 + tamanho;
  }
  return null;
}

/** Foto equirretangular (360° x 180°): largura igual a duas vezes a altura, com 1% de tolerância. */
export function ehEquirretangular(d: { largura: number; altura: number }): boolean {
  return d.altura > 0 && Math.abs(d.largura / d.altura - 2) <= 0.02 && d.largura >= 2000;
}

export interface ComodoTour {
  id: string;
  nome: string;
  fotoId: string | null;
  /** Posição do cômodo sobre a planta, de 0 a 1 (fração da largura e da altura). Null = fora da planta. */
  x: number | null;
  y: number | null;
}
export interface PontoNavegacao {
  de: string;
  para: string;
  /** Direção do ponto dentro da foto de origem, em graus (yaw −180..180, pitch −90..90). */
  yaw: number;
  pitch: number;
}

/** Confere as referências do roteiro do tour; devolve a lista de problemas (vazia = válido). */
export function problemasRoteiro(
  comodos: ComodoTour[],
  pontos: PontoNavegacao[],
  fotosIds: ReadonlySet<string>,
  comodoInicial: string | null,
): string[] {
  const problemas: string[] = [];
  const ids = new Set<string>();
  for (const c of comodos) {
    if (ids.has(c.id)) problemas.push(`Cômodo repetido: ${c.id}.`);
    ids.add(c.id);
    if (c.fotoId && !fotosIds.has(c.fotoId)) problemas.push(`Foto ${c.fotoId} do cômodo ${c.nome} não existe.`);
    if ((c.x === null) !== (c.y === null)) problemas.push(`Posição incompleta na planta: ${c.nome}.`);
  }
  for (const p of pontos) {
    if (!ids.has(p.de) || !ids.has(p.para)) problemas.push(`Ponto de navegação com cômodo inexistente (${p.de}).`);
    if (p.de === p.para) problemas.push("Ponto de navegação ligando o cômodo a ele mesmo.");
  }
  if (comodoInicial && !ids.has(comodoInicial)) problemas.push("Cômodo inicial não existe.");
  return problemas;
}
