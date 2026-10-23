import { createHmac, timingSafeEqual } from "node:crypto";

const VALIDADE_MS = 30 * 24 * 60 * 60 * 1000;

/** Link privado versionado, válido por 30 dias. A rotação do segredo revoga todos os links. */
export function tokenProprietario(imovelId: string, segredo: string, agora = new Date()): string {
  const corpo = `v1.${Buffer.from(imovelId).toString("base64url")}.${agora.getTime() + VALIDADE_MS}`;
  const assinatura = createHmac("sha256", segredo).update(`proprietario:${corpo}`).digest("base64url");
  return `${corpo}.${assinatura}`;
}

export function lerTokenProprietario(token: string, segredo: string, agora = new Date()): string | null {
  const partes = token.split(".");
  const [versao, idCodificado, prazo, assinatura] = partes;
  if (partes.length !== 4 || versao !== "v1" || !idCodificado || !prazo || !assinatura) return null;
  if (!/^\d+$/.test(prazo) || !Number.isSafeInteger(Number(prazo)) || Number(prazo) <= agora.getTime()) return null;
  const id = Buffer.from(idCodificado, "base64url").toString("utf8");
  if (!id || Buffer.from(id).toString("base64url") !== idCodificado) return null;
  const corpo = `${versao}.${idCodificado}.${prazo}`;
  const esperado = Buffer.from(createHmac("sha256", segredo).update(`proprietario:${corpo}`).digest("base64url"));
  const recebido = Buffer.from(assinatura);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido) ? id : null;
}
