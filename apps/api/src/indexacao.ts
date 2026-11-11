import { URL_PRINCIPAL } from "./url-publica.ts";

const hostComercial = new URL(URL_PRINCIPAL).hostname;
export function politicaIndexacao(host: string, caminho: string, bloqueioGlobal: boolean) {
  const rota = caminho.split("?")[0] ?? "/";
  const privada =
    /^\/(?:painel|plataforma|cliente|api|trpc|agentes|interno|proprietario|saude|health|assinar|verificar-assinatura)(?:\/|$)/.test(
      rota,
    );
  return {
    indexavel: !bloqueioGlobal && host.split(":")[0]?.toLowerCase() === hostComercial && !privada,
    origemCanonica: URL_PRINCIPAL,
  };
}
