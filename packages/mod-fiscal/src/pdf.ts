import PDFDocument from "pdfkit";
import type { Recibo } from "./documentos.ts";

/** PDF é uma representação; o hash confere integridade e não é assinatura ICP-Brasil. */
export async function gerarPdfRecibo(r: Recibo): Promise<Uint8Array> {
  const pdf = new PDFDocument({
    size: "A4",
    margin: 56,
    bufferPages: true,
    info: { Title: `Recibo ${r.numero ?? r.id}` },
  });
  const partes: Buffer[] = [];
  const concluido = new Promise<Uint8Array>((resolve, reject) => {
    pdf.on("data", (p: Buffer) => partes.push(p));
    pdf.on("end", () => resolve(new Uint8Array(Buffer.concat(partes))));
    pdf.on("error", reject);
  });
  const limpar = (s: string) => s.replace(/[^\x20-\x7e\xa0-\xff]/g, " ");
  const texto = (s: string, tamanho = 11, negrito = false) => {
    pdf
      .font(negrito ? "Helvetica-Bold" : "Helvetica")
      .fontSize(tamanho)
      .fillColor("#1f3330")
      .text(limpar(s), { width: 483, lineGap: 6 });
    pdf.moveDown(0.45);
  };
  texto(
    r.estado === "rascunho"
      ? "RASCUNHO - SEM QUITACAO"
      : r.estado === "cancelado"
        ? "RECIBO CANCELADO"
        : r.direcao === "pagamento"
          ? "COMPROVANTE DE PAGAMENTO"
          : "RECIBO",
    22,
    true,
  );
  texto(r.numero ? `Numero: ${r.numero}` : `Identificador: ${r.id}`);
  texto(`${r.emitente.nome} - CNPJ ${r.emitente.cnpj}`, 12, true);
  texto(
    `${r.direcao === "pagamento" ? "Beneficiario" : "Pagador"}: ${r.pagador.nome} - Documento ${r.pagador.documento}`,
  );
  if (r.direcao === "pagamento")
    texto("Pagamento declarado pela empresa emitente. Nao representa quitacao assinada pelo beneficiario.", 10);
  texto(`Valor: ${(r.valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}`, 16, true);
  texto(`Referencia: ${r.referente}`);
  texto(`Categoria: ${r.categoria} - Competencia: ${r.competencia}`);
  if (r.pagoEm) texto(`Data do pagamento declarada: ${r.pagoEm}`);
  if (r.comprovante) texto(`Referencia do comprovante informada pela equipe: ${r.comprovante}`);
  texto("Este recibo nao substitui nota fiscal nem comprova conciliacao bancaria automatica.", 10);
  if (r.hash) texto(`Integridade SHA-256: ${r.hash}`, 8);
  texto("O hash nao equivale a assinatura digital ou certificado ICP-Brasil.", 9);
  for (const e of r.historico) texto(`${e.em} | ${e.acao} | ${e.autor}${e.motivo ? ` | ${e.motivo}` : ""}`, 8);
  const paginas = pdf.bufferedPageRange();
  for (let i = paginas.start; i < paginas.start + paginas.count; i++) {
    pdf.switchToPage(i);
    pdf.moveTo(56, 797).lineTo(539, 797).strokeColor("#ccd6d1").lineWidth(0.5).stroke();
    const margem = pdf.page.margins.bottom;
    pdf.page.margins.bottom = 0;
    pdf
      .font("Helvetica")
      .fontSize(8)
      .fillColor("#5c6b63")
      .text(limpar(`Recibo ${r.numero ?? r.id} | ${i + 1}/${paginas.count}`), 56, 807, { lineBreak: false });
    pdf.page.margins.bottom = margem;
  }
  pdf.end();
  return concluido;
}
