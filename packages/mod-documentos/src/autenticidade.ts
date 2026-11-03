/**
 * Indícios de autenticidade do arquivo, sem biblioteca externa e sem serviço pago.
 *
 * O que se confere aqui é a estrutura do arquivo: assinatura digital presente, conteúdo acrescentado depois
 * de assinado, edições sucessivas, programa que gerou ou editou, datas incoerentes, código embutido e, em
 * imagem, o programa de edição gravado nos metadados. São INDÍCIOS para a pessoa que revisa: a validade
 * jurídica da assinatura ICP-Brasil/gov.br e o QR code/código de verificação são conferidos na fonte oficial
 * (lista de conferências do dossiê), e quem decide é sempre uma pessoa.
 */
import { PDFHexString } from "pdf-lib";
import type { Mime } from "./tipos.ts";

export type GravidadeIndicio = "info" | "atencao" | "bloqueio";
export interface Indicio {
  codigo: string;
  gravidade: GravidadeIndicio;
  descricao: string;
}
export interface AnaliseAutenticidade {
  mime: Mime;
  assinaturaDigital: { presente: boolean; quantidade: number; cobreArquivoInteiro: boolean | null };
  revisoes: number;
  produtor: string | null;
  criador: string | null;
  criadoEm: string | null;
  modificadoEm: string | null;
  indicios: Indicio[];
  /** Pior gravidade encontrada; "ok" quando não há indício de atenção. */
  resultado: "ok" | "atencao" | "bloqueio";
}

/** Programas de edição que, num documento oficial, merecem conferência (o documento original não sai deles). */
const EDITORES_SUSPEITOS =
  /photoshop|gimp|canva|ilovepdf|smallpdf|sejda|pdfescape|pdf ?filler|pdf ?editor|inkscape|paint\.net|pixlr|picsart|snapseed|affinity|corel|word|libreoffice|writer|pages|docs\.google|wps/i;

const latin1 = (b: Uint8Array) => {
  let s = "";
  for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
  return s;
};

/** Valor de uma chave do dicionário Info (texto literal entre parênteses). */
function infoPdf(texto: string, chave: string): string | null {
  const m = new RegExp(`/${chave}\\s*\\(((?:\\\\.|[^\\\\)])*)\\)`).exec(texto);
  if (!m?.[1]) {
    const hexadecimal = new RegExp(`/${chave}\\s*<([a-fA-F0-9\\s]+)>`).exec(texto)?.[1];
    if (!hexadecimal || hexadecimal.length > 8192) return null;
    try {
      return PDFHexString.of(hexadecimal.replace(/\s/g, "")).decodeText().slice(0, 120);
    } catch {
      return null;
    }
  }
  return m[1].replace(/\\([()\\])/g, "$1").slice(0, 120);
}

/** Data PDF (D:AAAAMMDDHHmmSS) para ISO; null se não reconhecer. */
export function dataPdf(valor: string | null): string | null {
  if (!valor) return null;
  const m = /D:(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?/.exec(valor);
  if (!m) return null;
  const [, a, mes = "01", d = "01", h = "00", mi = "00", s = "00"] = m;
  return `${a}-${mes}-${d}T${h}:${mi}:${s}Z`;
}

function analisarPdf(bytes: Uint8Array, texto: string): Omit<AnaliseAutenticidade, "resultado" | "mime"> {
  const indicios: Indicio[] = [];
  const revisoes = (texto.match(/%%EOF/g) ?? []).length;
  const ranges = [...texto.matchAll(/\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g)].map((m) =>
    m.slice(1, 5).map(Number),
  );
  const presente = ranges.length > 0 || /\/Type\s*\/Sig\b/.test(texto);
  let cobre: boolean | null = null;
  if (ranges.length) {
    // A última assinatura precisa terminar no fim do arquivo (aceita só quebra de linha depois do %%EOF).
    const fim = Math.max(...ranges.map(([, , b, c]) => (b ?? 0) + (c ?? 0)));
    const sobra = latin1(bytes.subarray(fim)).trim();
    cobre = sobra.length === 0;
    if (!cobre)
      indicios.push({
        codigo: "alterado_apos_assinatura",
        gravidade: "bloqueio",
        descricao: `Há conteúdo acrescentado depois da última assinatura digital (${bytes.length - fim} bytes). Confira a assinatura no validador oficial (validar.iti.gov.br).`,
      });
    else
      indicios.push({
        codigo: "assinado",
        gravidade: "info",
        descricao: `Assinatura digital presente (${ranges.length}) e cobrindo o arquivo inteiro. Validade da cadeia ICP-Brasil/gov.br: conferir no validar.iti.gov.br.`,
      });
  } else if (presente) {
    indicios.push({
      codigo: "assinatura_incompleta",
      gravidade: "atencao",
      descricao: "Campo de assinatura encontrado sem a faixa de bytes assinada: conferir no validador oficial.",
    });
  }
  if (!presente && revisoes > 1)
    indicios.push({
      codigo: "edicoes_sucessivas",
      gravidade: "atencao",
      descricao: `O PDF foi salvo ${revisoes} vezes (edições incrementais). Documento emitido por órgão costuma ter uma só.`,
    });
  const produtor = infoPdf(texto, "Producer");
  const criador = infoPdf(texto, "Creator");
  const programas = [produtor, criador].filter(Boolean).join(" ");
  if (programas && EDITORES_SUSPEITOS.test(programas))
    indicios.push({
      codigo: "editor_suspeito",
      gravidade: "atencao",
      descricao: `Gerado ou salvo por programa de edição (${programas.slice(0, 80)}). Peça o arquivo original emitido pela fonte.`,
    });
  const criadoEm = dataPdf(infoPdf(texto, "CreationDate"));
  const modificadoEm = dataPdf(infoPdf(texto, "ModDate"));
  if (criadoEm && modificadoEm && Date.parse(modificadoEm) - Date.parse(criadoEm) > 24 * 3600 * 1000)
    indicios.push({
      codigo: "modificado_depois",
      gravidade: "atencao",
      descricao: `Modificado em ${modificadoEm.slice(0, 10)}, depois da criação em ${criadoEm.slice(0, 10)}.`,
    });
  if (/\/(JavaScript|JS|Launch)\b/.test(texto))
    indicios.push({
      codigo: "codigo_embutido",
      gravidade: "bloqueio",
      descricao:
        "O PDF tem código executável embutido (JavaScript ou abertura de programa). Não abra fora da plataforma.",
    });
  if (/\/AcroForm\b/.test(texto) && !presente)
    indicios.push({
      codigo: "formulario_editavel",
      gravidade: "info",
      descricao: "PDF com campos editáveis: valores podem ter sido digitados depois da emissão.",
    });
  return {
    assinaturaDigital: { presente, quantidade: ranges.length, cobreArquivoInteiro: cobre },
    revisoes,
    produtor,
    criador,
    criadoEm,
    modificadoEm,
    indicios,
  };
}

function analisarImagem(texto: string): Omit<AnaliseAutenticidade, "resultado" | "mime"> {
  const indicios: Indicio[] = [];
  // EXIF e XMP ficam no começo do arquivo: basta procurar o nome do programa.
  const cabecalho = texto.slice(0, 131_072);
  const software =
    /(Adobe Photoshop[^\0<]{0,30}|GIMP[^\0<]{0,20}|Snapseed|PicsArt|Pixlr|Canva|Affinity Photo|Paint\.NET)/i.exec(
      cabecalho,
    )?.[1];
  if (software)
    indicios.push({
      codigo: "imagem_editada",
      gravidade: "atencao",
      descricao: `A imagem foi salva por programa de edição (${software.trim()}). Peça foto direta do documento ou o arquivo digital oficial.`,
    });
  if (/<xmpMM:History>|stEvt:action="saved"/i.test(cabecalho))
    indicios.push({
      codigo: "historico_edicao",
      gravidade: "atencao",
      descricao: "Os metadados guardam histórico de edição da imagem.",
    });
  indicios.push({
    codigo: "imagem_sem_assinatura",
    gravidade: "info",
    descricao:
      "Foto ou digitalização não tem assinatura digital: a autenticidade depende do QR code/código de verificação ou da conferência presencial.",
  });
  return {
    assinaturaDigital: { presente: false, quantidade: 0, cobreArquivoInteiro: null },
    revisoes: 1,
    produtor: software?.trim() ?? null,
    criador: null,
    criadoEm: null,
    modificadoEm: null,
    indicios,
  };
}

export function analisarAutenticidade(conteudo: Uint8Array, mime: Mime): AnaliseAutenticidade {
  const texto = latin1(conteudo);
  const base = mime === "application/pdf" ? analisarPdf(conteudo, texto) : analisarImagem(texto);
  const resultado = base.indicios.some((i) => i.gravidade === "bloqueio")
    ? "bloqueio"
    : base.indicios.some((i) => i.gravidade === "atencao")
      ? "atencao"
      : "ok";
  return { mime, ...base, resultado };
}
