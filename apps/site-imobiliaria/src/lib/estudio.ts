import type { Projeto, Roteiro } from "@plataforma/api/estudio";
import { lerTokenPainel, SITE } from "./api";

export type { Projeto, Roteiro };
export type CapacidadesEstudio = {
  producaoGpu?: boolean;
  armazenamento: boolean;
  persistente: boolean;
  higgsfield: boolean;
  provedores: { id: string; nome: string; configurado: boolean; cancelavel: boolean }[];
  mcp: string;
  limiteArquivo: number;
};
export type ResumoEstudio = Pick<Projeto, "id" | "titulo" | "atualizadoEm" | "duracao" | "revisao"> & { cenas: number };
export async function estudio<T>(
  path: string,
  method = "GET",
  body?: unknown,
  binario?: { arquivo: File },
  signal?: AbortSignal,
) {
  const r = await fetch(`/api/estudio${path}${path.includes("?") ? "&" : "?"}site=${encodeURIComponent(SITE)}`, {
    method,
    signal,
    headers: {
      authorization: `Bearer ${lerTokenPainel() ?? ""}`,
      "x-estudio-request": "1",
      ...(body ? { "content-type": "application/json" } : {}),
      ...(binario
        ? { "content-type": "application/octet-stream", "x-arquivo-nome": encodeURIComponent(binario.arquivo.name) }
        : {}),
    },
    body: binario ? binario.arquivo : body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw Error(j.erro ?? "Não foi possível abrir o estúdio.");
  }
  return r.json() as Promise<T>;
}
export async function arquivoEstudio(projeto: string, arquivo: string, signal?: AbortSignal) {
  const r = await fetch(`/api/estudio/projetos/${projeto}/${arquivo}?site=${encodeURIComponent(SITE)}`, {
    headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    signal,
  });
  if (!r.ok) throw Error("Arquivo indisponível. Entre novamente ou atualize o projeto.");
  return r.blob();
}
export const roteiroInicial: Roteiro = {
  titulo: "Meu novo projeto",
  objetivo: "projeto",
  duracao: 47,
  edicao: { padrao: "reels", legendas: false, gerarAoImportar: true, motor: "nossacasa" },
  formato: "vertical",
  chamada: "Seu sonho tem endereço.",
  narracao: "",
  trilha: "original",
  musicaId: null,
  vozId: null,
  volumeMusica: 0.18,
  ilustrativo: true,
  cenas: [],
};
export function sugerirRoteiro(p: Projeto): Projeto {
  const frases =
    p.objetivo === "obra"
      ? [
          "Acompanhe a evolução da obra.",
          "Cada etapa faz parte dessa história.",
          "Veja os detalhes desta fase.",
          "Um novo capítulo em construção.",
        ]
      : p.objetivo === "imovel"
        ? [
            "Seu próximo endereço começa aqui.",
            "Conheça os ambientes.",
            "Observe cada detalhe.",
            "Agende uma visita e conheça de perto.",
          ]
        : [
            "Imagine a sua casa.",
            "Conheça o projeto.",
            "Espaços para novas histórias.",
            "Do projeto ao seu próximo endereço.",
          ];
  const cenas = p.cenas.map((c, i) => ({ ...c, legenda: frases[Math.min(i, frases.length - 1)]! }));
  return { ...p, cenas, narracao: [...cenas.map((c) => c.legenda), p.chamada].join(" ") };
}
export function baixarBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Cada envio fica abaixo do limite de requisição da hospedagem; a composição é privada no armazenamento. */
export async function guardarFilme(
  projetoId: string,
  renderId: string,
  arquivo: File,
  progresso?: (pct: number) => void,
  signal?: AbortSignal,
) {
  const base = `/projetos/${projetoId}/exportacoes/${renderId}`,
    passo = 8 * 1024 * 1024;
  if (arquivo.size <= passo) return estudio<Projeto>(base, "PUT", undefined, { arquivo }, signal);
  if (arquivo.size > 160 * 1024 * 1024)
    throw Error("O filme excede 160 MB. Reduza a duração ou escolha um perfil mais compacto.");
  const total = Math.ceil(arquivo.size / passo);
  for (let i = 0; i < total; i++) {
    const parte = new File([arquivo.slice(i * passo, (i + 1) * passo)], `parte-${i}.mp4`, {
      type: "application/octet-stream",
    });
    await estudio<Projeto>(`${base}/partes/${i}?total=${total}`, "PUT", undefined, { arquivo: parte }, signal);
    progresso?.(Math.round(((i + 1) / total) * 100));
  }
  return estudio<Projeto>(`${base}/concluir`, "POST", {}, undefined, signal);
}
