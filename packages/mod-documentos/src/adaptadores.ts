import { createConnection } from "node:net";
import type { Mime, TipoDocumento } from "./tipos.ts";

// ---------- Armazenamento ----------

/**
 * Onde o arquivo fica. Sempre privado: o navegador nunca recebe endereço público; o download passa pela API,
 * que confere a permissão e grava a trilha de acesso. Em produção: bucket do Cloud Storage sem acesso público
 * (ver docs/DOCUMENTOS.md). Nos testes e no modo de demonstração: memória.
 */
export interface ArmazenamentoDocumentos {
  readonly tipo: "memoria" | "cloud_storage";
  gravar(chave: string, conteudo: Uint8Array, mime: Mime): Promise<void>;
  ler(chave: string): Promise<Uint8Array | null>;
  remover(chave: string): Promise<void>;
}

export class ArmazenamentoMemoria implements ArmazenamentoDocumentos {
  readonly tipo = "memoria" as const;
  private arquivos = new Map<string, Uint8Array>();
  async gravar(chave: string, conteudo: Uint8Array) {
    this.arquivos.set(chave, new Uint8Array(conteudo));
  }
  async ler(chave: string) {
    const a = this.arquivos.get(chave);
    return a ? new Uint8Array(a) : null;
  }
  async remover(chave: string) {
    this.arquivos.delete(chave);
  }
  /** Só para testes: quantos arquivos estão guardados. */
  get quantidade() {
    return this.arquivos.size;
  }
}

// ---------- Antivírus ----------

export interface ResultadoAntivirus {
  situacao: "limpo" | "infectado" | "erro";
  motor: string;
  /** Nome da assinatura encontrada (só quando infectado). */
  assinatura?: string;
}
export interface Antivirus {
  readonly nome: string;
  verificar(conteudo: Uint8Array): Promise<ResultadoAntivirus>;
}

/**
 * ClamAV (clamd) pelo protocolo INSTREAM, sem biblioteca: o arquivo vai em blocos de até 64 KB
 * e o clamd responde "stream: OK" ou "stream: <assinatura> FOUND". Serviço próprio (contêiner clamav/clamav).
 */
export class AntivirusClamd implements Antivirus {
  readonly nome = "clamav";
  private readonly host: string;
  private readonly porta: number;
  private readonly tempoLimiteMs: number;
  constructor(host: string, porta = 3310, tempoLimiteMs = 30_000) {
    this.host = host;
    this.porta = porta;
    this.tempoLimiteMs = tempoLimiteMs;
  }
  verificar(conteudo: Uint8Array): Promise<ResultadoAntivirus> {
    return new Promise((resolver) => {
      const socket = createConnection({ host: this.host, port: this.porta });
      const partes: Buffer[] = [];
      let terminou = false;
      const fim = (r: ResultadoAntivirus) => {
        if (terminou) return;
        terminou = true;
        socket.destroy();
        resolver(r);
      };
      socket.setTimeout(this.tempoLimiteMs, () => fim({ situacao: "erro", motor: this.nome }));
      socket.on("error", () => fim({ situacao: "erro", motor: this.nome }));
      socket.on("data", (d) => partes.push(d));
      socket.on("end", () => {
        const resposta = Buffer.concat(partes).toString("utf8").replace(/\0/g, "").trim();
        if (/:\s*OK$/.test(resposta)) return fim({ situacao: "limpo", motor: this.nome });
        const achado = /:\s*(.+)\s+FOUND$/.exec(resposta);
        if (achado) return fim({ situacao: "infectado", motor: this.nome, assinatura: achado[1] });
        fim({ situacao: "erro", motor: this.nome });
      });
      socket.on("connect", () => {
        socket.write("zINSTREAM\0");
        for (let i = 0; i < conteudo.length; i += 65_536) {
          const bloco = conteudo.subarray(i, i + 65_536);
          const tamanho = Buffer.alloc(4);
          tamanho.writeUInt32BE(bloco.length);
          socket.write(tamanho);
          socket.write(bloco);
        }
        socket.write(Buffer.alloc(4));
      });
    });
  }
}

// ---------- Extração ----------

export interface CampoBruto {
  nome: string;
  valor: string;
  /** 0 a 1. */
  confianca: number;
  fonte: { pagina: number | null; trecho: string };
}
export interface ResultadoExtracao {
  /** "saude" quando o conteúdo é receita, laudo ou exame: o documento é recusado e o arquivo descartado. */
  classificacao: "documento" | "saude";
  campos: CampoBruto[];
  /** Tipo que o leitor reconheceu no arquivo (pode diferir do informado no envio). */
  tipoDetectado?: TipoDocumento | null;
}
export interface ExtratorDocumentos {
  readonly nome: string;
  extrair(entrada: {
    tenantId: string;
    empresaId?: string;
    tipo: TipoDocumento;
    mime: Mime;
    conteudo: Uint8Array;
    camposEsperados: string[];
  }): Promise<ResultadoExtracao>;
}

/** Texto de cada página (OCR/Docling). Página começa em 1. */
export type LerTexto = (conteudo: Uint8Array, mime: Mime) => Promise<{ pagina: number; texto: string }[]>;
/** Chamada ao CerebroIA na rota `leitura_documentos` (injetada pela API). */
export type ExecutarIA = (tenantId: string, tarefa: "leitura_documentos", prompt: string) => Promise<string>;

function primeiroJson(texto: string): unknown {
  const inicio = texto.indexOf("{");
  const fim = texto.lastIndexOf("}");
  if (inicio < 0 || fim <= inicio) return null;
  try {
    return JSON.parse(texto.slice(inicio, fim + 1));
  } catch {
    return null;
  }
}

/**
 * Extrator que junta um leitor de texto (OCR/Docling, serviço próprio) e o CerebroIA (rota `leitura_documentos`).
 * O modelo devolve JSON com valor, página, trecho e confiança de cada campo; o trecho precisa existir no texto
 * da página indicada — senão a confiança cai para zero (o modelo não pode inventar a fonte).
 */
export function criarExtratorCerebro(lerTexto: LerTexto, executar: ExecutarIA): ExtratorDocumentos {
  return {
    nome: "cerebro:leitura_documentos",
    async extrair({ tenantId, tipo, mime, conteudo, camposEsperados }) {
      const paginas = await lerTexto(conteudo, mime);
      const prompt = [
        `Documento do tipo "${tipo}". Campos procurados: ${camposEsperados.join(", ") || "os relevantes"}.`,
        'Responda só JSON: {"classificacao":"documento"|"saude","campos":[{"nome":"","valor":"","pagina":1,"trecho":"","confianca":0.0}]}.',
        'Use "saude" se for receita, laudo, exame ou outro dado de saúde. Copie o trecho exatamente como está no texto.',
        ...paginas.map((p) => `--- página ${p.pagina} ---\n${p.texto}`),
      ].join("\n");
      const bruto = primeiroJson(await executar(tenantId, "leitura_documentos", prompt)) as {
        classificacao?: string;
        campos?: { nome?: unknown; valor?: unknown; pagina?: unknown; trecho?: unknown; confianca?: unknown }[];
      } | null;
      if (!bruto) throw new Error("A IA não devolveu um resultado legível.");
      const campos: CampoBruto[] = [];
      for (const c of bruto.campos ?? []) {
        if (typeof c.nome !== "string" || typeof c.valor !== "string") continue;
        const pagina = typeof c.pagina === "number" ? c.pagina : null;
        const trecho = typeof c.trecho === "string" ? c.trecho.slice(0, 300) : "";
        const textoPagina = paginas.find((p) => p.pagina === pagina)?.texto ?? "";
        const fonteConfere = trecho.length > 0 && textoPagina.includes(trecho);
        const conf = typeof c.confianca === "number" ? Math.min(1, Math.max(0, c.confianca)) : 0;
        campos.push({
          nome: c.nome.slice(0, 60),
          valor: c.valor.slice(0, 500),
          confianca: fonteConfere ? conf : 0,
          fonte: { pagina, trecho },
        });
      }
      return { classificacao: bruto.classificacao === "saude" ? "saude" : "documento", campos };
    },
  };
}
