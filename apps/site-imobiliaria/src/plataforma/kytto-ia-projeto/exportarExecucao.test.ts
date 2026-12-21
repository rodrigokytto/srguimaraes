import { strFromU8, unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { expect, it } from "vitest";
import { conferirAnexosDaExecucao, gerarAnexosPreliminares, identificarEvidenciasNaPrancha } from "./anexosDaExecucao";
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
  const anexos = gerarAnexosPreliminares([
    { codigo: "EF-04", arquivo: "sobrado.pdf", pagina: 1, leitura: "PLANTA DE COBERTURA", origem: "texto-pdf" },
  ]).map(([codigo, disciplina, titulo, conteudo]) => ({
    ...caderno,
    id: `exec-48-${codigo}`,
    codigo,
    disciplina,
    titulo,
    conteudoMarkdown: `Execução: exec-48\n${conteudo}`,
  }));
  expect(() => conferirAnexosDaExecucao(anexos, "exec-48")).not.toThrow();
  expect(() => conferirAnexosDaExecucao(anexos.slice(1), "exec-48")).toThrow("EF-01");
  expect(() => conferirAnexosDaExecucao(anexos, "outra-execucao")).toThrow("outra execução");
  expect(() => conferirAnexosDaExecucao([...anexos, anexos[0]!], "exec-48")).toThrow("peças repetidas");
  const arquivos = unzipSync(await gerarZipAnexos(anexos, "exec-48"));
  const manifesto = JSON.parse(strFromU8(arquivos["manifesto.json"]!));
  expect(manifesto).toMatchObject({ idExecucao: "exec-48", totalPecas: 22 });
  expect(manifesto.pecas).toEqual(
    anexos.map(({ codigo, titulo, disciplina, versao }) => ({
      codigo,
      titulo,
      disciplina,
      versao,
      arquivo: `${codigo}_exec-48.pdf`,
    })),
  );
  expect(Object.keys(arquivos).filter((nome) => nome.endsWith(".pdf"))).toHaveLength(22);
  for (const anexo of anexos) {
    expect(anexo.conteudoMarkdown).toContain(
      anexo.codigo === "EF-04" ? "sobrado.pdf, página indicada 1" : "informação da peça não identificada na fonte",
    );
    const pdf = await PDFDocument.load(arquivos[`${anexo.codigo}_exec-48.pdf`]!);
    expect(pdf.getPageCount()).toBeGreaterThan(0);
  }
});

it("rejeita códigos que produziriam o mesmo nome de PDF", async () => {
  await expect(
    gerarZipAnexos(
      [
        { ...caderno, codigo: "A/B" },
        { ...caderno, codigo: "A_B" },
      ],
      "exec-48",
    ),
  ).rejects.toThrow("nomes de arquivo duplicados");
});

it("vincula o título e a área rotulada à página sem converter a área do layout em área construída", () => {
  const evidencias = identificarEvidenciasNaPrancha(
    "PB - AMBIENTAÇÃO A = 138.50 M² CORTE A QUADRO DE ESQUADRIAS ÁREA TOTAL CONSTRUÍDA 148.82 M²",
    "casa.pdf",
    "texto-pdf",
    8,
  );
  expect(evidencias.map(({ codigo }) => codigo)).toEqual(["EF-01", "EF-02", "EF-05", "ARQ-102", "EF-01"]);
  expect(evidencias.every(({ pagina }) => pagina === 8)).toBe(true);
  expect(evidencias.at(-1)?.leitura).toBe("ÁREA TOTAL CONSTRUÍDA 148.82 M²");
});

it("identifica evidência de imagem sem atribuir página ou preencher outras disciplinas", () => {
  const evidencias = identificarEvidenciasNaPrancha(
    "PLANTA BAIXA\nÁREA CONSTRUÍDA: 48,00 m?\nCOZINHA 6,50 m²",
    "casa.jpg",
    "ocr-imagem",
  );
  expect(evidencias.map(({ codigo }) => codigo)).toEqual(["EF-01", "EF-01", "EF-02"]);
  expect(evidencias.every(({ pagina }) => pagina === undefined)).toBe(true);
  const pecas = gerarAnexosPreliminares(evidencias);
  expect(pecas.find(([codigo]) => codigo === "EF-01")?.[3]).toContain("Texto lido por OCR na imagem em casa.jpg");
  expect(pecas.find(([codigo]) => codigo === "EST-01")?.[3]).toContain("não identificada na fonte");
});

it("anexa apenas a folha original referenciada, sem duplicar a peça no manifesto", async () => {
  const fonte = await PDFDocument.create();
  fonte.addPage([300, 400]);
  fonte.addPage([520, 610]);
  const base64 = await fonte.saveAsBase64();
  const referencia = { arquivo: "original.pdf", pagina: 2 };
  const anexos = [{ ...caderno, folhasFonte: [referencia, referencia, { arquivo: "original.pdf", pagina: 3 }] }];
  const arquivos = unzipSync(
    await gerarZipAnexos(anexos, "exec-48", new Map([["original.pdf", { tipoMime: "application/pdf", base64 }]])),
  );
  const pdf = await PDFDocument.load(arquivos["ARQ_exec-48.pdf"]!);
  expect(pdf.getPageCount()).toBe(2);
  expect(pdf.getPage(1).getSize()).toEqual({ width: 520, height: 610 });
  expect(JSON.parse(strFromU8(arquivos["manifesto.json"]!))).toMatchObject({
    totalPecas: 1,
    pecas: [{ folhasOriginais: [referencia] }],
  });
});
