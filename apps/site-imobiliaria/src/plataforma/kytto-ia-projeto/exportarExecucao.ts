import type { DocumentoProjetoGerado } from "./geradorCadernosProjetosIa";

type Formato = "docx" | "pdf";

function linhasDosCadernos(cadernos: DocumentoProjetoGerado[]) {
  return cadernos.flatMap(({ titulo, conteudoMarkdown }) => [
    titulo,
    ...conteudoMarkdown.split("\n").map((linha) => linha.replace(/^#{1,6}\s+/, "")),
    "",
  ]);
}

function xml(texto: string) {
  return (
    texto
      // biome-ignore lint/suspicious/noControlCharactersInRegex: XML 1.0 não permite esses caracteres.
      .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g, "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
  );
}

export async function gerarArquivoExecucao(cadernos: DocumentoProjetoGerado[], formato: Formato) {
  const linhas = linhasDosCadernos(cadernos);

  if (formato === "docx") {
    const { strToU8, zipSync } = await import("fflate");
    const paragrafos = linhas.map((linha) => `<w:p><w:r><w:t xml:space="preserve">${xml(linha)}</w:t></w:r></w:p>`);
    return zipSync({
      "[Content_Types].xml": strToU8(
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
      ),
      "_rels/.rels": strToU8(
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      ),
      "word/document.xml": strToU8(
        `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragrafos.join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>`,
      ),
    });
  }

  const { PDFDocument, StandardFonts } = await import("pdf-lib");
  const pdf = await PDFDocument.create();
  const fonte = await pdf.embedFont(StandardFonts.Helvetica);
  const caracteres = fonte.getCharacterSet();
  const suportados = new Set(caracteres);
  let pagina = pdf.addPage([595.28, 841.89]);
  let y = 790;
  const tamanho = 10;
  function escrever(linha: string) {
    if (y < 48) {
      pagina = pdf.addPage([595.28, 841.89]);
      y = 790;
    }
    if (linha) pagina.drawText(linha, { x: 48, y, size: tamanho, font: fonte });
    y -= 15;
  }
  for (const entrada of linhas) {
    const texto = Array.from(entrada.normalize("NFC"), (letra) =>
      suportados.has(letra.codePointAt(0)!) ? letra : " ",
    ).join("");
    let linha = "";
    for (const letra of texto) {
      if (fonte.widthOfTextAtSize(linha + letra, tamanho) > 499) {
        const separador = linha.lastIndexOf(" ");
        escrever(separador > 0 ? linha.slice(0, separador) : linha);
        linha = separador > 0 ? linha.slice(separador + 1) : "";
      }
      linha += letra;
    }
    escrever(linha);
  }
  return pdf.save();
}

export async function baixarArquivoExecucao(
  cadernos: DocumentoProjetoGerado[],
  formato: Formato,
  nomeProjeto: string,
  idExecucao: string,
) {
  const bytes = await gerarArquivoExecucao(cadernos, formato);
  const tipo =
    formato === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  const nomeArquivo = `Dossie_${nomeProjeto}_${idExecucao}`.replace(/[^a-zA-Z0-9_-]/g, "_");
  baixarBytes(bytes, tipo, `${nomeArquivo}.${formato}`);
}

type AcervoFontes = ReadonlyMap<string, { tipoMime: string; base64?: string }>;

async function gerarPdfComFolhas(caderno: DocumentoProjetoGerado, fontes?: AcervoFontes) {
  const bytes = await gerarArquivoExecucao([caderno], "pdf");
  const folhas = caderno.folhasFonte ?? [];
  const folhasOriginais: NonNullable<DocumentoProjetoGerado["folhasFonte"]> = [];
  if (!fontes || !folhas.length) return { bytes, folhasOriginais };

  const { PDFDocument } = await import("pdf-lib");
  const documento = await PDFDocument.load(bytes);
  const incluidas = new Set<string>();
  for (const { arquivo, pagina } of folhas) {
    const fonte = fontes.get(arquivo);
    const chave = JSON.stringify([arquivo, pagina]);
    if (!fonte?.base64 || incluidas.has(chave)) continue;

    if (pagina && fonte.tipoMime === "application/pdf") {
      const original = await PDFDocument.load(fonte.base64);
      if (pagina > original.getPageCount()) continue;
      const [folha] = await documento.copyPages(original, [pagina - 1]);
      if (folha) documento.addPage(folha);
    } else if (!pagina && (fonte.tipoMime === "image/png" || fonte.tipoMime === "image/jpeg")) {
      const imagem = await (fonte.tipoMime === "image/png"
        ? documento.embedPng(fonte.base64)
        : documento.embedJpg(fonte.base64));
      const folha = documento.addPage([595.28, 841.89]);
      const { width, height } = imagem.scaleToFit(547.28, 793.89);
      folha.drawImage(imagem, { x: (595.28 - width) / 2, y: (841.89 - height) / 2, width, height });
    } else {
      continue;
    }
    folhasOriginais.push({ arquivo, pagina });
    incluidas.add(chave);
  }
  return { bytes: folhasOriginais.length ? await documento.save() : bytes, folhasOriginais };
}

export async function gerarZipAnexos(cadernos: DocumentoProjetoGerado[], idExecucao: string, fontes?: AcervoFontes) {
  const { strToU8, zipSync } = await import("fflate");
  const id = idExecucao.replace(/[^a-zA-Z0-9_-]/g, "_");
  const pecas = cadernos.map(({ codigo, titulo, disciplina, versao }) => ({
    codigo,
    titulo,
    disciplina,
    versao,
    arquivo: `${codigo.replace(/[^a-zA-Z0-9_-]/g, "_")}_${id}.pdf`,
  }));
  if (new Set(pecas.map(({ arquivo }) => arquivo.toLowerCase())).size !== pecas.length) {
    throw new Error("O pacote contém peças com nomes de arquivo duplicados.");
  }

  const arquivos = await Promise.all(cadernos.map((caderno) => gerarPdfComFolhas(caderno, fontes)));
  const inventario = pecas.map((peca, indice) => {
    const { folhasOriginais } = arquivos[indice]!;
    return folhasOriginais.length ? { ...peca, folhasOriginais } : peca;
  });
  return zipSync({
    ...Object.fromEntries(pecas.map(({ arquivo }, indice) => [arquivo, arquivos[indice]!.bytes])),
    "manifesto.json": strToU8(JSON.stringify({ idExecucao, totalPecas: pecas.length, pecas: inventario }, null, 2)),
  });
}

export async function baixarAnexosExecucao(
  cadernos: DocumentoProjetoGerado[],
  idExecucao: string,
  fontes?: AcervoFontes,
) {
  const id = idExecucao.replace(/[^a-zA-Z0-9_-]/g, "_");
  baixarBytes(await gerarZipAnexos(cadernos, idExecucao, fontes), "application/zip", `Anexos_preliminares_${id}.zip`);
}

function baixarBytes(bytes: Uint8Array, tipo: string, nomeArquivo: string) {
  const url = URL.createObjectURL(new Blob([Uint8Array.from(bytes)], { type: tipo }));
  const link = document.createElement("a");
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
