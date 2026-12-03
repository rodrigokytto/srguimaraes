/**
 * APKs oficiais publicados em /downloads. A fonte de verdade é /downloads/manifesto-apks.json, gerado pelo
 * build assinado (apps/android/scripts/construir-apk.sh no workflow "APKs Android"): arquivo, versão, pacote,
 * SHA-256 e certificado. Sem manifesto publicado, a tela não oferece APK (não há APK antigo de reserva).
 */
export type AppAndroid = "campo-tablet" | "resolve-tecnico" | "cliente";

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

/**
 * Finalidade de cada app (quem usa, o que faz, se conversa com a plataforma). São só estes três:
 * os APKs antigos (Campo Lite, Gestor & Equipe, Resolve 2.6, Cliente 3.5, "v5.3 Elite") eram
 * demonstrações sem conexão com a plataforma e foram retirados.
 */
export const DESCRICAO_APP: Record<AppAndroid, { nome: string; publico: string; resumo: string; web: string }> = {
  "campo-tablet": {
    nome: "Casa Nova Campo (tablet)",
    publico: "Corretores, gestores e vistoriadores da imobiliária, com o usuário da plataforma.",
    resumo:
      "Corretor, gestor e vistoria em campo: visitas da agenda, check-in com GPS do aparelho, captação, cliente, " +
      "vistoria com fotos e assinatura, simulador SAC/PRICE. Funciona sem internet (com o PIN de quem já entrou no " +
      "tablet) e envia tudo para a plataforma na sincronização. O gestor vê a equipe pelo próprio login.",
    web: "/app-campo/index.html",
  },
  "resolve-tecnico": {
    nome: "Resolve Técnico",
    publico: "Técnicos do Resolve (manutenção), com o usuário de técnico da plataforma.",
    resumo:
      "Ordens de serviço de manutenção do Resolve: abre a tela real /resolve/tecnico da plataforma. " +
      "Precisa de internet; sem conexão, mostra aviso e não guarda nada no aparelho.",
    web: "/resolve/tecnico",
  },
  cliente: {
    nome: "Casa Nova Cliente",
    publico: "Clientes da imobiliária (locatários, proprietários e compradores), com o acesso da Área do Cliente.",
    resumo:
      "Abre a Área do Cliente real (/cliente): contratos, boletos, vistorias e assinaturas gravadas na plataforma. " +
      "Precisa de internet. Substitui o App do Cliente 3.5, que era demonstração.",
    web: "/cliente",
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
