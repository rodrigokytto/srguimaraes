/**
 * Módulo de Inteligência Fiscal e Logística de Mato Grosso (Onda 2).
 * Plataforma Casa Nova / Guimarães Construtora & Engenharia & Ultra Operações.
 *
 * Funcionalidades:
 * 1. Validador Fiscal Automatizado SEFAZ-MT (Chave de NF-e e CT-e c/ Módulo 11).
 * 2. Equalizador de DIFAL MT (Diferencial de Alíquota de ICMS e FETHAB).
 * 3. Integração e Consulta de Saldo de Estoque Almoxarifado Ultra ⇄ Construtora.
 * 4. Catálogo Expandido de Polos Distribuidores de MT (Tangará, Cuiabá/VG, Rondonópolis, Sinop).
 */

import { z } from "zod";
import type { CanalFornecedorInfo } from "./integracao-marketplaces-regionais.ts";

// ============================================================================
// 1. POLOS DISTRIBUIDORES EXPANDIDOS DE MATO GROSSO (ONDA 2)
// ============================================================================

export interface PoloRegionalMt {
  codigoPolo: string;
  nomePolo: string;
  cidadesAbrangencia: string[];
  distanciaKmTangara: number;
  tempoTransitoMedioHoras: number;
  fornecedoresHomologados: CanalFornecedorInfo[];
}

export const POLOS_REGIONAIS_MT: PoloRegionalMt[] = [
  {
    codigoPolo: "POLO_TANGARA",
    nomePolo: "Polo Tangará da Serra (Imediato)",
    cidadesAbrangencia: ["Tangará da Serra", "Nova Olímpia", "Barra do Bugres", "Arenápolis"],
    distanciaKmTangara: 0,
    tempoTransitoMedioHoras: 2,
    fornecedoresHomologados: [
      {
        id: "reg-distribuidora-tangara",
        nome: "Distribuidora Regional Tangará de Materiais",
        tipo: "empresa_regional",
        canal: "distribuidor_local",
        localidade: "Tangará da Serra - MT (Distrito Industrial)",
        cnpj: "03.456.789/0001-88",
        especialidades: ["Cimento Votoran", "Aço Gerdau", "Areia & Brita", "Tijolos Cerâmicos"],
        slaMedioDiasTga: 1,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Parceiro Regional Homologado Casa Nova (Score 100 TOP)",
        condicaoFaturamento: "Faturamento Quinzenal 15/30 dias",
      },
      {
        id: "reg-usina-parecis",
        nome: "Usina Regional Parecis de Concreto & Argamassa",
        tipo: "empresa_regional",
        canal: "usina_parecis",
        localidade: "Tangará da Serra - MT (Rodovia MT-358)",
        cnpj: "18.234.567/0001-98",
        especialidades: ["Concreto Usinado FCK 25/30", "Argamassa Estabilizada", "Pedra Britada"],
        slaMedioDiasTga: 1,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Usina Certificada ABNT NBR 7212",
        condicaoFaturamento: "Medição Semanal com Faturamento 10 dias",
      },
      {
        id: "reg-madeireira-guapore",
        nome: "Madeireira & Acabamentos Guaporé",
        tipo: "empresa_regional",
        canal: "madeireira_guapore",
        localidade: "Tangará da Serra - MT (Av. Brasil)",
        cnpj: "04.567.890/0001-79",
        especialidades: ["Tábuas para Caixaria", "Vigas e Caibros", "Compensado Resinado"],
        slaMedioDiasTga: 1,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Madeira Certificada com DOF / IBAMA",
        condicaoFaturamento: "Faturamento 30 dias com desconto antecipado",
      },
    ],
  },
  {
    codigoPolo: "POLO_CUIABA_VG",
    nomePolo: "Polo Cuiabá & Várzea Grande (Hub Central)",
    cidadesAbrangencia: ["Cuiabá", "Várzea Grande", "Nobres", "Acorizal"],
    distanciaKmTangara: 240,
    tempoTransitoMedioHoras: 4,
    fornecedoresHomologados: [
      {
        id: "reg-todimo-cuiaba",
        nome: "Todimo Materiais para Construção S/A (CD Cuiabá)",
        tipo: "empresa_regional",
        canal: "todimo_mt",
        localidade: "Cuiabá - MT (Av. Miguel Sutil)",
        cnpj: "01.442.921/0001-77",
        especialidades: ["Porcelanatos", "Metais Sanitários", "Tintas Suvinil", "Tubos Tigre"],
        slaMedioDiasTga: 2,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Maior Rede Varejista/Atacadista do MT",
        condicaoFaturamento: "Faturamento PJ 30/60 dias",
      },
      {
        id: "reg-dismatec-vg",
        nome: "Dismatec Distribuidora de Tubos e Materiais Elétricos",
        tipo: "empresa_regional",
        canal: "dismatec_mt",
        localidade: "Várzea Grande - MT (Distrito Industrial)",
        cnpj: "05.112.334/0001-70",
        especialidades: ["Tubos e Conexões PVC", "Cabos Cobre Corfio", "Quadro de Distribuição"],
        slaMedioDiasTga: 2,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Distribuidor Credenciado Tigre / Amanco",
        condicaoFaturamento: "Boleto 28 dias faturado",
      },
      {
        id: "reg-votoran-nobres",
        nome: "Votorantim Cimentos MT (Fábrica Nobres / CD Cuiabá)",
        tipo: "empresa_regional",
        canal: "votoran_mt",
        localidade: "Nobres & Cuiabá - MT",
        cnpj: "01.838.723/0088-88",
        especialidades: ["Cimento CP II-E 50kg", "Cimento CP IV", "Cal Hidratada Itaú"],
        slaMedioDiasTga: 2,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Fábrica Oficial Votorantim MT",
        condicaoFaturamento: "Cargas Fechadas / Faturamento Quinzena",
      },
    ],
  },
  {
    codigoPolo: "POLO_RONDONOPOLIS",
    nomePolo: "Polo Rondonópolis (Sul de MT / Logística BR-163)",
    cidadesAbrangencia: ["Rondonópolis", "Jaciara", "Campo Verde", "Primavera do Leste"],
    distanciaKmTangara: 450,
    tempoTransitoMedioHoras: 7,
    fornecedoresHomologados: [
      {
        id: "reg-rondonopolis-ferragens",
        nome: "Rondonópolis Aço, Treliças e Perfilados",
        tipo: "empresa_regional",
        canal: "rondonopolis_aco",
        localidade: "Rondonópolis - MT (Polo Industrial)",
        cnpj: "08.992.114/0001-77",
        especialidades: ["Aço Gerdau CA-50", "Treliças TR-12645", "Perfil Estrutural Galvanizado"],
        slaMedioDiasTga: 3,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Especialista em Cargas Pesadas de Aço",
        condicaoFaturamento: "Faturamento 30 dias",
      },
    ],
  },
  {
    codigoPolo: "POLO_SINOP_NORTE",
    nomePolo: "Polo Sinop & Sorriso (Norte de MT / Agronegócio)",
    cidadesAbrangencia: ["Sinop", "Sorriso", "Lucas do Rio Verde", "Nova Mutum"],
    distanciaKmTangara: 420,
    tempoTransitoMedioHoras: 6,
    fornecedoresHomologados: [
      {
        id: "reg-madeiraco-sinop",
        nome: "Madeiraço Sinop Madeiras e Estruturas Sustentáveis",
        tipo: "empresa_regional",
        canal: "madeiraco_sinop",
        localidade: "Sinop - MT (Setor Industrial)",
        cnpj: "12.334.556/0001-01",
        especialidades: ["Madeira Serrada Legalizada", "Compensado Naval", "Escoramento Metálico"],
        slaMedioDiasTga: 3,
        tipoFretePadrao: "CIF",
        seloVerificacao: "Certificação de Manejo Sustentável FSC",
        condicaoFaturamento: "Boleto Bancário 21 dias",
      },
    ],
  },
];

// ============================================================================
// 2. VALIDADOR FISCAL SEFAZ-MT (MÓDULO 11 & CHAVE NF-e / CT-e)
// ============================================================================

export interface ResultadoValidacaoNfe {
  valida: boolean;
  chaveLimpa: string;
  motivo?: string;
  dados?: {
    cUF: string;
    nomeUf: string;
    aamm: string;
    cnpj: string;
    modelo: string;
    serie: string;
    numeroNota: string;
    tipoEmissao: string;
    codigoNumerico: string;
    digitoVerificadorCalculado: number;
    digitoVerificadorInformado: number;
  };
}

export function validarChaveNfeSefazMt(chaveAcesso: string): ResultadoValidacaoNfe {
  const chaveLimpa = chaveAcesso.replace(/\D/g, "");

  if (chaveLimpa.length !== 44) {
    return {
      valida: false,
      chaveLimpa,
      motivo: `Chave de acesso com tamanho incorreto: ${chaveLimpa.length} dígitos (esperado: exatamente 44 dígitos).`,
    };
  }

  // Decomposição dos 44 dígitos
  const cUF = chaveLimpa.substring(0, 2);
  const aamm = chaveLimpa.substring(2, 6);
  const cnpj = chaveLimpa.substring(6, 20);
  const modelo = chaveLimpa.substring(20, 22);
  const serie = chaveLimpa.substring(22, 25);
  const numeroNota = chaveLimpa.substring(25, 34);
  const tipoEmissao = chaveLimpa.substring(34, 35);
  const codigoNumerico = chaveLimpa.substring(35, 43);
  const digitoInformado = Number.parseInt(chaveLimpa.substring(43, 44), 10);

  // Mapeamento cUF
  const MAPA_UF: Record<string, string> = {
    "51": "Mato Grosso (MT)",
    "35": "São Paulo (SP)",
    "41": "Paraná (PR)",
    "42": "Santa Catarina (SC)",
    "43": "Rio Grande do Sul (RS)",
    "31": "Minas Gerais (MG)",
    "33": "Rio de Janeiro (RJ)",
    "52": "Goiás (GO)",
    "50": "Mato Grosso do Sul (MS)",
    "53": "Distrito Federal (DF)",
  };

  // Cálculo do dígito verificador módulo 11 conforme manual da SEFAZ
  const baseCalculo = chaveLimpa.substring(0, 43);
  let peso = 2;
  let soma = 0;

  for (let i = baseCalculo.length - 1; i >= 0; i--) {
    soma += Number.parseInt(baseCalculo[i] || "0", 10) * peso;
    peso = peso === 9 ? 2 : peso + 1;
  }

  const resto = soma % 11;
  const digitoCalculado = resto === 0 || resto === 1 ? 0 : 11 - resto;

  if (digitoCalculado !== digitoInformado) {
    return {
      valida: false,
      chaveLimpa,
      motivo: `Dígito verificador inválido: informado ${digitoInformado}, esperado pela fórmula Módulo 11 da SEFAZ: ${digitoCalculado}.`,
    };
  }

  return {
    valida: true,
    chaveLimpa,
    dados: {
      cUF,
      nomeUf: MAPA_UF[cUF] || `UF Código ${cUF}`,
      aamm,
      cnpj,
      modelo,
      serie,
      numeroNota,
      tipoEmissao,
      codigoNumerico,
      digitoVerificadorCalculado: digitoCalculado,
      digitoVerificadorInformado: digitoInformado,
    },
  };
}

// ============================================================================
// 3. EQUALIZADOR DE DIFAL MT & TCO FISCAL
// ============================================================================

export interface EntradaCalculoDifal {
  valorMercadoriaCentavos: number;
  freteCentavos: number;
  ufOrigem: string;
  categoriaInsumo?: string;
  possuiBeneficioProdeic?: boolean;
}

export interface ResultadoDifalMt {
  ufOrigem: string;
  valorMercadoriaReais: number;
  freteReais: number;
  subtotalReais: number;
  aliquotaInterestadualOrigem: number;
  aliquotaInternaMt: number;
  percentualDifal: number;
  valorDifalCentavos: number;
  valorDifalReais: number;
  valorFethabCentavos: number;
  valorFethabReais: number;
  tcoFiscalTotalCentavos: number;
  tcoFiscalTotalReais: number;
  parecerFiscal: string;
  impactoBarreiraFiscal: "sem_impacto" | "moderado" | "alto";
}

export function calcularDifalMt(entrada: EntradaCalculoDifal): ResultadoDifalMt {
  const { valorMercadoriaCentavos, freteCentavos, ufOrigem } = entrada;
  const subtotalCentavos = valorMercadoriaCentavos + freteCentavos;
  const uf = ufOrigem.toUpperCase().trim();

  // Alíquotas interestaduais padrão Brasil para MT (Região Centro-Oeste)
  // Sul e Sudeste (exceto ES) para Centro-Oeste = 7%
  // Norte, Nordeste, Centro-Oeste e ES para Centro-Oeste = 12%
  // Vendas internas em MT = 17% (ou 12% se cesta básica da construção)
  let aliquotaInterestadual = 12;
  if (["SP", "RJ", "MG", "PR", "SC", "RS"].includes(uf)) {
    aliquotaInterestadual = 7;
  } else if (uf === "MT") {
    aliquotaInterestadual = 17;
  }

  const aliquotaInternaMt = 17;
  let percentualDifal = 0;
  let valorDifalCentavos = 0;

  if (uf !== "MT") {
    percentualDifal = aliquotaInternaMt - aliquotaInterestadual; // Ex: 17% - 7% = 10%
    valorDifalCentavos = Math.round(subtotalCentavos * (percentualDifal / 100));
  }

  // FETHAB sobre produtos específicos (ex: madeira ou pedra)
  let valorFethabCentavos = 0;
  if (entrada.categoriaInsumo === "Madeira" || entrada.categoriaInsumo === "Areia & Brita") {
    // Taxa média de FETHAB de 1.5% sobre o valor
    valorFethabCentavos = Math.round(valorMercadoriaCentavos * 0.015);
  }

  const tcoFiscalTotalCentavos = subtotalCentavos + valorDifalCentavos + valorFethabCentavos;

  let parecerFiscal = "";
  let impactoBarreira: "sem_impacto" | "moderado" | "alto" = "sem_impacto";

  if (uf === "MT") {
    parecerFiscal =
      "Operação interna em MT: 100% livre de barreira fiscal ou DIFAL. ICMS já recolhido na origem com crédito integral.";
    impactoBarreira = "sem_impacto";
  } else if (percentualDifal >= 10) {
    parecerFiscal = `Operação interestadual vinda de ${uf}: Sujeita ao recolhimento antecipado de DIFAL de ${percentualDifal}% na barreira da SEFAZ-MT (${(valorDifalCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} adicionados ao TCO).`;
    impactoBarreira = "alto";
  } else {
    parecerFiscal = `Operação interestadual vinda de ${uf}: DIFAL de ${percentualDifal}% aplicável na barreira fiscal de MT.`;
    impactoBarreira = "moderado";
  }

  return {
    ufOrigem: uf,
    valorMercadoriaReais: valorMercadoriaCentavos / 100,
    freteReais: freteCentavos / 100,
    subtotalReais: subtotalCentavos / 100,
    aliquotaInterestadualOrigem: aliquotaInterestadual,
    aliquotaInternaMt,
    percentualDifal,
    valorDifalCentavos,
    valorDifalReais: valorDifalCentavos / 100,
    valorFethabCentavos,
    valorFethabReais: valorFethabCentavos / 100,
    tcoFiscalTotalCentavos,
    tcoFiscalTotalReais: tcoFiscalTotalCentavos / 100,
    parecerFiscal,
    impactoBarreiraFiscal: impactoBarreira,
  };
}

// ============================================================================
// 4. SINCRONIZAÇÃO DE ESTOQUE ALMOXARIFADO ULTRA ⇄ CONSTRUTORA
// ============================================================================

export interface ItemEstoqueAlmoxarifadoUltra {
  id: string;
  codigoSku: string;
  descricao: string;
  categoria: string;
  deposito: string;
  saldoDisponivel: number;
  unidadeMedida: string;
  custoMedioUnitarioCentavos: number;
  statusDisponibilidade: "disponivel_imediato" | "saldo_insuficiente" | "zerado";
  localizacaoFisica: string;
}

export const ESTOQUE_ALMOXARIFADO_ULTRA_BASE: ItemEstoqueAlmoxarifadoUltra[] = [
  {
    id: "est-ultra-001",
    codigoSku: "CIM-CP2-50KG",
    descricao: "Cimento Portland CP II-E 32 50kg Votoran",
    categoria: "Cimento e Agregados",
    deposito: "Almoxarifado Central Tangará (Distrito Industrial)",
    saldoDisponivel: 140,
    unidadeMedida: "Sacos 50kg",
    custoMedioUnitarioCentavos: 4490, // R$ 44,90
    statusDisponibilidade: "disponivel_imediato",
    localizacaoFisica: "Galpão A - Rua 02 - Posição 14",
  },
  {
    id: "est-ultra-002",
    codigoSku: "ACO-CA50-10MM",
    descricao: "Aço CA-50 10.0mm (3/8) Barra 12m Gerdau",
    categoria: "Aço e Armações",
    deposito: "Pátio Operacional Tarumã - Casa Nova",
    saldoDisponivel: 85,
    unidadeMedida: "Barras 12m",
    custoMedioUnitarioCentavos: 5850, // R$ 58,50
    statusDisponibilidade: "disponivel_imediato",
    localizacaoFisica: "Pátio Descoberto - Rack 04",
  },
  {
    id: "est-ultra-003",
    codigoSku: "PORC-84X84-ACET",
    descricao: "Porcelanato Retificado Esmaltado 84x84 Acetinado",
    categoria: "Pisos e Acabamentos",
    deposito: "Almoxarifado Central Tangará",
    saldoDisponivel: 35,
    unidadeMedida: "m²",
    custoMedioUnitarioCentavos: 7990, // R$ 79,90
    statusDisponibilidade: "saldo_insuficiente",
    localizacaoFisica: "Galpão B - Prateleira 08",
  },
  {
    id: "est-ultra-004",
    codigoSku: "AREIA-LAVADA-M3",
    descricao: "Areia Média Lavada Rio Sepotuba",
    categoria: "Cimento e Agregados",
    deposito: "Baia de Agregados Canteiro Central",
    saldoDisponivel: 18,
    unidadeMedida: "m³",
    custoMedioUnitarioCentavos: 9500, // R$ 95,00
    statusDisponibilidade: "disponivel_imediato",
    localizacaoFisica: "Baia de Agregados 01",
  },
];

export interface ResultadoConsultaEstoqueUltra {
  termoConsultado: string;
  itemEncontrado?: ItemEstoqueAlmoxarifadoUltra;
  quantidadeSolicitada: number;
  saldoSuficiente: boolean;
  recomendacaoIa: "transferencia_interna_imediata" | "comprar_externamente_mercado";
  economiaEstimadaCentavos: number;
  mensagem: string;
}

export function consultarEstoqueAlmoxarifadoUltra(
  termoOuSku: string,
  quantidadeSolicitada = 1,
): ResultadoConsultaEstoqueUltra {
  const normalizado = termoOuSku.toLowerCase().trim();

  const item = ESTOQUE_ALMOXARIFADO_ULTRA_BASE.find(
    (i) =>
      i.codigoSku.toLowerCase().includes(normalizado) ||
      i.descricao.toLowerCase().includes(normalizado) ||
      normalizado.includes(i.categoria.toLowerCase()),
  );

  if (!item) {
    return {
      termoConsultado: termoOuSku,
      quantidadeSolicitada,
      saldoSuficiente: false,
      recomendacaoIa: "comprar_externamente_mercado",
      economiaEstimadaCentavos: 0,
      mensagem: "Item não encontrado no estoque do almoxarifado Ultra. Cotação externa liberada no mercado.",
    };
  }

  const saldoSuficiente = item.saldoDisponivel >= quantidadeSolicitada;

  if (saldoSuficiente) {
    const economia = item.custoMedioUnitarioCentavos * quantidadeSolicitada;
    return {
      termoConsultado: termoOuSku,
      itemEncontrado: item,
      quantidadeSolicitada,
      saldoSuficiente: true,
      recomendacaoIa: "transferencia_interna_imediata",
      economiaEstimadaCentavos: economia,
      mensagem: `Saldo suficiente de ${item.saldoDisponivel} ${item.unidadeMedida} no ${item.deposito}. A IA recomenda transferência interna imediata, economizando ${(economia / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} em desembolso de caixa!`,
    };
  }

  return {
    termoConsultado: termoOuSku,
    itemEncontrado: item,
    quantidadeSolicitada,
    saldoSuficiente: false,
    recomendacaoIa: "comprar_externamente_mercado",
    economiaEstimadaCentavos: 0,
    mensagem: `Saldo de apenas ${item.saldoDisponivel} ${item.unidadeMedida} (solicitado: ${quantidadeSolicitada}). Recomenda-se compra externa da diferença com cotação autônoma.`,
  };
}

// Schemas Zod para exposição em API tRPC
export const entradaValidarNfeSchema = z.object({
  chaveAcesso: z.string().min(44).max(44),
});

export const entradaCalculoDifalSchema = z.object({
  valorMercadoriaCentavos: z.number().int().positive(),
  freteCentavos: z.number().int().nonnegative().default(0),
  ufOrigem: z.string().length(2),
  categoriaInsumo: z.string().optional(),
});

export const entradaConsultaEstoqueUltraSchema = z.object({
  termoOuSku: z.string().min(2),
  quantidadeSolicitada: z.number().int().positive().default(1),
});
