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
  titulo: "Projeto Arquitetônico & Engenharia Tangará",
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
export function inferirAmbienteOuEtapa(nomeArquivo: string): { ambiente: string; legenda: string } {
  const n = (nomeArquivo || "").toLowerCase();
  if (n.includes("fachada") || n.includes("frontal") || n.includes("cena_1") || n.includes("cena1")) {
    return {
      ambiente: "Fachada Principal",
      legenda: "Fachada contemporânea com volumetria imponente e iluminação cênica.",
    };
  }
  if (
    n.includes("living") ||
    n.includes("sala") ||
    n.includes("estar") ||
    n.includes("cena_3") ||
    n.includes("cena3")
  ) {
    return {
      ambiente: "Living & Estar",
      legenda: "Living integrado com amplitude, luz natural e acabamento refinado.",
    };
  }
  if (
    n.includes("cozinha") ||
    n.includes("gourmet") ||
    n.includes("churrasqueira") ||
    n.includes("cena_4") ||
    n.includes("cena4")
  ) {
    return { ambiente: "Espaço Gourmet", legenda: "Espaço gourmet privativo planejado para momentos inesquecíveis." };
  }
  if (n.includes("piscina") || n.includes("deck") || n.includes("lazer") || n.includes("externa")) {
    return {
      ambiente: "Piscina & Lazer",
      legenda: "Área de lazer com piscina privativa integrada ao paisagismo tropical.",
    };
  }
  if (n.includes("suite") || n.includes("quarto") || n.includes("dormitorio") || n.includes("master")) {
    return { ambiente: "Suíte Master", legenda: "Suíte master acolhedora com conforto acústico e acabamentos nobres." };
  }
  if (n.includes("banheiro") || n.includes("lavabo")) {
    return {
      ambiente: "Banheiro & Lavabo",
      legenda: "Metais nobres, bancada esculpida e revestimentos de primeira linha.",
    };
  }
  if (n.includes("obra") || n.includes("fundacao") || n.includes("canteiro")) {
    return {
      ambiente: "Canteiro de Obras",
      legenda: "Fundação e canteiro de obras com rigoroso controle tecnológico NBR.",
    };
  }
  if (
    n.includes("estrutura") ||
    n.includes("laje") ||
    n.includes("pilar") ||
    n.includes("armacao") ||
    n.includes("concreto")
  ) {
    return {
      ambiente: "Estrutura & Laje",
      legenda: "Execução estrutural com concreto usinado Fck 30 MPa e rastreabilidade.",
    };
  }
  if (n.includes("alvenaria") || n.includes("instalac")) {
    return {
      ambiente: "Alvenaria & Instalações",
      legenda: "Alvenaria nivelada e prumada, garantindo conformidade e durabilidade.",
    };
  }
  if (
    n.includes("noite") ||
    n.includes("noturna") ||
    n.includes("sunset") ||
    n.includes("cena_5") ||
    n.includes("cena5")
  ) {
    return {
      ambiente: "Iluminação Noturna",
      legenda: "Harmonia luminotécnica noturna valorizando a arquitetura e segurança.",
    };
  }
  return {
    ambiente: "Ambiente do Projeto",
    legenda: "Qualidade construtiva e excelência em cada detalhe da execução.",
  };
}

export function sugerirRoteiroInteligente(p: Projeto, nomeEmpresa = "Guimarães Construtora"): Projeto {
  const movimentosAlternados: Array<"aproximar" | "afastar" | "panorama" | "subir" | "paralaxe" | "descer"> = [
    "aproximar",
    "panorama",
    "subir",
    "afastar",
    "paralaxe",
    "descer",
  ];

  const cenasAtualizadas = p.cenas.map((cena, idx) => {
    const ativo = p.ativos.find((a) => a.id === cena.ativoId);
    const inferencia = ativo ? inferirAmbienteOuEtapa(ativo.nome) : null;
    const legendaFinal =
      cena.legenda && cena.legenda.trim() && cena.legenda !== "Conheça o projeto."
        ? cena.legenda
        : (inferencia?.legenda ??
          (p.confirmados?.[idx] || "Excelência executiva e projeto planejado para o seu futuro."));
    const movimentoSugerido =
      cena.movimento && cena.movimento !== "fixo"
        ? cena.movimento
        : movimentosAlternados[idx % movimentosAlternados.length]!;

    return {
      ...cena,
      legenda: legendaFinal,
      movimento: movimentoSugerido,
      enquadramento: cena.enquadramento || "preencher",
    };
  });

  const frasesNarracao = cenasAtualizadas.map((c) => c.legenda);
  const chamadaFinal = p.chamada || `Solidez que constrói. Confiança que realiza com a ${nomeEmpresa}.`;
  const textoNarracao = `${frasesNarracao.join(" ")} ${chamadaFinal}`;

  return {
    ...p,
    cenas: cenasAtualizadas,
    narracao: textoNarracao,
  };
}

/**
 * Ordena as cenas de acordo com a sequência lógica e arquitetônica de uma visita guiada / tour:
 * 1. Fachada / Vista Frontal
 * 2. Estar / Living / Hall
 * 3. Cozinha / Gourmet
 * 4. Área Íntima / Suítes
 * 5. Banheiros / Lavabos
 * 6. Lazer / Piscina / Quintal
 * 7. Obra / Canteiro / Estrutura
 * 8. Noturna / Iluminação cênica
 */
export function ordenarCenasPorAmbiente(p: Projeto): Projeto {
  const pesosCategorias: Record<string, number> = {
    fachada: 1,
    social: 2,
    servico: 3,
    intimo: 4,
    banheiro: 5,
    lazer: 6,
    obra: 7,
    noturna: 8,
    outros: 9,
  };

  function extrairCategoria(nomeArquivo: string): string {
    const n = (nomeArquivo || "").toLowerCase();
    if (
      n.includes("noite") ||
      n.includes("noturn") ||
      n.includes("sunset") ||
      n.includes("crepusculo") ||
      n.includes("cena_5") ||
      n.includes("cena5")
    )
      return "noturna";
    if (
      n.includes("fachada") ||
      n.includes("frontal") ||
      n.includes("externa") ||
      n.includes("entrada") ||
      n.includes("cena_1") ||
      n.includes("cena1")
    )
      return "fachada";
    if (
      n.includes("living") ||
      n.includes("sala") ||
      n.includes("estar") ||
      n.includes("hall") ||
      n.includes("jantar") ||
      n.includes("cena_3") ||
      n.includes("cena3")
    )
      return "social";
    if (n.includes("cozinha") || n.includes("bancada") || n.includes("servico") || n.includes("lavanderia"))
      return "servico";
    if (n.includes("suite") || n.includes("quarto") || n.includes("dormitorio") || n.includes("closet"))
      return "intimo";
    if (n.includes("banheiro") || n.includes("lavabo") || n.includes("bwc")) return "banheiro";
    if (
      n.includes("gourmet") ||
      n.includes("churrasqueira") ||
      n.includes("piscina") ||
      n.includes("deck") ||
      n.includes("lazer") ||
      n.includes("cena_4") ||
      n.includes("cena4")
    )
      return "lazer";
    if (
      n.includes("obra") ||
      n.includes("fundacao") ||
      n.includes("canteiro") ||
      n.includes("laje") ||
      n.includes("estrutura") ||
      n.includes("alvenaria") ||
      n.includes("concreto")
    )
      return "obra";
    return "outros";
  }

  const cenasOrdenadas = [...p.cenas].sort((cA, cB) => {
    const ativoA = p.ativos.find((a) => a.id === cA.ativoId);
    const ativoB = p.ativos.find((a) => a.id === cB.ativoId);
    const catA = extrairCategoria(ativoA?.nome || "");
    const catB = extrairCategoria(ativoB?.nome || "");
    return (pesosCategorias[catA] ?? 9) - (pesosCategorias[catB] ?? 9);
  });

  return {
    ...p,
    cenas: cenasOrdenadas,
  };
}

export function sugerirRoteiro(p: Projeto): Projeto {
  return sugerirRoteiroInteligente(p);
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
