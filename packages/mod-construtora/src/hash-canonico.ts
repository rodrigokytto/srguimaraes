import { createHash } from "node:crypto";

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
