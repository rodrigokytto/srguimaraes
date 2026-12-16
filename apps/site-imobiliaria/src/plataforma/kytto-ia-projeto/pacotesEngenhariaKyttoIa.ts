/**
 * ============================================================================
 * PACOTES HOMOLOGADOS DE ENGENHARIA KYTTO-IA (DOIS PACOTES INDEPENDENTES)
 * Guimarães Construtora & Engenharia
 *
 * Garante isolamento estrito entre:
 * 1) Casa Popular 48 m² (MCMV) com pendência de medição de +1,65 m² preservada,
 *    marcas abertas/sugeridas SINAPI-MT e análise preliminar com 5 documentos faltantes.
 * 2) Casa Pátio 420 m² cobertos (Alto Padrão) com piscina de 32 m² orçada separadamente
 *    à parte, marcas aprovadas e projeto executivo BIM IFC R03 compatibilizado.
 * ============================================================================
 */

export type StatusDisciplina = "PRELIMINAR" | "CONCLUIDO" | "PENDENTE";

export interface DisciplinaAuditoria {
  disciplina: string;
  status: StatusDisciplina;
  documentoEntrada: string;
  observacao: string;
}

export interface PacoteEngenhariaIa {
  id: string;
  codigo: string;
  nome: string;
  subTitulo: string;
  padrao: "mcmv" | "medio_padrao" | "alto_padrao" | "luxo" | "super_luxo" | "exclusiva_top_luxo";
  padraoRotulo: string;
  areaConstruidaM2: number;
  areaTerrenoM2: number;
  pavimentos: number;
  cidade: string;
  uf: string;
  responsavel: string;
  art: string;
  formato: string;
  arquivoOrigem: string;
  pendenciaMedicao?: string;
  piscinaSegregada?: {
    areaM2: number;
    valorCentavos: number;
    descricao: string;
  };
  marcasAprovadas: boolean;
  statusGeralDisciplinas: "PRELIMINAR" | "CONCLUIDO";
  disciplinas: DisciplinaAuditoria[];
  documentosFaltantes: string[];
  marcasConfig: {
    marcaAco: string;
    marcaCimento: string;
    marcaTubos: string;
    marcaLoucas: string;
    marcaPisos: string;
    marcaTintas: string;
    marcaEsquadrias: string;
    marcaEletrica: string;
  };
  tecnicosConfig: {
    tipoFundacao: string;
    fckConcreto: string;
    tipoAlvenaria: string;
    tipoCobertura: string;
    criterioSuprimentos: string;
  };
  resumoFinanceiro: {
    custoTotalCentavos: number;
    custoM2Centavos: number;
    materiaisCentavos: number;
    maoDeObraCentavos: number;
    freteCentavos: number;
    economiaCentavos: number;
    prazoDias: number;
    totalItens: number;
  };
  parecerOficial: string;
  logsIniciais: string[];
}

export const PACOTE_CASA_POPULAR_48: PacoteEngenhariaIa = {
  id: "PROJ-CASA-POPULAR-48",
  codigo: "POP-48-MCMV",
  nome: "Casa Popular - Habitação Econômica 48m² (MCMV)",
  subTitulo: "Habitação Econômica 48,00 m² · Minha Casa Minha Vida · Estimativa Paramétrica",
  padrao: "mcmv",
  padraoRotulo: "Minha Casa Minha Vida (MCMV)",
  areaConstruidaM2: 48.0,
  areaTerrenoM2: 160.0,
  pavimentos: 1,
  cidade: "Tangará da Serra",
  uf: "MT",
  responsavel: "Eng. Civil Roberto Almeida · CREA-MT 44.812/D",
  art: "ART-MT-2026-104921",
  formato: "PDF_MEMORIAL",
  arquivoOrigem: "Memorial_Descritivo_Casa_Popular_48m2_R01.pdf",
  pendenciaMedicao:
    "Diferença de medição de +1,65 m² (49,65 m² medidos in loco no canteiro vs 48,00 m² contratuais do memorial). Conferência física obrigatória antes da alvenaria.",
  marcasAprovadas: false, // Marcas em aberto / sugeridas SINAPI-MT
  statusGeralDisciplinas: "PRELIMINAR",
  disciplinas: [
    {
      disciplina: "Arquitetura",
      status: "PRELIMINAR",
      documentoEntrada: "Memorial Descritivo R01",
      observacao:
        "Extração paramétrica a partir de memorial. Pranchas de planta baixa cotada, cortes e fachadas ausentes.",
    },
    {
      disciplina: "Estrutural",
      status: "PENDENTE",
      documentoEntrada: "Não fornecido",
      observacao:
        "Estimativa paramétrica baseada em carregamento MCMV. Fôrmas de fundação radier e armaduras pendentes.",
    },
    {
      disciplina: "Hidrossanitário",
      status: "PENDENTE",
      documentoEntrada: "Não fornecido",
      observacao: "Estimativa de pontos e ramais conforme NBR 5626/8160. Esquema isométrico pendente.",
    },
    {
      disciplina: "Elétrico",
      status: "PENDENTE",
      documentoEntrada: "Não fornecido",
      observacao: "Estimativa de cargas e pontos conforme NBR 5410. Diagrama unifilar pendente.",
    },
    {
      disciplina: "Geotecnia (Sondagem SPT)",
      status: "PENDENTE",
      documentoEntrada: "Não fornecido",
      observacao: "Sem laudo de sondagem a percussão. Taxa de trabalho de 1,5 kgf/cm² adotada conservadoramente.",
    },
  ],
  documentosFaltantes: [
    "Pranchas arquitetônicas executivas (Planta Baixa cotada, Cortes AA/BB e Fachadas)",
    "Projeto estrutural completo (Formas de fundação radier e detalhamento de armaduras NBR 6118)",
    "Projeto de instalações hidrossanitárias e esgoto com isométricos NBR 5626 / NBR 8160",
    "Projeto de instalações elétricas com diagrama unifilar e quadro de cargas NBR 5410",
    "Laudo de sondagem a percussão SPT (mínimo 2 furos para 48 m²)",
  ],
  marcasConfig: {
    marcaAco: "Sugerido SINAPI (Gerdau/ArcelorMittal)",
    marcaCimento: "Sugerido SINAPI (Votoran/Ciplan)",
    marcaTubos: "Sugerido SINAPI (Tigre/Amanco)",
    marcaLoucas: "Sugerido SINAPI (Deca/Icelle)",
    marcaPisos: "Sugerido SINAPI (Cerâmica PEI 4)",
    marcaTintas: "Sugerido SINAPI (Acrílica Econômica)",
    marcaEsquadrias: "Sugerido SINAPI (Alumínio Al-01)",
    marcaEletrica: "Sugerido SINAPI (Pial/Siemens)",
  },
  tecnicosConfig: {
    tipoFundacao: "Radier em Concreto Armado (e=12cm)",
    fckConcreto: "Fck 25 MPa",
    tipoAlvenaria: "Bloco Cerâmico 9x19x19",
    tipoCobertura: "Telha Fibrocimento 6mm sem Amianto",
    criterioSuprimentos: "Menor Preço Homologado SINAPI-MT",
  },
  resumoFinanceiro: {
    custoTotalCentavos: 10464000, // R$ 104.640,00
    custoM2Centavos: 218000, // R$ 2.180,00 / m²
    materiaisCentavos: 6487680, // R$ 64.876,80 (62%)
    maoDeObraCentavos: 3976320, // R$ 39.763,20 (38%)
    freteCentavos: 0,
    economiaCentavos: 942000, // R$ 9.420,00
    prazoDias: 120,
    totalItens: 42,
  },
  parecerOficial:
    "Custo total direto estimado em R$ 104.640,00 (R$ 2.180,00/m² MCMV SINAPI-MT). Nota de medição: 49,65 m² medidos in loco vs 48,00 m² de projeto (+1,65 m² pendente de conferência física). Marcas em aberto sugeridas conforme base SINAPI-MT. Estimativa paramétrica preliminar: 5 documentos técnicos pendentes para homologação executiva.",
  logsIniciais: [
    "[KyttoIA Engine] Inicializando análise do Pacote: PROJ-CASA-POPULAR-48.",
    "[KyttoIA Engine] Arquivo de Entrada: Memorial_Descritivo_Casa_Popular_48m2_R01.pdf (Memorial Descritivo).",
    "[KyttoIA Engine] Área Contratual: 48,00 m² · Conferência Física in loco: 49,65 m² (+1,65 m² de pendência preservada).",
    "[KyttoIA Engine] Marcas do Memorial: Em Aberto · Sugeridas pelo catálogo SINAPI-MT / CUB-MT.",
    "[KyttoIA Engine] Status das Disciplinas: Estimativa Preliminar (5 documentos técnicos pendentes).",
    "[KyttoIA Engine] Orçamento Sincronizado: R$ 104.640,00 (R$ 2.180,00/m² MCMV). Parecer e BOM 100% integrados.",
  ],
};

export const PACOTE_CASA_PATIO_420: PacoteEngenhariaIa = {
  id: "PROJ-CASA-PATIO-420",
  codigo: "PATIO-420-ALTO",
  nome: "Casa Pátio - Residência Contemporânea Alto Padrão 420m²",
  subTitulo: "Residência Contemporânea 420,00 m² Cobertos · Alto Padrão · Piscina 32 m² Segregada à Parte",
  padrao: "alto_padrao",
  padraoRotulo: "Alto Padrão Residencial",
  areaConstruidaM2: 420.0,
  areaTerrenoM2: 800.0,
  pavimentos: 1,
  cidade: "Tangará da Serra",
  uf: "MT",
  responsavel: "Eng. Civil Marcos Guimarães · CREA-MT 31.905/D",
  art: "ART-MT-2026-088319",
  formato: "IFC",
  arquivoOrigem: "Casa_Patio_420m_Executivo_R03.ifc",
  piscinaSegregada: {
    areaM2: 32.0,
    valorCentavos: 8500000, // R$ 85.000,00
    descricao:
      "Piscina em concreto armado 32,00 m² (8,00 x 4,00m), revestimento hijau, casa de máquinas e iluminação LED, orçada à parte em anexo de lazer.",
  },
  marcasAprovadas: true, // Marcas homologadas e aprovadas pelo contratante
  statusGeralDisciplinas: "CONCLUIDO",
  disciplinas: [
    {
      disciplina: "Arquitetura",
      status: "CONCLUIDO",
      documentoEntrada: "Casa_Patio_420m_Executivo_R03.ifc",
      observacao: "Modelo BIM LOD 350 validado sem colisões geométricas. 420,00 m² de área coberta principal.",
    },
    {
      disciplina: "Estrutural",
      status: "CONCLUIDO",
      documentoEntrada: "Casa_Patio_420m_Estrutural_R03.ifc",
      observacao: "Concreto Fck 35 MPa e aço Gerdau CA-50 dimensionados. Atendimento pleno à NBR 6118.",
    },
    {
      disciplina: "Hidrossanitário",
      status: "CONCLUIDO",
      documentoEntrada: "Casa_Patio_420m_Hidro_R03.ifc",
      observacao: "Tubulação Tigre Redux e PPR água quente com aquecimento solar compatibilizados.",
    },
    {
      disciplina: "Elétrico & Automação",
      status: "CONCLUIDO",
      documentoEntrada: "Casa_Patio_420m_Eletrico_R03.ifc",
      observacao: "Quadro Schneider Electric com proteção DPS/DR classe II e cabeamento estruturado.",
    },
    {
      disciplina: "Anexo de Lazer (Piscina)",
      status: "CONCLUIDO",
      documentoEntrada: "Casa_Patio_420m_Piscina_R03.ifc",
      observacao:
        "Piscina 32 m² de concreto armado com maquinário segregada à parte (R$ 85.000,00 adicionais ao coberto).",
    },
  ],
  documentosFaltantes: [],
  marcasConfig: {
    marcaAco: "Gerdau CA-50",
    marcaCimento: "Votoran CP-II",
    marcaTubos: "Tigre Redux / Silent / PPR",
    marcaLoucas: "Deca Linha Duna",
    marcaPisos: "Portobello Porcelanato 120x120",
    marcaTintas: "Suvinil Toque de Seda",
    marcaEsquadrias: "Linha Gold Alumínio Preto Microtexturizado",
    marcaEletrica: "Schneider Electric Orion",
  },
  tecnicosConfig: {
    tipoFundacao: "Estacas Hélice Contínua / Blocos de Coroamento",
    fckConcreto: "Fck 35 MPa",
    tipoAlvenaria: "Bloco Cerâmico Furado 14x19x29",
    tipoCobertura: "Laje Maciça Impermeabilizada com Rufo Perimetral",
    criterioSuprimentos: "Menor TCO (Frete + DIFAL + Desconto Volume)",
  },
  resumoFinanceiro: {
    custoTotalCentavos: 212200000, // R$ 2.122.000,00 (R$ 2.037.000,00 cobertos + R$ 85.000,00 piscina)
    custoM2Centavos: 485000, // R$ 4.850,00 / m² cobertos
    materiaisCentavos: 126294000, // R$ 1.262.940,00
    maoDeObraCentavos: 77406000, // R$ 774.060,00
    freteCentavos: 0,
    economiaCentavos: 14850000, // R$ 148.500,00
    prazoDias: 270,
    totalItens: 68,
  },
  parecerOficial:
    "Custo direto coberto de R$ 2.037.000,00 (R$ 4.850,00/m² Alto Padrão) + anexo de lazer piscina de 32 m² orçada separadamente em R$ 85.000,00, totalizando R$ 2.122.000,00. Marcas homologadas e aprovadas pelo contratante. Projeto executivo BIM IFC LOD 350 com 4 disciplinas compatibilizadas sem pendências.",
  logsIniciais: [
    "[KyttoIA Engine] Inicializando análise do Pacote: PROJ-CASA-PATIO-420.",
    "[KyttoIA Engine] Arquivo de Entrada: Casa_Patio_420m_Executivo_R03.ifc (Modelo BIM IFC LOD 350).",
    "[KyttoIA Engine] Área Coberta Principal: 420,00 m² · Anexo de Lazer Piscina: 32,00 m² orçada à parte (R$ 85.000,00).",
    "[KyttoIA Engine] Marcas Homologadas: Aprovadas pelo Contratante (Gerdau, Votoran, Tigre, Deca, Portobello, Suvinil, Schneider).",
    "[KyttoIA Engine] Status das Disciplinas: 100% Concluído (4 disciplinas compatibilizadas, 0 documentos faltantes).",
    "[KyttoIA Engine] Orçamento Sincronizado: R$ 2.037.000,00 cobertos (R$ 4.850,00/m²) + R$ 85.000,00 piscina = R$ 2.122.000,00 Total Geral.",
  ],
};

export const PACOTES_HOMOLOGADOS_KYTTO_IA: PacoteEngenhariaIa[] = [PACOTE_CASA_POPULAR_48, PACOTE_CASA_PATIO_420];

const CHAVE_STORAGE_PACOTE_ATIVO = "kytto_ia_pacote_ativo_id";
const PREFIXO_STORAGE_PACOTE = "kytto_ia_pacote_estado:";

// Memória em runtime para SSR / Vitest / Node
const memoriaStorage: Record<string, string> = {};

export function obterIdPacoteAtivo(): string {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const salvo = window.localStorage.getItem(CHAVE_STORAGE_PACOTE_ATIVO);
      if (salvo && (salvo === PACOTE_CASA_POPULAR_48.id || salvo === PACOTE_CASA_PATIO_420.id)) {
        return salvo;
      }
    }
  } catch {
    // Silencioso em SSR
  }
  if (memoriaStorage[CHAVE_STORAGE_PACOTE_ATIVO]) {
    return memoriaStorage[CHAVE_STORAGE_PACOTE_ATIVO]!;
  }
  return PACOTE_CASA_POPULAR_48.id;
}

export function salvarIdPacoteAtivo(id: string): void {
  memoriaStorage[CHAVE_STORAGE_PACOTE_ATIVO] = id;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(CHAVE_STORAGE_PACOTE_ATIVO, id);
    }
  } catch {
    // Silencioso
  }
}

export function salvarEstadoPacote(id: string, estado: any): void {
  const chave = `${PREFIXO_STORAGE_PACOTE}${id}`;
  const str = JSON.stringify(estado);
  memoriaStorage[chave] = str;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(chave, str);
    }
  } catch {
    // Silencioso
  }
}

export function carregarEstadoPacote(id: string): any | null {
  const chave = `${PREFIXO_STORAGE_PACOTE}${id}`;
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      const item = window.localStorage.getItem(chave);
      if (item) {
        return JSON.parse(item);
      }
    }
  } catch {
    // Silencioso
  }
  if (memoriaStorage[chave]) {
    try {
      return JSON.parse(memoriaStorage[chave]!);
    } catch {
      // Ignora erro de parse
    }
  }
  return null;
}

export function obterPacoteHomologado(id: string): PacoteEngenhariaIa {
  if (id === PACOTE_CASA_PATIO_420.id) {
    return PACOTE_CASA_PATIO_420;
  }
  return PACOTE_CASA_POPULAR_48;
}
export function criarProjetoInicialFallback(id: string): any {
  const def = obterPacoteHomologado(id);
  const ehPatio = def.id === PACOTE_CASA_PATIO_420.id;

  const itens = ehPatio
    ? [
        {
          id: "item-patio-1",
          codigoSinapi: "00000034",
          descricao: "Aço Gerdau CA-50 Cortado e Dobrado 10.0mm",
          especificacaoProjeto: "Armaduras longitudinais e estribos para vigas e pilares Fck 35 MPa",
          etapa: "ESTRUTURA",
          etapaNome: "4. Superestrutura & Concreto Armado",
          quantidadeFinal: 6800,
          unidade: "kg",
          marcaAtual: "Gerdau CA-50",
          modeloAtual: "Aço CA-50 Soldável",
          fornecedorCotado: "Distribuidora de Aço Cuiabá / Tangará",
          precoUnitarioCentavos: 1180, // R$ 11,80
          totalGeralItemCentavos: 8024000, // R$ 80.240,00
          subtotalMateriaisCentavos: 8024000,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-1",
              marca: "Gerdau CA-50",
              modelo: "Soldável",
              precoUnitarioCentavos: 1180,
              fornecedorNome: "Distribuidora Gerdau MT",
            },
            {
              id: "op-2",
              marca: "ArcelorMittal",
              modelo: "CA-50",
              precoUnitarioCentavos: 1210,
              fornecedorNome: "Aço MT",
            },
          ],
          opcaoSelecionadaId: "op-1",
        },
        {
          id: "item-patio-2",
          codigoSinapi: "00011147",
          descricao: "Concreto Usinado Bombeável Fck 35 MPa",
          especificacaoProjeto: "Lajes maciças, vigas de transição e pilares da residência",
          etapa: "ESTRUTURA",
          etapaNome: "4. Superestrutura & Concreto Armado",
          quantidadeFinal: 145,
          unidade: "m3",
          marcaAtual: "Votoran / Concrebrás",
          modeloAtual: "Slump 12±2 cm Brita 1",
          fornecedorCotado: "Concreteira Tangará",
          precoUnitarioCentavos: 56000, // R$ 560,00
          totalGeralItemCentavos: 8120000, // R$ 81.200,00
          subtotalMateriaisCentavos: 8120000,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-conc-1",
              marca: "Votoran / Concrebrás",
              modelo: "Fck 35",
              precoUnitarioCentavos: 56000,
              fornecedorNome: "Concreteira Tangará",
            },
          ],
          opcaoSelecionadaId: "op-conc-1",
        },
        {
          id: "item-patio-3",
          codigoSinapi: "00038120",
          descricao: "Porcelanato Portobello 120x120cm Retificado Acetinado",
          especificacaoProjeto: "Áreas sociais, salas integradas, circulação e pátio gourmet",
          etapa: "PISOS",
          etapaNome: "11. Contrapiso, Porcelanatos, Rodapés & Soleiras",
          quantidadeFinal: 380,
          unidade: "m2",
          marcaAtual: "Portobello Porcelanato 120x120",
          modeloAtual: "Cross Cut MT 120x120",
          fornecedorCotado: "Portobello Shop Cuiabá",
          precoUnitarioCentavos: 18500, // R$ 185,00
          totalGeralItemCentavos: 7030000, // R$ 70.300,00
          subtotalMateriaisCentavos: 7030000,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-piso-1",
              marca: "Portobello",
              modelo: "Cross Cut MT 120x120",
              precoUnitarioCentavos: 18500,
              fornecedorNome: "Portobello Shop",
            },
          ],
          opcaoSelecionadaId: "op-piso-1",
        },
        {
          id: "item-patio-4",
          codigoSinapi: "00039210",
          descricao: "Esquadrias de Alumínio Linha Gold Preto Microtexturizado",
          especificacaoProjeto: "Grandes panos de vidro de piso ao teto integrando ao pátio interno",
          etapa: "ESQUADRIAS",
          etapaNome: "13. Esquadrias de Alumínio, Vidros, Portas & Fechaduras",
          quantidadeFinal: 62,
          unidade: "m2",
          marcaAtual: "Linha Gold Alumínio Preto Microtexturizado",
          modeloAtual: "Linha Gold III com Vidro Laminado 8mm",
          fornecedorCotado: "Esquadrias Tangará Premium",
          precoUnitarioCentavos: 98000, // R$ 980,00
          totalGeralItemCentavos: 6076000, // R$ 60.760,00
          subtotalMateriaisCentavos: 6076000,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-esq-1",
              marca: "Linha Gold",
              modelo: "Preto Microtexturizado",
              precoUnitarioCentavos: 98000,
              fornecedorNome: "Esquadrias Tangará",
            },
          ],
          opcaoSelecionadaId: "op-esq-1",
        },
        {
          id: "item-patio-piscina",
          codigoSinapi: "00049901",
          descricao: "Piscina em Concreto Armado 32m² com Casa de Máquinas (Anexo Segregado)",
          especificacaoProjeto:
            "Estrutura estanque em concreto armado, revestimento pedra hijau, iluminação LED e filtro",
          etapa: "SERVICOS_COMPLEMENTARES",
          etapaNome: "15. Limpeza Pós-Obra, Ensaios Tecnológicos & Habite-se",
          quantidadeFinal: 1,
          unidade: "un",
          marcaAtual: "Anexo de Lazer Segregado",
          modeloAtual: "Piscina 8,00 x 4,00m Concreto Armado",
          fornecedorCotado: "Engenharia de Lazer Tangará",
          precoUnitarioCentavos: 8500000, // R$ 85.000,00
          totalGeralItemCentavos: 8500000,
          subtotalMateriaisCentavos: 5200000,
          subtotalMaoDeObraCentavos: 3300000,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "SERVICO" as const,
          opcoesDisponiveis: [
            {
              id: "op-pisc-1",
              marca: "Anexo Segregado",
              modelo: "32 m² Concreto",
              precoUnitarioCentavos: 8500000,
              fornecedorNome: "Engenharia de Lazer",
            },
          ],
          opcaoSelecionadaId: "op-pisc-1",
        },
      ]
    : [
        {
          id: "item-pop-1",
          codigoSinapi: "00000032",
          descricao: "Aço CA-50 10.0mm (Barras 12m)",
          especificacaoProjeto: "Armadura do radier de fundação e vergas/contravergas da alvenaria",
          etapa: "FUNDACAO",
          etapaNome: "3. Fundações & Infraestrutura",
          quantidadeFinal: 380,
          unidade: "kg",
          marcaAtual: "Sugerido SINAPI (Gerdau/ArcelorMittal)",
          modeloAtual: "Aço CA-50 Barra 12m",
          fornecedorCotado: "Comercial do Aço Tangará",
          precoUnitarioCentavos: 920, // R$ 9,20
          totalGeralItemCentavos: 349600, // R$ 3.496,00
          subtotalMateriaisCentavos: 349600,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-pop-aco-1",
              marca: "Sugerido SINAPI (Gerdau/ArcelorMittal)",
              modelo: "CA-50",
              precoUnitarioCentavos: 920,
              fornecedorNome: "Comercial Tangará",
            },
          ],
          opcaoSelecionadaId: "op-pop-aco-1",
        },
        {
          id: "item-pop-2",
          codigoSinapi: "00011145",
          descricao: "Concreto Usinado Fck 25 MPa",
          especificacaoProjeto: "Concretagem do radier de 12cm sobre lona plástica e brita graduada",
          etapa: "FUNDACAO",
          etapaNome: "3. Fundações & Infraestrutura",
          quantidadeFinal: 14,
          unidade: "m3",
          marcaAtual: "Sugerido SINAPI (Votoran/Ciplan)",
          modeloAtual: "Fck 25 MPa Brita 1",
          fornecedorCotado: "Concreteira Tangará",
          precoUnitarioCentavos: 48000, // R$ 480,00
          totalGeralItemCentavos: 672000, // R$ 6.720,00
          subtotalMateriaisCentavos: 672000,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-pop-conc-1",
              marca: "Sugerido SINAPI (Votoran/Ciplan)",
              modelo: "Fck 25",
              precoUnitarioCentavos: 48000,
              fornecedorNome: "Concreteira Tangará",
            },
          ],
          opcaoSelecionadaId: "op-pop-conc-1",
        },
        {
          id: "item-pop-3",
          codigoSinapi: "00007271",
          descricao: "Bloco Cerâmico Furado 9x19x19 cm",
          especificacaoProjeto: "Paredes de vedação com argamassa mista de assentamento 1:2:8",
          etapa: "ALVENARIA",
          etapaNome: "5. Alvenaria, Vedações & Divisórias",
          quantidadeFinal: 2800,
          unidade: "un",
          marcaAtual: "Sugerido SINAPI (Cerâmica Regional MT)",
          modeloAtual: "Bloco 6 Furos 9x19x19",
          fornecedorCotado: "Cerâmica Tangará",
          precoUnitarioCentavos: 145, // R$ 1,45
          totalGeralItemCentavos: 406000, // R$ 4.060,00
          subtotalMateriaisCentavos: 406000,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "A" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-pop-bloco-1",
              marca: "Sugerido SINAPI",
              modelo: "Bloco 6 Furos",
              precoUnitarioCentavos: 145,
              fornecedorNome: "Cerâmica Tangará",
            },
          ],
          opcaoSelecionadaId: "op-pop-bloco-1",
        },
        {
          id: "item-pop-4",
          codigoSinapi: "00007255",
          descricao: "Telha Fibrocimento Ondulada 6mm (sem amianto)",
          especificacaoProjeto: "Cobertura residencial sobre engradamento metálico leve",
          etapa: "COBERTURA",
          etapaNome: "6. Cobertura, Estrutura do Telhado & Calhas",
          quantidadeFinal: 58,
          unidade: "m2",
          marcaAtual: "Sugerido SINAPI (Brasilit/Eternit)",
          modeloAtual: "Ondulada 6mm",
          fornecedorCotado: "Madeireira e Materiais Tangará",
          precoUnitarioCentavos: 3400, // R$ 34,00
          totalGeralItemCentavos: 197200, // R$ 1.972,00
          subtotalMateriaisCentavos: 197200,
          subtotalMaoDeObraCentavos: 0,
          subtotalFreteCentavos: 0,
          classeCurvaAbc: "B" as const,
          tipoItem: "MATERIAL" as const,
          opcoesDisponiveis: [
            {
              id: "op-pop-telha-1",
              marca: "Sugerido SINAPI",
              modelo: "Ondulada 6mm",
              precoUnitarioCentavos: 3400,
              fornecedorNome: "Materiais Tangará",
            },
          ],
          opcaoSelecionadaId: "op-pop-telha-1",
        },
      ];

  return {
    id: def.id,
    nomeProjeto: def.nome,
    areaConstruidaM2: def.areaConstruidaM2,
    areaTerrenoM2: def.areaTerrenoM2,
    padraoConstrucao: def.padrao,
    cidadeDestino: def.cidade,
    ufDestino: def.uf,
    responsavelTecnico: def.responsavel,
    artRrtNumero: def.art,
    nomeArquivoOrigem: def.arquivoOrigem,
    formatoArquivo: def.formato,
    dataProcessamento: new Date().toISOString(),
    resumoFinanceiro: {
      totalGeralCentavos: def.resumoFinanceiro.custoTotalCentavos,
      totalMateriaisCentavos: def.resumoFinanceiro.materiaisCentavos,
      totalMaoDeObraCentavos: def.resumoFinanceiro.maoDeObraCentavos,
      totalFreteCentavos: def.resumoFinanceiro.freteCentavos,
      custoPorM2Centavos: def.resumoFinanceiro.custoM2Centavos,
      economiaEstimadaVsSinapiOficialCentavos: def.resumoFinanceiro.economiaCentavos,
      prazoConsolidadoDias: def.resumoFinanceiro.prazoDias,
      quantidadeItensTotal: def.resumoFinanceiro.totalItens,
      quantidadeMateriais: Math.round(def.resumoFinanceiro.totalItens * 0.7),
      quantidadeServicos: Math.round(def.resumoFinanceiro.totalItens * 0.3),
      totalClasseACentavos: Math.round(def.resumoFinanceiro.custoTotalCentavos * 0.8),
      totalClasseBCentavos: Math.round(def.resumoFinanceiro.custoTotalCentavos * 0.15),
      totalClasseCCentavos: Math.round(def.resumoFinanceiro.custoTotalCentavos * 0.05),
    },
    parecerGeralKyttoIa: def.parecerOficial,
    itens,
    diagnosticoQuantitativos: {
      linhasLidas: def.resumoFinanceiro.totalItens,
      casadasPorCodigo: Math.round(def.resumoFinanceiro.totalItens * 0.85),
      casadasPorDescricao: Math.round(def.resumoFinanceiro.totalItens * 0.15),
      semCasamento: 0,
      semPreco: 0,
      modeloIa: ehPatio ? "KyttoIA Neural BIM LOD 350" : "KyttoIA Paramétrico (Memorial)",
    },
  };
}
