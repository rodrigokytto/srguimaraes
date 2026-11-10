import { z } from "zod";
import { cronogramaCenas } from "./estudio-tempos.ts";

export const cenaSchema = z.object({
  id: z.uuid(),
  ativoId: z.uuid(),
  legenda: z.string().max(180),
  movimento: z.enum(["aproximar", "afastar", "panorama", "fixo"]),
  enquadramento: z.enum(["inteiro", "preencher"]).default("inteiro"),
  prompt: z.string().max(2500).default(""),
  ritmo: z.enum(["breve", "equilibrado", "destaque"]).optional(),
  tratamento: z.enum(["preservar", "fotoreal"]).optional(),
});
export const projetoSchema = z.object({
  titulo: z.string().trim().min(1).max(100),
  objetivo: z.enum(["projeto", "obra", "imovel"]),
  duracao: z.number().int().min(20).max(120),
  formato: z.enum(["vertical", "quadrado", "horizontal"]),
  chamada: z.string().max(140),
  narracao: z.string().max(5000),
  trilha: z.enum(["original", "arquivo", "sem"]),
  musicaId: z.uuid().nullable().default(null),
  vozId: z.uuid().nullable().default(null),
  volumeMusica: z.number().min(0).max(1).default(0.18),
  ilustrativo: z.boolean().default(true),
  /** Ficha do imóvel vinculada: fonte dos dados de quartos, área, preço e bairro. */
  imovelId: z.uuid().nullable().default(null),
  /** Itens comprovados pelo modelo enviado ou pela ficha (ex.: "Piscina", "Ripado de madeira"). */
  confirmados: z.array(z.string().trim().min(2).max(60)).max(40).default([]),
  cenas: z.array(cenaSchema).max(30),
  edicao: z
    .object({
      padrao: z.enum(["whatsapp", "reels", "post", "tiktok", "horizontal", "tour-completo", "super-tour", "livre"]),
      acabamento: z.enum(["referencia", "cinema"]).optional(),
      efeitoVisual: z.enum(["laser-scan", "glow-particulas", "cinema-elegante", "nenhum"]).optional(),
      selosInfo: z.boolean().optional(),
      legendas: z.boolean().default(true),
      estiloLegenda: z.enum(["karaoke", "cinema", "padrao"]).optional(),
      gerarAoImportar: z.boolean().optional(),
      motor: z.enum(["nossacasa", "gpu"]).optional(),
      simularConstrucao: z.boolean().optional(),
    })
    .optional(),
});
export type Roteiro = z.infer<typeof projetoSchema>;
export interface Ativo {
  id: string;
  nome: string;
  mime: string;
  tamanho: number;
  tipo: "imagem" | "video" | "audio" | "original" | "modelo";
  aviso?: string;
}
export interface Projeto extends Roteiro {
  id: string;
  empresaId: string;
  autorId: string;
  revisao: number;
  atualizadoEm: string;
  ativos: Ativo[];
  comentarios: { id: string; autorId: string; texto: string; em: string }[];
  aprovado?: {
    em: string;
    autorId: string;
    autorNome?: string;
  };
  render?: {
    id: string;
    estado: "renderizando" | "pronto" | "falhou";
    legendas: string;
    iniciadoEm: string;
    revisao: number;
    formato: Roteiro["formato"];
    erro?: string;
    arquivo?: string;
    tamanho?: number;
    partes?: { total: number; itens: { indice: number; arquivo: string; tamanho: number; hash: string }[] };
  };
  producaoGpu?: {
    id: string;
    estado: "aguardando" | "processando" | "pronto" | "falhou";
    etapa?: string;
    progresso?: number;
    erro?: string;
  };
  geracoes: {
    id: string;
    cenaId: string;
    provedor?: string;
    estado: string;
    requestId?: string;
    ativoOrigemId?: string;
    ativoResultadoId?: string;
    em: string;
    prompt: string;
    usuarioId: string;
  }[];
}
/**
 * Trava de fidelidade: termos que descrevem ambientes, áreas ou atributos só podem aparecer em legenda,
 * chamada, narração ou prompt quando constam nos itens confirmados (modelo enviado ou ficha do imóvel).
 */
export const TERMOS_COM_CONFIRMACAO = [
  "piscina",
  "cozinha",
  "quarto",
  "suite",
  "dormitorio",
  "banheiro",
  "lavabo",
  "closet",
  "sala de estar",
  "gourmet",
  "churrasqueira",
  "varanda",
  "sobrado",
  "garagem",
  "condominio",
  "m2",
  "metros quadrados",
  "vista para",
] as const;
const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/²/g, "2")
    .toLowerCase();
export function violacoesFidelidade(
  p: Pick<Roteiro, "objetivo" | "ilustrativo" | "chamada" | "narracao" | "cenas" | "confirmados">,
) {
  const ok = normalizar(p.confirmados.join(" | "));
  const campos: [string, string][] = [
    ["chamada", p.chamada],
    ["narração", p.narracao],
    ...p.cenas.flatMap((c, i): [string, string][] => [
      [`legenda da cena ${i + 1}`, c.legenda],
      [`prompt da cena ${i + 1}`, c.prompt],
    ]),
  ];
  const v: string[] = [];
  for (const [onde, texto] of campos) {
    let t = normalizar(texto);
    if (onde.startsWith("prompt da cena ")) {
      // A proibição explícita de gerar um elemento não é uma afirmação de que ele existe.
      // Remove apenas o termo imediatamente após o verbo; outras alegações continuam conferidas.
      for (const termo of TERMOS_COM_CONFIRMACAO)
        t = t.replace(new RegExp(`\\bnao (?:invente|crie|adicione|inclua) (?:uma? )?${termo}\\b`, "g"), " ");
    }
    for (const termo of TERMOS_COM_CONFIRMACAO)
      if (new RegExp(`\\b${termo}`).test(t) && !ok.includes(termo)) v.push(`"${termo}" em ${onde}`);
  }
  if (p.objetivo === "projeto" && !p.ilustrativo) v.push("aviso de perspectiva ilustrativa desligado em projeto");
  return v;
}
export const dimensoes = { vertical: [1080, 1920], quadrado: [1080, 1080], horizontal: [1920, 1080] } as const;
export function legendasSrt(p: Roteiro) {
  const tempo = (s: number) => {
    const ms = Math.round(s * 1000);
    return `${String(Math.floor(ms / 3600000)).padStart(2, "0")}:${String(Math.floor(ms / 60000) % 60).padStart(2, "0")}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")},${String(ms % 1000).padStart(3, "0")}`;
  };
  const tempos = cronogramaCenas(p);
  return [
    ...p.cenas.map((c, i) => `${i + 1}\n${tempo(tempos[i]!.inicio)} --> ${tempo(tempos[i]!.fim)}\n${c.legenda}\n`),
    `${p.cenas.length + 1}\n${tempo(p.duracao - 4)} --> ${tempo(p.duracao)}\n${p.chamada}\n`,
  ].join("\n");
}
export function assinatura(b: Buffer, nome?: string): string | null {
  if (b.toString("ascii", 0, 4) === "glTF") return "model/gltf-binary";
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "image/png";
  if (b[0] === 255 && b[1] === 216 && b[2] === 255) return "image/jpeg";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "image/webp";
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
  // SketchUp Model (magic bytes utf16le / utf8 ou extensao .skp)
  if (
    b.subarray(0, 100).toString("utf16le").includes("SketchUp Model") ||
    b.subarray(0, 100).toString("utf8").includes("SketchUp Model") ||
    (nome && /\.skp(?:\s+\d+)?$/i.test(nome))
  )
    return "application/vnd.sketchup.skp";
  // DWG: AutoCAD Drawing (AC10...) ou extensao .dwg
  if (b.toString("ascii", 0, 4).startsWith("AC1") || (nome && /\.dwg$/i.test(nome))) return "application/acad";
  // DXF
  if (nome && /\.dxf$/i.test(nome)) return "application/dxf";
  // IFC: BIM Industry Foundation Classes (ISO-10303-21)
  if (b.toString("ascii", 0, 25).includes("ISO-10303-21") || (nome && /\.ifc$/i.test(nome)))
    return "application/x-step";
  // Revit: .rvt
  if (nome && /\.rvt$/i.test(nome)) return "application/x-revit";
  // Modelos 3D: OBJ, FBX, STL
  if (nome && /\.obj$/i.test(nome)) return "model/obj";
  if (b.toString("ascii", 0, 18).includes("Kaydara FBX") || (nome && /\.fbx$/i.test(nome))) return "model/fbx";
  if (nome && /\.stl$/i.test(nome)) return "model/stl";
  // ZIP: arquivos compactados de projetos
  if ((b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) || (nome && /\.zip$/i.test(nome)))
    return "application/zip";
  if (b.toString("ascii", 4, 8) === "ftyp")
    return b.toString("ascii", 8, 12).startsWith("M4A") ? "audio/mp4" : "video/mp4";
  if (nome && /\.(mp4|mov|webm)$/i.test(nome)) return "video/mp4";
  if (b.toString("ascii", 0, 3) === "ID3" || (b[0] === 255 && ((b[1] ?? 0) & 224) === 224)) return "audio/mpeg";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WAVE") return "audio/wav";
  if (nome && /\.(mp3|wav|m4a|aac)$/i.test(nome)) return "audio/mpeg";
  return null;
}
/** Extrai apenas a miniatura PNG do contêiner; não interpreta geometria nem executa conteúdo. */
export function miniaturaSketchup(b: Buffer) {
  const inicio = b.indexOf(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (inicio < 0) throw Error("Modelo sem miniatura. Exporte cenas do SketchUp em PNG ou JPG.");
  let fim = inicio + 8;
  while (fim + 12 <= b.length && fim - inicio < 10000000) {
    const n = b.readUInt32BE(fim);
    if (n > 10000000 || fim + 12 + n > b.length) break;
    const tipo = b.toString("ascii", fim + 4, fim + 8);
    fim += n + 12;
    if (tipo === "IEND") return b.subarray(inicio, fim);
  }
  throw Error("Miniatura inválida. Exporte imagens do projeto.");
}

/** GLB deve ser autocontido: não permite que o visualizador faça requisições para URLs inseridas no arquivo. */
export function validarModeloGlb(b: Buffer) {
  if (b.length < 28 || b.readUInt32LE(4) !== 2 || b.readUInt32LE(8) !== b.length || b.readUInt32LE(16) !== 0x4e4f534a)
    throw Error("Modelo GLB inválido.");
  const n = b.readUInt32LE(12);
  if (n > 4000000 || n + 20 > b.length) throw Error("Estrutura do modelo acima do limite.");
  const j = JSON.parse(b.toString("utf8", 20, 20 + n)) as {
    buffers?: { uri?: string }[];
    images?: { uri?: string }[];
    nodes?: unknown[];
    accessors?: { count: number }[];
  };
  if (
    [...(j.buffers ?? []), ...(j.images ?? [])].some((x) => x.uri !== undefined) ||
    (j.nodes?.length ?? 0) > 100000 ||
    (j.accessors ?? []).some((a) => !Number.isFinite(a.count) || a.count > 10000000)
  )
    throw Error("Use GLB com recursos incorporados e até 100 mil elementos.");
}
