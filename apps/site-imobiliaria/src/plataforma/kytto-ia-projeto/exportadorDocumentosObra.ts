/**
 * ============================================================================
 * EXPORTADOR DE DOCUMENTOS TÉCNICOS: WORD (.DOCX/.DOC) & PDF
 * Guimarães Construtora & Engenharia
 * Gera arquivos executivos formatados para download direto no navegador.
 * ============================================================================
 */

import type { DocumentoProjetoGerado } from "./geradorCadernosProjetosIa";

function escaparHtml(texto: string) {
  return texto.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/**
 * Converte Markdown simples para HTML limpo para exportação Word e PDF
 */
export function markdownParaHtml(md: string): string {
  const html = escaparHtml(md)
    // Títulos
    .replace(
      /^# (.*$)/gim,
      '<h1 style="color: #0F2036; font-size: 20pt; border-bottom: 2pt solid #E0531A; padding-bottom: 6pt; margin-top: 18pt; margin-bottom: 12pt; font-family: Arial, sans-serif;">$1</h1>',
    )
    .replace(
      /^## (.*$)/gim,
      '<h2 style="color: #B85828; font-size: 15pt; border-bottom: 1pt solid #CBD5E1; padding-bottom: 4pt; margin-top: 16pt; margin-bottom: 10pt; font-family: Arial, sans-serif;">$1</h2>',
    )
    .replace(
      /^### (.*$)/gim,
      '<h3 style="color: #0F2036; font-size: 12pt; margin-top: 14pt; margin-bottom: 6pt; font-family: Arial, sans-serif;">$1</h3>',
    )
    .replace(
      /^#### (.*$)/gim,
      '<h4 style="color: #334155; font-size: 11pt; margin-top: 10pt; margin-bottom: 4pt; font-family: Arial, sans-serif;">$1</h4>',
    )
    // Ênfases
    .replace(/\*\*(.*?)\*\*/gim, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/gim, "<em>$1</em>")
    // Linha horizontal
    .replace(/^---$/gim, '<hr style="border: none; border-top: 1pt solid #E2E8F0; margin: 16pt 0;" />')
    // Listas com marcadores
    .replace(/^\s*-\s+(.*$)/gim, '<li style="margin-bottom: 4pt; color: #334155;">$1</li>')
    .replace(/(<li>.*<\/li>)/gims, '<ul style="margin: 6pt 0 12pt 20pt; padding: 0;">$1</ul>');

  // Tabelas Markdown simples (| col | col |)
  const linhas = html.split("\n");
  let emTabela = false;
  let tabelaHtml = "";
  const resultadoLinhas: string[] = [];

  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i]!.trim();
    if (l.startsWith("|") && l.endsWith("|")) {
      const celulas = l
        .split("|")
        .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1)
        .map((c) => c.trim());
      if (celulas.some((c) => c.includes("---"))) {
        // Linha divisória de cabeçalho
        continue;
      }
      if (!emTabela) {
        emTabela = true;
        tabelaHtml =
          '<table style="width: 100%; border-collapse: collapse; margin: 14pt 0; font-size: 9.5pt; font-family: Arial, sans-serif;"><thead><tr style="background: #0F2036; color: #ffffff;">';
        celulas.forEach((c) => {
          tabelaHtml += `<th style="padding: 8pt 10pt; border: 1pt solid #CBD5E1; text-align: left;">${c}</th>`;
        });
        tabelaHtml += "</tr></thead><tbody>";
      } else {
        tabelaHtml += '<tr style="border-bottom: 1pt solid #E2E8F0;">';
        celulas.forEach((c, idx) => {
          const bg = idx % 2 === 0 ? "#FFFFFF" : "#F8FAFC";
          tabelaHtml += `<td style="padding: 7pt 10pt; border: 1pt solid #CBD5E1; background: ${bg}; color: #1E293B;">${c}</td>`;
        });
        tabelaHtml += "</tr>";
      }
    } else {
      if (emTabela) {
        tabelaHtml += "</tbody></table>";
        resultadoLinhas.push(tabelaHtml);
        emTabela = false;
        tabelaHtml = "";
      }
      if (l.length > 0 && !l.startsWith("<h") && !l.startsWith("<ul") && !l.startsWith("<hr")) {
        resultadoLinhas.push(
          `<p style="margin: 6pt 0; line-height: 1.5; color: #334155; font-size: 10.5pt; font-family: Arial, sans-serif;">${l}</p>`,
        );
      } else {
        resultadoLinhas.push(l);
      }
    }
  }

  if (emTabela) {
    tabelaHtml += "</tbody></table>";
    resultadoLinhas.push(tabelaHtml);
  }

  return resultadoLinhas.join("\n");
}

/**
 * Gera o código HTML estruturado com namespace Office para visualização ou download no Microsoft Word
 */
export function gerarConteudoHtmlWord(doc: DocumentoProjetoGerado, nomeObra: string): string {
  const corpoHtml = markdownParaHtml(doc.conteudoMarkdown);

  return `
    <html xmlns:o='urn:schemas-microsoft-com:office:office'
          xmlns:w='urn:schemas-microsoft-com:office:word'
          xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset="utf-8">
      <title>${escaparHtml(doc.titulo)}</title>
      <!--[if gte mso 9]>
      <xml>
        <w:WordDocument>
          <w:View>Print</w:View>
          <w:Zoom>100</w:Zoom>
          <w:DoNotOptimizeForBrowser/>
        </w:WordDocument>
      </xml>
      <![endif]-->
      <style>
        @page Section1 {
          size: 595.3pt 841.9pt; /* A4 */
          margin: 70.85pt 70.85pt 70.85pt 70.85pt;
          mso-header-margin: 35.4pt;
          mso-footer-margin: 35.4pt;
          mso-paper-source: 0;
        }
        div.Section1 { page: Section1; }
        body {
          font-family: Arial, 'Helvetica Neue', Helvetica, sans-serif;
          color: #1E293B;
          line-height: 1.5;
        }
        .cabecalho-timbrado {
          border-bottom: 2pt solid #C5A059;
          padding-bottom: 12pt;
          margin-bottom: 20pt;
        }
        .logo-guimaraes {
          font-size: 16pt;
          font-weight: bold;
          color: #0F2036;
          letter-spacing: 1px;
        }
        .subtitulo-guimaraes {
          font-size: 8.5pt;
          color: #E0531A;
          font-weight: bold;
          text-transform: uppercase;
        }
        .box-meta {
          background-color: #F8FAFC;
          border: 1pt solid #CBD5E1;
          padding: 10pt;
          margin-bottom: 16pt;
        }
        .termo-responsabilidade {
          margin-top: 30pt;
          border-top: 1pt solid #CBD5E1;
          padding-top: 14pt;
          font-size: 8.5pt;
          color: #64748B;
        }
      </style>
    </head>
    <body>
      <div class="Section1">
        <!-- Cabeçalho Oficial -->
        <table style="width: 100%; border: none; margin-bottom: 16pt;">
          <tr>
            <td style="width: 70%; border: none;">
              <div class="logo-guimaraes">GUIMARÃES CONSTRUTORA &amp; ENGENHARIA</div>
              <div class="subtitulo-guimaraes">Inteligência de Projetos &amp; Suprimentos KyttoIA</div>
            </td>
            <td style="width: 30%; text-align: right; border: none; font-size: 8.5pt; color: #64748B;">
              <strong>${escaparHtml(doc.codigo)}</strong><br/>
              Versão: ${escaparHtml(doc.versao)}<br/>
              Data: ${escaparHtml(doc.dataAtualizacao)}
            </td>
          </tr>
        </table>

        <!-- Metadados do Projeto -->
        <div class="box-meta">
          <table style="width: 100%; border: none; font-size: 9pt;">
            <tr>
              <td style="border: none; width: 50%;"><strong>Empreendimento:</strong> ${escaparHtml(nomeObra)}</td>
              <td style="border: none; width: 50%;"><strong>Disciplina:</strong> ${escaparHtml(doc.disciplina)}</td>
            </tr>
            <tr>
              <td style="border: none;"><strong>Responsável Técnico:</strong> ${escaparHtml(doc.responsavelTecnico)}</td>
              <td style="border: none;"><strong>Registro ART/RRT:</strong> ${escaparHtml(doc.artRrtNumero)}</td>
            </tr>
            <tr>
              <td style="border: none;" colspan="2"><strong>Normas de Referência:</strong> ${escaparHtml(doc.normaRef)}</td>
            </tr>
          </table>
        </div>

        <!-- Conteúdo do Documento -->
        ${corpoHtml}

        <!-- Termo de Encerramento e Assinatura Técnica -->
        <div class="termo-responsabilidade">
          <p>Documento gerado para conferência. A liberação para uso em obra, aprovação ou compra depende da revisão e da responsabilidade técnica aplicáveis.</p>
          <br/><br/>
          <table style="width: 100%; border: none; text-align: center;">
            <tr>
              <td style="border: none; width: 50%;">
                __________________________________________<br/>
                <strong>${escaparHtml(doc.responsavelTecnico)}</strong><br/>
                ${escaparHtml(doc.artRrtNumero)} · CREA-MT
              </td>
              <td style="border: none; width: 50%;">
                __________________________________________<br/>
                <strong>Guimarães Construtora &amp; Engenharia</strong><br/>
                Diretoria de Engenharia &amp; Obras
              </td>
            </tr>
          </table>
        </div>
      </div>
    </body>
    </html>
  `;
}

/**
 * Exporta o caderno técnico para Word (.docx / .doc) compatível com MS Office, LibreOffice e Google Docs
 */
export function exportarDocumentoParaWord(doc: DocumentoProjetoGerado, nomeObra: string) {
  const templateWord = gerarConteudoHtmlWord(doc, nomeObra);

  const blob = new Blob([templateWord], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const nomeSanitizado = `${escaparHtml(doc.codigo)}_${doc.titulo.slice(0, 30)}_${escaparHtml(nomeObra)}`.replace(
    /[^a-zA-Z0-9_-]/g,
    "_",
  );
  a.download = `${nomeSanitizado}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Abre a janela de visualização executiva timbrada para impressão / Salvamento em PDF vetorial
 */
export function abrirJanelaImpressaoPdf(doc: DocumentoProjetoGerado, nomeObra: string) {
  const corpoHtml = markdownParaHtml(doc.conteudoMarkdown);

  const janela = window.open("", "_blank");
  if (!janela) {
    alert("Por favor, permita pop-ups para visualizar e imprimir o PDF oficial.");
    return;
  }

  janela.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8">
      <title>${escaparHtml(doc.codigo)} - ${escaparHtml(doc.titulo)} | Guimarães Construtora</title>
      <style>
        @page {
          size: A4;
          margin: 20mm 15mm 20mm 15mm;
        }
        body {
          font-family: Arial, sans-serif;
          color: #0F172A;
          line-height: 1.5;
          margin: 0;
          padding: 24px;
          background: #ffffff;
        }
        .header-timbrado {
          border-bottom: 3px solid #0B192C;
          padding-bottom: 12px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 20px;
        }
        .logo-box h1 {
          font-size: 18px;
          margin: 0;
          color: #0B192C;
          font-weight: 800;
        }
        .logo-box div {
          font-size: 11px;
          color: #E0531A;
          font-weight: 700;
        }
        .meta-box {
          text-align: right;
          font-size: 10px;
          color: #475569;
        }
        .info-grid {
          background: #F8FAFC;
          border: 1px solid #E2E8F0;
          border-radius: 6px;
          padding: 10px 14px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px;
          font-size: 11px;
          margin-bottom: 24px;
        }
        .conteudo-doc {
          font-size: 12px;
          color: #1E293B;
        }
        .rodape-assinaturas {
          margin-top: 40px;
          padding-top: 20px;
          border-top: 1px solid #CBD5E1;
          display: flex;
          justify-content: space-around;
          text-align: center;
          font-size: 11px;
          page-break-inside: avoid;
        }
        .assinatura-linha {
          width: 240px;
          border-top: 1px solid #000;
          padding-top: 6px;
          margin: 0 auto;
        }
        @media print {
          .no-print { display: none; }
          body { padding: 0; }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="background: #0B192C; color: #fff; padding: 12px 18px; margin: -24px -24px 20px -24px; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-weight: 700;">Guimarães Construtora · Visualização Oficial de Impressão PDF</span>
        <button onclick="window.print()" style="background: #E0531A; color: #fff; border: none; padding: 8px 16px; border-radius: 6px; font-weight: 700; cursor: pointer;">
          🖨️ Imprimir / Salvar como PDF
        </button>
      </div>

      <div class="header-timbrado">
        <div class="logo-box">
          <h1>GUIMARÃES CONSTRUTORA &amp; ENGENHARIA</h1>
          <div>MOTOR DE PROJETOS &amp; COMPATIBILIZAÇÃO KYTTOIA</div>
        </div>
        <div class="meta-box">
          <strong>${escaparHtml(doc.codigo)}</strong><br>
          Revisão: ${escaparHtml(doc.versao)}<br>
          Data: ${escaparHtml(doc.dataAtualizacao)}
        </div>
      </div>

      <div class="info-grid">
        <div><strong>Empreendimento:</strong> ${escaparHtml(nomeObra)}</div>
        <div><strong>Disciplina:</strong> ${escaparHtml(doc.disciplina)}</div>
        <div><strong>Responsável Técnico:</strong> ${escaparHtml(doc.responsavelTecnico)}</div>
        <div><strong>ART/RRT:</strong> ${escaparHtml(doc.artRrtNumero)}</div>
        <div style="grid-column: span 2;"><strong>Norma Técnica de Referência:</strong> ${escaparHtml(doc.normaRef)}</div>
      </div>

      <div class="conteudo-doc">
        ${corpoHtml}
      </div>

      <div class="rodape-assinaturas">
        <div>
          <div class="assinatura-linha">
            <strong>${escaparHtml(doc.responsavelTecnico)}</strong><br>
            CREA-MT · Guimarães Engenharia
          </div>
        </div>
        <div>
          <div class="assinatura-linha">
            <strong>Diretoria de Obras &amp; Projetos</strong><br>
            Guimarães Construtora
          </div>
        </div>
      </div>
    </body>
    </html>
  `);
  janela.document.close();
}

/**
 * Abre o Dossiê Executivo Consolidado com capa, índice geral e todos os cadernos técnicos em papel A4/PDF
 */
export function abrirDossieCompletoPdf(
  documentos: DocumentoProjetoGerado[],
  nomeObra: string,
  areaM2: number,
  cidade = "Tangará da Serra",
  idExecucao?: string,
) {
  const janela = window.open("", "_blank");
  if (!janela) {
    alert("Por favor, permita pop-ups para visualizar e imprimir o Dossiê Completo.");
    return;
  }

  const cadernosHtml = documentos
    .map((doc, idx) => {
      const corpo = markdownParaHtml(doc.conteudoMarkdown);
      return `
        <div class="secao-caderno" style="page-break-before: always; margin-top: 30px;">
          <div class="header-timbrado">
            <div class="logo-box">
              <h1>GUIMARÃES CONSTRUTORA &amp; ENGENHARIA</h1>
              <div>MOTOR DE PROJETOS &amp; COMPATIBILIZAÇÃO KYTTOIA</div>
            </div>
            <div class="meta-box">
              <strong>${escaparHtml(doc.codigo)} (${idx + 1}/${documentos.length})</strong><br>
              Revisão: ${escaparHtml(doc.versao)}<br>
              Data: ${escaparHtml(doc.dataAtualizacao)}
            </div>
          </div>
          <div class="info-grid">
            <div><strong>Empreendimento:</strong> ${escaparHtml(nomeObra)}</div>
            <div><strong>Disciplina:</strong> ${escaparHtml(doc.disciplina)}</div>
            <div><strong>Responsável Técnico:</strong> ${escaparHtml(doc.responsavelTecnico)}</div>
            <div><strong>ART/RRT:</strong> ${escaparHtml(doc.artRrtNumero)}</div>
            <div style="grid-column: span 2;"><strong>Norma Técnica:</strong> ${escaparHtml(doc.normaRef)}</div>
          </div>
          <div class="conteudo-doc">
            ${corpo}
          </div>
        </div>
      `;
    })
    .join("\n");

  const indiceHtml = documentos
    .map(
      (d) => `
      <tr style="border-bottom: 1px solid #E2E8F0;">
        <td style="padding: 6px 10px; font-weight: 700; color: #E0531A;">${d.codigo}</td>
        <td style="padding: 6px 10px; color: #0F172A;">${d.titulo}</td>
        <td style="padding: 6px 10px; color: #64748B;">${d.disciplina}</td>
        <td style="padding: 6px 10px; color: #475569;">${d.normaRef}</td>
      </tr>
    `,
    )
    .join("\n");

  janela.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8">
      <title>Dossiê de Engenharia (${documentos.length} cadernos) | ${escaparHtml(nomeObra)}${idExecucao ? ` · ${idExecucao}` : ""}</title>
      <style>
        @page { size: A4; margin: 18mm 15mm 18mm 15mm; }
        body { font-family: Arial, sans-serif; color: #0F172A; line-height: 1.5; margin: 0; padding: 24px; background: #fff; }
        .header-timbrado { border-bottom: 3px solid #0B192C; padding-bottom: 10px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .logo-box h1 { font-size: 17px; margin: 0; color: #0B192C; font-weight: 800; }
        .logo-box div { font-size: 10px; color: #E0531A; font-weight: 700; }
        .meta-box { text-align: right; font-size: 10px; color: #475569; }
        .info-grid { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 10px 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 11px; margin-bottom: 20px; }
        .conteudo-doc { font-size: 11.5px; color: #1E293B; }
        .capa-dossie { text-align: center; padding: 60px 20px; min-height: 80vh; display: flex; flex-direction: column; justify-content: space-around; }
        @media print { .no-print { display: none !important; } body { padding: 0; } }
      </style>
    </head>
    <body>
      <div class="no-print" style="background: #0B192C; color: #fff; padding: 14px 20px; margin: -24px -24px 24px -24px; display: flex; justify-content: space-between; align-items: center; position: sticky; top: 0; z-index: 100;">
        <div>
          <span style="font-weight: 700; font-size: 15px;">Guimarães Construtora · Dossiê consolidado para revisão técnica</span>
          <div style="font-size: 11px; color: #94A3B8;">${documentos.length} cadernos para revisão</div>
        </div>
        <button onclick="window.print()" style="background: #E0531A; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 700; font-size: 13px; cursor: pointer;">
          🖨️ Imprimir / Salvar Dossiê Completo (PDF A4)
        </button>
      </div>

      <!-- CAPA EXECUTIVA -->
      <div class="capa-dossie">
        <div>
          <div style="font-size: 12px; font-weight: 800; color: #E0531A; letter-spacing: 2px; text-transform: uppercase;">GUIMARÃES CONSTRUTORA &amp; ENGENHARIA</div>
          <h1 style="font-size: 28px; color: #0B192C; margin: 16px 0 8px 0; font-weight: 900;">DOSSIÊ TÉCNICO PARA REVISÃO</h1>
          <div style="font-size: 15px; color: #475569; font-weight: 600;">Projetos de Arquitetura, Engenharia, Instalações, Suprimentos e Memoriais</div>
        </div>
        <div style="background: #F8FAFC; border: 2px solid #0B192C; border-radius: 12px; padding: 30px; margin: 40px auto; max-width: 600px; text-align: left;">
          <div style="font-size: 14px; margin-bottom: 8px;"><strong>Empreendimento:</strong> ${escaparHtml(nomeObra)}</div>
          <div style="font-size: 14px; margin-bottom: 8px;"><strong>Localização:</strong> ${escaparHtml(cidade)} / MT</div>
          <div style="font-size: 14px; margin-bottom: 8px;"><strong>Área Construída:</strong> ${areaM2.toFixed(2)} m²</div>
          <div style="font-size: 14px; margin-bottom: 8px;"><strong>Total de Cadernos Técnicos:</strong> ${documentos.length} cadernos</div>
          <div style="font-size: 14px; margin-bottom: 8px;"><strong>Responsabilidade técnica:</strong> consulte a identificação em cada caderno</div>
          <div style="font-size: 14px;"><strong>Execução:</strong> ${escaparHtml(idExecucao ?? "Sem identificador")}</div>
        </div>
        <div style="font-size: 11px; color: #64748B;">
          Dossiê compilado para revisão. A aprovação técnica precisa ser registrada pelo responsável.
        </div>
      </div>

      <!-- ÍNDICE GERAL -->
      <div style="page-break-before: always; padding-top: 20px;">
        <h2 style="color: #0B192C; border-bottom: 2px solid #E0531A; padding-bottom: 8px; font-size: 18px;">ÍNDICE GERAL DE CADERNOS &amp; PROJETOS</h2>
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-top: 16px;">
          <thead>
            <tr style="background: #0B192C; color: #fff;">
              <th style="padding: 8px 10px; text-align: left;">Código</th>
              <th style="padding: 8px 10px; text-align: left;">Título do Caderno Executivo</th>
              <th style="padding: 8px 10px; text-align: left;">Disciplina</th>
              <th style="padding: 8px 10px; text-align: left;">Norma Técnica ABNT</th>
            </tr>
          </thead>
          <tbody>
            ${indiceHtml}
          </tbody>
        </table>
      </div>

      <!-- CADERNOS EXECUTIVOS COMPLETOS -->
      ${cadernosHtml}
    </body>
    </html>
  `);
  janela.document.close();
}

/**
 * Exporta todos os cadernos compilados em um único arquivo Word Mestre (.doc)
 */
export function exportarDossieMestreWord(documentos: DocumentoProjetoGerado[], nomeObra: string, idExecucao?: string) {
  if (documentos.length === 0) return;
  const modelos = documentos.map((doc) => gerarConteudoHtmlWord(doc, nomeObra));
  const primeiro = modelos[0]!;
  const corpos = modelos.map((modelo) => modelo.split("<body>")[1]?.split("</body>")[0] ?? "");
  const html = `${primeiro.split("<body>")[0]}<body>${corpos.join('<div style="page-break-before: always"></div>')}</body></html>`;
  const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const nomeSanitizado = `Dossie_Mestre_Projetos_Guimaraes_${nomeObra}${idExecucao ? `_${idExecucao}` : ""}`.replace(
    /[^a-zA-Z0-9_-]/g,
    "_",
  );
  a.download = `${nomeSanitizado}.doc`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
