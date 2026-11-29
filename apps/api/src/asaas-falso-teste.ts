/** Apoio de teste: fetch falso da API do Asaas (rede sempre mockada). */
import { vi } from "vitest";

/** fetch falso: responde por "MÉTODO caminho" e guarda as chamadas. */
export function fetchAsaasFalso(respostas: Record<string, unknown>) {
  const chamadas: Array<{ metodo: string; url: string; corpo: unknown }> = [];
  const http = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = new URL(String(url));
    const metodo = init?.method ?? "GET";
    chamadas.push({ metodo, url: u.pathname + u.search, corpo: init?.body ? JSON.parse(String(init.body)) : null });
    const caminho = u.pathname.replace(/^\/v3/, "");
    const chave = Object.keys(respostas).find((k) => {
      const [m, padrao] = k.split(" ");
      return m === metodo && new RegExp(`^${padrao}$`).test(caminho);
    });
    if (!chave) return new Response("{}", { status: 404 });
    return new Response(JSON.stringify(respostas[chave]), { status: 200 });
  });
  return { http: http as unknown as typeof fetch, chamadas };
}
