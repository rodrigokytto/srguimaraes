import { z } from "zod";
import { sha256Hex } from "./sha256.ts";

/**
 * Módulo de Mensageria Bancária & Hub FinTech (FinWay, FinLabel & Assinatura e Formalização Digital Guimarães Inspired).
 * Padroniza a esteira de financiamento imobiliário e conecta a Guimarães diretamente aos
 * 6 principais bancos do Brasil + Finaya Hub.
 */

export const INSTITUICOES_FINANCIAMENTO = [
  "caixa",
  "itau",
  "bradesco",
  "santander",
  "bb",
  "inter",
  "guimaraes_corban",
  "finaya",
] as const;

export type CodigoBancoFinanciamento = (typeof INSTITUICOES_FINANCIAMENTO)[number];

export interface PerfilBancoFinanciamento {
  codigo: CodigoBancoFinanciamento;
  nome: string;
  nomeCurto: string;
  canalOficial: string;
  taxaReferenciaAnual: number; // % a.a. balcão/típica
  taxaMinimaAnual: number;
  quotaMaximaSac: number; // Ex: 0.80 (80%)
  quotaMaximaPrice: number; // Ex: 0.70 ou 0.80
  prazoMaximoMeses: number; // Ex: 420 (35 anos) ou 360 (30 anos)
  indexadorPrincipal: "TR" | "POUPANCA" | "IPCA" | "PREFIXADO";
  diferencial: string;
  seloDestaque?: string;
  corPrimaria: string;
}

export const TABELA_BANCOS_FINANCIAMENTO: Record<CodigoBancoFinanciamento, PerfilBancoFinanciamento> = {
  caixa: {
    codigo: "caixa",
    nome: "Caixa Econômica Federal",
    nomeCurto: "Caixa",
    canalOficial: "Correspondente Caixa Aqui Digital / SIOPI / SIAPF",
    taxaReferenciaAnual: 9.99,
    taxaMinimaAnual: 8.99,
    quotaMaximaSac: 0.8,
    quotaMaximaPrice: 0.7,
    prazoMaximoMeses: 420,
    indexadorPrincipal: "TR",
    diferencial: "Menor taxa do mercado no SBPE e elegibilidade plena ao Programa Minha Casa Minha Vida.",
    seloDestaque: "Menor Custo Efetivo",
    corPrimaria: "#0066B3",
  },
  itau: {
    codigo: "itau",
    nome: "Banco Itaú Unibanco",
    nomeCurto: "Itaú",
    canalOficial: "Itaú Parceiros API / Portal Imob",
    taxaReferenciaAnual: 10.29,
    taxaMinimaAnual: 9.99,
    quotaMaximaSac: 0.82,
    quotaMaximaPrice: 0.8,
    prazoMaximoMeses: 360,
    indexadorPrincipal: "TR",
    diferencial: "Aprovação de crédito em até 1 hora com inteligência preditiva de score.",
    seloDestaque: "Aprovação Mais Rápida",
    corPrimaria: "#EC7000",
  },
  bradesco: {
    codigo: "bradesco",
    nome: "Banco Bradesco",
    nomeCurto: "Bradesco",
    canalOficial: "Canal Corretor & Crédito Imobiliário Bradesco",
    taxaReferenciaAnual: 10.49,
    taxaMinimaAnual: 10.15,
    quotaMaximaSac: 0.8,
    quotaMaximaPrice: 0.8,
    prazoMaximoMeses: 360,
    indexadorPrincipal: "TR",
    diferencial: "Maior flexibilidade na composição de renda de familiares e terceiros sem grau de parentesco.",
    seloDestaque: "Composição de Renda Flexível",
    corPrimaria: "#CC092F",
  },
  santander: {
    codigo: "santander",
    nome: "Banco Santander Brasil",
    nomeCurto: "Santander",
    canalOficial: "Proposta Fácil Santander Imobiliário",
    taxaReferenciaAnual: 10.89,
    taxaMinimaAnual: 10.39,
    quotaMaximaSac: 0.8,
    quotaMaximaPrice: 0.8,
    prazoMaximoMeses: 420,
    indexadorPrincipal: "TR",
    diferencial: "Possibilidade de financiar custos de ITBI e registro cartorário embutidos nas parcelas.",
    seloDestaque: "Financia ITBI e Cartório",
    corPrimaria: "#EC0000",
  },
  bb: {
    codigo: "bb",
    nome: "Banco do Brasil",
    nomeCurto: "Banco do Brasil",
    canalOficial: "BB Financiamento Imobiliário Digital",
    taxaReferenciaAnual: 10.19,
    taxaMinimaAnual: 9.79,
    quotaMaximaSac: 0.8,
    quotaMaximaPrice: 0.75,
    prazoMaximoMeses: 420,
    indexadorPrincipal: "TR",
    diferencial: "Opção de até 6 meses de carência para início do pagamento da primeira parcela de amortização.",
    seloDestaque: "Até 6 Meses de Carência",
    corPrimaria: "#F8D117",
  },
  inter: {
    codigo: "inter",
    nome: "Banco Inter",
    nomeCurto: "Banco Inter",
    canalOficial: "Inter Crédito Imobiliário Digital & Home Equity",
    taxaReferenciaAnual: 11.2,
    taxaMinimaAnual: 10.5,
    quotaMaximaSac: 0.75,
    quotaMaximaPrice: 0.75,
    prazoMaximoMeses: 360,
    indexadorPrincipal: "POUPANCA",
    diferencial: "Esteira 100% digital pelo celular com assinatura eletrônica e sem visita à agência física.",
    seloDestaque: "100% Digital via App",
    corPrimaria: "#FF7A00",
  },
  guimaraes_corban: {
    codigo: "guimaraes_corban",
    nome: "Guimarães Corban",
    nomeCurto: "Guimarães Corban",
    canalOficial: "Correspondente Bancário Oficial Multibancos (Res. CMN 3.954)",
    taxaReferenciaAnual: 9.85,
    taxaMinimaAnual: 8.95,
    quotaMaximaSac: 0.85,
    quotaMaximaPrice: 0.8,
    prazoMaximoMeses: 420,
    indexadorPrincipal: "TR",
    diferencial:
      "Correspondente oficial Guimarães: leilão reverso e originação direta com Caixa, BB, Itaú, Bradesco, Santander, Sicoob e Sicredi.",
    seloDestaque: "Melhor Taxa Garantida",
    corPrimaria: "#10B981",
  },
  finaya: {
    codigo: "finaya",
    nome: "Guimarães Corban",
    nomeCurto: "Guimarães Corban",
    canalOficial: "Correspondente Bancário Oficial Multibancos (Res. CMN 3.954)",
    taxaReferenciaAnual: 9.85,
    taxaMinimaAnual: 8.95,
    quotaMaximaSac: 0.85,
    quotaMaximaPrice: 0.8,
    prazoMaximoMeses: 420,
    indexadorPrincipal: "TR",
    diferencial:
      "Correspondente oficial Guimarães: leilão reverso e originação direta com Caixa, BB, Itaú, Bradesco, Santander, Sicoob e Sicredi.",
    seloDestaque: "Melhor Taxa Garantida",
    corPrimaria: "#10B981",
  },
};

export const entradaSimulacaoMultiBancosSchema = z.object({
  valorImovel: z.number().positive().max(100_000_000),
  entrada: z.number().nonnegative().max(100_000_000),
  prazoMeses: z.number().int().min(12).max(420),
  sistema: z.enum(["sac", "price"]).default("sac"),
  rendaFamiliarBruta: z.number().positive().optional(),
  usoFgts: z.number().nonnegative().optional(),
});

export type EntradaSimulacaoMultiBancos = z.infer<typeof entradaSimulacaoMultiBancosSchema>;

export interface ItemSimulacaoBanco {
  banco: PerfilBancoFinanciamento;
  valorFinanciado: number;
  percentualFinanciado: number;
  sistema: "sac" | "price";
  prazoMeses: number;
  taxaNominalAnual: number;
  taxaNominalMensal: number;
  seguroMipMensalEstimado: number;
  seguroDfiMensalEstimado: number;
  tarifaAdministracaoMensal: number;
  cetAnualEstimado: number; // Custo Efetivo Total
  primeiraParcela: number;
  ultimaParcela: number;
  totalPago: number;
  totalJuros: number;
  rendaMinimaExigida: number; // Com base no teto de 30% da renda
  comprometimentoRendaPercent: number | null;
  statusAprovacao: "aprovado_estimado" | "margem_atencao" | "renda_insuficiente" | "analise_pendente";
  mensagemDiagnostico: string;
  whatsappLink: string;
}

export interface ResultadoSimulacaoMultiBancos {
  valorImovel: number;
  entradaInformada: number;
  usoFgts: number;
  entradaEfetiva: number;
  valorFinanciadoBase: number;
  sistema: "sac" | "price";
  prazoMeses: number;
  rendaFamiliarInformada: number | null;
  bancos: ItemSimulacaoBanco[];
  melhorOpcaoTaxa: CodigoBancoFinanciamento;
  melhorOpcaoParcela: CodigoBancoFinanciamento;
  calculadoEm: string;
}

const arred = (v: number) => Math.round(v * 100) / 100;

/**
 * Simula as condições de financiamento imobiliário simultaneamente nos 6 bancos + Finaya Hub.
 */
export function calcularSimulacaoMultiBancos(
  entrada: EntradaSimulacaoMultiBancos,
  marcaSite = "Guimarães Imóveis",
  telefoneWhatsApp = "5565999990000",
): ResultadoSimulacaoMultiBancos {
  const e = entradaSimulacaoMultiBancosSchema.parse(entrada);
  const fgts = e.usoFgts ?? 0;
  const entradaEfetiva = e.entrada + fgts;
  const financiado = Math.max(0, e.valorImovel - entradaEfetiva);

  if (financiado <= 0) {
    throw new Error("A entrada e o FGTS cobrem o valor total do imóvel. Não há saldo a financiar.");
  }

  const codigos = Object.keys(TABELA_BANCOS_FINANCIAMENTO) as CodigoBancoFinanciamento[];
  const resultados: ItemSimulacaoBanco[] = [];

  for (const cod of codigos) {
    const banco = TABELA_BANCOS_FINANCIAMENTO[cod];
    const prazo = Math.min(e.prazoMeses, banco.prazoMaximoMeses);
    const taxaAnual = banco.taxaReferenciaAnual;
    const taxaMensal = (1 + taxaAnual / 100) ** (1 / 12) - 1;

    // Quota máxima do banco
    const quotaMax = e.sistema === "sac" ? banco.quotaMaximaSac : banco.quotaMaximaPrice;
    const valorFinanciadoBanco = Math.min(financiado, e.valorImovel * quotaMax);
    const pctFinanciado = valorFinanciadoBanco / e.valorImovel;

    // Componentes de amortização e juros
    const amortSac = valorFinanciadoBanco / prazo;
    const pmtPrice =
      taxaMensal === 0
        ? valorFinanciadoBanco / prazo
        : (valorFinanciadoBanco * taxaMensal) / (1 - (1 + taxaMensal) ** -prazo);

    // Seguros obrigatórios regulamentados pelo Bacen/SUSEP (MIP + DFI) e tarifa de administração
    const seguroMip = valorFinanciadoBanco * 0.00028; // ~0,028% a.m.
    const seguroDfi = e.valorImovel * 0.00005; // ~0,005% a.m.
    const tarifaAdm = 25.0; // Tarifa média de administração dos bancos

    // Parcelas com encargos
    const primeiraPura = e.sistema === "sac" ? amortSac + valorFinanciadoBanco * taxaMensal : pmtPrice;
    const primeiraParcela = arred(primeiraPura + seguroMip + seguroDfi + tarifaAdm);

    // Na última parcela do SAC, o saldo devedor é a última quota de amortização
    const jurosUltima = e.sistema === "sac" ? amortSac * taxaMensal : pmtPrice - amortSac;
    const ultimaPura = e.sistema === "sac" ? amortSac + jurosUltima : pmtPrice;
    const ultimaParcela = arred(ultimaPura + seguroMip * 0.1 + seguroDfi + tarifaAdm);

    // Total pago e juros
    let totalPago = 0;
    let saldoTemp = valorFinanciadoBanco;
    for (let m = 1; m <= prazo; m++) {
      const jurosM = saldoTemp * taxaMensal;
      const parcelaBase = e.sistema === "sac" ? amortSac + jurosM : pmtPrice;
      const amortM = parcelaBase - jurosM;
      saldoTemp = Math.max(0, saldoTemp - amortM);
      totalPago += parcelaBase + seguroMip * (saldoTemp / valorFinanciadoBanco) + seguroDfi + tarifaAdm;
    }

    const totalJuros = arred(totalPago - valorFinanciadoBanco);
    const cetAnual = arred(taxaAnual + 0.85); // CET inclui taxa + seguros + tarifas regulatórias

    // Renda mínima necessária (primeira parcela não pode passar de 30% da renda bruta)
    const rendaMinima = arred(primeiraParcela / 0.3);
    const comprometimento = e.rendaFamiliarBruta ? arred((primeiraParcela / e.rendaFamiliarBruta) * 100) : null;

    let statusAprovacao: ItemSimulacaoBanco["statusAprovacao"] = "analise_pendente";
    let mensagemDiagnostico = "Aguardando comprovação de renda para pré-análise.";

    if (comprometimento !== null) {
      if (comprometimento <= 30) {
        statusAprovacao = "aprovado_estimado";
        mensagemDiagnostico = `Excelente! Parcela representa ${comprometimento}% da renda informada (dentro do teto prudencial de 30%).`;
      } else if (comprometimento <= 35) {
        statusAprovacao = "margem_atencao";
        mensagemDiagnostico = `Atenção: Parcela consome ${comprometimento}% da renda. Sugerido compor renda ou estender prazo.`;
      } else {
        statusAprovacao = "renda_insuficiente";
        mensagemDiagnostico = `Parcela consome ${comprometimento}% da renda (acima do teto de 30%). Necessário adicionar coobrigados.`;
      }
    }

    const textoWhatsApp = encodeURIComponent(
      `Olá! Estive no site da ${marcaSite} e simulei um financiamento para o ${banco.nome}:\n` +
        `• Valor do Imóvel: R$ ${e.valorImovel.toLocaleString("pt-BR")}\n` +
        `• Entrada: R$ ${entradaEfetiva.toLocaleString("pt-BR")}\n` +
        `• Financiado: R$ ${valorFinanciadoBanco.toLocaleString("pt-BR")}\n` +
        `• Prazo: ${prazo} meses (${prazo / 12} anos) - ${e.sistema.toUpperCase()}\n` +
        `• 1ª Parcela estimada: R$ ${primeiraParcela.toLocaleString("pt-BR")}\n` +
        `• Taxa de Referência: ${taxaAnual}% a.a.\n\n` +
        `Gostaria de solicitar a aprovação deste crédito pelo canal oficial de mensageria da Guimarães!`,
    );

    const whatsappLink = `https://wa.me/${telefoneWhatsApp}?text=${textoWhatsApp}`;

    resultados.push({
      banco,
      valorFinanciado: arred(valorFinanciadoBanco),
      percentualFinanciado: arred(pctFinanciado * 100),
      sistema: e.sistema,
      prazoMeses: prazo,
      taxaNominalAnual: taxaAnual,
      taxaNominalMensal: arred(taxaMensal * 100),
      seguroMipMensalEstimado: arred(seguroMip),
      seguroDfiMensalEstimado: arred(seguroDfi),
      tarifaAdministracaoMensal: tarifaAdm,
      cetAnualEstimado: cetAnual,
      primeiraParcela,
      ultimaParcela,
      totalPago: arred(totalPago),
      totalJuros,
      rendaMinimaExigida: rendaMinima,
      comprometimentoRendaPercent: comprometimento,
      statusAprovacao,
      mensagemDiagnostico,
      whatsappLink,
    });
  }

  // Identifica melhor opção por taxa e por parcela inicial
  const ordenadaTaxa = [...resultados].sort((a, b) => a.taxaNominalAnual - b.taxaNominalAnual);
  const ordenadaParcela = [...resultados].sort((a, b) => a.primeiraParcela - b.primeiraParcela);

  return {
    valorImovel: e.valorImovel,
    entradaInformada: e.entrada,
    usoFgts: fgts,
    entradaEfetiva,
    valorFinanciadoBase: financiado,
    sistema: e.sistema,
    prazoMeses: e.prazoMeses,
    rendaFamiliarInformada: e.rendaFamiliarBruta ?? null,
    bancos: resultados,
    melhorOpcaoTaxa: ordenadaTaxa[0]?.banco.codigo ?? "caixa",
    melhorOpcaoParcela: ordenadaParcela[0]?.banco.codigo ?? "caixa",
    calculadoEm: new Date().toISOString(),
  };
}

/**
 * Geração de Dossiê Probatório e Formalização Digital (Assinatura e Formalização Digital Guimarães Inspired).
 * Cria um registro auditável com hash SHA-256 e termos regulatórios para a esteira de crédito.
 */
export interface DossieProbatorioFinSignature {
  id: string;
  dossieId: string;
  hashSha256: string;
  autorizacaoScrBacen: boolean;
  consentimentoLgpd: boolean;
  dadosProponente: {
    nome: string;
    cpf: string;
    rendaCentavos: number;
  };
  dadosOperacao: {
    valorImovelCentavos: number;
    financiadoCentavos: number;
    bancoDestino: string;
    sistema: string;
  };
  trilhaAuditoria: {
    evento: string;
    timestampUtc: string;
    origem: string;
  }[];
  termoScr: string;
  termoLgpd: string;
  assinadoDigitalmente: boolean;
  emitidoEm: string;
}

export function gerarDossieProbatorioFinSignature(dados: {
  dossieId: string;
  nome: string;
  cpf: string;
  rendaCentavos: number;
  valorImovelCentavos: number;
  financiadoCentavos: number;
  bancoDestino: string;
  sistema: string;
}): DossieProbatorioFinSignature {
  const agora = new Date().toISOString();
  const payloadBase = JSON.stringify({
    dossieId: dados.dossieId,
    cpf: dados.cpf,
    renda: dados.rendaCentavos,
    valor: dados.valorImovelCentavos,
    financiado: dados.financiadoCentavos,
    banco: dados.bancoDestino,
    em: agora,
  });

  const hashSha256 = sha256Hex(payloadBase);

  const termoScr =
    "Autorizo expressamente a Guimarães Imóveis & Construtora e as instituições financeiras parceiras " +
    "a consultar minhas informações de crédito constantes do Sistema de Informações de Crédito (SCR) " +
    "gerido pelo Banco Central do Brasil (BACEN), em conformidade com a Resolução CMN nº 5.037/2022.";

  const termoLgpd =
    "Autorizo o tratamento e compartilhamento dos meus dados cadastrais e documentos financeiros para fins exclusivos " +
    "de originação e análise de proposta de financiamento imobiliário, nos termos da Lei Federal nº 13.709/2018 (LGPD).";

  return {
    id: `FINSIG-${dados.dossieId.slice(0, 8).toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
    dossieId: dados.dossieId,
    hashSha256,
    autorizacaoScrBacen: true,
    consentimentoLgpd: true,
    dadosProponente: {
      nome: dados.nome,
      cpf: dados.cpf,
      rendaCentavos: dados.rendaCentavos,
    },
    dadosOperacao: {
      valorImovelCentavos: dados.valorImovelCentavos,
      financiadoCentavos: dados.financiadoCentavos,
      bancoDestino: dados.bancoDestino,
      sistema: dados.sistema,
    },
    trilhaAuditoria: [
      {
        evento: "captura_proposta_fintech",
        timestampUtc: agora,
        origem: "portal_guimaraes_mensageria",
      },
      {
        evento: "emissao_hash_finsignature",
        timestampUtc: agora,
        origem: "motor_criptografico_sha256",
      },
    ],
    termoScr,
    termoLgpd,
    assinadoDigitalmente: true,
    emitidoEm: agora,
  };
}

/**
 * Notificações padronizadas de mensageria para WhatsApp / E-mail da esteira de financiamento.
 */
export function gerarNotificacaoMensageriaCliente(dados: {
  nomeCliente: string;
  codigoImovel: string;
  nomeBanco: string;
  protocolo: string;
  estadoBanco: string;
  valorFinanciadoFormatado: string;
  marcaImobiliaria?: string;
}): { titulo: string; mensagemWhatsApp: string } {
  const marca = dados.marcaImobiliaria ?? "Guimarães Imóveis";

  const statusTexto: Record<string, { titulo: string; texto: string; emoji: string }> = {
    enviado: {
      emoji: "🚀",
      titulo: "Proposta Enviada ao Banco",
      texto:
        `Sua proposta de financiamento imobiliário foi transmitida com sucesso para o canal oficial do *${dados.nomeBanco}*.\n` +
        `Protocolo bancário: *${dados.protocolo}*.\n` +
        `Nossa equipe de crédito está monitorando a esteira em tempo real.`,
    },
    em_analise_banco: {
      emoji: "🔍",
      titulo: "Proposta em Análise no Banco",
      texto:
        `O *${dados.nomeBanco}* iniciou a análise de crédito e validação documental do protocolo *${dados.protocolo}*.\n` +
        `Assim que o parecer for emitido, avisaremos imediatamente por aqui!`,
    },
    aprovado_banco: {
      emoji: "🎉",
      titulo: "Crédito Imobiliário Pré-Aprovado!",
      texto:
        `Parabéns! Seu financiamento no valor de *${dados.valorFinanciadoFormatado}* foi *PRÉ-APROVADO* pelo *${dados.nomeBanco}*!\n` +
        `Protocolo: *${dados.protocolo}*.\n` +
        `O próximo passo é o agendamento da vistoria/avaliação de engenharia no imóvel.`,
    },
    pendencia_banco: {
      emoji: "⚠️",
      titulo: "Pendência Documental no Banco",
      texto:
        `O *${dados.nomeBanco}* solicitou uma complementação de documento para o protocolo *${dados.protocolo}*.\n` +
        `Nossa mesa de crédito já está em contato para regularizarmos rapidamente sem atrasar a sua compra.`,
    },
    recusado_banco: {
      emoji: "ℹ️",
      titulo: "Retorno da Instituição",
      texto:
        `O *${dados.nomeBanco}* encerrou a análise do protocolo *${dados.protocolo}* sem aprovação neste momento.\n` +
        `Nossa equipe já está submetendo sua proposta nos demais bancos integrados para viabilizar a sua conquista!`,
    },
  };

  const st = statusTexto[dados.estadoBanco] ?? statusTexto.enviado!;

  const mensagemWhatsApp =
    `Olá, *${dados.nomeCliente}*! Aqui é da equipe da *${marca}*.\n\n` +
    `${st.emoji} *${st.titulo}* (Imóvel: ${dados.codigoImovel})\n\n` +
    `${st.texto}\n\n` +
    `Ficamos à disposição para qualquer dúvida!`;

  return {
    titulo: st.titulo,
    mensagemWhatsApp,
  };
}
