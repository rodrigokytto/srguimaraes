/**
 * APKs oficiais publicados em /downloads. A fonte de verdade é /downloads/manifesto-apks.json, gerado pelo
 * build assinado (apps/android/scripts/construir-apk.sh no workflow "APKs Android"): arquivo, versão, pacote,
 * SHA-256 e certificado. Sem manifesto publicado, a tela não oferece APK (não há APK antigo de reserva).
 */
export type AppAndroid = "campo-tablet" | "resolve-tecnico";

export interface ApkPublicado {
  app: AppAndroid;
  arquivo: string;
  pacote: string;
  versao: string;
  versaoCodigo: number;
  sha256: string;
  certificadoSha256: string;
  assinatura: "release" | "teste";
}

export const DESCRICAO_APP: Record<AppAndroid, { nome: string; resumo: string; web: string }> = {
  "campo-tablet": {
    nome: "Casa Nova Campo (tablet)",
    resumo:
      "Corretor, gestor e vistoria em campo: visitas da agenda, check-in com GPS do aparelho, captação, cliente, " +
      "vistoria com fotos e assinatura, simulador SAC/PRICE. Funciona sem internet e envia tudo na sincronização.",
    web: "/app-campo/index.html",
  },
  "resolve-tecnico": {
    nome: "Resolve Técnico",
    resumo: "Ordens de serviço do técnico Resolve, com o mesmo login da plataforma. Precisa de internet.",
    web: "/resolve/tecnico",
  },
};

let cache: Promise<ApkPublicado[]> | null = null;

export function carregarApksPublicados(): Promise<ApkPublicado[]> {
  cache ??= fetch("/downloads/manifesto-apks.json", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { apps: [] }))
    .then((m: { apps?: ApkPublicado[] }) => (m.apps ?? []).filter((a) => a.assinatura === "release"))
    .catch(() => []);
  return cache;
}
