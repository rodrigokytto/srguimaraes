import { decode } from "jpeg-js";
import { PDFDocument } from "pdf-lib";
import { PNG } from "pngjs";
import type { Mime } from "./tipos.ts";
export function dimensoesImagem(b: Uint8Array, mime: Mime): { largura: number; altura: number } {
  if (mime === "image/png") {
    if (b.length < 24 || b[12] !== 73 || b[13] !== 72 || b[14] !== 68 || b[15] !== 82) throw Error("Imagem inválida.");
    const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return { largura: v.getUint32(16), altura: v.getUint32(20) };
  }
  if (mime === "image/jpeg") {
    if (b[0] !== 255 || b[1] !== 216) throw Error("Imagem inválida.");
    let i = 2;
    while (i + 8 < b.length) {
      if (b[i] !== 255) {
        i++;
        continue;
      }
      const marcador = b[i + 1]!;
      if (marcador === 0xd9 || marcador === 0xda) break;
      if (marcador === 0xff) {
        i++;
        continue;
      }
      if (marcador === 0x01 || (marcador >= 0xd0 && marcador <= 0xd8)) {
        i += 2;
        continue;
      }
      const tamanho = (b[i + 2]! << 8) | b[i + 3]!;
      if (tamanho < 2 || i + 2 + tamanho > b.length) throw Error("Imagem inválida.");
      if ([0xc0, 0xc1, 0xc2].includes(marcador))
        return { altura: (b[i + 5]! << 8) | b[i + 6]!, largura: (b[i + 7]! << 8) | b[i + 8]! };
      i += 2 + tamanho;
    }
  }
  throw Error("Imagem inválida.");
}
export function validarImagemColetada(b: Uint8Array, mime: Mime) {
  const d = dimensoesImagem(b, mime);
  if (Math.min(d.largura, d.altura) < 400 || Math.max(d.largura, d.altura) < 600)
    throw Error("Imagem com resolução insuficiente. Fotografe novamente com o documento inteiro.");
  if (d.largura * d.altura > 36_000_000) throw Error("Imagem grande demais. Use a resolução padrão da câmera.");
  try {
    if (mime === "image/png") PNG.sync.read(Buffer.from(b), { checkCRC: true });
    else decode(b, { useTArray: true, maxResolutionInMP: 36, maxMemoryUsageInMB: 192 });
  } catch {
    throw Error("Imagem danificada ou não suportada. Fotografe novamente.");
  }
  return d;
}
export async function validarArquivoColetado(b: Uint8Array, mime: Mime) {
  if (mime !== "application/pdf") return { tipo: "imagem" as const, ...validarImagemColetada(b, mime) };
  try {
    const pdf = await PDFDocument.load(b, {
      ignoreEncryption: false,
      updateMetadata: false,
      throwOnInvalidObject: true,
    });
    const paginas = pdf.getPageCount();
    if (paginas < 1 || paginas > 100) throw Error("Limite de páginas");
    return { tipo: "pdf" as const, paginas };
  } catch {
    throw Error("PDF danificado, protegido por senha ou acima de 100 páginas. Envie um arquivo legível e sem senha.");
  }
}
