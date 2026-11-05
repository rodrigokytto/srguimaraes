/** PDF da minuta e PDF final com o manifesto de evidências (pdf-lib, sem serviço externo). */
import { PDFDocument, type PDFFont, type PDFPage, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";
import { BASE_LEGAL_ASSINATURA, formatarCodigo } from "./assinatura.ts";

/** Helvetica padrão usa WinAnsi: troca o que não existe nela por equivalente simples. */
const limpar = (t: string) =>
  t
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, "...")
    .replace(/[^\n\r\t\x20-\x7E -ÿ–—•€]/g, "");

function quebrar(texto: string, fonte: PDFFont, tamanho: number, largura: number): string[] {
  const linhas: string[] = [];
  for (const paragrafo of limpar(texto).split("\n")) {
    let atual = "";
    for (const palavra of paragrafo.split(/\s+/)) {
      const tentativa = atual ? `${atual} ${palavra}` : palavra;
      if (fonte.widthOfTextAtSize(tentativa, tamanho) > largura && atual) {
        linhas.push(atual);
        atual = palavra;
      } else atual = tentativa;
    }
    linhas.push(atual);
  }
  return linhas;
}

/** Documento de texto (minuta) em A4, com título e paginação. */
export async function gerarPdfTexto(
  titulo: string,
  texto: string,
  rodape: string,
  marca?: { nome: string; logoPng?: Uint8Array },
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(limpar(titulo));
  doc.setProducer("Plataforma do grupo");
  doc.setCreator("Plataforma do grupo");
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold);
  const [L, A, M] = [595.28, 841.89, 56];
  let pagina = doc.addPage([L, A]);
  let y = A - M;
  if (marca) {
    pagina.drawRectangle({ x: M, y: A - 32, width: L - 2 * M, height: 3, color: rgb(0, 0.5, 0.66) });
    if (marca.logoPng) {
      const logo = await doc.embedPng(marca.logoPng);
      const fator = Math.min(130 / logo.width, 48 / logo.height);
      pagina.drawImage(logo, { x: M, y: y - 40, width: logo.width * fator, height: logo.height * fator });
    } else {
      for (const linha of quebrar(marca.nome, negrito, 13, L - 2 * M)) {
        pagina.drawText(linha, { x: M, y, size: 13, font: negrito, color: rgb(0.05, 0.25, 0.32) });
        y -= 16;
      }
    }
    y -= 64;
  }
  for (const linha of quebrar(titulo, negrito, 13, L - 2 * M)) {
    pagina.drawText(linha, { x: M, y, size: 13, font: negrito });
    y -= 17;
  }
  y -= 11;
  for (const linha of quebrar(texto, normal, 10.5, L - 2 * M)) {
    if (y < M + 30) {
      pagina = doc.addPage([L, A]);
      y = A - M;
    }
    pagina.drawText(linha, { x: M, y, size: 10.5, font: normal });
    y -= 15;
  }
  const paginas = doc.getPages();
  for (const [i, p] of paginas.entries())
    p.drawText(limpar(`${rodape} · página ${i + 1} de ${paginas.length}`), {
      x: M,
      y: 24,
      size: 7.5,
      font: normal,
      color: rgb(0.4, 0.4, 0.4),
    });

  return doc.save();
}

export interface DadosManifesto {
  codigo: string;
  titulo: string;
  urlVerificacao: string;
  sha256Original: string;
  emitidoPor: string;
  concluidoEm: string;
  signatarios: {
    nome: string;
    cpfMascarado: string;
    papel: string;
    assinadoEm: string;
    canal: string;
    contatoMascarado: string;
    ip: string | null;
    evidencia: string;
  }[];
  seloIcp: { titular: string; emissor: string; validoAte: string } | null;
}

const dataHoraCuiaba = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" }).replace(",", "");

/** Rodapé em todas as páginas + manifesto de evidências ao final. */
export async function montarPdfFinal(original: Uint8Array, m: DadosManifesto): Promise<Uint8Array> {
  const doc = await PDFDocument.load(original, { updateMetadata: false });
  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);
  const rodape = limpar(
    `Assinado eletronicamente · código ${formatarCodigo(m.codigo)} · verifique em ${m.urlVerificacao}`,
  );
  for (const p of doc.getPages()) {
    p.drawText(rodape, { x: 24, y: 10, size: 6.5, font: normal, color: rgb(0.35, 0.35, 0.35) });
  }
  const [L, A, M] = [595.28, 841.89, 48];
  let pg: PDFPage = doc.addPage([L, A]);
  let y = A - M;
  const linha = (rotulo: string, valor: string, fonteValor: PDFFont = normal) => {
    if (y < M + 40) {
      pg = doc.addPage([L, A]);
      y = A - M;
    }
    pg.drawText(limpar(rotulo), { x: M, y, size: 8.5, font: negrito });
    const linhas = quebrar(valor, fonteValor, 8.5, L - 2 * M - 150);
    for (const [i, t] of linhas.entries()) pg.drawText(t, { x: M + 150, y: y - i * 11, size: 8.5, font: fonteValor });
    y -= Math.max(1, linhas.length) * 11 + 4;
  };
  pg.drawRectangle({ x: 0, y: A - 8, width: L, height: 8, color: rgb(0, 0.5, 0.66) });
  pg.drawText("MANIFESTO DE ASSINATURAS ELETRÔNICAS", { x: M, y, size: 13, font: negrito });
  y -= 22;
  linha("Documento", m.titulo);
  linha("Código", formatarCodigo(m.codigo));
  linha("Enviado por", m.emitidoPor);
  linha("Concluído em", `${dataHoraCuiaba(m.concluidoEm)} (horário de Cuiabá)`);
  linha("SHA-256 do original", m.sha256Original, mono);
  linha("Base legal", BASE_LEGAL_ASSINATURA);
  y -= 6;
  for (const [i, s] of m.signatarios.entries()) {
    pg.drawText(limpar(`${i + 1}. ${s.nome} — ${s.papel}`), { x: M, y, size: 10, font: negrito });
    y -= 15;
    linha("CPF", s.cpfMascarado);
    linha("Assinado em", `${dataHoraCuiaba(s.assinadoEm)} (horário de Cuiabá)`);
    linha(
      "Autenticação",
      `${s.canal === "email" ? "código por e-mail" : "código entregue pelo corretor"} (${s.contatoMascarado})`,
    );
    linha("IP", s.ip ?? "não registrado");
    linha("Evidência (SHA-256)", s.evidencia, mono);
    y -= 4;
  }
  linha(
    "Certificado da empresa",
    m.seloIcp
      ? `${m.seloIcp.titular} · emitido por ${m.seloIcp.emissor} · válido até ${m.seloIcp.validoAte.slice(0, 10)}. Cadeia ICP-Brasil não validada pela plataforma. Confira em validar.iti.gov.br.`
      : "Sem selo ICP-Brasil nesta instalação (certificado da empresa não configurado).",
  );
  const qr = await QRCode.toBuffer(m.urlVerificacao, { type: "png", width: 220, margin: 1 });
  const imagem = await doc.embedPng(qr);
  if (y < M + 120) {
    pg = doc.addPage([L, A]);
    y = A - M;
  }
  pg.drawImage(imagem, { x: L - M - 96, y: y - 96, width: 96, height: 96 });
  pg.drawText("Verificar autenticidade:", { x: M, y: y - 20, size: 9, font: negrito });
  for (const [i, t] of quebrar(m.urlVerificacao, normal, 8.5, L - 2 * M - 120).entries())
    pg.drawText(t, { x: M, y: y - 34 - i * 11, size: 8.5, font: normal, color: rgb(0, 0.4, 0.8) });
  return doc.save({ useObjectStreams: false });
}

export async function contarPaginas(pdf: Uint8Array) {
  return (await PDFDocument.load(pdf, { updateMetadata: false })).getPageCount();
}
