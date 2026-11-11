import { createHash } from "node:crypto";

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
  const em = new Date().toISOString();
  const temCertificadoIcp = Boolean(process.env.CASANOVA_CERT_PFX_BASE64 && process.env.CASANOVA_CERT_SENHA);
  const hashAnterior = "0".repeat(64);
  const hashCadeia = calcularHashSha256Canonico({
    em,
    hashAnterior,
    hashSha256Documento,
    metadados,
    temCertificadoIcp,
  });
  return {
    hashSha256Documento,
    hashCadeiaEvidencia: hashCadeia,
    registradoEmUtc: em,
    certificadoIcpBrasilConfigurado: temCertificadoIcp,
    statusSeloIcp: temCertificadoIcp ? ("selo_icp_brasil_a1_ativo" as const) : ("sem_certificado_icp_a1" as const),
    autoridadeCarimboTempo: temCertificadoIcp
      ? "Certificado ICP-Brasil A1 configurado no servidor (PAdES / CMS)"
      : "Relógio UTC do servidor Cloud Run (sem ACT ICP-Brasil configurada)",
  };
}
