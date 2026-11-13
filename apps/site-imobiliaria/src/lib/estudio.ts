import type { Projeto, Roteiro } from "@plataforma/api/estudio";
import { lerTokenPainel, SITE } from "./api";

export type { Projeto, Roteiro };
export type CapacidadesEstudio = {
  producaoGpu?: boolean;
  producaoServidor?: boolean;
  locucaoNeural?: boolean;
  armazenamento: boolean;
  persistente: boolean;
  higgsfield: boolean;
  provedores: { id: string; nome: string; configurado: boolean; cancelavel: boolean }[];
  mcp: string;
  limiteArquivo: number;
  limiteOriginal?: number;
};
export type ResumoEstudio = Pick<Projeto, "id" | "titulo" | "atualizadoEm" | "duracao" | "revisao"> & {
  cenas: number;
  formato?: Projeto["formato"];
  temRender?: boolean;
  padrao?: string;
  ehMaisRecente?: boolean;
  aprovado?: boolean;
  aprovadoEm?: string;
};
export async function estudio<T>(
  path: string,
  method = "GET",
  body?: unknown,
  binario?: { arquivo: File | Blob; nome?: string },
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
        ? {
            "content-type": "application/octet-stream",
            "x-arquivo-nome": encodeURIComponent(
              binario.nome ?? (binario.arquivo instanceof File ? binario.arquivo.name : ""),
            ),
          }
        : {}),
    },
    body: binario ? binario.arquivo : body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw Object.assign(Error(j.erro ?? "Não foi possível abrir o estúdio."), { status: r.status });
  }
  return (r.headers.get("content-type")?.startsWith("audio/wav") ? r.blob() : r.json()) as Promise<T>;
}
export async function enviarOriginalEstudio(projeto: string, arquivo: File, progresso: (enviado: number) => void) {
  const rota = `/projetos/${projeto}/envios-originais`;
  type Estado = { recebido: number; concluido: boolean };
  type Sessao = { id: string; bloco: number };
  const amostra = await arquivo.slice(0, 64 * 1024).arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", amostra));
  const chave = `estudio:envio:${projeto}:${arquivo.name}:${arquivo.size}:${arquivo.lastModified}:${Array.from(hash).join(".")}`;
  const salva = sessionStorage.getItem(chave);
  let sessao: Sessao | undefined;
  let estado: Estado = { recebido: 0, concluido: false };
  if (salva) {
    const anterior = JSON.parse(salva) as Sessao;
    try {
      estado = await estudio<Estado>(`${rota}/${anterior.id}`);
      sessao = anterior;
    } catch (erro) {
      if (!(erro instanceof Error && "status" in erro && erro.status === 404)) throw erro;
      sessionStorage.removeItem(chave);
    }
  }
  if (!sessao) {
    sessao = await estudio<Sessao>(rota, "POST", { nome: arquivo.name, tamanho: arquivo.size });
    sessionStorage.setItem(chave, JSON.stringify(sessao));
  }
  const destino = `${rota}/${sessao.id}`;
  let falhas = 0;
  while (!estado.concluido) {
    const anterior = estado.recebido;
    if (anterior >= arquivo.size || falhas >= 3) {
      throw Error("O envio foi interrompido. Selecione o mesmo arquivo para retomar.");
    }
    const parte = arquivo.slice(anterior, anterior + sessao.bloco);
    try {
      estado = await estudio<Estado>(`${destino}?inicio=${anterior}`, "PUT", undefined, { arquivo: parte });
    } catch {
      falhas++;
      try {
        estado = await estudio<Estado>(destino);
      } catch {
        throw Error("O envio foi interrompido. Selecione o mesmo arquivo para retomar.");
      }
    }
    if (estado.recebido > anterior) falhas = 0;
    else falhas++;
    progresso(estado.recebido);
  }
  const resultado = await estudio<Projeto>(`${destino}/concluir`, "POST");
  sessionStorage.removeItem(chave);
  return resultado;
}

export async function arquivoEstudio(projeto: string, arquivo: string, signal?: AbortSignal) {
  const r = await fetch(`/api/estudio/projetos/${projeto}/${arquivo}?site=${encodeURIComponent(SITE)}`, {
    headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    signal,
  });
  if (!r.ok) throw Error("Arquivo indisponível. Entre novamente ou atualize o projeto.");
  return r.blob();
}
export function criarTituloInicial(numero = 1) {
  const agora = new Date();
  const data = agora.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
  const hora = agora.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return `Projeto Tangará #${String(numero).padStart(2, "0")} (${data} ${hora})`;
}

export const roteiroInicial: Roteiro = {
  titulo: "Projeto Tangará · Casa Nova",
  objetivo: "projeto",
  duracao: 47,
  edicao: {
    padrao: "reels",
    legendas: true,
    estiloLegenda: "karaoke",
    gerarAoImportar: true,
    motor: "nossacasa",
  },
  formato: "vertical",
  chamada: "Seu sonho tem endereço.",
  narracao: "",
  trilha: "original",
  musicaId: null,
  vozId: null,
  volumeMusica: 0.2,
  ilustrativo: true,
  imovelId: null,
  confirmados: [],
  cenas: [],
};
/**
 * Sugere legendas só com o que o projeto comprova: cada cena recebe um item confirmado (modelo ou ficha).
 * Sem itens confirmados, usa frases neutras que não descrevem ambientes nem atributos.
 */
export function sugerirRoteiro(p: Projeto): Projeto {
  const confirmados = (p.confirmados ?? []).filter(Boolean);
  const neutras =
    p.objetivo === "obra"
      ? ["Acompanhe a evolução da obra.", "Etapa por etapa, com transparência."]
      : p.objetivo === "imovel"
        ? ["Conheça este imóvel.", "Agende uma visita e conheça de perto."]
        : ["Conheça o projeto.", "Do projeto ao seu próximo endereço."];
  const frases = confirmados.length ? confirmados : neutras;
  const cenas = p.cenas.map((c, i) => ({ ...c, legenda: frases[Math.min(i, frases.length - 1)]! }));
  return { ...p, cenas, narracao: [...new Set(cenas.map((c) => c.legenda))].concat(p.chamada).join(" ") };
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
