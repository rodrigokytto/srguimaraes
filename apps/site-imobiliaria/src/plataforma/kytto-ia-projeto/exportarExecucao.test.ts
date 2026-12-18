import { strFromU8, unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { expect, it } from "vitest";
import { anexosPreliminares } from "./anexosDaExecucao";
import { gerarArquivoExecucao, gerarZipAnexos } from "./exportarExecucao";
import type { DocumentoProjetoGerado } from "./geradorCadernosProjetosIa";

const caderno: DocumentoProjetoGerado = {
  id: "exec-48-ARQ",
  codigo: "ARQ",
  titulo: "Memorial da planta",
  disciplina: "ARQUITETURA",
  subtitulo: "Preliminar",
  normaRef: "Pendente",
  versao: "R00",
  dataCriacao: "2026-12-18",
  dataAtualizacao: "2026-12-18",
  responsavelTecnico: "Pendente",
  artRrtNumero: "Pendente",
  resumoExecutivo: "Revisão técnica pendente",
  conteudoMarkdown: "Execução: exec-48\nÁrea: 48 m²\nFonte: planta & cotas <revisar>",
  paginasEstimadas: 1,
  historicoAjustesIa: [],
};

it("gera Word nativo com a área, fonte e execução", async () => {
  const arquivos = unzipSync(await gerarArquivoExecucao([caderno], "docx"));
  expect(arquivos).toHaveProperty("[Content_Types].xml");
  expect(arquivos).toHaveProperty("_rels/.rels");
  const conteudo = strFromU8(arquivos["word/document.xml"]!);
  expect(conteudo).toContain("Execução: exec-48");
  expect(conteudo).toContain("Área: 48 m²");
  expect(conteudo).toContain("planta &amp; cotas &lt;revisar&gt;");
});

it("gera PDF nativo paginado para quantitativos longos", async () => {
  const linhas = Array.from({ length: 140 }, (_, i) => `Item ${i}: ${"Especificação de material ".repeat(5)}`);
  const documento = {
    ...caderno,
    conteudoMarkdown: [caderno.conteudoMarkdown, ...linhas].join("\n"),
  };
  const pdf = await PDFDocument.load(await gerarArquivoExecucao([documento], "pdf"));
  expect(pdf.getPageCount()).toBeGreaterThan(2);
});

it("gera um PDF separado para cada referência e usa o mesmo ID no pacote", async () => {
  const anexos = anexosPreliminares.map(([codigo, disciplina, titulo, conteudo]) => ({
    ...caderno,
    id: `exec-48-${codigo}`,
    codigo,
    disciplina,
    titulo,
    conteudoMarkdown: `Execução: exec-48\n${conteudo}`,
  }));
  const arquivos = unzipSync(await gerarZipAnexos(anexos, "exec-48"));
  expect(Object.keys(arquivos)).toHaveLength(13);
  for (const anexo of anexos) {
    expect(anexo.conteudoMarkdown).toContain("prancha executiva pendente");
    const pdf = await PDFDocument.load(arquivos[`${anexo.codigo}_exec-48.pdf`]!);
    expect(pdf.getPageCount()).toBeGreaterThan(0);
  }
});
