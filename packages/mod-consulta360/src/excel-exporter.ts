import { deflateRawSync, inflateRawSync } from "node:zlib";
import type { DossieConsulta360Completo } from "./tipos.ts";

/**
 * Exportador Corporativo de Planilhas Excel (.xlsx OpenXML nativo sem dependências externas)
 * Gera arquivo .xlsx estruturado em 6 abas temáticas (ZIP + OpenXML SpreadsheetML)
 * com estilos corporativos, larguras de coluna customizadas, mesclagem de cabeçalho e grade visível.
 */

function escaparXml(valor: unknown): string {
  // Remove caracteres de controle XML inválidos (exceto \t, \n, \r) antes de escapar entidades
  const limpo = Array.from(String(valor ?? ""))
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code === 0x09 || code === 0x0a || code === 0x0d || (code >= 0x20 && code <= 0xd7ff) || code >= 0xe000;
    })
    .join("");
  return limpo
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function colunaLetra(indiceZeroBased: number): string {
  let n = indiceZeroBased + 1;
  let col = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

interface ConfiguracaoAba {
  nome: string;
  largurasColunas: number[];
  mesclarTituloAteColuna?: string;
  linhas: Array<Array<string | number>>;
}

function gerarWorksheetXml(aba: ConfiguracaoAba): string {
  const colsXml = aba.largurasColunas
    .map((largura, idx) => `<col min="${idx + 1}" max="${idx + 1}" width="${largura}" customWidth="1"/>`)
    .join("");

  const temTituloMesclado = Boolean(aba.mesclarTituloAteColuna);

  const rowsXml = aba.linhas
    .map((celulas, rIdx) => {
      const rowNum = rIdx + 1;
      const ehTituloBanner = temTituloMesclado && rIdx === 0;
      const ehCabecalhoTabela = (temTituloMesclado && rIdx === 1) || (!temTituloMesclado && rIdx === 0);
      const estiloPadrao = ehTituloBanner ? 1 : ehCabecalhoTabela ? 2 : rIdx % 2 === 0 ? 3 : 0;
      const alturaAttr = ehTituloBanner
        ? ' ht="28" customHeight="1"'
        : ehCabecalhoTabela
          ? ' ht="22" customHeight="1"'
          : "";

      const cellsXml = celulas
        .map((valor, cIdx) => {
          const ref = `${colunaLetra(cIdx)}${rowNum}`;
          const sAttr = estiloPadrao > 0 ? ` s="${estiloPadrao}"` : "";
          if (typeof valor === "number" && Number.isFinite(valor)) {
            return `<c r="${ref}"${sAttr}><v>${valor}</v></c>`;
          }
          return `<c r="${ref}"${sAttr} t="inlineStr"><is><t>${escaparXml(valor)}</t></is></c>`;
        })
        .join("");
      return `<row r="${rowNum}"${alturaAttr}>${cellsXml}</row>`;
    })
    .join("");

  const mergeXml = aba.mesclarTituloAteColuna
    ? `<mergeCells count="1"><mergeCell ref="A1:${aba.mesclarTituloAteColuna}1"/></mergeCells>`
    : "";

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView showGridLines="1" workbookViewId="0"/></sheetViews>
  <cols>${colsXml}</cols>
  <sheetData>${rowsXml}</sheetData>
  ${mergeXml}
</worksheet>`;
}

function gerarStylesXml(): string {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="10"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
    <font><b/><sz val="13"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="5">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFF8FAFC"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFE2E8F0"/></left>
      <right style="thin"><color rgb="FFE2E8F0"/></right>
      <top style="thin"><color rgb="FFE2E8F0"/></top>
      <bottom style="thin"><color rgb="FFE2E8F0"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="4">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1"/>
  </cellXfs>
</styleSheet>`;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = CRC_TABLE[(crc ^ buf[i]!) & 0xff]! ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function empacotarZipStore(arquivos: Array<{ nome: string; dados: Buffer }>): Buffer {
  const locais: Buffer[] = [];
  const centrais: Buffer[] = [];
  let offset = 0;

  for (const arq of arquivos) {
    const nomeBuf = Buffer.from(arq.nome, "utf8");
    const dadosOriginais = arq.dados;
    const crc = crc32(dadosOriginais);
    const comprimido = deflateRawSync(dadosOriginais);
    const usarDeflate = comprimido.length < dadosOriginais.length;
    const metodo = usarDeflate ? 8 : 0;
    const dados = usarDeflate ? comprimido : dadosOriginais;

    const local = Buffer.alloc(30 + nomeBuf.length);
    local.writeUInt32LE(0x04034b50, 0); // PK\x03\x04
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(metodo, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(dados.length, 18);
    local.writeUInt32LE(dadosOriginais.length, 22);
    local.writeUInt16LE(nomeBuf.length, 26);
    local.writeUInt16LE(0, 28);
    nomeBuf.copy(local, 30);

    const central = Buffer.alloc(46 + nomeBuf.length);
    central.writeUInt32LE(0x02014b50, 0); // PK\x01\x02
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(metodo, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(dados.length, 20);
    central.writeUInt32LE(dadosOriginais.length, 24);
    central.writeUInt16LE(nomeBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    nomeBuf.copy(central, 46);

    locais.push(local, dados);
    centrais.push(central);
    offset += local.length + dados.length;
  }

  const centralBuf = Buffer.concat(centrais);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // PK\x05\x06
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(arquivos.length, 8);
  eocd.writeUInt16LE(arquivos.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...locais, centralBuf, eocd]);
}

/**
 * Lê cabeçalhos locais PK\x03\x04 de um pacote ZIP/XLSX e extrai cada arquivo XML em memória.
 */
export function extrairEntradasZipXlsx(zipBuffer: Buffer): Map<string, string> {
  const entradas = new Map<string, string>();
  const MAX_ENTRADAS = 64;
  const MAX_BYTES_ENTRADA = 5 * 1024 * 1024;
  const MAX_BYTES_TOTAL = 16 * 1024 * 1024;
  let bytesTotaisDescomprimidos = 0;
  let pos = 0;
  while (pos + 30 <= zipBuffer.length) {
    if (entradas.size >= MAX_ENTRADAS) {
      throw new Error("Limite máximo de entradas ZIP excedido.");
    }
    const assinatura = zipBuffer.readUInt32LE(pos);
    if (assinatura !== 0x04034b50) break;
    const metodoCompressao = zipBuffer.readUInt16LE(pos + 8);
    if (metodoCompressao !== 0 && metodoCompressao !== 8) {
      throw new Error(`Método de compressão ZIP não suportado: ${metodoCompressao}.`);
    }
    const tamanhoComprimido = zipBuffer.readUInt32LE(pos + 18);
    const tamanhoDescomprimido = zipBuffer.readUInt32LE(pos + 22);
    const tamanhoNome = zipBuffer.readUInt16LE(pos + 26);
    const tamanhoExtra = zipBuffer.readUInt16LE(pos + 28);
    if (tamanhoDescomprimido > MAX_BYTES_ENTRADA || tamanhoComprimido > MAX_BYTES_ENTRADA) {
      throw new Error("Entrada ZIP excede o limite de segurança permitido.");
    }
    const inicioNome = pos + 30;
    const inicioDados = inicioNome + tamanhoNome + tamanhoExtra;
    const fimDados = inicioDados + tamanhoComprimido;
    if (inicioNome > zipBuffer.length || inicioDados > zipBuffer.length || fimDados > zipBuffer.length) {
      throw new Error("Cabeçalho ZIP corrompido ou truncado.");
    }
    const nome = zipBuffer.subarray(inicioNome, inicioNome + tamanhoNome).toString("utf8");
    const fatiaComprimida = zipBuffer.subarray(inicioDados, fimDados);
    const bufDescomprimido =
      metodoCompressao === 8
        ? inflateRawSync(fatiaComprimida, { maxOutputLength: MAX_BYTES_ENTRADA })
        : fatiaComprimida;
    bytesTotaisDescomprimidos += bufDescomprimido.length;
    if (bytesTotaisDescomprimidos > MAX_BYTES_TOTAL) {
      throw new Error("Volume total descomprimido do ZIP excede o limite de segurança.");
    }
    entradas.set(nome, bufDescomprimido.toString("utf8"));
    pos = fimDados;
  }
  return entradas;
}

export async function gerarPlanilhaExcelDossie(
  dossieBruto: DossieConsulta360Completo | Record<string, unknown>,
): Promise<Buffer> {
  const d = dossieBruto as any;

  const linhasResumo: Array<Array<string | number>> = [
    ["DOSSIÊ PERICIAL CADASTRAL 360 & DILIGÊNCIA CORPORATIVA", ""],
    ["Campo / Indicador", "Valor / Informação Oficial"],
    ["Protocolo da Consulta", d.id || d.protocoloConsulta || "-"],
    ["Data e Hora da Emissão", d.geradoEm || d.consultadoEm || new Date().toISOString()],
    ["Titular Pesquisado", d.identificacao?.nomeCompletoOuRazaoSocial || d.identificacao?.nomeCompleto || "-"],
    ["Documento Oficial", d.identificacao?.documentoFormatado || d.identificacao?.documento || "-"],
    [
      "Situação Cadastral RFB",
      d.identificacao?.situacaoCadastral || d.identificacao?.situacaoCadastralRfb || "REGULAR",
    ],
    [
      "Município / UF",
      `${d.identificacao?.municipio || d.identificacao?.enderecos?.[0]?.cidade || "Tangará da Serra"}/${d.identificacao?.uf || d.identificacao?.enderecos?.[0]?.uf || "MT"}`,
    ],
    ["Score Geral 360 (0-1000)", `${d.scoreRisco?.scoreGeral ?? d.capacidadeCredito?.scoreKytto360 ?? 0} / 1000`],
    [
      "Renda Mensal Estimada",
      `R$ ${(d.empregoRenda?.rendaTotalMensalEstimada ?? (d.capacidadeCredito?.rendaEstimadaMensalCentavos ?? 0) / 100).toLocaleString("pt-BR")}`,
    ],
    [
      "Patrimônio Estimado",
      `R$ ${(d.quadroSocietario?.patrimonioSocietarioEstimado ?? (d.capacidadeCredito?.patrimonioLiquidoEstimadoCentavos ?? 0) / 100).toLocaleString("pt-BR")}`,
    ],
    [
      "Capacidade Mensal Recomendada",
      `R$ ${(d.capacidadePagamento?.parcelaMaximaMensalRecomendada ?? (d.capacidadeCredito?.limiteMensalLocacaoRecomendadoCentavos ?? 0) / 100).toLocaleString("pt-BR")}`,
    ],
    [
      "Limite Financiamento Imobiliário",
      `R$ ${(d.capacidadePagamento?.limiteMaximoFinanciamentoImobiliario ?? (d.capacidadeCredito?.limiteFinanciamentoImobiliarioSugeridoCentavos ?? 0) / 100).toLocaleString("pt-BR")}`,
    ],
    ["Total de Empresas no QSA", String(d.quadroSocietario?.totalEmpresasAtivas ?? d.societarioQsa?.length ?? 0)],
    ["Total de Processos Judiciais", String(d.processosJudiciais?.totalProcessos ?? d.processos?.length ?? 0)],
    ["Total de Protestos em Cartório", String(d.protestosCartorio?.totalProtestosAtivos ?? d.protestos?.length ?? 0)],
    ["Hash Criptográfico SHA-256", d.hashIntegridade || d.conformidadeLgpd?.hashIntegridadeSha256 || "-"],
    ["Parecer Executivo IA", d.analiseIaGcp?.resumoExecutivo || d.sinteseIaGcp?.resumoExecutivoDiligencia || "-"],
  ];

  const participacoes = d.quadroSocietario?.participacoes || d.societarioQsa || [];
  const linhasSoc: Array<Array<string | number>> = [
    ["CNPJ", "Razão Social", "Nome Fantasia", "Qualificação", "Participação (%)", "Situação"],
    ...participacoes.map((p: any) => [
      p.cnpjFormatado || p.cnpjEmpresa || "-",
      p.razaoSocial || "-",
      p.nomeFantasia || "-",
      p.qualificacaoSocio || "-",
      p.percentualParticipacao ?? p.participacaoCapitalPercentual ?? 0,
      p.situacaoCadastral || p.situacaoCadastralEmpresa || "ATIVA",
    ]),
  ];

  const processos = d.processosJudiciais?.processos || d.processos || [];
  const linhasProc: Array<Array<string | number>> = [
    ["Número CNJ", "Tribunal", "Classe Processual", "Assunto", "Polo", "Situação"],
    ...(processos.length > 0
      ? processos.map((proc: any) => [
          proc.numeroCnj || proc.numeroProcesso || "-",
          proc.tribunal || "-",
          proc.classeProcessual || proc.classe || "-",
          proc.assuntoPrincipal || proc.assunto || "-",
          proc.polo || "-",
          proc.status || proc.situacao || "-",
        ])
      : [["NENHUM PROCESSO JUDICIAL ATIVO IDENTIFICADO NO DATAJUD", "-", "-", "-", "-", "-"]]),
  ];

  const vinculos = d.empregoRenda?.vinculos || (Array.isArray(d.empregoRenda) ? d.empregoRenda : []);
  const linhasEmp: Array<Array<string | number>> = [
    ["Empregador", "CNPJ", "Cargo", "Admissão", "Remuneração Estimada (R$)", "Fonte"],
    ...vinculos.map((v: any) => [
      v.empregadorRazaoSocial || v.razaoSocialEmpregador || "-",
      v.empregadorCnpj || v.cnpjEmpregador || "-",
      v.cargoOcupacao || v.cargo || "-",
      v.dataAdmissao || "-",
      v.remuneracaoEstimadaMensal ?? (v.salarioEstimadoCentavos ?? 0) / 100,
      v.fonteRegistro || v.fonte || "-",
    ]),
  ];

  const nosGrafo = d.grafoRelacionamentos?.nos || d.grafo?.nos || [];
  const linhasGrafo: Array<Array<string | number>> = [
    ["ID do Nó", "Entidade / Rótulo", "Tipo", "Grau de Distância"],
    ...nosGrafo.map((n: any) => [
      n.id || "-",
      n.rotulo || "-",
      n.tipo || "-",
      n.grauDistancia === 0 ? "Titular (Raiz)" : `${n.grauDistancia ?? 1}º Grau`,
    ]),
  ];

  const linhasEsg: Array<Array<string | number>> = [
    ["Indicador / Base Oficial", "Status Verificado", "Observação"],
    [
      "CEIS (Empresas Inidôneas e Suspensas - CGU)",
      d.esgCompliance?.constaCeis ? "CONSTA REGISTRO" : "NADA CONSTA",
      "Portal da Transparência Federal",
    ],
    [
      "CNEP (Cadastro Nacional de Empresas Punidas)",
      d.esgCompliance?.constaCnep ? "CONSTA REGISTRO" : "NADA CONSTA",
      "Lei Anticorrupção 12.846/2013",
    ],
    [
      "Lista Suja do Trabalho Escravo (MTE)",
      d.esgCompliance?.constaListaTrabalhoEscravoMte ? "CONSTA REGISTRO" : "NADA CONSTA",
      "Ministério do Trabalho e Emprego",
    ],
  ];

  const abas: ConfiguracaoAba[] = [
    {
      nome: "Resumo Executivo",
      largurasColunas: [36, 68],
      mesclarTituloAteColuna: "B",
      linhas: linhasResumo,
    },
    {
      nome: "Societário & QSA",
      largurasColunas: [22, 42, 30, 26, 18, 16],
      linhas: linhasSoc,
    },
    {
      nome: "Processos & Jurídico",
      largurasColunas: [28, 16, 28, 36, 16, 20],
      linhas: linhasProc,
    },
    {
      nome: "Emprego & Renda",
      largurasColunas: [38, 22, 28, 16, 24, 24],
      linhas: linhasEmp,
    },
    {
      nome: "Grafo & Relacionamentos",
      largurasColunas: [24, 42, 20, 22],
      linhas: linhasGrafo,
    },
    {
      nome: "ESG & Sanções",
      largurasColunas: [46, 24, 38],
      linhas: linhasEsg,
    },
  ];

  const sheetsManifest = abas
    .map((aba, idx) => `<sheet name="${escaparXml(aba.nome)}" sheetId="${idx + 1}" r:id="rId${idx + 1}"/>`)
    .join("");

  const workbookXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>${sheetsManifest}</sheets>
</workbook>`;

  const relsSheets = abas
    .map(
      (_, idx) =>
        `<Relationship Id="rId${idx + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx + 1}.xml"/>`,
    )
    .join("");
  const relStyles = `<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>`;

  const workbookRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  ${relsSheets}
  ${relStyles}
</Relationships>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

  const overridesSheets = abas
    .map(
      (_, idx) =>
        `<Override PartName="/xl/worksheets/sheet${idx + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join("");

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
  ${overridesSheets}
</Types>`;

  const entradasZip: Array<{ nome: string; dados: Buffer }> = [
    { nome: "[Content_Types].xml", dados: Buffer.from(contentTypesXml, "utf8") },
    { nome: "_rels/.rels", dados: Buffer.from(rootRelsXml, "utf8") },
    { nome: "xl/workbook.xml", dados: Buffer.from(workbookXml, "utf8") },
    { nome: "xl/_rels/workbook.xml.rels", dados: Buffer.from(workbookRelsXml, "utf8") },
    { nome: "xl/styles.xml", dados: Buffer.from(gerarStylesXml(), "utf8") },
    ...abas.map((aba, idx) => ({
      nome: `xl/worksheets/sheet${idx + 1}.xml`,
      dados: Buffer.from(gerarWorksheetXml(aba), "utf8"),
    })),
  ];

  return empacotarZipStore(entradasZip);
}
