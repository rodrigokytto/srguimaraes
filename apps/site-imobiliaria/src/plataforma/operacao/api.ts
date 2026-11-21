import { lerTokenPainel } from "../../lib/api";

/** Resultado de uma chamada às rotas da operação: sempre o status e a mensagem do servidor, nunca dado inventado. */
export type Resposta<T> =
  | { ok: true; dados: T }
  | { ok: false; status: number; erro: string; extra?: Record<string, unknown> };

export async function chamar<T>(
  url: string,
  opcoes: { metodo?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; corpo?: unknown } = {},
): Promise<Resposta<T>> {
  const token = lerTokenPainel();
  try {
    const r = await fetch(url, {
      method: opcoes.metodo ?? (opcoes.corpo === undefined ? "GET" : "POST"),
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(opcoes.corpo !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: opcoes.corpo !== undefined ? JSON.stringify(opcoes.corpo) : undefined,
    });
    const tipo = r.headers.get("content-type") ?? "";
    const json = tipo.includes("json") ? ((await r.json()) as Record<string, unknown>) : {};
    if (!r.ok || json.ok === false) {
      const { erro, ok: _ok, ...extra } = json;
      return {
        ok: false,
        status: r.status,
        erro:
          typeof erro === "string"
            ? erro
            : r.status === 401
              ? "Entre novamente na plataforma."
              : `Falha (${r.status}).`,
        extra,
      };
    }
    return { ok: true, dados: json as T };
  } catch {
    return { ok: false, status: 0, erro: "Sem conexão com o servidor." };
  }
}

/** Baixa um arquivo autenticado (ex.: DIMOB) sem colocar o token na URL. */
export async function baixar(url: string, nome: string): Promise<Resposta<null>> {
  const token = lerTokenPainel();
  const r = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!r.ok) {
    const j = (await r.json().catch(() => ({}))) as { erro?: string; pendencias?: unknown };
    return { ok: false, status: r.status, erro: j.erro ?? `Falha (${r.status}).`, extra: { pendencias: j.pendencias } };
  }
  const blob = await r.blob();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = nome;
  a.click();
  URL.revokeObjectURL(a.href);
  return { ok: true, dados: null };
}

/** Lê um arquivo do aparelho como base64 (sem o prefixo data:). */
export function arquivoParaBase64(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).replace(/^data:[^,]*,/, ""));
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

export const moeda = (v: number | null | undefined) =>
  typeof v === "number" ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "—";

export const dataBr = (iso: string | null | undefined) =>
  iso
    ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleString(
        "pt-BR",
        iso.length === 10 ? { dateStyle: "short" } : undefined,
      )
    : "—";
