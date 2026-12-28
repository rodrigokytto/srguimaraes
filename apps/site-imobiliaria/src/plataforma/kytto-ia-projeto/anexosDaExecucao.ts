import { prepararImagemOcr, reconhecerImagemLocal } from "../../lib/ocr-local";

const escopoAnexos = [
  [
    "EF-01",
    "ARQUITETURA",
    "Planta baixa cotada",
    "Cotas, níveis, paredes, vãos e quadro de áreas",
    "Base em escala e conferência das medidas e dos níveis",
  ],
  [
    "EF-02",
    "ARQUITETURA",
    "Planta de layout",
    "Ambientes, mobiliário, circulação, acessos e suíte quando prevista",
    "Layout e medidas aprovados",
  ],
  [
    "EF-03",
    "ARQUITETURA",
    "Detalhes e ampliações",
    "Ampliações, encontros e elementos especiais aplicáveis",
    "Detalhes construtivos definidos e aplicabilidade de elementos como pérgolas",
  ],
  [
    "EF-04",
    "ARQUITETURA",
    "Planta de cobertura",
    "Limites, caimentos, níveis e drenagem de cobertura",
    "Geometria, níveis e sistema de cobertura definidos",
  ],
  [
    "EF-05",
    "ARQUITETURA",
    "Cortes e fachadas",
    "Cortes, elevações, alturas e materiais externos",
    "Altimetria, vistas e níveis confirmados",
  ],
  [
    "ARQ-102",
    "ARQUITETURA",
    "Caixilhos e esquadrias",
    "Quadro por código, dimensões, peitoril, material e quantidade",
    "Medidas dos vãos, tipo e acabamento das esquadrias",
  ],
  [
    "ARQ-103",
    "ESPECIFICACOES",
    "Ar-condicionado",
    "Posição de unidades, pontos, drenos e interferências",
    "Cargas térmicas, equipamentos e rotas compatibilizadas",
  ],
  [
    "ARQ-104",
    "ELETRICO",
    "Tomadas e pontos de força",
    "Pontos por ambiente, identificação, alturas e equipamentos",
    "Layout, requisitos dos equipamentos e pontos aprovados",
  ],
  [
    "ARQ-105",
    "ELETRICO",
    "Interruptores e comandos",
    "Locação, alturas e vínculo com grupos de iluminação",
    "Vínculo entre comandos e luminárias e alturas aprovadas",
  ],
  [
    "ARQ-108",
    "ACABAMENTOS",
    "Paginação de parede",
    "Vistas, alturas, modulação, juntas e arremates",
    "Medidas de parede e especificação dos revestimentos",
  ],
  [
    "LUM-01",
    "LUMINOTECNICO",
    "Planta de iluminação",
    "Locação, simbologia e grupos de acendimento",
    "Forro, layout e distribuição de luz aprovados",
  ],
  [
    "LUM-02",
    "LUMINOTECNICO",
    "Caderno de luminárias",
    "Ficha por código, características e aplicação",
    "Luminárias e características técnicas aprovadas",
  ],
  [
    "ELE-01",
    "ELETRICO",
    "Projeto elétrico",
    "Circuitos, quadro de cargas, diagrama e proteções",
    "Cargas, alimentação, dimensionamento e revisão do responsável técnico",
  ],
  [
    "ARQ-107",
    "ACABAMENTOS",
    "Paginação de pisos",
    "Modulação, sentido, juntas, transições, filetes, soleiras e quantitativos",
    "Cotas, níveis, especificações e modulação dos pisos",
  ],
  [
    "ARQ-110",
    "ACABAMENTOS",
    "Paginação de teto e forro",
    "Níveis, materiais, recortes, juntas, sancas e interferências com luminárias",
    "Pé-direito, modulação e compatibilização de forro e instalações",
  ],
  [
    "REV-01",
    "ACABAMENTOS",
    "Caderno de revestimentos",
    "Plantas e vistas por ambiente, materiais, alturas, juntas e áreas de aplicação",
    "Acabamentos e especificações aprovados e medidas das faces de aplicação",
  ],
  [
    "HID-01",
    "HIDROSSANITARIO",
    "Planta de água e pontos de consumo",
    "Água fria e quente quando aplicável, pontos, registros e diâmetros",
    "Disponibilidade de água, aparelhos, traçados e dimensionamento",
  ],
  [
    "HID-02",
    "HIDROSSANITARIO",
    "Esgoto, ventilação e águas pluviais",
    "Ramais, prumadas, caixas, caimentos e destino das redes",
    "Cotas de saída, declividades e condições das ligações",
  ],
  [
    "HID-03",
    "HIDROSSANITARIO",
    "Reservação, isométricos e detalhes hidráulicos",
    "Alimentação, reservação, registros, peças e detalhes de montagem",
    "Capacidade e nível do reservatório, traçados compatibilizados e revisão técnica",
  ],
  [
    "EST-01",
    "ESTRUTURAL",
    "Estrutura",
    "Lajes, vigas, pilares e armaduras",
    "Cargas, vãos, materiais e dimensionamento estrutural",
  ],
  [
    "FUN-01",
    "ESTRUTURAL",
    "Fundações",
    "Locação, níveis, seções e detalhes de fundação",
    "Sondagem, cargas e solução de fundação revisada",
  ],
  [
    "GEO-01",
    "ESTRUTURAL",
    "Sondagem e geotecnia",
    "Locação dos furos, perfil do solo e nível de água",
    "Laudo de sondagem e parecer geotécnico",
  ],
] as const;

export interface EvidenciaPeca {
  codigo: string;
  arquivo: string;
  pagina?: number;
  leitura: string;
  origem?: "texto-pdf" | "ocr-imagem" | "quadro-conferido";
}

const rotulosEvidencia = {
  "texto-pdf": "Texto localizado no PDF",
  "ocr-imagem": "Texto lido por OCR na imagem",
  "quadro-conferido": "Quadro e chamadas conferidos",
  ia: "Leitura da IA",
};

export function gerarAnexosPreliminares(evidencias: readonly EvidenciaPeca[] = []) {
  return escopoAnexos.map(([codigo, disciplina, titulo, escopo, dependencia]) => {
    const fontes = evidencias.filter((evidencia) => evidencia.codigo === codigo);
    return [
      codigo,
      disciplina,
      titulo,
      [
        fontes.length
          ? "Situação: informação identificada na fonte, pendente de conferência técnica."
          : "Situação: informação da peça não identificada na fonte.",
        ...new Set(
          fontes.map(
            ({ arquivo, pagina, leitura, origem }) =>
              `${rotulosEvidencia[origem ?? "ia"]} em ${arquivo}${pagina ? `, página indicada ${pagina}` : ""}: ${leitura}`,
          ),
        ),
        `Conteúdo previsto: ${escopo}.`,
        `Dados a confirmar: ${dependencia}.`,
      ].join("\n\n"),
    ] as const;
  });
}

export const anexosPreliminares = gerarAnexosPreliminares();

export function conferirAnexosDaExecucao(anexos: readonly { id: string; codigo: string }[], idExecucao: string) {
  const codigos = new Set(anexos.map(({ codigo }) => codigo));
  const faltantes = escopoAnexos.filter(([codigo]) => !codigos.has(codigo)).map(([codigo]) => codigo);
  if (faltantes.length) {
    throw new Error(`Pacote incompleto. Reprocesse a planta para gerar as peças ${faltantes.join(", ")}.`);
  }
  if (anexos.length !== escopoAnexos.length || anexos.some(({ id, codigo }) => id !== `${idExecucao}-${codigo}`)) {
    throw new Error("O pacote contém peças repetidas ou de outra execução. Reprocesse a planta.");
  }
}

const titulosPeca: Record<string, RegExp> = {
  "EF-01": /planta baixa|\bPB\s*-\s*ambienta[çc][ãa]o/i,
  "EF-02": /planta de layout|\bPB\s*-\s*ambienta[çc][ãa]o/i,
  "EF-03": /detalhes e amplia[çc][õo]es/i,
  "EF-04": /planta de cobertura/i,
  "EF-05": /\bcorte\s+[a-z](?:\s*-\s*[a-z]|[a-z])?\b|fachada frontal/i,
  "ARQ-102": /quadro (?:de )?esquadrias/i,
  "ARQ-103": /planta de (?:climatiza[çc][ãa]o|ar-condicionado)/i,
  "ARQ-104": /planta de tomadas/i,
  "ARQ-105": /planta de interruptores/i,
  "ARQ-108": /pagina[çc][ãa]o de paredes?/i,
  "LUM-01": /planta de ilumina[çc][ãa]o/i,
  "LUM-02": /caderno de lumin[áa]rias/i,
  "ELE-01": /diagrama unifilar|quadro de cargas/i,
  "ARQ-107": /pagina[çc][ãa]o de pisos?/i,
  "ARQ-110": /planta de forro|pagina[çc][ãa]o de tetos?/i,
  "REV-01": /caderno de revestimentos/i,
  "HID-01": /planta de [áa]gua (?:fria|quente)/i,
  "HID-02": /planta de esgoto|planta de [áa]guas pluviais/i,
  "HID-03": /isom[ée]trico hidr[áa]ulico|detalhe do reservat[óo]rio/i,
  "EST-01": /planta de formas|detalhamento de armaduras/i,
  "FUN-01": /planta de funda[çc][õo]es|loca[çc][ãa]o de funda[çc][õo]es/i,
  "GEO-01": /perfil de sondagem|relat[óo]rio de sondagem/i,
};

export function identificarEvidenciasNaPrancha(
  textoBruto: string,
  arquivo: string,
  origem: "texto-pdf" | "ocr-imagem",
  pagina?: number,
): EvidenciaPeca[] {
  const texto = (
    origem === "ocr-imagem" ? textoBruto.replace(/(\d+[,.]\d+\s*)m[?ê](?=\s|$)/gi, "$1m²") : textoBruto
  ).replace(/\s+/g, " ");
  const evidencias: EvidenciaPeca[] = [];
  for (const [codigo, titulo] of Object.entries(titulosPeca)) {
    const leitura = texto.match(titulo)?.[0];
    if (leitura) evidencias.push({ codigo, arquivo, pagina, leitura, origem });
  }

  // As cotas de área são transcritas com seu rótulo. Não converter área útil em área construída.
  const areas = texto.matchAll(
    /(?<!\p{L})[áa]rea (?:total constru[íi]da|constru[íi]da|do terreno|perme[áa]vel)\s*[:=]?\s*\d+(?:[,.]\d+)?\s*m[²2]/giu,
  );
  for (const [leitura] of areas) {
    evidencias.push({ codigo: "EF-01", arquivo, pagina, leitura, origem });
  }
  const ambientes = texto.matchAll(
    /(?<!\p{L})(?:cozinha|banheiro|circula[çc][ãa]o|varanda|[áa]rea de servi[çc]o|sala de estar(?:\s*\/\s*jantar)?|quarto(?:\s+0?\d{1,2})?(?:\s+\([^)]{1,24}\))?)\s*[:=]?\s*\d+(?:[,.]\d+)?\s*m[²2]/giu,
  );
  for (const [leitura] of ambientes) {
    evidencias.push({ codigo: "EF-02", arquivo, pagina, leitura, origem });
  }
  return evidencias;
}

export async function lerEvidenciasImagem(arquivo: File): Promise<EvidenciaPeca[]> {
  const [{ PSM }, imagem] = await Promise.all([import("tesseract.js"), prepararImagemOcr(arquivo)]);
  const { texto, confianca } = await reconhecerImagemLocal(
    imagem,
    undefined,
    AbortSignal.timeout(20000),
    PSM.SPARSE_TEXT,
  );
  return confianca >= 65 ? identificarEvidenciasNaPrancha(texto, arquivo.name, "ocr-imagem") : [];
}

export async function lerTitulosPecasPdf(arquivo: File): Promise<EvidenciaPeca[]> {
  const [pdfjs, worker] = await Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const tarefa = pdfjs.getDocument({ data: new Uint8Array(await arquivo.arrayBuffer()), isEvalSupported: false });
  try {
    const pdf = await tarefa.promise;
    const evidencias: EvidenciaPeca[] = [];
    for (let pagina = 1; pagina <= Math.min(pdf.numPages, 30); pagina++) {
      const texto = (await (await pdf.getPage(pagina)).getTextContent()).items
        .flatMap((item) => ("str" in item ? [item.str] : []))
        .join(" ");
      evidencias.push(...identificarEvidenciasNaPrancha(texto, arquivo.name, "texto-pdf", pagina));
    }
    return evidencias;
  } finally {
    await tarefa.destroy();
  }
}
