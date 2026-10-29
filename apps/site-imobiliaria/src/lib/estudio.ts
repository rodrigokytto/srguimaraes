import type { Projeto, Roteiro } from "@plataforma/api/estudio";
import { lerTokenPainel, SITE } from "./api";

export type { Projeto, Roteiro };
export type CapacidadesEstudio = {
  armazenamento: boolean;
  persistente: boolean;
  higgsfield: boolean;
  provedores: { id: string; nome: string; configurado: boolean; cancelavel: boolean }[];
  mcp: string;
  limiteArquivo: number;
};
export type ResumoEstudio = Pick<Projeto, "id" | "titulo" | "atualizadoEm" | "duracao" | "revisao"> & { cenas: number };
export async function estudio<T>(path: string, method = "GET", body?: unknown, binario?: { arquivo: File }) {
  const r = await fetch(`/api/estudio${path}${path.includes("?") ? "&" : "?"}site=${encodeURIComponent(SITE)}`, {
    method,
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
export async function arquivoEstudio(projeto: string, arquivo: string) {
  const r = await fetch(`/api/estudio/projetos/${projeto}/${arquivo}?site=${encodeURIComponent(SITE)}`, {
    headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
  });
  if (!r.ok) throw Error("Arquivo indisponível. Entre novamente ou atualize o projeto.");
  return r.blob();
}
export const roteiroInicial: Roteiro = {
  titulo: "Meu novo projeto",
  objetivo: "projeto",
  duracao: 47,
  edicao: { padrao: "reels", legendas: false },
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
