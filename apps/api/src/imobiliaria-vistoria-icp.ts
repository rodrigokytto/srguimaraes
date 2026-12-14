import {
  type CertificadoCarregado,
  carregarCertificado,
  type InfoCertificado,
  PDFDocument,
  type PDFFont,
  rgb,
  StandardFonts,
  selarPdf,
} from "@plataforma/mod-documentos";
import type { ComparativoImagensResultado } from "./imobiliaria-operacao-regras.ts";
import { sha256 } from "./imobiliaria-operacao-regras.ts";

export interface FotoVistoriaIcp {
  id: string;
  legenda?: string;
  hashSha256: string;
  enviadoPor?: "vistoriador" | "cliente";
}

export interface ComodoVistoriaIcp {
  nome: string;
  estadoGeral: string;
  paredesPintura?: string;
  pisoRodape?: string;
  tetoForro?: string;
  portasFechaduras?: string;
  esquadriasJanelas?: string;
  eletrica?: string;
  hidraulica?: string;
  observacoes?: string;
  fotos: FotoVistoriaIcp[];
}

export interface AssinaturaVistoriaIcp {
  papel: string;
  nome: string;
  dataHora: string;
  hashConteudo: string;
  ip?: string | null;
  meio: string;
}

export interface VistoriaParaLaudoIcp {
  id: string;
  protocolo: string;
  tipoVistoria: string;
  imovelCodigo: string;
  imovelTitulo: string;
  dataHora: string;
  vistoriadorNome: string;
  locatarioNome: string;
  locadorNome: string;
  medidores: {
    energiaUc: string | null;
    energiaLeituraKwh: number | null;
    aguaHidrometro: string | null;
    aguaLeituraM3: number | null;
  };
  comodos: ComodoVistoriaIcp[];
  status: string;
  assinaturas: AssinaturaVistoriaIcp[];
  laudoIa?: {
    escoreGeral: number;
    parecerGeral: string;
    totalAvarias: number;
  } | null;
}

export interface ContestacaoIcp {
  comodoNome: string;
  relato: string;
  status: string;
  parecerImobiliaria?: string;
}

/**
 * Certificado A1 da empresa vindo do ambiente (DOCUMENTOS_CERT_P12_B64 e DOCUMENTOS_CERT_SENHA). Sem ele (ou se
 * não abrir), devolve null: nunca assina com certificado de teste autoassinado.
 */
export function obterCertificadoIcpPadrao(): CertificadoCarregado | null {
  if (!process.env.DOCUMENTOS_CERT_P12_B64 || !process.env.DOCUMENTOS_CERT_SENHA) return null;
  try {
    return carregarCertificado(process.env.DOCUMENTOS_CERT_P12_B64, process.env.DOCUMENTOS_CERT_SENHA);
  } catch {
    return null;
  }
}

/** Registro da assinatura do laudo: o que de fato foi feito e o que falta. */
export interface AssinaturaLaudoVistoria {
  seladoEm: string;
  assinatura: "pades_certificado" | "eletronica_simples";
  /** Indício nominal do certificado (emissor ICP-Brasil); sem certificado, false. */
  icpBrasil: boolean;
  titular: string;
  emissor: string;
  numeroSerie: string;
  padrao: string;
  hashPdf: string;
  /** Sempre false: não há carimbo do tempo de uma ACT (RFC 3161) ligado. */
  carimboTempoRfc3161: false;
  pendencias: string[];
}

/**
 * Assina o laudo: com o certificado da empresa, sela o PDF (PAdES); sem certificado, assinatura eletrônica
 * simples (Lei 14.063/2020): o SHA-256 do PDF mais a trilha de assinaturas já gravada na vistoria.
 */
export async function assinarLaudoVistoria(
  pdfBytes: Uint8Array,
  cert: CertificadoCarregado | null,
  protocolo: string,
  agora: Date,
): Promise<{ pdf: Uint8Array; registro: AssinaturaLaudoVistoria }> {
  const semCarimbo = "Carimbo do tempo (RFC 3161) não configurado.";
  if (!cert) {
    return {
      pdf: pdfBytes,
      registro: {
        seladoEm: agora.toISOString(),
        assinatura: "eletronica_simples",
        icpBrasil: false,
        titular: "Sem certificado digital",
        emissor: "—",
        numeroSerie: "—",
        padrao: "Assinatura eletrônica simples (Lei 14.063/2020): SHA-256 do laudo e trilha de assinaturas",
        hashPdf: sha256(Buffer.from(pdfBytes)),
        carimboTempoRfc3161: false,
        pendencias: [
          "Certificado A1 da empresa não configurado (DOCUMENTOS_CERT_P12_B64 e DOCUMENTOS_CERT_SENHA): sem ele não há selo PAdES nem ICP-Brasil.",
          semCarimbo,
        ],
      },
    };
  }
  const selo = await selarLaudoVistoriaIcp(pdfBytes, cert, protocolo);
  const icp = !!selo.infoCert.icpBrasil;
  return {
    pdf: selo.pdfAssinado,
    registro: {
      seladoEm: agora.toISOString(),
      assinatura: "pades_certificado",
      icpBrasil: icp,
      titular: selo.infoCert.titular,
      emissor: selo.infoCert.emissor,
      numeroSerie: selo.infoCert.numeroSerie,
      padrao: icp
        ? "PAdES com certificado A1 ICP-Brasil da empresa"
        : "PAdES com certificado digital da empresa (emissor fora da ICP-Brasil)",
      hashPdf: selo.hashPdf,
      carimboTempoRfc3161: false,
      pendencias: icp ? [semCarimbo] : ["O certificado configurado não é da ICP-Brasil.", semCarimbo],
    },
  };
}

/**
 * Como o selo é descrito no PDF e na vistoria. Sem certificado da cadeia ICP-Brasil no cofre, o laudo sai assinado
 * com certificado de teste e diz isso: não há carimbo de tempo nem validade jurídica de assinatura qualificada.
 */
export function descricaoSelo(info: { icpBrasil: boolean }) {
  return info.icpBrasil
    ? {
        padrao: "PAdES / ICP-Brasil A1",
        rodape: "Assinatura Digital ICP-Brasil (PAdES) / Lei 14.063/2020 e Lei 8.245/1991",
        motivo: "com Assinatura Digital ICP-Brasil",
      }
    : {
        padrao: "Assinatura de homologação (certificado de teste)",
        rodape: "Assinatura de homologação com certificado de teste, sem validade ICP-Brasil",
        motivo: "com assinatura de homologação (certificado de teste, sem validade ICP-Brasil)",
      };
}

/** Gera o PDF do Laudo de Vistoria em A4. */
export async function gerarPdfLaudoVistoria(
  v: VistoriaParaLaudoIcp,
  contestacoes: ContestacaoIcp[] = [],
  comparativo?: ComparativoImagensResultado | null,
  _selo: { icpBrasil: boolean } = { icpBrasil: false },
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Laudo de Vistoria ${v.protocolo}`);
  doc.setProducer("Casa Nova Imóveis - Plataforma Domus");
  doc.setCreator("Plataforma Domus · Vistorias");

  const normal = await doc.embedFont(StandardFonts.Helvetica);
  const negrito = await doc.embedFont(StandardFonts.HelveticaBold);
  const mono = await doc.embedFont(StandardFonts.Courier);

  const [L, A, M] = [595.28, 841.89, 40];
  let pg = doc.addPage([L, A]);
  let y = A - M;

  const quebrarTexto = (texto: string, font: PDFFont, size: number, maxW: number): string[] => {
    const limpo = texto.replace(/[^\n\r\t\x20-\x7E\xA0-\xFF]/g, "");
    const res: string[] = [];
    for (const linha of limpo.split("\n")) {
      let cur = "";
      for (const w of linha.split(/\s+/)) {
        const test = cur ? `${cur} ${w}` : w;
        if (font.widthOfTextAtSize(test, size) > maxW && cur) {
          res.push(cur);
          cur = w;
        } else cur = test;
      }
      res.push(cur);
    }
    return res;
  };

  const checkPage = (necessario = 40) => {
    if (y < M + necessario) {
      pg = doc.addPage([L, A]);
      y = A - M;
      desenharCabecalho();
    }
  };

  const desenharCabecalho = () => {
    pg.drawRectangle({ x: M, y: A - 28, width: L - 2 * M, height: 4, color: rgb(0, 0.45, 0.65) });
    pg.drawText("CASA NOVA IMÓVEIS · LAUDO DE VISTORIA IMOBILIÁRIA", {
      x: M,
      y: A - 22,
      size: 9,
      font: negrito,
      color: rgb(0.2, 0.2, 0.2),
    });
  };

  desenharCabecalho();

  // Título
  pg.drawText(`LAUDO DE VISTORIA DE ${v.tipoVistoria.toUpperCase()} · ${v.protocolo}`, {
    x: M,
    y,
    size: 13,
    font: negrito,
    color: rgb(0, 0.35, 0.55),
  });
  y -= 20;

  // Metadados
  const meta = [
    `Imóvel: ${v.imovelCodigo} — ${v.imovelTitulo}`,
    `Data da Inspeção: ${new Date(v.dataHora).toLocaleString("pt-BR")}`,
    `Vistoriador Técnico: ${v.vistoriadorNome}`,
    `Locatário: ${v.locatarioNome} | Locador: ${v.locadorNome}`,
    `Energia: UC ${v.medidores.energiaUc || "—"} (Leitura: ${v.medidores.energiaLeituraKwh ?? "—"} kWh) | Água: Hidrômetro ${v.medidores.aguaHidrometro || "—"} (Leitura: ${v.medidores.aguaLeituraM3 ?? "—"} m³)`,
    `Status Operacional: ${v.status.toUpperCase()}`,
  ];
  for (const m of meta) {
    checkPage(16);
    pg.drawText(m, { x: M, y, size: 8.5, font: normal, color: rgb(0.25, 0.25, 0.25) });
    y -= 13;
  }
  y -= 8;

  // Resumo automático por regras (não analisa as fotos)
  if (v.laudoIa) {
    checkPage(60);
    pg.drawRectangle({ x: M, y: y - 36, width: L - 2 * M, height: 42, color: rgb(0.95, 0.97, 0.99) });
    pg.drawText("RESUMO AUTOMÁTICO POR REGRAS (ESTADO E ANOTAÇÕES; FOTOS NÃO ANALISADAS):", {
      x: M + 8,
      y: y - 2,
      size: 9,
      font: negrito,
      color: rgb(0.1, 0.3, 0.5),
    });
    pg.drawText(
      `Nota sugerida: ${v.laudoIa.escoreGeral}/10 | Apontamentos: ${v.laudoIa.totalAvarias} (a confirmar pelo vistoriador)`,
      {
        x: M + 8,
        y: y - 14,
        size: 8.5,
        font: negrito,
        color: rgb(0.2, 0.2, 0.2),
      },
    );
    const linhasParecer = quebrarTexto(v.laudoIa.parecerGeral, normal, 8, L - 2 * M - 16);
    for (const [idx, lp] of linhasParecer.slice(0, 2).entries()) {
      pg.drawText(lp, { x: M + 8, y: y - 25 - idx * 10, size: 8, font: normal, color: rgb(0.3, 0.3, 0.3) });
    }
    y -= 50;
  }

  // Seção de Comparativo
  if (comparativo) {
    checkPage(50);
    pg.drawRectangle({ x: M, y: y - 28, width: L - 2 * M, height: 34, color: rgb(0.96, 0.98, 0.96) });
    pg.drawText(
      `COMPARATIVO DO ESTADO REGISTRADO (ENTRADA ${comparativo.vistoriaEntradaProtocolo} VS SAÍDA ${comparativo.vistoriaSaidaProtocolo}):`,
      {
        x: M + 8,
        y: y - 2,
        size: 9,
        font: negrito,
        color: rgb(0.1, 0.45, 0.2),
      },
    );
    pg.drawText(
      `Ambientes Conformes: ${comparativo.comodosConformes} | Novas Avarias: ${comparativo.comodosComAvariasNovas}`,
      {
        x: M + 8,
        y: y - 13,
        size: 8.5,
        font: negrito,
        color: rgb(0.2, 0.2, 0.2),
      },
    );
    pg.drawText(comparativo.parecerGeralPericial, {
      x: M + 8,
      y: y - 23,
      size: 8,
      font: normal,
      color: rgb(0.3, 0.3, 0.3),
    });
    y -= 40;
  }

  // Cômodos e Fotos
  checkPage(30);
  pg.drawText("DESCRIÇÃO DETALHADA DOS AMBIENTES E LAUDO FOTOGRÁFICO:", {
    x: M,
    y,
    size: 10,
    font: negrito,
    color: rgb(0, 0.35, 0.55),
  });
  y -= 16;

  for (const c of v.comodos) {
    checkPage(40);
    pg.drawText(`• ${c.nome.toUpperCase()} — Estado: ${c.estadoGeral}`, {
      x: M,
      y,
      size: 9,
      font: negrito,
      color: rgb(0.15, 0.15, 0.15),
    });
    y -= 12;

    const detalhes = [
      c.paredesPintura ? `Paredes/Pintura: ${c.paredesPintura}` : null,
      c.pisoRodape ? `Piso/Rodapé: ${c.pisoRodape}` : null,
      c.tetoForro ? `Teto/Forro: ${c.tetoForro}` : null,
      c.portasFechaduras ? `Portas/Fechaduras: ${c.portasFechaduras}` : null,
      c.esquadriasJanelas ? `Esquadrias: ${c.esquadriasJanelas}` : null,
      c.eletrica ? `Elétrica: ${c.eletrica}` : null,
      c.hidraulica ? `Hidráulica: ${c.hidraulica}` : null,
      c.observacoes ? `Observações: ${c.observacoes}` : null,
    ].filter(Boolean);

    for (const d of detalhes) {
      checkPage(14);
      pg.drawText(`  - ${d}`, { x: M + 10, y, size: 8, font: normal, color: rgb(0.3, 0.3, 0.3) });
      y -= 11;
    }

    if (c.fotos.length > 0) {
      checkPage(16);
      pg.drawText(`  Fotografias anexadas (${c.fotos.length}):`, {
        x: M + 10,
        y,
        size: 8,
        font: negrito,
        color: rgb(0.2, 0.4, 0.5),
      });
      y -= 11;
      for (const f of c.fotos) {
        checkPage(14);
        const autor = f.enviadoPor === "cliente" ? "[Enviada pelo Cliente]" : "[Vistoriador]";
        const textoFoto = `    * ${autor} ${f.legenda || "Registro"} (SHA-256: ${f.hashSha256.slice(0, 20)}...)`;
        pg.drawText(textoFoto, { x: M + 14, y, size: 7.5, font: mono, color: rgb(0.35, 0.35, 0.35) });
        y -= 10;
      }
    }
    y -= 6;
  }

  // Contestações
  if (contestacoes.length > 0) {
    checkPage(40);
    pg.drawText("CONTESTAÇÕES DO LOCATÁRIO:", {
      x: M,
      y,
      size: 10,
      font: negrito,
      color: rgb(0.7, 0.2, 0.1),
    });
    y -= 14;
    for (const c of contestacoes) {
      checkPage(24);
      pg.drawText(`• ${c.comodoNome} (${c.status.toUpperCase()}): ${c.relato}`, {
        x: M,
        y,
        size: 8,
        font: normal,
        color: rgb(0.2, 0.2, 0.2),
      });
      y -= 10;
      if (c.parecerImobiliaria) {
        pg.drawText(`  Parecer da Imobiliária: ${c.parecerImobiliaria}`, {
          x: M + 10,
          y,
          size: 7.5,
          font: normal,
          color: rgb(0.35, 0.35, 0.35),
        });
        y -= 10;
      }
    }
    y -= 6;
  }

  // Assinaturas e Manifesto
  checkPage(50);
  pg.drawText("ASSINATURAS E MANIFESTO DE CONFORMIDADE:", {
    x: M,
    y,
    size: 10,
    font: negrito,
    color: rgb(0, 0.35, 0.55),
  });
  y -= 16;
  if (v.assinaturas.length === 0) {
    pg.drawText("Nenhuma assinatura eletrônica registrada até o momento.", {
      x: M,
      y,
      size: 8.5,
      font: normal,
      color: rgb(0.4, 0.4, 0.4),
    });
    y -= 14;
  } else {
    for (const a of v.assinaturas) {
      checkPage(24);
      pg.drawText(`• ${a.papel.toUpperCase()}: ${a.nome}`, { x: M, y, size: 8.5, font: negrito });
      y -= 10;
      pg.drawText(
        `  Registrado em: ${new Date(a.dataHora).toLocaleString("pt-BR")} | Meio: ${a.meio} | IP: ${a.ip || "N/D"}`,
        {
          x: M,
          y,
          size: 7.5,
          font: normal,
          color: rgb(0.3, 0.3, 0.3),
        },
      );
      y -= 10;
      pg.drawText(`  Hash do Conteúdo: ${a.hashConteudo}`, {
        x: M,
        y,
        size: 6.5,
        font: mono,
        color: rgb(0.4, 0.4, 0.4),
      });
      y -= 13;
    }
  }

  // Rodapé em todas as páginas
  for (const p of doc.getPages()) {
    p.drawText(`Laudo de Vistoria · ${v.protocolo} · Integridade por SHA-256 · Lei 14.063/2020 e Lei 8.245/1991`, {
      x: M,
      y: 15,
      size: 7,
      font: normal,
      color: rgb(0.4, 0.4, 0.4),
    });
  }

  return await doc.save({ useObjectStreams: false });
}

/** Sela o PDF do laudo (PAdES) com o certificado da empresa. */
async function selarLaudoVistoriaIcp(
  pdfBytes: Uint8Array,
  cert: CertificadoCarregado,
  protocolo: string,
): Promise<{ pdfAssinado: Uint8Array; hashPdf: string; infoCert: InfoCertificado }> {
  const assinado = await selarPdf(pdfBytes, cert, {
    motivo: `Laudo de Vistoria de Imóvel ${protocolo}`,
    local: "Tangará da Serra - MT",
    contato: "https://guimaraes.kytto.com.br/validar",
  });
  return {
    pdfAssinado: assinado,
    hashPdf: sha256(Buffer.from(assinado)),
    infoCert: cert.info,
  };
}
