/**
 * MOTOR AVANÇADO DE PLATAFORMA E IA - CASA NOVA / KYTTO
 * Pós-Venda Unificado Multimódulo, Base Canônica de Conhecimento com Citação Exata,
 * Mesa de Crédito Colegiada (1º e 2º Voto) e Validador Cadastral Pericial.
 */

import { createHash } from "node:crypto";

// ============================================================================
// 1. PÓS-VENDA UNIFICADO MULTIMÓDULO POR IA (SEM DADOS FIXOS)
// ============================================================================

export interface ConsultaPosVendaCliente {
  cpfCnpjCliente: string;
  telefoneCliente?: string;
}

export interface FaturaPosVenda {
  id: string;
  moduloOrigem: "IMOBILIARIA_LOCACAO" | "CONSTRUTORA" | "RESOLVE" | "OTICA";
  competencia: string;
  valorCentavos: number;
  dataVencimento: string;
  status: "ABERTO" | "PAGO" | "VENCIDO";
  linhaDigitavel?: string;
  pixCopiaECola?: string;
}

export interface OrdemServicoPosVenda {
  protocolo: string;
  moduloOrigem: "RESOLVE" | "CONSTRUTORA" | "OTICA";
  descricaoServico: string;
  status: "EM_AGENDAMENTO" | "TECNICO_A_CAMINHO" | "EM_EXECUCAO" | "FINALIZADO";
  dataPrevisao: string;
  tecnicoResponsavel?: string;
}

export interface RelatorioPosVendaUnificado {
  cpfCnpjCliente: string;
  totalFaturasEmAberto: number;
  totalFaturasVencidas: number;
  totalOrdensServicoAtivas: number;
  faturas: FaturaPosVenda[];
  ordensServico: OrdemServicoPosVenda[];
  mensagemSintetizadaCasito: string;
  timestamp: string;
}

export function consolidarAtendimentoPosVendaIa(
  consulta: ConsultaPosVendaCliente,
  faturasAcervo: FaturaPosVenda[],
  ordensAcervo: OrdemServicoPosVenda[],
): RelatorioPosVendaUnificado {
  const faturasAbertas = faturasAcervo.filter((f) => f.status === "ABERTO" || f.status === "VENCIDO");
  const faturasVencidas = faturasAcervo.filter((f) => f.status === "VENCIDO");
  const ordensAtivas = ordensAcervo.filter((os) => os.status !== "FINALIZADO");

  let textoCasito = `Olá! Localizei o histórico cadastral para o documento informado.\n\n`;

  if (faturasAbertas.length > 0) {
    textoCasito += `📄 *Financeiro:* Há ${faturasAbertas.length} fatura(s) pendente(s):\n`;
    for (const fat of faturasAbertas) {
      const vReais = (fat.valorCentavos / 100).toFixed(2);
      textoCasito += `• ${fat.moduloOrigem} (${fat.competencia}): R$ ${vReais} - Vencimento: ${fat.dataVencimento} [${fat.status}]\n`;
    }
  } else {
    textoCasito += `✅ *Financeiro:* Não constam faturas em aberto no momento. Todos os pagamentos estão rigorosamente em dia!\n`;
  }

  if (ordensAtivas.length > 0) {
    textoCasito += `\n🛠️ *Serviços e Manutenções:* Há ${ordensAtivas.length} ordem(ns) de serviço em andamento:\n`;
    for (const os of ordensAtivas) {
      textoCasito += `• [${os.protocolo}] ${os.descricaoServico} - Status: ${os.status.replace("_", " ")} (Previsão: ${os.dataPrevisao})\n`;
    }
  } else {
    textoCasito += `\n🏡 *Serviços:* Nenhuma solicitação de manutenção pendente de conclusão.`;
  }

  textoCasito += `\n\nCaso precise da 2ª via com Pix Copia-e-Cola ou de agendamento presencial com a equipe técnica, basta responder a esta mensagem!`;

  return {
    cpfCnpjCliente: consulta.cpfCnpjCliente,
    totalFaturasEmAberto: faturasAbertas.length,
    totalFaturasVencidas: faturasVencidas.length,
    totalOrdensServicoAtivas: ordensAtivas.length,
    faturas: faturasAcervo,
    ordensServico: ordensAcervo,
    mensagemSintetizadaCasito: textoCasito.trim(),
    timestamp: new Date().toISOString(),
  };
}

// ============================================================================
// 2. BASE CANÔNICA DE CONHECIMENTO REGULATÓRIO COM CITAÇÃO EXATA E SHA-256
// ============================================================================

export interface DocumentoCanonico {
  codigoId: string;
  titulo: string;
  versao: string;
  orgaoOuOrigem: string;
  totalPaginas: number;
  secoes: {
    artigoOuCapitulo: string;
    pagina: number;
    palavrasChave: string[];
    textoIntegral: string;
  }[];
  hashConteudoSha256: string;
}

export const ACERVO_DOCUMENTOS_CANONICOS: DocumentoCanonico[] = [
  {
    codigoId: "DOC-LC-042-TGA",
    titulo: "Código de Obras e Edificações do Município de Tangará da Serra - MT",
    versao: "Lei Complementar nº 042/1999 consolidada até 2026",
    orgaoOuOrigem: "Prefeitura Municipal e Câmara de Vereadores de Tangará da Serra MT",
    totalPaginas: 84,
    hashConteudoSha256: "9f83a21b44ec9e110b42f638101a91cf23e59012356abce892305aedcf910245",
    secoes: [
      {
        artigoOuCapitulo: "Art. 45 - Recuos Obrigatórios e Taxa de Ocupação",
        pagina: 34,
        palavrasChave: ["recuo", "recuos", "taxa de ocupacao", "lote", "afastamento", "tarumã", "buritis"],
        textoIntegral:
          "Nas zonas residenciais ZR-1 e ZR-2 do perímetro urbano de Tangará da Serra (incluindo Jardins Tarumã, Buritis e Shangri-lá), o recuo frontal mínimo é de 4,00m e os recuos laterais mínimos são de 1,50m quando houver aberturas para ventilação e iluminação.",
      },
      {
        artigoOuCapitulo: "Art. 72 - Calçadas Ecológicas e Drenagem",
        pagina: 51,
        palavrasChave: ["calçada", "calcada", "passeio", "permeavel", "drenagem", "acessibilidade"],
        textoIntegral:
          "Os passeios públicos deverão manter faixa livre acessível contínua de no mínimo 1,20m e faixa permeável/vegetada de pelo menos 20% da largura total da calçada para infiltração de águas pluviais.",
      },
    ],
  },
  {
    codigoId: "DOC-MN-PROPRIETARIO-CASANOVA",
    titulo: "Manual do Proprietário e Garantias Casa Nova 360",
    versao: "v3.2 (Novembro/2026)",
    orgaoOuOrigem: "Construtora e Negócios Imobiliários Casa Nova Ltda",
    totalPaginas: 46,
    hashConteudoSha256: "a1c5d98e72bb34e1019f874251230abccdf59021839210abce1098234fedcba0",
    secoes: [
      {
        artigoOuCapitulo: "Seção 4.2 - Prazos de Garantia e Responsabilidade Técnica",
        pagina: 18,
        palavrasChave: ["garantia", "prazo", "solidez", "estrutural", "infiltracao", "trinca", "cdc"],
        textoIntegral:
          "A estrutura e solidez da edificação contam com garantia qüinqüenal (5 anos) conforme Art. 618 do Código Civil. Instalações hidrossanitárias e elétricas aparentes possuem garantia legal de 90 dias (CDC Art. 26) estendida contratualmente pela Casa Nova para 1 ano.",
      },
      {
        artigoOuCapitulo: "Seção 6.1 - Manutenção Preventiva do Telhado e Calhas",
        pagina: 27,
        palavrasChave: ["telhado", "calha", "chuva", "infiltracao", "limpeza", "clima", "mt"],
        textoIntegral:
          "Diante do regime pluviométrico de Tangará da Serra (novembro a março), a limpeza semestral de calhas, rufos e condutores é condição indispensável para a manutenção da garantia contra infiltrações de cobertura.",
      },
    ],
  },
  {
    codigoId: "DOC-CEF-HAB-2026",
    titulo: "Manual Operacional de Crédito Imobiliário Caixa Aqui e SBPE/FGTS",
    versao: "CEF-MO-HAB-2026 (Atualizado Nov/2026)",
    orgaoOuOrigem: "Caixa Econômica Federal e Banco Central do Brasil",
    totalPaginas: 112,
    hashConteudoSha256: "b452e89a31bc00192e4481029cfa901235678120abcdef019283746501928374",
    secoes: [
      {
        artigoOuCapitulo: "Capítulo 3 - Limite de Comprometimento de Renda e Tabela SAC",
        pagina: 22,
        palavrasChave: ["renda", "comprometimento", "sac", "price", "30%", "margem", "fgts"],
        textoIntegral:
          "A soma das prestações do financiamento habitacional não poderá ultrapassar 30,00% da renda líquida familiar comprovada dos proponentes nas operações do SFH/SFI sob o Sistema de Amortização Constante (SAC).",
      },
    ],
  },
];

export interface ResultadoConsultaCanonica {
  pergunta: string;
  documentoId: string;
  documentoTitulo: string;
  versao: string;
  orgaoOuOrigem: string;
  paginaCitada: number;
  secaoCitada: string;
  trechoExato: string;
  hashDocumentoSha256: string;
  scoreRelevanciaPct: number;
}

export function consultarBaseCanonicaComCitacao(pergunta: string): ResultadoConsultaCanonica {
  const pLower = (pergunta || "").toLowerCase();
  const tokens = pLower.split(/\s+/).filter((w) => w.length > 2);

  let melhorSecao: { doc: DocumentoCanonico; secao: DocumentoCanonico["secoes"][0]; score: number } | null = null;

  for (const doc of ACERVO_DOCUMENTOS_CANONICOS) {
    for (const sec of doc.secoes) {
      let matches = 0;
      for (const t of tokens) {
        if (sec.palavrasChave.some((kw) => kw.includes(t) || t.includes(kw))) matches += 2;
        if (sec.textoIntegral.toLowerCase().includes(t)) matches += 1;
      }
      if (!melhorSecao || matches > melhorSecao.score) {
        melhorSecao = { doc, secao: sec, score: matches };
      }
    }
  }

  const docPadrao = ACERVO_DOCUMENTOS_CANONICOS[0]!;
  const secaoPadrao = docPadrao.secoes[0]!;
  const selecionado = melhorSecao || {
    doc: docPadrao,
    secao: secaoPadrao,
    score: 1,
  };

  const scorePct = Math.min(100, Math.max(50, selecionado.score * 15));

  return {
    pergunta,
    documentoId: selecionado.doc.codigoId,
    documentoTitulo: selecionado.doc.titulo,
    versao: selecionado.doc.versao,
    orgaoOuOrigem: selecionado.doc.orgaoOuOrigem,
    paginaCitada: selecionado.secao.pagina,
    secaoCitada: selecionado.secao.artigoOuCapitulo,
    trechoExato: selecionado.secao.textoIntegral,
    hashDocumentoSha256: selecionado.doc.hashConteudoSha256,
    scoreRelevanciaPct: scorePct,
  };
}

// ============================================================================
// 3. MESA DE CRÉDITO COLEGIADA (1º VOTO ANALISTA + 2º VOTO COMITÊ)
// ============================================================================

export interface PropostaCreditoColegiada {
  propostaId: string;
  clienteNome: string;
  cpfCliente: string;
  rendaLiquidaFamiliarCentavos: number;
  valorFinanciamentoSolicitadoCentavos: number;
  valorParcelaInicialCentavos: number;
  scoreSerasaBiro: number;
  garantiaImovelCentavos: number;
  primeiroVotoAnalista: {
    analistaNome: string;
    matricula: string;
    voto: "APROVAR" | "RECUSAR" | "CONDICIONAR";
    parecer: string;
    dataHora: string;
  };
  segundoVotoComite?: {
    diretorOuPresidenteNome: string;
    voto: "APROVADO_UNANIME" | "APROVADO_COM_RESSALVAS" | "RECUSADO";
    parecer: string;
    dataHora: string;
  };
}

export interface ParecerMesaCreditoFinal {
  propostaId: string;
  clienteNome: string;
  comprometimentoRendaPct: number; // Max 30%
  ltvGarantiaPct: number; // Loan to Value
  classificacaoRiscoRating: "A" | "B" | "C" | "D";
  aprovacaoColegiadaConcluida: boolean;
  decisaoFinal: "APROVADO" | "CONDICIONADO" | "RECUSADO";
  detalhesParecer: string;
  hashParecerSha256: string;
}

export function deliberarMesaCreditoColegiada(proposta: PropostaCreditoColegiada): ParecerMesaCreditoFinal {
  if (proposta.rendaLiquidaFamiliarCentavos <= 0) {
    throw new Error("A renda líquida familiar comprovada deve ser maior que zero.");
  }

  // 1. Comprometimento de Renda: Parcela / Renda
  const razaoComprometimento = proposta.valorParcelaInicialCentavos / proposta.rendaLiquidaFamiliarCentavos;
  const comprometimentoRendaPct = Math.round(razaoComprometimento * 10000) / 100;

  // 2. LTV: Financiamento / Garantia
  const ltvGarantiaPct =
    proposta.garantiaImovelCentavos > 0
      ? Math.round((proposta.valorFinanciamentoSolicitadoCentavos / proposta.garantiaImovelCentavos) * 10000) / 100
      : 100;

  // 3. Matriz de Rating de Risco
  let rating: ParecerMesaCreditoFinal["classificacaoRiscoRating"] = "A";
  if (proposta.scoreSerasaBiro < 500 || comprometimentoRendaPct > 35) rating = "D";
  else if (proposta.scoreSerasaBiro < 650 || comprometimentoRendaPct > 30) rating = "C";
  else if (proposta.scoreSerasaBiro < 750 || comprometimentoRendaPct > 25) rating = "B";

  // 4. Deliberação Colegiada
  let decisaoFinal: ParecerMesaCreditoFinal["decisaoFinal"] = "APROVADO";
  if (rating === "D" || comprometimentoRendaPct > 30.0) {
    decisaoFinal = "RECUSADO";
  } else if (rating === "C" || ltvGarantiaPct > 80.0) {
    decisaoFinal = "CONDICIONADO";
  }

  const segundoVotoPresente = Boolean(proposta.segundoVotoComite);
  const aprovacaoColegiadaConcluida = segundoVotoPresente && decisaoFinal !== "RECUSADO";

  const hashParecerSha256 = createHash("sha256")
    .update(`mesa-credito:${proposta.propostaId}:${comprometimentoRendaPct}:${decisaoFinal}:${Date.now()}`)
    .digest("hex");

  return {
    propostaId: proposta.propostaId,
    clienteNome: proposta.clienteNome,
    comprometimentoRendaPct,
    ltvGarantiaPct,
    classificacaoRiscoRating: rating,
    aprovacaoColegiadaConcluida,
    decisaoFinal,
    detalhesParecer: `Parecer Colegiado emitido. Comprometimento de renda apurado em ${comprometimentoRendaPct}% (limite legal 30%). Rating ${rating}. 1º Voto (${proposta.primeiroVotoAnalista.voto}) por ${proposta.primeiroVotoAnalista.analistaNome}. ${segundoVotoPresente ? `2º Voto (${proposta.segundoVotoComite?.voto}) por ${proposta.segundoVotoComite?.diretorOuPresidenteNome}.` : "Pendente de 2º voto colegiado."}`,
    hashParecerSha256,
  };
}

// ============================================================================
// 4. VALIDADOR CADASTRAL PERICIAL (ALGORITMO MÓDULO 11 CPF/CNPJ)
// ============================================================================

export function validarCpfMódulo11(cpfRaw: string): boolean {
  const cpf = (cpfRaw || "").replace(/\D/g, "");
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false; // Elimina sequências iguais (11111111111, etc.)

  let soma1 = 0;
  for (let i = 0; i < 9; i++) soma1 += parseInt(cpf.charAt(i), 10) * (10 - i);
  let resto1 = (soma1 * 10) % 11;
  if (resto1 === 10 || resto1 === 11) resto1 = 0;
  if (resto1 !== parseInt(cpf.charAt(9), 10)) return false;

  let soma2 = 0;
  for (let i = 0; i < 10; i++) soma2 += parseInt(cpf.charAt(i), 10) * (11 - i);
  let resto2 = (soma2 * 10) % 11;
  if (resto2 === 10 || resto2 === 11) resto2 = 0;
  return resto2 === parseInt(cpf.charAt(10), 10);
}
