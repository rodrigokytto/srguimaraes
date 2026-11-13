import type { AppRouter } from "@plataforma/api/catalogo";
import { createTRPCClient, httpBatchLink } from "@trpc/client";

async function fetchResiliente(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const tentativasMax = 3;
  let ultimoErro: unknown = null;

  for (let tentativa = 1; tentativa <= tentativasMax; tentativa++) {
    try {
      const resp = await fetch(input, init);
      // Se status 502, 503 ou 504 (Cloud Run reiniciando/cold start), tenta novamente
      if ((resp.status === 502 || resp.status === 503 || resp.status === 504) && tentativa < tentativasMax) {
        await new Promise((r) => setTimeout(r, tentativa * 350));
        continue;
      }
      return resp;
    } catch (err) {
      ultimoErro = err;
      if (tentativa < tentativasMax) {
        await new Promise((r) => setTimeout(r, tentativa * 350));
      }
    }
  }

  throw ultimoErro || new Error("Falha de rede ao conectar com a API");
}

export function criarTransporte(lerToken: () => string | null) {
  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: "/trpc",
        methodOverride: "POST",
        fetch: fetchResiliente,
        headers() {
          const token = lerToken();
          return token ? { authorization: `Bearer ${token}` } : {};
        },
      }),
    ],
  });
}
