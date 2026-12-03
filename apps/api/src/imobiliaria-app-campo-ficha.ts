/**
 * Ficha em PDF de um registro do app de campo já confirmado pela plataforma (vistoria ou captação).
 * Parte sempre da versão gravada no servidor: data de recebimento, responsável, SHA-256 da ficha e de cada foto.
 */
import { PDFDocument, type PDFFont, rgb, StandardFonts } from "@plataforma/mod-documentos";

type PDFPage = ReturnType<PDFDocument["addPage"]>;

export interface FichaEntrada {
  marca: { nome: string; creci?: string | null };
  id: string;
  tipo: "vistoria" | "captacao";
  criadoEm: string;
  recebidoEm: string;
  responsavel: string;
  sha256: string;
  conteudo: Record<string, unknown>;
  /** Foto (data URL) por sha256, já buscada dos anexos. */
  fotos: Map<string, string>;
}

const ROTULO_TIPO_VISTORIA: Record<string, string> = {
  entrada: "Entrada (locação)",
  saida: "Saída (locação)",
  periodica: "Periódica",
  captacao: "Captação",
};
const ROTULO_ESTADO: Record<string, string> = { bom: "Bom", regular: "Regular", ruim: "Ruim" };
const dataBr = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba", dateStyle: "short", timeStyle: "short" });

/** Telefone na ficha: só DDD e os 4 últimos dígitos (a ficha circula impressa). */
export function mascararTelefone(t: unknown): string {
  const d = String(t ?? "").replace(/\D/g, "");
  if (d.length < 10) return "—";
  return `(${d.slice(0, 2)}) •••••-${d.slice(-4)}`;
}

const refs = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => /^anexo:([0-9a-f]{64})$/.exec(String(x))?.[1]).filter((x): x is string => !!x) : [];

export async function gerarFichaCampo(e: FichaEntrada): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(
    `${e.tipo === "vistoria" ? "Ficha de vistoria" : "Ficha de captação"} ${e.id.slice(0, 8).toUpperCase()}`,
  );
  doc.setProducer(`${e.marca.nome} · Plataforma`);
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold);
  const L = 595;
  const A = 842;
  const M = 40;
  let pg: PDFPage = doc.addPage([L, A]);
  let y = A - M;

  const limpar = (t: string) => t.replace(/[^\n\r\t\x20-\x7E\xA0-\xFF]/g, "");
  const quebrar = (texto: string, font: PDFFont, size: number, maxW: number) => {
    const linhas: string[] = [];
    for (const linha of limpar(texto).split("\n")) {
      let cur = "";
      for (const w of linha.split(/\s+/)) {
        const teste = cur ? `${cur} ${w}` : w;
        if (font.widthOfTextAtSize(teste, size) > maxW && cur) {
          linhas.push(cur);
          cur = w;
        } else cur = teste;
      }
      linhas.push(cur);
    }
    return linhas;
  };
  const novaPagina = () => {
    pg = doc.addPage([L, A]);
    y = A - M;
    cabecalho();
  };
  const espaco = (n: number) => {
    if (y - n < M + 30) novaPagina();
  };
  const texto = (t: string, { size = 10, font = normal, cor = rgb(0.1, 0.1, 0.12), x = M } = {}) => {
    for (const l of quebrar(t, font, size, L - M - x)) {
      espaco(size + 4);
      pg.drawText(l, { x, y, size, font, color: cor });
      y -= size + 4;
    }
  };
  const par = (rotulo: string, valor: string) => texto(`${rotulo}: ${valor || "—"}`, { size: 10 });
  const titulo = (t: string) => {
    y -= 6;
    espaco(24);
    pg.drawRectangle({ x: M, y: y - 4, width: L - 2 * M, height: 18, color: rgb(0.9, 0.95, 0.97) });
    pg.drawText(limpar(t), { x: M + 6, y: y, size: 11, font: negrito, color: rgb(0, 0.37, 0.5) });
    y -= 24;
  };
  function cabecalho() {
    pg.drawRectangle({ x: M, y: A - 30, width: L - 2 * M, height: 3, color: rgb(0, 0.5, 0.66) });
    pg.drawText(limpar(`${e.marca.nome}${e.marca.creci ? ` · CRECI ${e.marca.creci}` : ""}`), {
      x: M,
      y: A - 24,
      size: 9,
      font: negrito,
      color: rgb(0.25, 0.25, 0.3),
    });
    y = A - 50;
  }
  cabecalho();

  const c = e.conteudo;
  texto(e.tipo === "vistoria" ? "Ficha de vistoria" : "Ficha de captação de imóvel", { size: 18, font: negrito });
  texto(
    `Nº ${e.id.slice(0, 8).toUpperCase()} · registrado em ${dataBr(e.criadoEm)} · confirmado na plataforma em ${dataBr(e.recebidoEm)}`,
    {
      size: 9,
      cor: rgb(0.35, 0.35, 0.4),
    },
  );
  texto(`Responsável: ${e.responsavel}`, { size: 9, cor: rgb(0.35, 0.35, 0.4) });

  const desenharFotos = async (lista: string[]) => {
    const lado = 160;
    let x = M;
    for (const sha of lista) {
      const dados = e.fotos.get(sha);
      if (!dados) {
        texto(`Foto ${sha.slice(0, 12)}… não encontrada na plataforma.`, { size: 8, cor: rgb(0.7, 0.1, 0.1) });
        continue;
      }
      const bytes = Buffer.from(dados.split(",")[1] ?? "", "base64");
      const img = dados.startsWith("data:image/png") ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const esc = Math.min(lado / img.width, lado / img.height);
      const w = img.width * esc;
      const h = img.height * esc;
      if (x + w > L - M) {
        x = M;
        y -= lado + 22;
      }
      espaco(lado + 22);
      pg.drawImage(img, { x, y: y - h, width: w, height: h });
      pg.drawText(`SHA-256 ${sha.slice(0, 16)}…`, {
        x,
        y: y - h - 10,
        size: 6.5,
        font: normal,
        color: rgb(0.4, 0.4, 0.45),
      });
      x += lado + 12;
    }
    if (lista.length) y -= lado + 24;
  };

  if (e.tipo === "vistoria") {
    titulo("Imóvel");
    par("Referência", String(c.imovelReferencia ?? ""));
    if (c.imovelCodigo) par("Código na base", String(c.imovelCodigo));
    par("Tipo de vistoria", ROTULO_TIPO_VISTORIA[String(c.tipo)] ?? String(c.tipo ?? ""));
    const p = c.posicao as { latitude: number; longitude: number; precisaoMetros: number } | null;
    par(
      "Posição (GPS)",
      p ? `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)} (±${p.precisaoMetros} m)` : "não registrada",
    );
    for (const [i, a] of ((c.ambientes as Record<string, unknown>[]) ?? []).entries()) {
      titulo(`Ambiente ${i + 1}: ${String(a.nome ?? "")}`);
      par("Estado", ROTULO_ESTADO[String(a.estado)] ?? String(a.estado ?? ""));
      if (a.observacao) par("Observação", String(a.observacao));
      await desenharFotos(refs(a.fotos));
    }
    titulo("Acompanhante e assinatura");
    par("Quem acompanhou", String(c.acompanhanteNome ?? ""));
    const ass = typeof c.assinaturaAcompanhante === "string" ? c.assinaturaAcompanhante : null;
    if (ass?.startsWith("data:image/png")) {
      const img = await doc.embedPng(Buffer.from(ass.split(",")[1] ?? "", "base64"));
      const esc = Math.min(220 / img.width, 70 / img.height);
      espaco(80);
      pg.drawImage(img, { x: M, y: y - img.height * esc, width: img.width * esc, height: img.height * esc });
      y -= img.height * esc + 10;
      texto("Assinatura desenhada na tela do aparelho (assinatura eletrônica simples).", {
        size: 8,
        cor: rgb(0.35, 0.35, 0.4),
      });
    } else texto("Sem assinatura.", { size: 9 });
  } else {
    titulo("Proprietário");
    par("Nome", String(c.proprietarioNome ?? ""));
    par("Telefone", mascararTelefone(c.proprietarioTelefone));
    par("Autorizou cadastro e contato", c.autorizacaoProprietario === true ? "Sim" : "Não");
    titulo("Imóvel");
    par("Endereço", `${String(c.endereco ?? "")} · ${String(c.bairro ?? "")}`);
    par("Tipo e finalidade", `${String(c.tipo ?? "")} · ${String(c.finalidade ?? "").replace("_", " e ")}`);
    if (typeof c.valorPretendido === "number")
      par("Valor pretendido", c.valorPretendido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
    if (typeof c.quartos === "number") par("Quartos", String(c.quartos));
    if (typeof c.areaM2 === "number") par("Área", `${c.areaM2.toLocaleString("pt-BR")} m²`);
    if (c.observacoes) par("Observações", String(c.observacoes));
    if (refs(c.fotos).length) {
      titulo("Fotos do imóvel");
      await desenharFotos(refs(c.fotos));
    }
    if (refs(c.documentos).length) {
      titulo("Documentos (páginas fotografadas)");
      await desenharFotos(refs(c.documentos));
    }
  }

  titulo("Integridade");
  texto(`SHA-256 da ficha: ${e.sha256}`, { size: 8 });
  texto(
    "Esta ficha reproduz a versão confirmada pela plataforma. Qualquer alteração depois disso gera outro registro e outro SHA-256.",
    { size: 8, cor: rgb(0.35, 0.35, 0.4) },
  );
  return doc.save();
}
