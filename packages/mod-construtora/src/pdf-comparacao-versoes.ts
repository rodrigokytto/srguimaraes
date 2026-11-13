import PDFDocument from "pdfkit";
import type { criarComparacaoVersoes } from "./comparacao-versoes-propostas.ts";

type Dados = Awaited<ReturnType<ReturnType<typeof criarComparacaoVersoes>["consultar"]>>;
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Cuiaba" });

type Original = { nome: string; mime: string; bytes: Buffer };

export function gerarPdfComparacaoVersoes(dados: Dados, originais: Original[]): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const titulo = `Comparação de propostas · V${dados.anterior.versao} × V${dados.atual.versao}`;
    const doc = new PDFDocument({ size: "A4", margin: 45, info: { Title: titulo } });
    const partes: Buffer[] = [];
    doc.on("data", (parte: Buffer) => partes.push(parte));
    doc.once("error", reject);
    doc.once("end", () => resolve(Buffer.concat(partes)));

    function tituloSecao(texto: string) {
      if (doc.y > 720) doc.addPage();
      doc.moveDown().font("Helvetica-Bold").fontSize(14).fillColor("#105d54").text(texto);
      doc.moveDown(0.35).font("Helvetica").fontSize(10).fillColor("#1e3039");
    }

    const formatar = (v: string | number | null, unidade: string) =>
      v === null
        ? "Não informado"
        : typeof v === "number" && unidade === "centavos"
          ? moeda.format(v / 100)
          : `${v}${unidade === "dias" ? " dias" : ""}`;

    doc.font("Helvetica-Bold").fontSize(11).fillColor("#105d54").text("CASA NOVA · COMPRADOR INTELIGENTE");
    doc.moveDown(0.5).fontSize(21).fillColor("#1e3039").text(titulo);
    doc.moveDown().font("Helvetica").fontSize(10).text(`Comparação: ${dados.id}`);
    doc.text(`Assinatura dos registros (SHA-256): ${dados.assinatura}`);
    doc.text(`Versão vigente: ${dados.versaoVigente ?? "Não informada"}`);
    doc.text(`V${dados.anterior.versao} recebida em ${data.format(new Date(dados.anterior.recebidaEm))}`);
    doc.text(`V${dados.atual.versao} recebida em ${data.format(new Date(dados.atual.recebidaEm))}`);

    tituloSecao("Mudanças entre as versões");
    if (!dados.alteracoes.length) doc.text("Nenhum campo alterado.");
    for (const campo of dados.alteracoes) {
      if (doc.y > 725) doc.addPage();
      doc.font("Helvetica-Bold").text(campo.campo, { continued: false });
      doc.font("Helvetica").text(`V${dados.anterior.versao}: ${formatar(campo.anterior, campo.unidade)}`);
      doc.text(`V${dados.atual.versao}: ${formatar(campo.atual, campo.unidade)}`);
      if (campo.delta !== null)
        doc.text(`Variação: ${campo.delta > 0 ? "+" : ""}${formatar(campo.delta, campo.unidade)}`);
      doc.moveDown(0.45);
    }

    tituloSecao("Evidências destacadas pela IA");
    if (dados.analise) {
      doc.text(`Modelo: ${dados.analise.modeloId} · Provedor: ${dados.analise.provedorId}`);
      doc.text(`Registrada em ${data.format(new Date(dados.analise.em))} · Responsável: ${dados.analise.autor}`);
      doc.text(`Análise: ${dados.analise.id}`);
      for (const codigo of dados.analise.destaques) {
        const campo = dados.alteracoes.find((c) => c.codigo === codigo);
        const anexo = dados.anexos.find((a) => a.codigo === codigo);
        const rotulo = campo?.campo ?? anexo?.atual?.nome ?? anexo?.anterior?.nome;
        if (rotulo) doc.text(`• ${rotulo} (${codigo})`);
      }
      if (!dados.analise.destaques.length) doc.text("A análise não registrou destaques.");
    } else {
      doc.text("Nenhuma análise de IA registrada para esta comparação.");
    }

    tituloSecao("Anexos por versão");
    const estados: Record<string, string> = {
      mantido: "Mantido",
      adicionado: "Adicionado",
      retirado: "Retirado da versão posterior",
      alterado: "Conteúdo alterado",
    };
    if (!dados.anexos.length) doc.text("Nenhum anexo nas duas versões.");
    for (const anexo of dados.anexos) {
      if (doc.y > 690) doc.addPage();
      doc.font("Helvetica-Bold").text(estados[anexo.estado] ?? anexo.estado);
      doc.font("Helvetica");
      for (const [versao, arquivo] of [
        [dados.anterior.versao, anexo.anterior],
        [dados.atual.versao, anexo.atual],
      ] as const) {
        if (!arquivo) continue;
        doc.text(`V${versao}: ${arquivo.nome}`);
        doc.text(`SHA-256: ${arquivo.hash}`);
      }
      doc.moveDown(0.45);
    }
    if (dados.anexos.length)
      doc.text("Arquivos originais incorporados neste PDF. Abra o painel Anexos do leitor de PDF para extraí-los.");

    tituloSecao("Registro da conferência da equipe");
    if (dados.aprovacao) {
      doc.text(`Conferência aprovada em ${data.format(new Date(dados.aprovacao.em))}`);
      doc.text(`Responsável: ${dados.aprovacao.autor}`);
      doc.text(`Registro: ${dados.aprovacao.id}`);
      doc.text(`Justificativa: ${dados.aprovacao.justificativa}`);
    } else {
      doc.text("Nenhuma conferência registrada para esta comparação.");
    }
    for (const arquivo of originais) doc.file(arquivo.bytes, { name: arquivo.nome, type: arquivo.mime });
    doc.end();
  });
}
