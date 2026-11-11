import { createHash } from "node:crypto";
import { executarCarimboTempoIcpServidor } from "./carimbo-tempo-icp.ts";

const PADRAO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Converte identificadores textuais legados de tenant (ex.: "tenant-casanova") em UUID determinístico
 * para armazenamento em RepositorioRegistros (RegistrosMemoria / RegistrosPostgres), preservando falha
 * quando o tenant está vazio.
 */
export function normalizarTenantUuid(tenantId: string): string {
  if (!tenantId || typeof tenantId !== "string" || !tenantId.trim()) {
    return tenantId;
  }
  if (PADRAO_UUID.test(tenantId)) {
    return tenantId;
  }
  const h = createHash("sha256").update(`tenant:${tenantId}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export { calcularHashSha256Canonico, jsonCanonico } from "./hash-canonico.ts";

export function gerarProtocoloDeterministico(prefixo: string, semente: string): string {
  const h = createHash("sha256").update(semente, "utf8").digest("hex");
  const num = (Number.parseInt(h.slice(0, 6), 16) % 90000) + 10000;
  return `${prefixo}-${num}`;
}

export function verificarEstadoIcpBrasilServidor(hashSha256Documento: string, metadados: Record<string, unknown>) {
  return executarCarimboTempoIcpServidor(hashSha256Documento, metadados);
}
