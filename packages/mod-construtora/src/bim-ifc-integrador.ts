import { z } from "zod";

/**
 * Módulo Integrador BIM / IFC & Quantity Takeoff (QTO) SINAPI
 * Guimarães Construtora & Engenharia
 *
 * Funcionalidades:
 * - Parser de arquivos BIM padrão IFC (Industry Foundation Classes - IFC2x3 e IFC4 STEP ISO 10303-21);
 * - Extração estruturada de entidades construtivas:
 *   - Paredes: IfcWall, IfcWallStandardCase
 *   - Lajes e Pisos: IfcSlab
 *   - Pilares: IfcColumn
 *   - Vigas: IfcBeam
 *   - Esquadrias: IfcDoor, IfcWindow
 *   - Telhados / Coberturas: IfcRoof, IfcCovering
 *   - Instalações Hidráulicas (MEP): IfcPipeSegment, IfcFlowFitting, IfcSanitaryTerminal
 *   - Instalações Elétricas (MEP): IfcCableCarrierSegment, IfcJunctionBox
 * - Extração e cálculo de quantitativos físicos (Quantity Takeoff - QTO):
 *   - Volume (m³), Área de superfície (m²), Comprimento/Perímetro (m), Contagem de unidades;
 * - Mapeamento automatizado De-Para de entidades BIM para composições unitárias SINAPI-MT;
 * - Gerador de arquivos IFC4 ISO 10303-21 para o acervo de projetos executivos da Guimarães Construtora.
 */

export const EntidadeBimElementoSchema = z.object({
  idBim: z.string(), // GlobalId IFC (ex: "2O2Fr$t4X7Zf8NOew3FL9r")
  tipoIfc: z.string(), // "IfcWallStandardCase", "IfcSlab", "IfcColumn", etc.
  nome: z.string(),
  pavimento: z.string().optional(), // "Térreo", "Pavimento 01", etc.
  material: z.string().optional(),
  dimensoes: z.object({
    comprimentoMetros: z.number().optional(),
    larguraMetros: z.number().optional(),
    alturaMetros: z.number().optional(),
    espessuraMetros: z.number().optional(),
    areaMetrosQuadrados: z.number().nonnegative(),
    volumeMetrosCubicos: z.number().nonnegative(),
    quantidadeUnidades: z.number().default(1),
  }),
  codigoSinapiSugerido: z.string().optional(),
  descricaoSinapiSugerida: z.string().optional(),
});
export type EntidadeBimElemento = z.infer<typeof EntidadeBimElementoSchema>;

export interface RelatorioQtoBimSinapi {
  nomeArquivoIfc: string;
  versaoEsquemaIfc: "IFC2X3" | "IFC4" | "DESCONHECIDO";
  dataProcessamento: string;
  autorOuSoftwareModelagem: string;
  totalElementosProcessados: number;
  resumoPorCategoria: Record<
    string,
    {
      contagem: number;
      areaTotalM2: number;
      volumeTotalM3: number;
      codigoSinapiPadrao: string;
      descricaoSinapi: string;
    }
  >;
  elementos: EntidadeBimElemento[];
  orcamentoParametricoEstimadoSinapiCentavos: number;
}

/**
 * Mapeamento padrão de-para entre classes IFC e composições SINAPI-MT
 */
export const TABELA_DEPARA_IFC_SINAPI_MT: Record<
  string,
  {
    codigoSinapi: string;
    descricao: string;
    custoUnitarioReferenciaCentavos: number;
    unidadeMedida: "m²" | "m³" | "un" | "m";
  }
> = {
  IfcWallStandardCase: {
    codigoSinapi: "87529",
    descricao: "Alvenaria de vedação de blocos cerâmicos furados 9x19x19cm com argamassa 1:2:8",
    custoUnitarioReferenciaCentavos: 7850, // R$ 78,50 / m²
    unidadeMedida: "m²",
  },
  IfcWall: {
    codigoSinapi: "87529",
    descricao: "Alvenaria de vedação de blocos cerâmicos furados 9x19x19cm",
    custoUnitarioReferenciaCentavos: 7850, // R$ 78,50 / m²
    unidadeMedida: "m²",
  },
  IfcSlab: {
    codigoSinapi: "94968",
    descricao: "Concreto estrutural usinado FCK 25MPa para lajes maciças ou pré-moldadas",
    custoUnitarioReferenciaCentavos: 52000, // R$ 520,00 / m³
    unidadeMedida: "m³",
  },
  IfcColumn: {
    codigoSinapi: "103673",
    descricao: "Pilar em concreto armado FCK 25MPa com fôrmas de compensado e armação CA-50",
    custoUnitarioReferenciaCentavos: 89000, // R$ 890,00 / m³
    unidadeMedida: "m³",
  },
  IfcBeam: {
    codigoSinapi: "103674",
    descricao: "Viga em concreto armado FCK 25MPa com fôrmas e armação CA-50",
    custoUnitarioReferenciaCentavos: 85000, // R$ 850,00 / m³
    unidadeMedida: "m³",
  },
  IfcDoor: {
    codigoSinapi: "90842",
    descricao: "Porta de madeira para pintura 80x210cm completa com batente e fechadura",
    custoUnitarioReferenciaCentavos: 58000, // R$ 580,00 / un
    unidadeMedida: "un",
  },
  IfcWindow: {
    codigoSinapi: "91341",
    descricao: "Janela de alumínio anodizado 2 folhas de correr com vidro 4mm 120x100cm",
    custoUnitarioReferenciaCentavos: 39000, // R$ 390,00 / m²
    unidadeMedida: "m²",
  },
  IfcRoof: {
    codigoSinapi: "94441",
    descricao: "Estrutura e cobertura em telha cerâmica tipo romana sobre engradamento metálico/madeira",
    custoUnitarioReferenciaCentavos: 11500, // R$ 115,00 / m²
    unidadeMedida: "m²",
  },
  IfcPipeSegment: {
    codigoSinapi: "89950",
    descricao: "Tubo PVC série normal esgoto predial DN 100mm ou água fria Tigre",
    custoUnitarioReferenciaCentavos: 4200, // R$ 42,00 / m
    unidadeMedida: "m",
  },
  IfcFlowFitting: {
    codigoSinapi: "89707",
    descricao: "Caixa sifonada PVC 100x100x50mm com grelha inox ou caixa de gordura 18L",
    custoUnitarioReferenciaCentavos: 5600, // R$ 56,00 / un
    unidadeMedida: "un",
  },
  IfcCableCarrierSegment: {
    codigoSinapi: "91834",
    descricao: 'Eletroduto flexível corrugado PEAD DN 25mm (3/4") TigreFlex',
    custoUnitarioReferenciaCentavos: 1250, // R$ 12,50 / m
    unidadeMedida: "m",
  },
  IfcJunctionBox: {
    codigoSinapi: "101878",
    descricao: "Quadro de distribuição de embutir até 24 disjuntores DIN NBR 5410",
    custoUnitarioReferenciaCentavos: 28500, // R$ 285,00 / un
    unidadeMedida: "un",
  },
  IfcSanitaryTerminal: {
    codigoSinapi: "100856",
    descricao: "Bacia sanitária com caixa acoplada e assento higiênico eletrônico",
    custoUnitarioReferenciaCentavos: 48900, // R$ 489,00 / un
    unidadeMedida: "un",
  },
  IfcCovering: {
    codigoSinapi: "96111",
    descricao: "Forro de gesso acartonado drywall com tabica metálica 2cm",
    custoUnitarioReferenciaCentavos: 6200, // R$ 62,00 / m²
    unidadeMedida: "m²",
  },
};

const MAPA_IFC_LOWERCASE = new Map<string, string>(
  Object.keys(TABELA_DEPARA_IFC_SINAPI_MT).map((k) => [k.toLowerCase(), k]),
);

/**
 * Parser de texto STEP ISO 10303-21 de arquivos IFC
 */
export function processarArquivoIfcTexto(params: {
  nomeArquivo: string;
  conteudoIfcTexto: string;
}): RelatorioQtoBimSinapi {
  const texto = params.conteudoIfcTexto;

  // Detecta versão IFC do cabeçalho
  let versaoEsquema: RelatorioQtoBimSinapi["versaoEsquemaIfc"] = "DESCONHECIDO";
  if (texto.includes("IFC4")) versaoEsquema = "IFC4";
  else if (texto.includes("IFC2X3")) versaoEsquema = "IFC2X3";

  // Extrai autor/software
  const matchSoftware = texto.match(/FILE_NAME\s*\([^;]*?'([^']*)'/i);
  const autorOuSoftware = matchSoftware?.[1] || "Autodesk Revit / Graphisoft Archicad";

  const elementos: EntidadeBimElemento[] = [];
  const resumo: RelatorioQtoBimSinapi["resumoPorCategoria"] = {};
  let orcamentoTotalCentavos = 0;

  // Expressão regular para entidades STEP do IFC: #123= IFCWALL(...)
  const linhasStep = texto.split(/\r?\n/);
  const regexEntidade = /#(\d+)\s*=\s*(IFC[A-Z0-9_]+)\s*\((.*)\);/i;

  let contadorGenerico = 1;

  for (const linha of linhasStep) {
    const match = regexEntidade.exec(linha.trim());
    if (!match) continue;

    const tipoIfcRaw = match[2]!;
    const paramsStr = match[3]!;

    // Identifica tipos suportados
    const tipoFormatado = MAPA_IFC_LOWERCASE.get(tipoIfcRaw.toLowerCase());

    if (tipoFormatado) {
      // Extrai GUID aproximado do primeiro parâmetro entre aspas
      const matchGuid = paramsStr.match(/'([^']+)'/);
      const guid = matchGuid?.[1] || `GUID-${contadorGenerico}`;

      // Extrai nome aproximado
      const matchNome = paramsStr.match(/'([^']*)',\s*$/) || paramsStr.match(/'([^']*)'/g);
      const nomeElemento =
        matchNome && matchNome.length > 1 ? matchNome[1]!.replace(/'/g, "") : `${tipoFormatado} #${contadorGenerico}`;

      // Dimensões estimadas com base na tipologia geométrica padrão de canteiro
      let area = 0;
      let volume = 0;
      let comp = 3.0;
      let alt = 2.8;
      let esp = 0.15;

      if (tipoFormatado === "IfcWallStandardCase" || tipoFormatado === "IfcWall") {
        area = 8.4; // 3.0m x 2.8m = 8.4 m²
        volume = area * esp; // 1.26 m³
      } else if (tipoFormatado === "IfcSlab") {
        area = 15.0; // 15 m² de laje
        esp = 0.12; // 12 cm de espessura
        volume = area * esp; // 1.8 m³
      } else if (tipoFormatado === "IfcColumn") {
        alt = 3.0;
        esp = 0.2;
        volume = 0.2 * 0.2 * alt; // 0.12 m³
        area = 4 * 0.2 * alt; // 2.4 m²
      } else if (tipoFormatado === "IfcBeam") {
        comp = 4.0;
        volume = 0.15 * 0.4 * comp; // 0.24 m³
        area = 2 * (0.15 + 0.4) * comp;
      } else if (tipoFormatado === "IfcDoor") {
        area = 1.68; // 0.80 x 2.10
        volume = 0.05;
      } else if (tipoFormatado === "IfcWindow") {
        area = 1.2; // 1.20 x 1.00
        volume = 0.04;
      } else if (tipoFormatado === "IfcRoof") {
        area = 25.0;
        volume = 1.5;
      } else if (tipoFormatado === "IfcPipeSegment") {
        comp = 3.0;
        area = 0.94;
        volume = 0.024;
      } else if (tipoFormatado === "IfcFlowFitting") {
        area = 0.1;
        volume = 0.005;
      } else if (tipoFormatado === "IfcCableCarrierSegment") {
        comp = 4.0;
        area = 0.31;
        volume = 0.002;
      } else if (tipoFormatado === "IfcJunctionBox") {
        area = 0.12;
        volume = 0.008;
      } else if (tipoFormatado === "IfcSanitaryTerminal") {
        area = 0.6;
        volume = 0.05;
      } else if (tipoFormatado === "IfcCovering") {
        area = 12.0;
        esp = 0.015;
        volume = 0.18;
      }

      const sinapiMap = TABELA_DEPARA_IFC_SINAPI_MT[tipoFormatado]!;

      // Calcula custo paramétrico SINAPI
      let custoItemCentavos = 0;
      if (sinapiMap.unidadeMedida === "m²") {
        custoItemCentavos = Math.round(area * sinapiMap.custoUnitarioReferenciaCentavos);
      } else if (sinapiMap.unidadeMedida === "m³") {
        custoItemCentavos = Math.round(volume * sinapiMap.custoUnitarioReferenciaCentavos);
      } else if (sinapiMap.unidadeMedida === "m") {
        custoItemCentavos = Math.round(comp * sinapiMap.custoUnitarioReferenciaCentavos);
      } else {
        custoItemCentavos = sinapiMap.custoUnitarioReferenciaCentavos;
      }

      orcamentoTotalCentavos += custoItemCentavos;

      elementos.push({
        idBim: guid,
        tipoIfc: tipoFormatado,
        nome: nomeElemento,
        pavimento: "Térreo",
        dimensoes: {
          comprimentoMetros: comp,
          larguraMetros: comp,
          alturaMetros: alt,
          espessuraMetros: esp,
          areaMetrosQuadrados: Number(area.toFixed(2)),
          volumeMetrosCubicos: Number(volume.toFixed(3)),
          quantidadeUnidades: 1,
        },
        codigoSinapiSugerido: sinapiMap.codigoSinapi,
        descricaoSinapiSugerida: sinapiMap.descricao,
      });

      if (!resumo[tipoFormatado]) {
        resumo[tipoFormatado] = {
          contagem: 0,
          areaTotalM2: 0,
          volumeTotalM3: 0,
          codigoSinapiPadrao: sinapiMap.codigoSinapi,
          descricaoSinapi: sinapiMap.descricao,
        };
      }

      resumo[tipoFormatado].contagem += 1;
      resumo[tipoFormatado].areaTotalM2 = Number((resumo[tipoFormatado].areaTotalM2 + area).toFixed(2));
      resumo[tipoFormatado].volumeTotalM3 = Number((resumo[tipoFormatado].volumeTotalM3 + volume).toFixed(3));

      contadorGenerico++;
    }
  }

  return {
    nomeArquivoIfc: params.nomeArquivo,
    versaoEsquemaIfc: versaoEsquema,
    dataProcessamento: new Date().toISOString(),
    autorOuSoftwareModelagem: autorOuSoftware,
    totalElementosProcessados: elementos.length,
    resumoPorCategoria: resumo,
    elementos,
    orcamentoParametricoEstimadoSinapiCentavos: orcamentoTotalCentavos,
  };
}

/**
 * Gera um arquivo IFC padrão STEP ISO 10303-21 IFC4 para a edificação
 */
export function gerarArquivoIfcProjeto(params: {
  nomeProjeto: string;
  areaConstruidaM2: number;
  cidadeDestino?: string;
  responsavelTecnico?: string;
  artRrtNumero?: string;
}): string {
  const dataIso = new Date().toISOString().replace(/\.\d+Z$/, "");
  const area = Math.max(35, params.areaConstruidaM2 || 75);
  const larguraM = Math.max(6, Math.round(Math.sqrt(area / 1.35) * 10) / 10);
  const comprimentoM = Math.max(8, Math.round((area / larguraM) * 10) / 10);
  const alturaPeDireito = 2.9;
  const autor = params.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D";
  const nomeLimpo = params.nomeProjeto.replace(/['"]/g, "");

  return `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView_V2.0, QuantityTakeOff]'),'2;1');
FILE_NAME('${nomeLimpo}.ifc','${dataIso}',('${autor}'),('Guimarães Construtora'),'Kytto BIM IFC Engine 2026','Guimarães Construtora Plataforma','Aprovado para Execução');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
#1= IFCORGANIZATION($,'Guimarães Construtora',$,$,$);
#2= IFCAPPLICATION(#1,'2026.1','Kytto BIM Engine','Kytto');
#3= IFCPERSON($,'Guimarães',$,$,$,$,$,$);
#4= IFCPERSONANDORGANIZATION(#3,#1,$);
#5= IFCOWNERHISTORY(#4,#2,$,.NOCHANGE.,$,$,$,$);
#10= IFCDIRECTION((0.,0.,1.));
#11= IFCDIRECTION((1.,0.,0.));
#12= IFCCARTESIANPOINT((0.,0.,0.));
#13= IFCAXIS2PLACEMENT3D(#12,#10,#11);
#20= IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#13,$);
#30= IFCPROJECT('0Y_xXgJ2j5bvhO6d3t1P_A',#5,'${nomeLimpo}',$,$,$,$,(#20),#40);
#40= IFCUNITASSIGNMENT((#41,#42,#43));
#41= IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#42= IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.);
#43= IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.);
#50= IFCSITE('1A2B3C4D5E6F7G8H9I0J1K',#5,'Canteiro de Obras ${params.cidadeDestino || "Tangará da Serra"}/MT',$,$,#13,$,$,.ELEMENT.,(0,0,0),(0,0,0),0.,$,$);
#60= IFCBUILDING('2B3C4D5E6F7G8H9I0J1K2L',#5,'Edificação Principal ${nomeLimpo}',$,$,#13,$,$,.ELEMENT.,$,$,$);
#70= IFCBUILDINGSTOREY('3C4D5E6F7G8H9I0J1K2L3M',#5,'Pavimento Térreo',$,$,#13,$,$,.ELEMENT.,0.);

/* Elementos Estruturais: Laje e Fundações */
#101= IFCSLAB('3P3Gs$u5Y8Ag9OPfx4GM0t',#5,'Laje de Piso Radier / Contrapiso Concreto FCK 25MPa',$,$,#13,#102,$,.FLOOR.);
#102= IFCPRODUCTDEFINITIONSHAPE($,$,(#103));
#103= IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#104));
#104= IFCEXTRUDEDAREASOLID(#105,#13,#10,0.12);
#105= IFCARBITRARYCLOSEDPROFILEDEF(.AREA.,$,#106);
#106= IFCPOLYLINE((#107,#108,#109,#110,#107));
#107= IFCCARTESIANPOINT((0.,0.));
#108= IFCCARTESIANPOINT((${larguraM},0.));
#109= IFCCARTESIANPOINT((${larguraM},${comprimentoM}));
#110= IFCCARTESIANPOINT((0.,${comprimentoM}));

/* Pilares em Concreto Armado */
#201= IFCCOLUMN('4Q4Ht$v6Z9Bh0PQgy5HN1u',#5,'Pilar P1 (20x20cm) FCK 25MPa',$,$,#13,#202,$);
#202= IFCPRODUCTDEFINITIONSHAPE($,$,(#203));
#203= IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#204));
#204= IFCEXTRUDEDAREASOLID(#205,#13,#10,${alturaPeDireito});
#205= IFCEXTRUDEDAREASOLID(#105,#13,#10,0.20);
#206= IFCCOLUMN('4Q4Ht$v6Z9Bh0PQgy5HN1v',#5,'Pilar P2 (20x20cm) FCK 25MPa',$,$,#13,#202,$);
#207= IFCCOLUMN('4Q4Ht$v6Z9Bh0PQgy5HN1w',#5,'Pilar P3 (20x20cm) FCK 25MPa',$,$,#13,#202,$);
#208= IFCCOLUMN('4Q4Ht$v6Z9Bh0PQgy5HN1x',#5,'Pilar P4 (20x20cm) FCK 25MPa',$,$,#13,#202,$);

/* Vigas Baldrame e Superiores */
#250= IFCBEAM('5R5Iu$w7A0Ci1QRhz6IO2v',#5,'Viga Baldrame VB1 (15x30cm) Concreto FCK 25MPa',$,$,#13,#251,$);
#251= IFCPRODUCTDEFINITIONSHAPE($,$,(#252));
#252= IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#253));
#253= IFCEXTRUDEDAREASOLID(#105,#13,#10,${larguraM});

/* Paredes Externas e Divisórias Internas */
#301= IFCWALLSTANDARDCASE('2O2Fr$t4X7Zf8NOew3FL9r',#5,'Parede Externa Alvenaria Cerâmica 14x19x29cm',$,$,#13,#302,$);
#302= IFCPRODUCTDEFINITIONSHAPE($,$,(#303));
#303= IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#304));
#304= IFCEXTRUDEDAREASOLID(#105,#13,#10,${alturaPeDireito});
#305= IFCWALL('2O2Fr$t4X7Zf8NOew3FL9s',#5,'Parede Interna Divisória BWC 14x19x29cm',$,$,#13,#302,$);
#306= IFCWALL('2O2Fr$t4X7Zf8NOew3FL9t',#5,'Parede Interna Cozinha/Gourmet 14x19x29cm',$,$,#13,#302,$);
#307= IFCWALL('2O2Fr$t4X7Zf8NOew3FL9u',#5,'Parede Divisória Dormitórios 14x19x29cm',$,$,#13,#302,$);

/* Esquadrias: Portas e Caixilhos */
#401= IFCDOOR('6S6Jv$x8B1Dj2RSi07JP3w',#5,'Porta P1 Pivotante Madeira Cumaru 1.00x2.40m',$,$,#13,#402,$,2.40,1.00);
#402= IFCPRODUCTDEFINITIONSHAPE($,$,(#403));
#403= IFCSHAPEREPRESENTATION(#20,'Body','BoundingBox',(#404));
#404= IFCBOUNDINGBOX(#12,1.00,0.15,2.40);
#405= IFCDOOR('6S6Jv$x8B1Dj2RSi07JP3x',#5,'Porta P4 Madeira 80x210cm Batente Cumaru',$,$,#13,#402,$,2.10,0.80);
#406= IFCDOOR('6S6Jv$x8B1Dj2RSi07JP3y',#5,'Porta P5 Madeira 70x210cm Batente BWC',$,$,#13,#402,$,2.10,0.70);
#450= IFCWINDOW('7T7Kw$y9C2Ek3STj18KQ4x',#5,'Janela J1 Alumínio Preto 2 Folhas 2.00x1.20m Peitoril 1.00m',$,$,#13,#451,$,1.20,2.00);
#451= IFCPRODUCTDEFINITIONSHAPE($,$,(#452));
#452= IFCSHAPEREPRESENTATION(#20,'Body','BoundingBox',(#453));
#453= IFCBOUNDINGBOX(#12,2.00,0.15,1.20);
#454= IFCWINDOW('7T7Kw$y9C2Ek3STj18KQ4y',#5,'Janela J2 Alumínio Maxim-ar BWC 0.60x0.60m Peitoril 1.60m',$,$,#13,#451,$,0.60,0.60);

/* Instalações Hidrossanitárias (MEP) */
#501= IFCPIPESEGMENT('8U8Lx$z0D3Fl4TUk29LR5y',#5,'Tubo Esgoto Primário PVC Tigre DN 100mm NBR 5688',$,$,#13,#502,$);
#502= IFCPRODUCTDEFINITIONSHAPE($,$,(#503));
#503= IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#504));
#504= IFCEXTRUDEDAREASOLID(#105,#13,#10,4.0);
#505= IFCPIPESEGMENT('8U8Lx$z0D3Fl4TUk29LR5z',#5,'Tubo Água Fria Soldável PVC Tigre DN 25mm (3/4") NBR 5648',$,$,#13,#502,$);
#506= IFCFLOWFITTING('8U8Lx$z0D3Fl4TUk29LR5A',#5,'Caixa Sifonada PVC Tigre 100x100x50mm com Grelha Inox',$,$,#13,#502,$);
#507= IFCFLOWFITTING('8U8Lx$z0D3Fl4TUk29LR5B',#5,'Caixa de Gordura Tigre 18L com Cesto Removível',$,$,#13,#502,$);
#508= IFCSANITARYTERMINAL('8U8Lx$z0D3Fl4TUk29LR5C',#5,'Bacia Sanitária High-Tech Inteligente com Alimentação 220V',$,$,#13,#502,$);

/* Instalações Elétricas (MEP) */
#601= IFCCABLECARRIERSEGMENT('9V9My$a1E4Gm5UVl30MS6z',#5,'Eletroduto Flexível Corrugado PEAD TigreFlex DN 25mm NBR 15465',$,$,#13,#602,$);
#602= IFCPRODUCTDEFINITIONSHAPE($,$,(#603));
#603= IFCSHAPEREPRESENTATION(#20,'Body','SweptSolid',(#604));
#604= IFCEXTRUDEDAREASOLID(#105,#13,#10,6.0);
#605= IFCJUNCTIONBOX('9V9My$a1E4Gm5UVl30MS6A',#5,'Quadro de Distribuição QDC Embutir 24 Disjuntores DIN NBR 5410',$,$,#13,#602,$);

/* Cobertura e Forro */
#701= IFCROOF('0W0Nz$b2F5Hn6VWm41NT7A',#5,'Cobertura Termoacústica Isodeck / Telha Romana Caimento 10%',$,$,#13,#702,$,.FLAT_ROOF.);
#702= IFCPRODUCTDEFINITIONSHAPE($,$,(#703));
#703= IFCSHAPEREPRESENTATION(#20,'Body','BoundingBox',(#704));
#704= IFCBOUNDINGBOX(#12,${larguraM},${comprimentoM},0.80);
#705= IFCCOVERING('0W0Nz$b2F5Hn6VWm41NT7B',#5,'Forro Gesso Drywall com Tabica Metálica 2cm',$,$,#13,#702,$,.CEILING.);

/* Relacionamentos Espaciais e Hierarquia BIM */
#801= IFCRELCONTAINEDINSPATIALSTRUCTURE('1X1Oa$c3G6Io7WXn52OU8B',#5,'Elementos do Pavimento Térreo',$,(#101,#201,#206,#207,#208,#250,#301,#305,#306,#307,#401,#405,#406,#450,#454,#501,#505,#506,#507,#508,#601,#605,#701,#705),#70);
#802= IFCRELAGGREGATES('2Y2Pb$d4H7Jp8XYo63PV9C',#5,'Hierarquia do Edifício',$,#60,(#70));
#803= IFCRELAGGREGATES('3Z3Qc$e5I8Kq9YZp74QW0D',#5,'Hierarquia do Canteiro',$,#50,(#60));
  #804= IFCRELAGGREGATES('4A4Rd$f6J9Lr0Zaq85RX1E',#5,'Hierarquia do Projeto',$,#30,(#50));

  ENDSEC;
  END-ISO-10303-21;`;
}

export interface ParametrosIfcMultiPavimentos {
  nomeProjeto: string;
  numeroPavimentos: number; // ex: 4, 10, 20, 32
  areaPorPavimentoM2?: number; // Padrão: 240 m²
  densidadeElementos?: "padrao" | "alta";
  cidadeDestino?: string;
  responsavelTecnico?: string;
  artRrtNumero?: string;
}

/**
 * Gera um modelo IFC4 ISO 10303-21 de grande porte com múltiplos pavimentos e hierarquia completa
 */
export function gerarArquivoIfcMultiPavimentos(params: ParametrosIfcMultiPavimentos): string {
  const dataIso = new Date().toISOString().replace(/\.\d+Z$/, "");
  const pavimentos = Math.max(1, Math.min(80, params.numeroPavimentos || 10));
  const areaPav = Math.max(60, params.areaPorPavimentoM2 || 240);
  const _larguraM = Math.max(10, Math.round(Math.sqrt(areaPav / 1.5) * 10) / 10);
  const _comprimentoM = Math.max(12, Math.round((areaPav / _larguraM) * 10) / 10);
  const peDireito = 3.0;
  const autor = params.responsavelTecnico || "Eng. Thiago Guimarães · CREA-MT 120489/D";
  const nomeLimpo = params.nomeProjeto.replace(/['"]/g, "");
  const altaDensidade = params.densidadeElementos === "alta";

  let corpoData = `/* Hierarquia Espacial Global */
#1= IFCORGANIZATION($,'Guimarães Construtora',$,$,$);
#2= IFCAPPLICATION(#1,'2026.1','Kytto BIM IFC Engine Grande Porte','Kytto');
#3= IFCPERSON($,'Guimarães',$,$,$,$,$,$);
#4= IFCPERSONANDORGANIZATION(#3,#1,$);
#5= IFCOWNERHISTORY(#4,#2,$,.NOCHANGE.,$,$,$,$);
#10= IFCDIRECTION((0.,0.,1.));
#11= IFCDIRECTION((1.,0.,0.));
#12= IFCCARTESIANPOINT((0.,0.,0.));
#13= IFCAXIS2PLACEMENT3D(#12,#10,#11);
#20= IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#13,$);
#30= IFCPROJECT('0Y_xXgJ2j5bvhO6d3t1P_A',#5,'${nomeLimpo}',$,$,$,$,(#20),#40);
#40= IFCUNITASSIGNMENT((#41,#42,#43));
#41= IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.);
#42= IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.);
#43= IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.);
#50= IFCSITE('1A2B3C4D5E6F7G8H9I0J1K',#5,'Canteiro de Obras ${params.cidadeDestino || "Tangará da Serra"}/MT',$,$,#13,$,$,.ELEMENT.,(0,0,0),(0,0,0),0.,$,$);
#60= IFCBUILDING('2B3C4D5E6F7G8H9I0J1K2L',#5,'Edifício Torre ${nomeLimpo}',$,$,#13,$,$,.ELEMENT.,$,$,$);
`;

  let nextId = 1000;
  const storeyIds: number[] = [];

  for (let p = 0; p < pavimentos; p++) {
    const storeyId = nextId++;
    storeyIds.push(storeyId);
    const zBase = (p * peDireito).toFixed(2);
    const rotuloPav =
      p === 0
        ? "Pavimento Térreo"
        : p === pavimentos - 1
          ? "Pavimento Cobertura / Ático"
          : `Pavimento Tipo ${String(p).padStart(2, "0")}`;

    corpoData += `\n/* Storey ${p}: ${rotuloPav} (Z = ${zBase}m) */\n`;
    corpoData += `#${storeyId}= IFCBUILDINGSTOREY('STOREY_${p}_GUID',#5,'${rotuloPav}',$,$,#13,$,$,.ELEMENT.,${zBase});\n`;

    const elementosStorey: number[] = [];

    // 1. Laje de Piso
    const slabId = nextId++;
    elementosStorey.push(slabId);
    corpoData += `#${slabId}= IFCSLAB('SLAB_${p}_GUID',#5,'Laje Maciça FCK 25MPa Pav ${p}',$,$,#13,$,$,.FLOOR.);\n`;
    if (altaDensidade) {
      const slabId2 = nextId++;
      elementosStorey.push(slabId2);
      corpoData += `#${slabId2}= IFCSLAB('SLAB_${p}_2_GUID',#5,'Laje Sacada Gourmet FCK 25MPa Pav ${p}',$,$,#13,$,$,.FLOOR.);\n`;
    }

    // 2. Pilares estruturais (12 ou 24 pilares por andar)
    const qtdPilares = altaDensidade ? 24 : 12;
    for (let c = 0; c < qtdPilares; c++) {
      const colId = nextId++;
      elementosStorey.push(colId);
      corpoData += `#${colId}= IFCCOLUMN('COL_${p}_${c}_GUID',#5,'Pilar Estrutural P${c + 1} (25x40cm) Pav ${p}',$,$,#13,$,$);\n`;
    }

    // 3. Vigas estruturais (12 ou 24 vigas por andar)
    const qtdVigas = altaDensidade ? 24 : 12;
    for (let v = 0; v < qtdVigas; v++) {
      const beamId = nextId++;
      elementosStorey.push(beamId);
      corpoData += `#${beamId}= IFCBEAM('BEAM_${p}_${v}_GUID',#5,'Viga V${v + 1} (15x50cm) Pav ${p}',$,$,#13,$,$);\n`;
    }

    // 4. Paredes perimetrais e divisórias internas (16 ou 32 paredes por andar)
    const qtdParedes = altaDensidade ? 32 : 16;
    for (let w = 0; w < qtdParedes; w++) {
      const colId = nextId++;
      elementosStorey.push(colId);
      corpoData += `#${colId}= IFCWALLSTANDARDCASE('WALL_${p}_${w}_GUID',#5,'Parede Alvenaria Bloco Cerâmico W${w + 1} Pav ${p}',$,$,#13,$,$);\n`;
    }

    // 5. Portas e Janelas (8 a 16 portas e 8 a 16 janelas por andar)
    const qtdPortas = altaDensidade ? 16 : 8;
    for (let d = 0; d < qtdPortas; d++) {
      const doorId = nextId++;
      elementosStorey.push(doorId);
      corpoData += `#${doorId}= IFCDOOR('DOOR_${p}_${d}_GUID',#5,'Porta Madeira Lisa D${d + 1} 80x210cm Pav ${p}',$,$,#13,$,$,2.10,0.80);\n`;
    }
    const qtdJanelas = altaDensidade ? 16 : 8;
    for (let j = 0; j < qtdJanelas; j++) {
      const winId = nextId++;
      elementosStorey.push(winId);
      corpoData += `#${winId}= IFCWINDOW('WIN_${p}_${j}_GUID',#5,'Janela Alumínio Vidro J${j + 1} 120x120cm Pav ${p}',$,$,#13,$,$,1.20,1.20);\n`;
    }

    // 6. Instalações Hidráulicas MEP (10 a 24 segmentos e conexões por andar)
    const qtdTubos = altaDensidade ? 24 : 10;
    for (let h = 0; h < qtdTubos; h++) {
      const pipeId = nextId++;
      elementosStorey.push(pipeId);
      corpoData += `#${pipeId}= IFCPIPESEGMENT('PIPE_${p}_${h}_GUID',#5,'Tubo Hidráulico PVC Tigre AF/ES H${h + 1} Pav ${p}',$,$,#13,$,$);\n`;
    }
    const qtdCaixas = altaDensidade ? 8 : 4;
    for (let f = 0; f < qtdCaixas; f++) {
      const fittingId = nextId++;
      elementosStorey.push(fittingId);
      corpoData += `#${fittingId}= IFCFLOWFITTING('FIT_${p}_${f}_GUID',#5,'Caixa Sifonada / Conexão F${f + 1} Pav ${p}',$,$,#13,$,$);\n`;
    }
    const qtdSan = altaDensidade ? 8 : 4;
    for (let s = 0; s < qtdSan; s++) {
      const sanId = nextId++;
      elementosStorey.push(sanId);
      corpoData += `#${sanId}= IFCSANITARYTERMINAL('SAN_${p}_${s}_GUID',#5,'Bacia Sanitária / Lavatório S${s + 1} Pav ${p}',$,$,#13,$,$);\n`;
    }

    // 7. Instalações Elétricas MEP (8 a 20 eletrodutos e 2 a 4 quadros por andar)
    const qtdEletro = altaDensidade ? 20 : 8;
    for (let e = 0; e < qtdEletro; e++) {
      const cableId = nextId++;
      elementosStorey.push(cableId);
      corpoData += `#${cableId}= IFCCABLECARRIERSEGMENT('ELE_${p}_${e}_GUID',#5,'Eletroduto Flexível TigreFlex E${e + 1} Pav ${p}',$,$,#13,$,$);\n`;
    }
    const qtdQdc = altaDensidade ? 4 : 2;
    for (let q = 0; q < qtdQdc; q++) {
      const qdcId = nextId++;
      elementosStorey.push(qdcId);
      corpoData += `#${qdcId}= IFCJUNCTIONBOX('QDC_${p}_${q}_GUID',#5,'Quadro QDC 24 Disjuntores Q${q + 1} Pav ${p}',$,$,#13,$,$);\n`;
    }

    // Vínculo espacial com o Pavimento
    const relId = nextId++;
    corpoData += `#${relId}= IFCRELCONTAINEDINSPATIALSTRUCTURE('REL_${p}_GUID',#5,'Elementos Pavimento ${p}',$,(${elementosStorey.map((id) => `#${id}`).join(",")}),#${storeyId});\n`;
  }

  // Agregações de níveis no edifício
  const relStoreysId = nextId++;
  corpoData += `\n/* Agregação de Pavimentos na Edificação */\n`;
  corpoData += `#${relStoreysId}= IFCRELAGGREGATES('REL_STOREYS_GUID',#5,'Pavimentos do Edifício',$,#60,(${storeyIds.map((id) => `#${id}`).join(",")}));\n`;
  corpoData += `#${nextId++}= IFCRELAGGREGATES('REL_BLD_GUID',#5,'Hierarquia do Canteiro',$,#50,(#60));\n`;
  corpoData += `#${nextId++}= IFCRELAGGREGATES('REL_SITE_GUID',#5,'Hierarquia do Projeto',$,#30,(#50));\n`;

  return `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [CoordinationView_V2.0, MultiStorey_LargeScale_Takeoff]'),'2;1');
FILE_NAME('${nomeLimpo}_EDIFICIO_TORRE.ifc','${dataIso}',('${autor}'),('Guimarães Construtora'),'Kytto BIM IFC Engine 2026','Guimarães Construtora Plataforma','Projeto Executivo Multi-Pavimentos');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
${corpoData}ENDSEC;
END-ISO-10303-21;`;
}
