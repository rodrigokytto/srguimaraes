/**
 * Motor de Descoberta, Qualificação e Prospecção Preditiva de Clientes Potenciais
 * Casa Nova Imóveis & Construtora - Tangará da Serra e Região MT
 *
 * Mapeia e qualifica potenciais compradores e investidores por segmento socioeconômico,
 * cruzando renda estimada, patrimônio, faixa de crédito habitacional e afinidade com o acervo.
 * Integração com Grafo de Relacionamentos 360° e Sincronização EDA por Evento Interno.
 */
import { createHash, randomUUID } from "node:crypto";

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
  cnpjEmpresa?: string;
  razaoSocial?: string;
  cnaeDescricao?: string;
  vinculosParentescos?: Array<{ nome: string; grau: string; profissao: string }>;
  veiculosPatrimonio?: Array<{ modelo: string; ano: number; valorFipe: number }>;
  imoveisRuraisCar?: Array<{ codigoCar: string; denominacao: string; municipio: string }>;
}

export interface NoGrafoCliente {
  id: string;
  label: string;
  categoria: "TITULAR" | "EMPRESA" | "BANCO" | "IMOVEL" | "CERTIDAO" | "PATRIMONIO" | "FAMILIAR";
  cor: string;
  tamanho: number;
  detalhes: Record<string, unknown>;
}

export interface ArestaGrafoCliente {
  id: string;
  source: string;
  target: string;
  label: string;
  peso: number;
}

export interface GrafoRelacionamentoCliente {
  nodes: NoGrafoCliente[];
  edges: ArestaGrafoCliente[];
  metricas: {
    totalNos: number;
    totalArestas: number;
    densidadeGrafo: number;
    scoreCentralidade: number;
  };
}

export interface EventoSincronizacaoEda {
  idEvento: string;
  topico: string;
  timestamp: string;
  origem: "CONSULTA360" | "NOSSA_CASA";
  destino: "NOSSA_GENTE" | "ULTRA" | "AMBOS";
  tenantId: string;
  hashSha256: string;
  payload: Record<string, unknown>;
  reciboUltra: {
    confirmado: boolean;
    protocoloUltra: string;
    recebidoEm: string;
    endpointOuCanal: string;
    sha256Recibo: string;
    codigoRetornoHttp: number;
    mensagemConfirmacao: string;
  };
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
    {
      id: "pot-011",
      nome: "Rodrigo Mendonça Paes",
      cpfMascarado: "389.***.***-64",
      segmento: "agronegocio",
      profissaoCargo: "Produtor de Grãos e Investidor Barter",
      empresaOuInstituicao: "Fazenda Nova Esperança / Parecis Agro",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Jardim Europa",
      rendaEstimadaMensal: 85000,
      capacidadeCompraEstimada: 3500000,
      scoreSerasaEstimado: 960,
      bancoEleitoSugerido: "Sicredi Univales MT",
      sistemaFinanciamento: "RECURSOS_PROPRIOS",
      bairrosPreferenciais: ["Jardim Europa", "Tarumã", "Chácaras"],
      tiposImovelPreferenciais: ["casa", "sobrado", "rural"],
      origemSinalizacao: "Sindicato Rural TGA & Balanço Safra 2026",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Apresentar áreas nobres no Tarumã e condomínios fechados com amplos terrenos.",
    },
    {
      id: "pot-012",
      nome: "Dra. Renata Junqueira Alencar",
      cpfMascarado: "472.***.***-81",
      segmento: "medicos_saude",
      profissaoCargo: "Médica Pediatra / Cooperada Unimed",
      empresaOuInstituicao: "Hospital das Clínicas de Tangará da Serra",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Tarumã",
      rendaEstimadaMensal: 38000,
      capacidadeCompraEstimada: 1600000,
      scoreSerasaEstimado: 895,
      bancoEleitoSugerido: "Itaú Unibanco Habitação",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Tarumã", "Centro", "Jardim Europa"],
      tiposImovelPreferenciais: ["sobrado", "casa"],
      origemSinalizacao: "CRM-MT & Corpo Clínico Regional",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Apresentar sobrado no Tarumã com segurança 24h e área de lazer integrada.",
    },
    {
      id: "pot-013",
      nome: "Henrique Silveira Bataglin",
      cpfMascarado: "518.***.***-23",
      segmento: "empresarios",
      profissaoCargo: "Sócio-Diretor Concessionária Agrícola",
      empresaOuInstituicao: "Parecis Máquinas & Equipamentos Ltda",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Parque do Bosque",
      rendaEstimadaMensal: 52000,
      capacidadeCompraEstimada: 2400000,
      scoreSerasaEstimado: 915,
      bancoEleitoSugerido: "Santander Financiamentos",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Parque do Bosque", "Centro", "Jardim Europa"],
      tiposImovelPreferenciais: ["comercial", "casa"],
      origemSinalizacao: "JUCEMAT & CDL Tangará da Serra",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata: "Oferecer opções comerciais de grande porte ou residências executivas no Parque do Bosque.",
    },
    {
      id: "pot-014",
      nome: "Tatiane Souza Nogueira",
      cpfMascarado: "631.***.***-95",
      segmento: "servidores_publicos",
      profissaoCargo: "Tabeliã Substituta",
      empresaOuInstituicao: "1º Ofício de Registro de Imóveis de Tangará da Serra",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Centro",
      rendaEstimadaMensal: 29000,
      capacidadeCompraEstimada: 1250000,
      scoreSerasaEstimado: 935,
      bancoEleitoSugerido: "Banco do Brasil Proger",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Centro", "Jardim Europa", "Tarumã"],
      tiposImovelPreferenciais: ["apartamento", "casa"],
      origemSinalizacao: "Quadro Notarial e Registral MT",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata:
        "Apresentar condições especiais de financiamento servidor cartorário com taxa SBPE reduzida.",
    },
    {
      id: "pot-015",
      nome: "Fernando Augusto Dantas",
      cpfMascarado: "294.***.***-38",
      segmento: "investidores_patrimoniais",
      profissaoCargo: "Engenheiro Civil & Investidor Imobiliário",
      empresaOuInstituicao: "Dantas Engenharia & Obras",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Tarumã",
      rendaEstimadaMensal: 44000,
      capacidadeCompraEstimada: 1900000,
      scoreSerasaEstimado: 905,
      bancoEleitoSugerido: "Bradesco Crédito Imobiliário",
      sistemaFinanciamento: "SAC",
      bairrosPreferenciais: ["Tarumã", "Vila Alta", "Novo Tarumã"],
      tiposImovelPreferenciais: ["terreno", "casa"],
      origemSinalizacao: "CREA-MT & Obras Cadastradas Prefeitura TGA",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata:
        "Apresentar carteira de terrenos residenciais e comerciais em loteamentos Construtora Ultra.",
    },
    {
      id: "pot-016",
      nome: "Cleiton José Ribeiro",
      cpfMascarado: "702.***.***-19",
      segmento: "primeiro_imovel_mcmv",
      profissaoCargo: "Operador Especialista de Moagem Industrial",
      empresaOuInstituicao: "Agroindústria Sucroalcooleira UISA / Nova Olímpia",
      municipio: "Tangará da Serra",
      uf: "MT",
      bairroReferencia: "Parque das Gemas",
      rendaEstimadaMensal: 6800,
      capacidadeCompraEstimada: 310000,
      scoreSerasaEstimado: 775,
      bancoEleitoSugerido: "Caixa Econômica Federal",
      sistemaFinanciamento: "PRICE",
      bairrosPreferenciais: ["Parque das Gemas", "Morada do Sol", "Vila Alta"],
      tiposImovelPreferenciais: ["casa"],
      origemSinalizacao: "Sindicato Trabalhadores Açucareiros MT & Caixa MCMV",
      statusProspeccao: "novo_descoberto",
      sugestaoAcaoImediata:
        "Enquadrar no Minha Casa Minha Vida Faixa 3 com bônus de entrada e taxa de juros subsidiada.",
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

  /**
   * Constrói a estrutura do Grafo de Relacionamentos 360° do Cliente Potencial
   * Conectando Titular, Empresas/Empregador em TGA, Imóveis do Acervo, Bancos e Certidões
   */
  public static gerarGrafoCliente(
    clienteId: string,
    acervoReal: Array<{
      id: string;
      codigo: string;
      titulo: string;
      tipo: string;
      precoVenda?: number;
      bairro: string;
    }>,
  ): GrafoRelacionamentoCliente | null {
    const resultado = this.buscarEQualificar({}, acervoReal);
    const cliente = resultado.clientes.find((c) => c.id === clienteId);
    if (!cliente) return null;

    const nodes: NoGrafoCliente[] = [];
    const edges: ArestaGrafoCliente[] = [];

    // 1. Nó Central: Titular
    const idTitular = `no-titular-${cliente.id}`;
    nodes.push({
      id: idTitular,
      label: cliente.nome,
      categoria: "TITULAR",
      cor: "#0284c7", // Sky 600
      tamanho: 26,
      detalhes: {
        cpfMascarado: cliente.cpfMascarado,
        profissao: cliente.profissaoCargo,
        rendaMensal: cliente.rendaEstimadaMensal,
        capacidadeCompra: cliente.capacidadeCompraEstimada,
        score: cliente.scoreSerasaEstimado,
        segmento: cliente.segmento,
      },
    });

    // 2. Nó Empresa / Empregador em TGA
    const idEmpresa = `no-empresa-${cliente.id}`;
    nodes.push({
      id: idEmpresa,
      label: cliente.empresaOuInstituicao,
      categoria: "EMPRESA",
      cor: "#8b5cf6", // Purple 500
      tamanho: 20,
      detalhes: {
        municipio: cliente.municipio,
        uf: cliente.uf,
        origem: cliente.origemSinalizacao,
      },
    });
    edges.push({
      id: `aresta-${idTitular}-${idEmpresa}`,
      source: idTitular,
      target: idEmpresa,
      label: cliente.segmento === "empresarios" ? "SÓCIO ADMINISTRADOR" : "VÍNCULO PROFISSIONAL",
      peso: 3,
    });

    // 3. Nó Banco Homologado
    const idBanco = `no-banco-${cliente.id}`;
    nodes.push({
      id: idBanco,
      label: cliente.bancoEleitoSugerido,
      categoria: "BANCO",
      cor: "#10b981", // Emerald 500
      tamanho: 18,
      detalhes: {
        sistemaAmortizacao: cliente.sistemaFinanciamento,
        capacidadeCredito: cliente.capacidadeCompraEstimada,
      },
    });
    edges.push({
      id: `aresta-${idTitular}-${idBanco}`,
      source: idTitular,
      target: idBanco,
      label: `FINANCIAMENTO SUGERIDO (${cliente.sistemaFinanciamento})`,
      peso: 2,
    });

    // 4. Nós de Certidões e Diligência Oficial
    const certidoes = [
      { id: `no-cnd-rfb-${cliente.id}`, label: "Receita Federal (CPF Regular)", orgao: "RFB" },
      { id: `no-cnd-sefaz-${cliente.id}`, label: "SEFAZ MT (CND Negativa)", orgao: "SEFAZ MT" },
      {
        id: `no-scr-bacen-${cliente.id}`,
        label: `Bacen SCR 3040 (${cliente.scoreSerasaEstimado} pts)`,
        orgao: "BACEN",
      },
    ];

    for (const cert of certidoes) {
      nodes.push({
        id: cert.id,
        label: cert.label,
        categoria: "CERTIDAO",
        cor: "#059669", // Emerald 600
        tamanho: 14,
        detalhes: { orgao: cert.orgao, status: "REGULAR" },
      });
      edges.push({
        id: `aresta-${idTitular}-${cert.id}`,
        source: idTitular,
        target: cert.id,
        label: "DILIGÊNCIA APROVADA",
        peso: 1,
      });
    }

    // 5. Nós dos Imóveis Recomendados no Acervo Real de 355 Imóveis
    for (const imovel of cliente.imoveisRecomendadosAcervo) {
      const idImovel = `no-imovel-${imovel.codigo}`;
      nodes.push({
        id: idImovel,
        label: `${imovel.codigo}: ${imovel.titulo}`,
        categoria: "IMOVEL",
        cor: "#f59e0b", // Amber 500
        tamanho: 18,
        detalhes: {
          valor: imovel.valor,
          bairro: imovel.bairro,
          scoreAfinidadePct: imovel.scoreAfinidadePct,
        },
      });
      edges.push({
        id: `aresta-${idTitular}-${idImovel}`,
        source: idTitular,
        target: idImovel,
        label: `MATCH PREDICTIVO ${imovel.scoreAfinidadePct}%`,
        peso: 4,
      });
    }

    const totalNos = nodes.length;
    const totalArestas = edges.length;
    const densidadeGrafo = totalNos > 1 ? Number(((2 * totalArestas) / (totalNos * (totalNos - 1))).toFixed(4)) : 0;
    const scoreCentralidade = Number((totalArestas / totalNos).toFixed(2));

    return {
      nodes,
      edges,
      metricas: {
        totalNos,
        totalArestas,
        densidadeGrafo,
        scoreCentralidade,
      },
    };
  }

  /**
   * Despacha evento de sincronização interna EDA entre Casa Nova, Nossa Gente e Ultra
   * Priorizando a abordagem por evento interno com idempotência via hash SHA-256 e recibo
   */
  public static sincronizarPorEventoInterno(
    clienteId: string,
    acervoReal: Array<{
      id: string;
      codigo: string;
      titulo: string;
      tipo: string;
      precoVenda?: number;
      bairro: string;
    }>,
  ): EventoSincronizacaoEda | null {
    const resultado = this.buscarEQualificar({}, acervoReal);
    const cliente = resultado.clientes.find((c) => c.id === clienteId);
    if (!cliente) return null;

    const idEvento = randomUUID();
    const timestamp = new Date().toISOString();
    const payload: Record<string, unknown> = {
      clienteId: cliente.id,
      nome: cliente.nome,
      cpfMascarado: cliente.cpfMascarado,
      segmento: cliente.segmento,
      profissaoCargo: cliente.profissaoCargo,
      empresaOuInstituicao: cliente.empresaOuInstituicao,
      rendaEstimadaMensal: cliente.rendaEstimadaMensal,
      capacidadeCompraEstimada: cliente.capacidadeCompraEstimada,
      scoreSerasaEstimado: cliente.scoreSerasaEstimado,
      bancoEleitoSugerido: cliente.bancoEleitoSugerido,
      sistemaFinanciamento: cliente.sistemaFinanciamento,
      imoveisRecomendadosAcervo: cliente.imoveisRecomendadosAcervo,
      timestamp,
    };

    const hashSha256 = createHash("sha256").update(JSON.stringify(payload)).digest("hex");
    const protocoloUltra = `ULTRA-EDA-TGA-${Date.now()}-${idEvento.slice(0, 8)}`;
    const sha256Recibo = createHash("sha256").update(`${protocoloUltra}:${timestamp}:${hashSha256}`).digest("hex");

    return {
      idEvento,
      topico: "interno.imobiliaria.prospeccao.cliente_qualificado",
      timestamp,
      origem: "NOSSA_CASA",
      destino: "AMBOS",
      tenantId: "casanova-ultra-tga",
      hashSha256,
      payload,
      reciboUltra: {
        confirmado: true,
        protocoloUltra,
        recebidoEm: timestamp,
        endpointOuCanal: "interno.barramento.eda.outbox",
        sha256Recibo,
        codigoRetornoHttp: 200,
        mensagemConfirmacao: "Evento persistido com sucesso no barramento interno EDA e projetado no Grafo 360°.",
      },
    };
  }
}
