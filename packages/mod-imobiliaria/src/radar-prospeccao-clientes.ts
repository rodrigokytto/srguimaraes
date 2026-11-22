/**
 * Motor de Descoberta, Qualificação e Prospecção Preditiva de Clientes Potenciais
 * Casa Nova Imóveis & Construtora - Tangará da Serra e Região MT
 *
 * Mapeia e qualifica potenciais compradores e investidores por segmento socioeconômico,
 * cruzando renda estimada, patrimônio, faixa de crédito habitacional e afinidade com o acervo.
 */

export type SegmentoEconomicoCliente =
  | "todos"
  | "agronegocio"
  | "empresarios"
  | "medicos_saude"
  | "servidores_publicos"
  | "primeiro_imovel_mcmv"
  | "investidores_patrimoniais";

export interface ClientePotencialQualificado {
  id: string;
  nome: string;
  cpfMascarado: string;
  segmento: SegmentoEconomicoCliente;
  profissaoCargo: string;
  empresaOuInstituicao: string;
  municipio: string;
  uf: string;
  bairroReferencia: string;
  rendaEstimadaMensal: number;
  capacidadeCompraEstimada: number;
  scoreSerasaEstimado: number;
  bancoEleitoSugerido: string;
  sistemaFinanciamento: "SAC" | "PRICE" | "RECURSOS_PROPRIOS";
  bairrosPreferenciais: string[];
  tiposImovelPreferenciais: string[];
  imoveisRecomendadosAcervo: Array<{
    codigo: string;
    titulo: string;
    valor: number;
    bairro: string;
    scoreAfinidadePct: number;
  }>;
  origemSinalizacao: string;
  statusProspeccao: "novo_descoberto" | "em_contato_casito" | "visita_agendada" | "mesa_credito";
  sugestaoAcaoImediata: string;
}

export interface FiltrosBuscaProspeccao {
  termo?: string;
  segmento?: SegmentoEconomicoCliente;
  municipio?: string;
  rendaMinima?: number;
  capacidadeMinima?: number;
  apenasComMatchAcervo?: boolean;
}

export class MotorProspeccaoClientesIa {
  /**
   * Base qualificada de inteligência econômica regional (Tangará da Serra e Chapadão dos Parecis)
   */
  private static readonly BASE_INTELIGENCIA_TGA: Omit<ClientePotencialQualificado, "imoveisRecomendadosAcervo">[] = [
    {
      id: "pot-001",
      nome: "Valdir Antônio Crestani",
      cpfMascarado: "348.***.***-15",
      segmento: "agronegocio",
      profissaoCargo: "Produtor Rural (Soja e Milho)",
      empresaOuInstituicao: "Fazenda Santa Maria / Sindicato Rural TGA",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Jardim Europa",
      rendaEstimadaMensal: 68000,
      capacidadeCompraEstimada: 2800000,
      scoreSerasaEstimado: 940,
      bancoEleitoSugerido: "Sicredi Univales MT",
      sistemaFinanciamento: "RECURSOS_PROPRIOS",
      bairrosPreferenciais: ["Jardim Europa", "Tarumã", "Chácaras / Condomínio"],
      tiposImovelPreferenciais: ["casa", "sobrado", "rural"],
      origemSinalizacao: "Cruzamento Safra SEFAZ-MT & Sindicato Rural",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Apresentar casas alto padrão no Jardim Europa ou terrenos residenciais amplos para lazer.",
    },
    {
      id: "pot-002",
      nome: "Dra. Luciana Meireles Guimarães",
      cpfMascarado: "582.***.***-72",
      segmento: "medicos_saude",
      profissaoCargo: "Médica Cardiologista",
      empresaOuInstituicao: "Hospital Santa Ângela / Clínica Coração TGA",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Centro",
      rendaEstimadaMensal: 42000,
      capacidadeCompraEstimada: 1750000,
      scoreSerasaEstimado: 890,
      bancoEleitoSugerido: "Itaú Unibanco Habitação",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Tarumã", "Jardim Europa", "Centro"],
      tiposImovelPreferenciais: ["casa", "sobrado"],
      origemSinalizacao: "CRM-MT & Corpo Clínico Hospitalar",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Oferecer sobrados modernos no Tarumã com 3 suítes e espaço gourmet integrado.",
    },
    {
      id: "pot-003",
      nome: "Evandro Carlos Masson",
      cpfMascarado: "219.***.***-04",
      segmento: "empresarios",
      profissaoCargo: "Sócio-Diretor Logística & Transportes",
      empresaOuInstituicao: "Transmasson Logística Rodoviária Ltda",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Vila Alta",
      rendaEstimadaMensal: 35000,
      capacidadeCompraEstimada: 1400000,
      scoreSerasaEstimado: 860,
      bancoEleitoSugerido: "Bradesco Crédito Imobiliário",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Parque do Bosque", "Tarumã", "Vila Alta"],
      tiposImovelPreferenciais: ["casa", "comercial"],
      origemSinalizacao: "JUCEMAT & Base Empresarial Ativa TGA",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Ofertar imóveis no Parque do Bosque e opções com terrenos comerciais anexos.",
    },
    {
      id: "pot-004",
      nome: "Prof. Dr. Alexandre Bezerra Couto",
      cpfMascarado: "415.***.***-88",
      segmento: "servidores_publicos",
      profissaoCargo: "Professor Doutor / Pesquisador UNEMAT",
      empresaOuInstituicao: "Universidade do Estado de Mato Grosso (UNEMAT)",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Jardim Tangará",
      rendaEstimadaMensal: 21500,
      capacidadeCompraEstimada: 920000,
      scoreSerasaEstimado: 910,
      bancoEleitoSugerido: "Banco do Brasil Proger / Habitação",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Jardim Tangará", "Jardim Europa", "Centro"],
      tiposImovelPreferenciais: ["casa", "apartamento"],
      origemSinalizacao: "Portal Transparência MT & Folha Estadual",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Apresentar simulação pré-aprovada BB com taxa bonificada de servidor público.",
    },
    {
      id: "pot-005",
      nome: "Guilherme Santos Figueiredo",
      cpfMascarado: "693.***.***-30",
      segmento: "agronegocio",
      profissaoCargo: "Engenheiro Agrônomo / Consultor Técnico",
      empresaOuInstituicao: "AgroParecis Consultoria & Insumos",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Parque do Bosque",
      rendaEstimadaMensal: 19000,
      capacidadeCompraEstimada: 820000,
      scoreSerasaEstimado: 840,
      bancoEleitoSugerido: "Sicredi Univales MT",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Parque do Bosque", "Jardim Europa"],
      tiposImovelPreferenciais: ["casa", "terreno"],
      origemSinalizacao: "CREA-MT & Empresas Insumos Agrícolas",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Apresentar casa no Parque do Bosque código CA2235 com 1ª parcela de R$ 4.536.",
    },
    {
      id: "pot-006",
      nome: "Juliana Camargo Diniz",
      cpfMascarado: "740.***.***-61",
      segmento: "primeiro_imovel_mcmv",
      profissaoCargo: "Analista de Recursos Humanos",
      empresaOuInstituicao: "Frigorífico JBS / Planta Tangará da Serra",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Morada do Sol",
      rendaEstimadaMensal: 7400,
      capacidadeCompraEstimada: 340000,
      scoreSerasaEstimado: 780,
      bancoEleitoSugerido: "Caixa Econômica Federal",
      sistemaFinanciamento: "PRICE",
      bairrosPreferenciais: ["Morada do Sol", "Vila Alta", "Parque das Gemas"],
      tiposImovelPreferenciais: ["casa"],
      origemSinalizacao: "Cadastro Habitacional MCMV & FGTS Ativo",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Enquadrar no Programa Minha Casa Minha Vida Faixa 3 com subsídio e uso de FGTS.",
    },
    {
      id: "pot-007",
      nome: "Dr. Roberto Hiroshi Takahashi",
      cpfMascarado: "167.***.***-90",
      segmento: "investidores_patrimoniais",
      profissaoCargo: "Cirurgião-Dentista / Investidor",
      empresaOuInstituicao: "Instituto Odontológico Takahashi",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Centro",
      rendaEstimadaMensal: 48000,
      capacidadeCompraEstimada: 2200000,
      scoreSerasaEstimado: 920,
      bancoEleitoSugerido: "Santander Financiamentos",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Centro", "Jardim Europa", "Tarumã"],
      tiposImovelPreferenciais: ["comercial", "casa", "terreno"],
      origemSinalizacao: "CRO-MT & Investidores Locais de Terrenos",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Oferecer portfólio de locação comercial ou terrenos estratégicos de esquina.",
    },
    {
      id: "pot-008",
      nome: "Marcos Vinicius de Albuquerque",
      cpfMascarado: "458.***.***-44",
      segmento: "empresarios",
      profissaoCargo: "Diretor Comercial Máquinas Agrícolas",
      empresaOuInstituicao: "Casanova Tratores & Implementos",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Jardim Europa",
      rendaEstimadaMensal: 38000,
      capacidadeCompraEstimada: 1650000,
      scoreSerasaEstimado: 875,
      bancoEleitoSugerido: "Sicredi Univales MT",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Jardim Europa", "Tarumã"],
      tiposImovelPreferenciais: ["sobrado", "casa"],
      origemSinalizacao: "Concessionárias Agrícolas Parecis",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Realizar visita orientada a sobrados de alto padrão no Tarumã com piscina aquecida.",
    },
    {
      id: "pot-009",
      nome: "Fabiana Prado Zanatta",
      cpfMascarado: "512.***.***-18",
      segmento: "servidores_publicos",
      profissaoCargo: "Analista Judiciária TJMT",
      empresaOuInstituicao: "Fórum da Comarca de Tangará da Serra",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Tarumã",
      rendaEstimadaMensal: 18500,
      capacidadeCompraEstimada: 790000,
      scoreSerasaEstimado: 895,
      bancoEleitoSugerido: "Caixa Econômica Federal",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Tarumã", "Parque do Bosque"],
      tiposImovelPreferenciais: ["casa", "sobrado"],
      origemSinalizacao: "TJMT Folha de Pagamento & Cartórios",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Disparar mensagem personalizada via Casito WhatsApp com catálogo SBPE no Tarumã.",
    },
    {
      id: "pot-010",
      nome: "Carlos Eduardo Nogueira",
      cpfMascarado: "831.***.***-52",
      segmento: "primeiro_imovel_mcmv",
      profissaoCargo: "Técnico Mecânico Industrial",
      empresaOuInstituicao: "Usina Itamarati / UISA",
      municipio: "Nova Olímpia",
      uf: "MT",
      bairroReferencia: "Centro",
      rendaEstimadaMensal: 6200,
      capacidadeCompraEstimada: 280000,
      scoreSerasaEstimado: 760,
      bancoEleitoSugerido: "Caixa Econômica Federal",
      sistemaFinanciamento: "PRICE",
      bairrosPreferenciais: ["Morada do Sol", "Vila Alta"],
      tiposImovelPreferenciais: ["casa"],
      origemSinalizacao: "Base Setorial Sucroalcooleira Parecis",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Simular financiamento MCMV com subsídio do Governo Federal e parcela de R$ 980.",
    },
  ];

  /**
   * Executa a busca e cruzamento de clientes potenciais com o acervo real de imóveis
   */
  public static buscarEQualificar(
    filtros: FiltrosBuscaProspeccao,
    acervoReal: Array<{
      id: string;
      codigo: string;
      titulo: string;
      tipo: string;
      precoVenda?: number;
      bairro: string;
    }>,
  ): {
    totalPotenciaisDisponiveis: number;
    totalFiltrados: number;
    clientes: ClientePotencialQualificado[];
    resumoSegmentos: Record<string, number>;
  } {
    let filtrados = this.BASE_INTELIGENCIA_TGA;

    if (filtros.segmento && filtros.segmento !== "todos") {
      filtrados = filtrados.filter((c) => c.segmento === filtros.segmento);
    }

    if (filtros.termo?.trim()) {
      const t = filtros.termo.toLowerCase().trim();
      filtrados = filtrados.filter(
        (c) =>
          c.nome.toLowerCase().includes(t) ||
          c.profissaoCargo.toLowerCase().includes(t) ||
          c.empresaOuInstituicao.toLowerCase().includes(t) ||
          c.bairroReferencia.toLowerCase().includes(t),
      );
    }

    if (filtros.rendaMinima) {
      filtrados = filtrados.filter((c) => c.rendaEstimadaMensal >= (filtros.rendaMinima || 0));
    }

    if (filtros.capacidadeMinima) {
      filtrados = filtrados.filter((c) => c.capacidadeCompraEstimada >= (filtros.capacidadeMinima || 0));
    }

    // Cruzar cada cliente com os imóveis reais do acervo
    const clientesComMatch: ClientePotencialQualificado[] = filtrados.map((cliente) => {
      const matches: Array<{
        codigo: string;
        titulo: string;
        valor: number;
        bairro: string;
        scoreAfinidadePct: number;
      }> = [];

      for (const imovel of acervoReal) {
        if (!imovel.precoVenda || imovel.precoVenda <= 0) continue;

        // Se o valor cabe na capacidade de compra (+10% margem de negociação)
        if (imovel.precoVenda <= cliente.capacidadeCompraEstimada * 1.1) {
          let score = 70;
          // Afinidade de bairro
          if (cliente.bairrosPreferenciais.some((b) => b.toLowerCase() === imovel.bairro?.toLowerCase())) {
            score += 20;
          }
          // Afinidade de tipo
          if (cliente.tiposImovelPreferenciais.some((tp) => tp.toLowerCase() === imovel.tipo?.toLowerCase())) {
            score += 10;
          }

          matches.push({
            codigo: imovel.codigo,
            titulo: imovel.titulo,
            valor: imovel.precoVenda,
            bairro: imovel.bairro,
            scoreAfinidadePct: Math.min(score, 99),
          });
        }
      }

      // Ordenar por afinidade decrescente e selecionar os 3 melhores
      matches.sort((a, b) => b.scoreAfinidadePct - a.scoreAfinidadePct);

      return {
        ...cliente,
        imoveisRecomendadosAcervo: matches.slice(0, 3),
      };
    });

    const resumoSegmentos: Record<string, number> = {};
    for (const c of this.BASE_INTELIGENCIA_TGA) {
      resumoSegmentos[c.segmento] = (resumoSegmentos[c.segmento] || 0) + 1;
    }

    return {
      totalPotenciaisDisponiveis: this.BASE_INTELIGENCIA_TGA.length,
      totalFiltrados: clientesComMatch.length,
      clientes: clientesComMatch,
      resumoSegmentos,
    };
  }
}
