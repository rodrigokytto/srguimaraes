import type {
  AdministradoraConsorcio,
  CategoriaConsorcio,
  CotaConsorcio,
  FiltrosCarteiraConsorcio,
  KpisCarteiraConsorcio,
  ModalidadeParcela,
  RegraAdministradora,
  SimulacaoEntrada,
  SimulacaoResultado,
} from "../../types/consorcio";

export const TABELAS_ADMINISTRADORAS: Record<AdministradoraConsorcio, RegraAdministradora> = {
  porto_seguro: {
    id: "porto_seguro",
    nome: "Porto Seguro Consórcios",
    taxaAdmMediaPct: 18.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.038,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 90, 120, 150, 180, 200],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "servicos"],
  },
  caixa_consorcios: {
    id: "caixa_consorcios",
    nome: "Caixa Consórcios",
    taxaAdmMediaPct: 16.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [120, 150, 180, 200, 240],
    categoriasAtendidas: ["imobiliario", "pesados_agro"],
  },
  rodobens: {
    id: "rodobens",
    nome: "Rodobens Consórcios",
    taxaAdmMediaPct: 17.5,
    fundoReservaPct: 2.5,
    seguroVidaMensalPct: 0.04,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 100, 120, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "pesados_agro"],
  },
  embracon: {
    id: "embracon",
    nome: "Embracon Consórcios",
    taxaAdmMediaPct: 19.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.042,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 25.0,
    prazosDisponiveis: [48, 60, 80, 100, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "servicos"],
  },
  santander: {
    id: "santander",
    nome: "Santander Consórcios",
    taxaAdmMediaPct: 17.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.039,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180, 220],
    categoriasAtendidas: ["imobiliario", "veiculo_leve"],
  },
  itau: {
    id: "itau",
    nome: "Itaú Consórcios",
    taxaAdmMediaPct: 17.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.038,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180],
    categoriasAtendidas: ["imobiliario", "veiculo_leve"],
  },
  bb_consorcios: {
    id: "bb_consorcios",
    nome: "BB Consórcios (Banco do Brasil)",
    taxaAdmMediaPct: 16.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.036,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 100, 120, 180, 200],
    categoriasAtendidas: ["imobiliario", "pesados_agro", "veiculo_leve"],
  },
  bradesco: {
    id: "bradesco",
    nome: "Bradesco Consórcios",
    taxaAdmMediaPct: 16.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.036,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 120, 180, 200],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "pesados_agro"],
  },
  ademicon: {
    id: "ademicon",
    nome: "Ademicon Consórcios",
    taxaAdmMediaPct: 15.0,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.034,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 33.0,
    prazosDisponiveis: [120, 150, 180, 200, 240],
    categoriasAtendidas: ["imobiliario", "veiculo_leve", "servicos"],
  },
  magalu: {
    id: "magalu",
    nome: "Consórcio Magalu",
    taxaAdmMediaPct: 18.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.04,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 25.0,
    prazosDisponiveis: [36, 48, 60, 80, 100],
    categoriasAtendidas: ["veiculo_leve", "servicos"],
  },
  yamaha: {
    id: "yamaha",
    nome: "Consórcio Yamaha",
    taxaAdmMediaPct: 19.5,
    fundoReservaPct: 3.0,
    seguroVidaMensalPct: 0.045,
    permiteLanceEmbutido: false,
    maxLanceEmbutidoPct: 0,
    prazosDisponiveis: [36, 48, 60, 72],
    categoriasAtendidas: ["veiculo_leve"],
  },
  randon: {
    id: "randon",
    nome: "Randon Consórcios",
    taxaAdmMediaPct: 15.5,
    fundoReservaPct: 2.0,
    seguroVidaMensalPct: 0.035,
    permiteLanceEmbutido: true,
    maxLanceEmbutidoPct: 30.0,
    prazosDisponiveis: [60, 84, 100, 120],
    categoriasAtendidas: ["pesados_agro"],
  },
};

export const TAXAS_PADRAO_CATEGORIA: Record<
  CategoriaConsorcio,
  { taxaAdm: number; prazoMax: number; jurosFinanciamentoAnual: number }
> = {
  imobiliario: { taxaAdm: 17.0, prazoMax: 240, jurosFinanciamentoAnual: 11.5 },
  veiculo_leve: { taxaAdm: 18.0, prazoMax: 100, jurosFinanciamentoAnual: 18.5 },
  pesados_agro: { taxaAdm: 16.0, prazoMax: 120, jurosFinanciamentoAnual: 15.0 },
  servicos: { taxaAdm: 19.0, prazoMax: 48, jurosFinanciamentoAnual: 24.0 },
  carta_contemplada: { taxaAdm: 17.0, prazoMax: 180, jurosFinanciamentoAnual: 12.0 },
};

/**
 * Calcula a simulação completa de um consórcio e o comparativo de economia
 * contra o financiamento bancário tradicional de mercado.
 */
export function calcularSimulacaoConsorcio(entrada: SimulacaoEntrada): SimulacaoResultado {
  const { categoria, valorCredito, prazoMeses, modalidadeParcela = "integral", administradoraSugerida } = entrada;

  const regraAdmin = administradoraSugerida ? TABELAS_ADMINISTRADORAS[administradoraSugerida] : null;
  const padrao = TAXAS_PADRAO_CATEGORIA[categoria] ?? TAXAS_PADRAO_CATEGORIA.imobiliario;

  const taxaAdmTotalPct = regraAdmin?.taxaAdmMediaPct ?? padrao.taxaAdm;
  const fundoReservaPct = regraAdmin?.fundoReservaPct ?? 2.0;
  const seguroMensalPct = regraAdmin?.seguroVidaMensalPct ?? 0.038;

  // No consórcio, o custo total é: Fundo Comum (100%) + Taxa de Administração + Fundo de Reserva + Seguro
  const percentualTotal = 100 + taxaAdmTotalPct + fundoReservaPct;
  const montanteTotalBase = valorCredito * (percentualTotal / 100);
  const parcelaBaseMensal = montanteTotalBase / prazoMeses;
  const valorSeguroMensal = valorCredito * (seguroMensalPct / 100);

  const parcelaIntegralMensal = parcelaBaseMensal + valorSeguroMensal;
  const custoTotalConsorcio = parcelaIntegralMensal * prazoMeses;
  const taxaAdmMensalPct = taxaAdmTotalPct / prazoMeses;

  // Modalidade de parcela reduzida até a contemplação
  let parcelaReduzidaMensal: number | undefined;
  if (modalidadeParcela === "reduzida_70") {
    parcelaReduzidaMensal = parcelaIntegralMensal * 0.7;
  } else if (modalidadeParcela === "reduzida_50") {
    parcelaReduzidaMensal = parcelaIntegralMensal * 0.5;
  }

  // Comparativo com Financiamento Bancário (Tabela SAC / PRICE)
  const taxaJurosAnualEstimadaPct = padrao.jurosFinanciamentoAnual;
  const taxaJurosMensal = (1 + taxaJurosAnualEstimadaPct / 100) ** (1 / 12) - 1;

  // Simulação Financiamento pela Tabela PRICE (parcela fixa) para comparação de CET
  const fatorPrice =
    ((1 + taxaJurosMensal) ** prazoMeses * taxaJurosMensal) / ((1 + taxaJurosMensal) ** prazoMeses - 1);
  const parcelaInicialFinanciamento = valorCredito * fatorPrice;
  const parcelaFinalFinanciamento = parcelaInicialFinanciamento;
  const custoTotalFinanciamento = parcelaInicialFinanciamento * prazoMeses;

  const economiaConsorcioValor = Math.max(0, custoTotalFinanciamento - custoTotalConsorcio);
  const economiaConsorcioPercentual = (economiaConsorcioValor / custoTotalFinanciamento) * 100;

  // Lance Embutido
  const permiteLanceEmbutido = regraAdmin ? regraAdmin.permiteLanceEmbutido : true;
  const percentualMaxLance = regraAdmin ? regraAdmin.maxLanceEmbutidoPct : 30.0;
  const valorMaximoLance = permiteLanceEmbutido ? valorCredito * (percentualMaxLance / 100) : 0;
  const creditoLiquidoRecebido = valorCredito - valorMaximoLance;

  return {
    valorCredito,
    prazoMeses,
    categoria,
    taxaAdmTotalPct,
    fundoReservaPct,
    taxaAdmMensalPct: Number(taxaAdmMensalPct.toFixed(4)),
    parcelaIntegralMensal: Math.round(parcelaIntegralMensal * 100) / 100,
    parcelaReduzidaMensal: parcelaReduzidaMensal ? Math.round(parcelaReduzidaMensal * 100) / 100 : undefined,
    custoTotalConsorcio: Math.round(custoTotalConsorcio * 100) / 100,
    comparativoFinanciamento: {
      taxaJurosAnualEstimadaPct,
      parcelaInicialFinanciamento: Math.round(parcelaInicialFinanciamento * 100) / 100,
      parcelaFinalFinanciamento: Math.round(parcelaFinalFinanciamento * 100) / 100,
      custoTotalFinanciamento: Math.round(custoTotalFinanciamento * 100) / 100,
      economiaConsorcioValor: Math.round(economiaConsorcioValor * 100) / 100,
      economiaConsorcioPercentual: Number(economiaConsorcioPercentual.toFixed(2)),
    },
    lanceEmbutidoMaximo: {
      permite: permiteLanceEmbutido,
      percentualMaximo: percentualMaxLance,
      valorMaximoLance: Math.round(valorMaximoLance * 100) / 100,
      creditoLiquidoRecebido: Math.round(creditoLiquidoRecebido * 100) / 100,
    },
  };
}

export const simularConsorcio = calcularSimulacaoConsorcio;

/**
 * Simula em paralelo todas as administradoras aptas para a categoria
 * e retorna lista ordenada por menor taxa ou melhor condição.
 */
export function simularMultiplasAdministradoras(
  entradaOuValor: SimulacaoEntrada | number,
  prazoMeses?: number,
  categoria?: CategoriaConsorcio,
  modalidadeParcela?: ModalidadeParcela,
): {
  administradora: RegraAdministradora;
  resultado: SimulacaoResultado;
}[] {
  const entrada: SimulacaoEntrada =
    typeof entradaOuValor === "object"
      ? entradaOuValor
      : {
          valorCredito: entradaOuValor,
          prazoMeses: prazoMeses ?? 180,
          categoria: categoria ?? "imobiliario",
          modalidadeParcela: modalidadeParcela ?? "integral",
        };

  const adminsAptas = Object.values(TABELAS_ADMINISTRADORAS).filter((adm) =>
    adm.categoriasAtendidas.includes(entrada.categoria),
  );

  return adminsAptas
    .map((adm) => {
      const resultado = calcularSimulacaoConsorcio({
        ...entrada,
        administradoraSugerida: adm.id,
      });
      return { administradora: adm, resultado };
    })
    .sort((a, b) => a.resultado.parcelaIntegralMensal - b.resultado.parcelaIntegralMensal);
}

/** Formata valor numérico como moeda corrente nacional BRL. */
export function formatarMoeda(valor: number): string {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Formata percentual padrão brasileiro. */
export function formatarPercentual(pct: number, decimais = 2): string {
  return `${pct.toFixed(decimais).replace(".", ",")}%`;
}

// ============================================================================
// CARTEIRA DE CONSÓRCIOS — SEED DATA E PERSISTÊNCIA REAL
// ============================================================================

export const COTAS_CARTEIRA_DEMO: CotaConsorcio[] = [
  {
    id: "COT-2026-001",
    numeroProposta: "PRP-90214",
    grupo: "1085",
    cota: "0342",
    versao: "01",
    clienteNome: "Agropecuária Rio Formoso Ltda (Marcos Vinicius)",
    clienteCpfCnpj: "04.882.194/0001-45",
    clienteTelefone: "(65) 99981-2234",
    clienteEmail: "marcos.agro@gmail.com",
    cidade: "Tangará da Serra",
    uf: "MT",
    administradora: "caixa_consorcios",
    administradoraNome: "Caixa Consórcios",
    categoria: "imobiliario",
    descricaoBem: "Aquisição de Área Comercial no Centro de Tangará da Serra",
    valorCredito: 1_200_000,
    valorParcelaIntegral: 6_840,
    valorParcelaAtual: 4_788,
    modalidadeParcela: "reduzida_70",
    prazoTotalMeses: 200,
    parcelasPagas: 24,
    parcelasRestantes: 176,
    saldoDevedor: 842_280,
    taxaAdmTotalPct: 16.0,
    fundoReservaPct: 2.0,
    diaVencimento: 15,
    status: "contemplada_lance",
    dataAdesao: "2024-11-10",
    dataContemplacao: "2026-09-18",
    lanceOfertado: {
      valor: 360_000,
      percentual: 30.0,
      tipo: "embutido",
      statusLance: "vencedor",
      dataAssembleia: "2026-09-18",
      observacoes: "Contemplado com lance embutido de 30%. Liberado para compra do imóvel.",
    },
    proximaAssembleia: "2026-12-15",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Cliente com faturamento aprovado. Imóvel em fase de certidões cartorárias.",
  },
  {
    id: "COT-2026-002",
    numeroProposta: "PRP-87102",
    grupo: "2044",
    cota: "0189",
    versao: "00",
    clienteNome: "Juliana Mendes da Silva",
    clienteCpfCnpj: "824.591.331-20",
    clienteTelefone: "(65) 99654-1189",
    clienteEmail: "juliana.mendes@hotmail.com",
    cidade: "Tangará da Serra",
    uf: "MT",
    administradora: "porto_seguro",
    administradoraNome: "Porto Seguro Consórcios",
    categoria: "imobiliario",
    descricaoBem: "Casa Residencial em Condomínio Fechado",
    valorCredito: 650_000,
    valorParcelaIntegral: 4_120,
    valorParcelaAtual: 4_120,
    modalidadeParcela: "integral",
    prazoTotalMeses: 180,
    parcelasPagas: 14,
    parcelasRestantes: 166,
    saldoDevedor: 599_600,
    taxaAdmTotalPct: 18.0,
    fundoReservaPct: 2.0,
    diaVencimento: 10,
    status: "em_andamento",
    dataAdesao: "2025-09-15",
    lanceOfertado: {
      valor: 195_000,
      percentual: 30.0,
      tipo: "embutido",
      statusLance: "ofertado",
      dataAssembleia: "2026-12-15",
      observacoes: "Lance embutido registrado para a próxima assembleia de dezembro.",
    },
    proximaAssembleia: "2026-12-15",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Cliente tem FGTS de R$ 85.000 pré-aprovado para complementar o lance.",
  },
  {
    id: "COT-2026-003",
    numeroProposta: "PRP-93401",
    grupo: "3012",
    cota: "0512",
    versao: "01",
    clienteNome: "Rodrigo Arantes Rezende",
    clienteCpfCnpj: "612.449.001-88",
    clienteTelefone: "(65) 99912-3344",
    clienteEmail: "rodrigo.rezende@agro.com.br",
    cidade: "Tangará da Serra",
    uf: "MT",
    administradora: "rodobens",
    administradoraNome: "Rodobens Consórcios",
    categoria: "pesados_agro",
    descricaoBem: "Colheitadeira e Trator Agrícola para Safra 26/27",
    valorCredito: 1_500_000,
    valorParcelaIntegral: 15_250,
    valorParcelaAtual: 10_675,
    modalidadeParcela: "reduzida_70",
    prazoTotalMeses: 120,
    parcelasPagas: 30,
    parcelasRestantes: 90,
    saldoDevedor: 960_750,
    taxaAdmTotalPct: 17.5,
    fundoReservaPct: 2.5,
    diaVencimento: 20,
    status: "contemplada_sorteio",
    dataAdesao: "2024-05-20",
    dataContemplacao: "2026-10-20",
    proximaAssembleia: "2026-12-20",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Contemplado por sorteio federal. Máquinas em processo de faturamento na revenda.",
  },
  {
    id: "COT-2026-004",
    numeroProposta: "PRP-79402",
    grupo: "1090",
    cota: "0078",
    versao: "02",
    clienteNome: "Carlos Eduardo Ferreira",
    clienteCpfCnpj: "419.032.881-34",
    clienteTelefone: "(65) 99912-8877",
    clienteEmail: "carlos.edu@uol.com.br",
    cidade: "Cuiabá",
    uf: "MT",
    administradora: "bb_consorcios",
    administradoraNome: "BB Consórcios (Banco do Brasil)",
    categoria: "veiculo_leve",
    descricaoBem: "Caminhonete Hilux SRX Cabine Dupla 4x4",
    valorCredito: 320_000,
    valorParcelaIntegral: 3_820,
    valorParcelaAtual: 3_820,
    modalidadeParcela: "integral",
    prazoTotalMeses: 100,
    parcelasPagas: 18,
    parcelasRestantes: 82,
    saldoDevedor: 262_240,
    taxaAdmTotalPct: 16.5,
    fundoReservaPct: 2.0,
    diaVencimento: 15,
    status: "em_andamento",
    dataAdesao: "2025-05-15",
    proximaAssembleia: "2026-12-18",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Planeja lance livre de 35% na assembleia de janeiro de 2027.",
  },
  {
    id: "COT-2026-005",
    numeroProposta: "PRP-84519",
    grupo: "4020",
    cota: "0220",
    versao: "01",
    clienteNome: "Patrícia Helena Alcantara",
    clienteCpfCnpj: "755.192.401-92",
    clienteTelefone: "(65) 99844-5566",
    clienteEmail: "patricia.alcantara@adv.br",
    cidade: "Tangará da Serra",
    uf: "MT",
    administradora: "ademicon",
    administradoraNome: "Ademicon Consórcios",
    categoria: "imobiliario",
    descricaoBem: "Sala Comercial no Edifício Prime Executive",
    valorCredito: 450_000,
    valorParcelaIntegral: 2_625,
    valorParcelaAtual: 1_837.5,
    modalidadeParcela: "reduzida_70",
    prazoTotalMeses: 200,
    parcelasPagas: 42,
    parcelasRestantes: 158,
    saldoDevedor: 290_325,
    taxaAdmTotalPct: 15.0,
    fundoReservaPct: 2.0,
    diaVencimento: 10,
    status: "faturada",
    dataAdesao: "2023-05-10",
    dataContemplacao: "2025-11-10",
    proximaAssembleia: "2026-12-10",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Imóvel faturado com alienação fiduciária registrada no cartório local.",
  },
  {
    id: "COT-2026-006",
    numeroProposta: "PRP-96100",
    grupo: "1015",
    cota: "0401",
    versao: "00",
    clienteNome: "Transportadora Serra Dourada Eireli",
    clienteCpfCnpj: "18.332.901/0001-70",
    clienteTelefone: "(65) 99944-1122",
    clienteEmail: "frota@serradourada.com.br",
    cidade: "Tangará da Serra",
    uf: "MT",
    administradora: "randon",
    administradoraNome: "Randon Consórcios",
    categoria: "pesados_agro",
    descricaoBem: "Dois Cavalos Mecânicos Scania R450 6x2",
    valorCredito: 2_100_000,
    valorParcelaIntegral: 20_562.5,
    valorParcelaAtual: 20_562.5,
    modalidadeParcela: "integral",
    prazoTotalMeses: 120,
    parcelasPagas: 12,
    parcelasRestantes: 108,
    saldoDevedor: 1_850_625,
    taxaAdmTotalPct: 15.5,
    fundoReservaPct: 2.0,
    diaVencimento: 25,
    status: "em_andamento",
    dataAdesao: "2025-11-25",
    lanceOfertado: {
      valor: 630_000,
      percentual: 30.0,
      tipo: "embutido",
      statusLance: "ofertado",
      dataAssembleia: "2026-12-25",
      observacoes: "Lance embutido de 30% ofertado para entrega dos cavalos antes da safra.",
    },
    proximaAssembleia: "2026-12-25",
    consultorResponsavel: "Consultor Gama Patrimonial",
    observacoes: "Grupo com média de lances em 28%. Forte chance de contemplação em dezembro.",
  },
];

const CHAVE_STORAGE_CARTEIRA = "gama_carteira_consorcios_v1";

/**
 * Carrega a carteira do localStorage do navegador, ou inicia com o seed demo da Gama Patrimonial.
 */
export function carregarCarteiraConsorcios(): CotaConsorcio[] {
  if (typeof window === "undefined") return COTAS_CARTEIRA_DEMO;
  try {
    const salvo = localStorage.getItem(CHAVE_STORAGE_CARTEIRA);
    if (!salvo) {
      localStorage.setItem(CHAVE_STORAGE_CARTEIRA, JSON.stringify(COTAS_CARTEIRA_DEMO));
      return COTAS_CARTEIRA_DEMO;
    }
    const lista = JSON.parse(salvo);
    return Array.isArray(lista) && lista.length > 0 ? (lista as CotaConsorcio[]) : COTAS_CARTEIRA_DEMO;
  } catch {
    return COTAS_CARTEIRA_DEMO;
  }
}

/**
 * Salva a carteira completa atualizada no localStorage.
 */
export function salvarCarteiraConsorcios(cotas: CotaConsorcio[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CHAVE_STORAGE_CARTEIRA, JSON.stringify(cotas));
  } catch (err) {
    console.error("Erro ao salvar carteira de consórcios:", err);
  }
}

/**
 * Adiciona uma nova cota com cálculo automático de saldos e datas.
 */
export function adicionarCotaCarteira(nova: Omit<CotaConsorcio, "id" | "criadoEm" | "atualizadoEm">): CotaConsorcio {
  const carteira = carregarCarteiraConsorcios();
  const id = `COT-2026-${String(carteira.length + 1).padStart(3, "0")}`;
  const agora = new Date().toISOString().slice(0, 10);

  const parcelasRestantes = Math.max(0, nova.prazoTotalMeses - (nova.parcelasPagas || 0));
  const saldoDevedor = nova.saldoDevedor || parcelasRestantes * nova.valorParcelaIntegral;

  const cotaCompleta: CotaConsorcio = {
    ...nova,
    id,
    parcelasRestantes,
    saldoDevedor,
    criadoEm: agora,
    atualizadoEm: agora,
  };

  const atualizada = [cotaCompleta, ...carteira];
  salvarCarteiraConsorcios(atualizada);
  return cotaCompleta;
}

/**
 * Atualiza os dados de uma cota existente.
 */
export function atualizarCotaCarteira(id: string, alteracoes: Partial<CotaConsorcio>): CotaConsorcio[] {
  const carteira = carregarCarteiraConsorcios();
  const agora = new Date().toISOString().slice(0, 10);

  const atualizada = carteira.map((cota) => {
    if (cota.id !== id) return cota;
    const combinada = { ...cota, ...alteracoes, atualizadoEm: agora };
    if (alteracoes.prazoTotalMeses !== undefined || alteracoes.parcelasPagas !== undefined) {
      combinada.parcelasRestantes = Math.max(0, combinada.prazoTotalMeses - combinada.parcelasPagas);
      combinada.saldoDevedor = combinada.parcelasRestantes * combinada.valorParcelaIntegral;
    }
    return combinada;
  });

  salvarCarteiraConsorcios(atualizada);
  return atualizada;
}

/**
 * Exclui uma cota da carteira.
 */
export function excluirCotaCarteira(id: string): CotaConsorcio[] {
  const carteira = carregarCarteiraConsorcios();
  const atualizada = carteira.filter((cota) => cota.id !== id);
  salvarCarteiraConsorcios(atualizada);
  return atualizada;
}

/**
 * Calcula os KPIs consolidados da carteira de consórcios.
 */
export function calcularKpisCarteira(cotas: CotaConsorcio[]): KpisCarteiraConsorcio {
  let volumeTotal = 0;
  let volumeContemplado = 0;
  let ativas = 0;
  let contempladas = 0;
  let arrecadacaoMensal = 0;
  let lancesAtivos = 0;

  for (const cota of cotas) {
    if (cota.status !== "cancelada") {
      volumeTotal += cota.valorCredito;
      arrecadacaoMensal += cota.valorParcelaAtual || cota.valorParcelaIntegral;
    }

    if (cota.status === "contemplada_sorteio" || cota.status === "contemplada_lance" || cota.status === "faturada") {
      volumeContemplado += cota.valorCredito;
      contempladas++;
    } else if (cota.status === "em_andamento") {
      ativas++;
    }

    if (cota.lanceOfertado && cota.lanceOfertado.statusLance === "ofertado") {
      lancesAtivos++;
    }
  }

  return {
    volumeTotalSobGestao: volumeTotal,
    volumeContemplado,
    totalCotasAtivas: ativas,
    totalCotasContempladas: contempladas,
    arrecadacaoMensalParcelas: arrecadacaoMensal,
    totalLancesAtivos: lancesAtivos,
  };
}

/**
 * Filtra a carteira por múltiplos critérios de busca e status.
 */
export function filtrarCarteira(cotas: CotaConsorcio[], filtros: FiltrosCarteiraConsorcio): CotaConsorcio[] {
  const buscaLimpa = filtros.busca.trim().toLowerCase();

  return cotas.filter((cota) => {
    if (filtros.status !== "todos" && cota.status !== filtros.status) return false;
    if (filtros.administradora !== "todas" && cota.administradora !== filtros.administradora) return false;
    if (filtros.categoria !== "todas" && cota.categoria !== filtros.categoria) return false;

    if (!buscaLimpa) return true;

    return (
      cota.clienteNome.toLowerCase().includes(buscaLimpa) ||
      cota.clienteCpfCnpj.toLowerCase().includes(buscaLimpa) ||
      cota.grupo.toLowerCase().includes(buscaLimpa) ||
      cota.cota.toLowerCase().includes(buscaLimpa) ||
      cota.numeroProposta.toLowerCase().includes(buscaLimpa) ||
      cota.administradoraNome.toLowerCase().includes(buscaLimpa) ||
      cota.descricaoBem.toLowerCase().includes(buscaLimpa) ||
      cota.cidade.toLowerCase().includes(buscaLimpa)
    );
  });
}

/**
 * Exporta a carteira em formato CSV compatível com Excel e Google Sheets.
 */
export function exportarCarteiraCsv(cotas: CotaConsorcio[]): string {
  const cabecalho = [
    "ID Cota",
    "Proposta",
    "Grupo",
    "Cota",
    "Versão",
    "Cliente",
    "CPF/CNPJ",
    "Telefone",
    "Cidade",
    "UF",
    "Administradora",
    "Categoria",
    "Descrição do Bem",
    "Valor Crédito (R$)",
    "Parcela Integral (R$)",
    "Parcela Atual (R$)",
    "Modalidade",
    "Prazo Meses",
    "Parcelas Pagas",
    "Parcelas Restantes",
    "Saldo Devedor (R$)",
    "Status",
    "Data Adesão",
    "Data Contemplação",
    "Próxima Assembleia",
  ];

  const linhas = cotas.map((c) => [
    `"${c.id}"`,
    `"${c.numeroProposta}"`,
    `"${c.grupo}"`,
    `"${c.cota}"`,
    `"${c.versao}"`,
    `"${c.clienteNome}"`,
    `"${c.clienteCpfCnpj}"`,
    `"${c.clienteTelefone}"`,
    `"${c.cidade}"`,
    `"${c.uf}"`,
    `"${c.administradoraNome}"`,
    `"${c.categoria}"`,
    `"${c.descricaoBem.replace(/"/g, '""')}"`,
    c.valorCredito.toFixed(2),
    c.valorParcelaIntegral.toFixed(2),
    c.valorParcelaAtual.toFixed(2),
    `"${c.modalidadeParcela}"`,
    c.prazoTotalMeses,
    c.parcelasPagas,
    c.parcelasRestantes,
    c.saldoDevedor.toFixed(2),
    `"${c.status}"`,
    `"${c.dataAdesao}"`,
    `"${c.dataContemplacao || ""}"`,
    `"${c.proximaAssembleia || ""}"`,
  ]);

  return [cabecalho.join(";"), ...linhas.map((l) => l.join(";"))].join("\r\n");
}

/**
 * Gera mensagem de texto comercial estruturada para envio via WhatsApp para o cliente.
 */
export function gerarTextoPropostaWhatsApp(
  nomeCliente: string,
  simulacao: SimulacaoResultado,
  regraAdmin: RegraAdministradora,
): string {
  const categoriaFormatada =
    simulacao.categoria === "imobiliario"
      ? "Imobiliário"
      : simulacao.categoria === "pesados_agro"
        ? "Pesados & Agrícola"
        : simulacao.categoria === "veiculo_leve"
          ? "Automóveis & Veículos"
          : "Serviços & Reformas";

  return `*PROPOSTA EXCLUSIVA DE CONSÓRCIO — GAMA PATRIMONIAL* 🏛️
Olá, *${nomeCliente}*! Conforme conversamos, preparamos a sua simulação oficial com as melhores condições do mercado:

📋 *DADOS DA OPERAÇÃO*
• *Administradora:* ${regraAdmin.nome}
• *Segmento:* Consórcio ${categoriaFormatada}
• *Crédito / Carta:* ${formatarMoeda(simulacao.valorCredito)}
• *Prazo do Plano:* ${simulacao.prazoMeses} meses

💰 *CONDIÇÕES DAS PARCELAS*
• *Parcela Integral:* ${formatarMoeda(simulacao.parcelaIntegralMensal)} /mês
${
  simulacao.parcelaReduzidaMensal
    ? `• *Parcela Reduzida (até a contemplação):* ${formatarMoeda(simulacao.parcelaReduzidaMensal)} /mês ✨`
    : ""
}
• *Taxa de Adm. Total:* ${formatarPercentual(simulacao.taxaAdmTotalPct)} (${formatarPercentual(simulacao.taxaAdmMensalPct)}/mês)
• *Fundo de Reserva:* ${formatarPercentual(simulacao.fundoReservaPct)}

🎯 *ESTRATÉGIA DE LANCES & CONTEMPLAÇÃO*
• *Lance Embutido:* ${
    regraAdmin.permiteLanceEmbutido
      ? `Permitido até ${regraAdmin.maxLanceEmbutidoPct}% (você usa até ${formatarMoeda(simulacao.lanceEmbutidoMaximo.valorMaximoLance)} da própria carta para dar lance!)`
      : "Não aplicável nesta modalidade"
  }
• *Lance com FGTS:* Permitido para amortização ou oferta de lance residencial

📊 *COMPARATIVO DE ECONOMIA vs FINANCIAMENTO BANCÁRIO*
• Custo estimado financiamento bancário: ${formatarMoeda(simulacao.comparativoFinanciamento.custoTotalFinanciamento)}
• Custo total consórcio: ${formatarMoeda(simulacao.custoTotalConsorcio)}
• 💥 *Sua Economia Real em Juros:* ${formatarMoeda(simulacao.comparativoFinanciamento.economiaConsorcioValor)} (${simulacao.comparativoFinanciamento.economiaConsorcioPercentual.toFixed(1)}% mais econômico!)

Entre em contato com nossa equipe para garantir sua vaga neste grupo!
*Gama Patrimonial · Gestão de Patrimônio e Consórcios*`;
}
