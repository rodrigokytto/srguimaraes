/** Apoio de teste: fetch falso da API do Asaas (rede sempre mockada). */
import { vi } from "vitest";

/** fetch falso: responde por "MÉTODO caminho" (valor fixo ou função) e guarda as chamadas e a chave usada. */
export function fetchAsaasFalso(respostas: Record<string, unknown>) {
  const chamadas: Array<{ metodo: string; url: string; corpo: unknown; chave: string }> = [];
  const http = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url));
    const metodo = init?.method ?? "GET";
    const chaveUsada = String((init?.headers as Record<string, string> | undefined)?.access_token ?? "");
    chamadas.push({
      metodo,
      url: u.pathname + u.search,
      corpo: init?.body ? JSON.parse(String(init.body)) : null,
      chave: chaveUsada,
    });
    const caminho = u.pathname.replace(/^\/v3/, "");
    const chave = Object.keys(respostas).find((k) => {
      const [m, padrao] = k.split(" ");
      return m === metodo && new RegExp(`^${padrao}$`).test(caminho);
    });
    if (!chave) return new Response("{}", { status: 404 });
    const r = respostas[chave];
    return new Response(JSON.stringify(typeof r === "function" ? r() : r), { status: 200 });
  });
  return { http: http as unknown as typeof fetch, chamadas };
}
