import { createHash } from "node:crypto";
import type { TransacaoRegistros } from "@plataforma/db";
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

export function jsonCanonico(valor: unknown): string {
  return JSON.stringify(valor, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );
}

export function calcularHashSha256Canonico(dados: unknown): string {
  const texto = typeof dados === "string" ? dados : jsonCanonico(dados);
  return createHash("sha256").update(texto, "utf8").digest("hex");
}

export function gerarProtocoloDeterministico(prefixo: string, semente: string): string {
  const h = createHash("sha256").update(semente, "utf8").digest("hex");
  const num = (Number.parseInt(h.slice(0, 6), 16) % 90000) + 10000;
  return `${prefixo}-${num}`;
}

export function verificarEstadoIcpBrasilServidor(hashSha256Documento: string, metadados: Record<string, unknown>) {
  return executarCarimboTempoIcpServidor(hashSha256Documento, metadados);
}

export async function reservarNumeroCompra(
  tx: TransacaoRegistros,
  tipo: "compras_pedido" | "compras_requisicao",
  ano: string,
): Promise<string> {
  const prefixo = tipo === "compras_pedido" ? `PC-${ano}-` : `RC-${ano}-`;
  const sequencia = await tx.obter<{ ultimo: number }>("compras_sequencia", prefixo);
  let ultimo = sequencia?.ultimo ?? (tipo === "compras_pedido" ? 100 : 0);
  if (!sequencia) {
    for (const { numero } of await tx.listar<{ numero: string }>(tipo)) {
      const sufixo = numero.slice(prefixo.length);
      if (numero.startsWith(prefixo) && /^\d+$/.test(sufixo) && Number.isSafeInteger(Number(sufixo))) {
        ultimo = Math.max(ultimo, Number(sufixo));
      }
    }
  }
  const proximo = ultimo + 1;
  if (!Number.isSafeInteger(proximo)) throw new Error("Numeração de compras esgotada.");
  await tx.salvar("compras_sequencia", prefixo, null, { ultimo: proximo });
  return `${prefixo}${String(proximo).padStart(4, "0")}`;
}
