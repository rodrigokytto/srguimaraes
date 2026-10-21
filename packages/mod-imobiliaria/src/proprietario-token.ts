import { createHmac, timingSafeEqual } from "node:crypto";

/** Link privado do proprietário: assinatura HMAC do id do imóvel (sem tabela nova, revogável trocando o segredo). */
export function tokenProprietario(imovelId: string, segredo: string): string {
  const assinatura = createHmac("sha256", segredo).update(`proprietario:${imovelId}`).digest("base64url").slice(0, 32);
  return `${Buffer.from(imovelId).toString("base64url")}.${assinatura}`;
}

export function lerTokenProprietario(token: string, segredo: string): string | null {
  const [corpo, assinatura] = token.split(".");
  if (!corpo || !assinatura) return null;
  let id: string;
  try {
    id = Buffer.from(corpo, "base64url").toString();
  } catch {
    return null;
  }
  const esperado = Buffer.from(tokenProprietario(id, segredo).split(".")[1]!);
  const recebido = Buffer.from(assinatura);
  return esperado.length === recebido.length && timingSafeEqual(esperado, recebido) ? id : null;
}
