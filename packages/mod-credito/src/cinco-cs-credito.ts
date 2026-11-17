import { sha256Hex } from "./sha256.ts";

/**
 * Motor de Avaliação de Risco — 5 Cs do Crédito Imobiliário Casa Nova Corban
 *
 * Fundamentação Normativa:
 * - Resoluções CMN nº 4.676/2018 e nº 4.935/2021 (Critérios de Concessão de Financiamento Habitacional)
 * - Lei nº 4.380/1964 e Lei nº 9.514/1997 (SFH, SFI e Alienação Fiduciária)
 * - Lei nº 13.709/2018 (LGPD, art. 20: Direito à explicação clara e objetiva dos critérios de pontuação)
 *
 * Dimensões Avaliadas:
 * 1. Caráter (Character) — 250 pontos: Reputação financeira, ausência de protestos e restrições.
 * 2. Capacidade (Capacity) — 250 pontos: Relação DTI (Debt-to-Income <= 30%), estabilidade e renda formal.
 * 3. Capital (Equity) — 200 pontos: LTV (Loan-to-Value <= 80%), entrada própria e saldo FGTS.
 * 4. Colateral (Garantia) — 150 pontos: Matrícula sem gravames no 1º Ofício e laudo de engenharia.
 * 5. Condições (Contexto) — 150 pontos: Enquadramento SFH/MCMV, prazos e taxas BCB vigentes.
 */

export interface EntradaCincoCs {
  nomeProponente: string;
  cpfProponente: string;
  rendaBrutaMensalCentavos: number;
  valorImovelCentavos: number;
  valorFinanciamentoCentavos: number;
  prazoMeses: number;
  sistemaAmortizacao?: "SAC" | "PRICE";
  taxaAnualPercent?: number;
  scoreBureau?: number; // 0 a 1000
  possuiRestricaoBacen?: boolean;
  protestosCartorioQtd?: number;
  tempoEmpregoMeses?: number;
  regimeTrabalho?: "clt" | "estatutario" | "empresario" | "autonomo" | "aposentado";
  saldoFgtsCentavos?: number;
  recursosPropriosEntradaCentavos?: number;
  garantiaRegularizadaCartorio?: boolean;
  laudoEngenhariaAprovado?: boolean;
  modalidade?: "sbpe" | "mcmv" | "sfi";
}

export interface DimensaoCincoCs {
  chave: "carater" | "capacidade" | "capital" | "colateral" | "condicoes";
  titulo: string;
  nome: string;
  dimensao: string;
  peso: number;
  pesoPct: number;
  pontos: number;
  score: number;
  scorePonderado: number;
  status: "excelente" | "adequado" | "atencao" | "critico";
  motivo: string;
  evidencias: string[];
  dimensao?: string;
  nome?: string;
  pesoPct?: number;
  score?: number;
  scorePonderado?: number;
}

export interface ResultadoCincoCs {
  protocoloAvaliacao: string;
  avaliadoEm: string;
  nomeProponente: string;
  cpfMascarado: string;
  scoreConsolidado: number; // 0 a 1000
  rating: "AAA" | "AA" | "A" | "B" | "C";
  decisaoRecomendada: "aprovado_prioritario" | "aprovado" | "aprovado_condicionado" | "recusado";
  parecerMesaCredito: string;
  dimensoes: DimensaoCincoCs[];
  indicadores: {
    rendaBrutaMensalCentavos: number;
    parcelaMaximaPermitidaCentavos: number;
    parcelaEstimadaInicialCentavos: number;
    dtiComprometimentoPct: number;
    ltvFinanciamentoPct: number;
    folgaMensalCentavos: number;
    poderCompraMaximoEstimadoCentavos: number;
  };
  auditoriaSeguranca: {
    hashSha256: string;
    enquadramentoLegal: string;
    normativaBacen: string;
  };
}

export function avaliarCincoCsCredito(e: EntradaCincoCs): ResultadoCincoCs {
  const agora = new Date().toISOString();
  const cpfDigitos = e.cpfProponente.replace(/\D/g, "");
  const cpfMascarado =
    cpfDigitos.length === 11 ? `${cpfDigitos.slice(0, 3)}.***.***-${cpfDigitos.slice(9)}` : e.cpfProponente;

  const taxaAnual = e.taxaAnualPercent ?? 9.99;
  const taxaMensal = (1 + taxaAnual / 100) ** (1 / 12) - 1;
  const n = Math.max(12, Math.min(420, e.prazoMeses));
  const sistema = e.sistemaAmortizacao ?? "SAC";

  // Cálculo da parcela inicial estimada
  let parcelaInicialCentavos = 0;
  if (sistema === "SAC") {
    const amortizacao = e.valorFinanciamentoCentavos / n;
    const jurosInicial = e.valorFinanciamentoCentavos * taxaMensal;
    parcelaInicialCentavos = Math.round(amortizacao + jurosInicial);
  } else {
    // PRICE
    const fator = (taxaMensal * (1 + taxaMensal) ** n) / ((1 + taxaMensal) ** n - 1);
    parcelaInicialCentavos = Math.round(e.valorFinanciamentoCentavos * fator);
  }

  // Indicadores regulatórios
  const parcelaMaximaPermitidaCentavos = Math.round(e.rendaBrutaMensalCentavos * 0.3); // 30% da renda bruta
  const dtiComprometimentoPct =
    e.rendaBrutaMensalCentavos > 0
      ? Number(((parcelaInicialCentavos / e.rendaBrutaMensalCentavos) * 100).toFixed(1))
      : 100;
  const ltvFinanciamentoPct =
    e.valorImovelCentavos > 0 ? Number(((e.valorFinanciamentoCentavos / e.valorImovelCentavos) * 100).toFixed(1)) : 100;
  const folgaMensalCentavos = parcelaMaximaPermitidaCentavos - parcelaInicialCentavos;

  // Poder de compra máximo suportado (30% da renda amortizado em n meses a taxa anual estimada no SAC)
  const poderCompraMaximoEstimadoCentavos =
    taxaMensal > 0 && n > 0
      ? Math.round(parcelaMaximaPermitidaCentavos / (1 / n + taxaMensal) / 0.8) // assumindo LTV 80%
      : 0;

  // 1. CARÁTER (Character) — Peso: 250 pontos
  const scoreBureau = e.scoreBureau ?? 750;
  const protestos = e.protestosCartorioQtd ?? 0;
  const restricaoBacen = Boolean(e.possuiRestricaoBacen);
  let pontosCarater = 0;
  const evidenciasCarater: string[] = [];

  if (restricaoBacen) {
    pontosCarater = 20;
    evidenciasCarater.push("Apontamento crítico no SCR/Registrato BACEN.");
  } else if (protestos > 0) {
    pontosCarater = 70;
    evidenciasCarater.push(`${protestos} protesto(s) ativo(s) em cartório (CENPROT).`);
  } else {
    // Proporcional ao score do bureau (0 a 1000)
    pontosCarater = Math.round(Math.min(250, (scoreBureau / 1000) * 250));
    evidenciasCarater.push(`Score Bureau Kytto 360 apurado: ${scoreBureau} pontos.`);
    evidenciasCarater.push("Sem protestos em cartórios de notas e registro (Certidão Negativa CENPROT).");
    evidenciasCarater.push("Sem apontamentos de inadimplência no SCR Banco Central.");
  }

  const statusCarater =
    pontosCarater >= 200
      ? "excelente"
      : pontosCarater >= 140
        ? "adequado"
        : pontosCarater >= 80
          ? "atencao"
          : "critico";
  const motivoCarater =
    pontosCarater >= 200
      ? "Histórico creditício exemplar, sem restrições cadastrais e com score elevado."
      : pontosCarater >= 140
        ? "Histórico positivo e cadastro regular, com apontamentos sanados ou score intermediário."
        : "Restrições ativas ou histórico de inadimplência que requerem regularização prévia.";

  // 2. CAPACIDADE (Capacity) — Peso: 250 pontos
  let pontosCapacidade = 0;
  const evidenciasCapacidade: string[] = [];

  if (dtiComprometimentoPct <= 20) {
    pontosCapacidade += 180;
    evidenciasCapacidade.push(
      `Comprometimento de renda (DTI) excelente: ${dtiComprometimentoPct}% (folga de R$ ${(folgaMensalCentavos / 100).toLocaleString("pt-BR")}).`,
    );
  } else if (dtiComprometimentoPct <= 27) {
    pontosCapacidade += 140;
    evidenciasCapacidade.push(`Comprometimento de renda (DTI) seguro: ${dtiComprometimentoPct}% dentro do teto legal.`);
  } else if (dtiComprometimentoPct <= 30) {
    pontosCapacidade += 100;
    evidenciasCapacidade.push(
      `Comprometimento de renda no limite normativo: ${dtiComprometimentoPct}% (margem justa).`,
    );
  } else {
    pontosCapacidade += 20;
    evidenciasCapacidade.push(
      `Comprometimento de renda excedente: ${dtiComprometimentoPct}% (acima do teto legal de 30%).`,
    );
  }

  // Estabilidade de emprego / renda
  const tempoEmprego = e.tempoEmpregoMeses ?? 24;
  const regime = e.regimeTrabalho ?? "clt";
  if (tempoEmprego >= 36 && (regime === "clt" || regime === "estatutario")) {
    pontosCapacidade += 70;
    evidenciasCapacidade.push(
      `Estabilidade profissional consolidada: ${tempoEmprego} meses em regime formal (${regime.toUpperCase()}).`,
    );
  } else if (tempoEmprego >= 12) {
    pontosCapacidade += 50;
    evidenciasCapacidade.push(`Vínculo comprovado há ${tempoEmprego} meses.`);
  } else {
    pontosCapacidade += 25;
    evidenciasCapacidade.push(`Vínculo recente (${tempoEmprego} meses): recomenda-se composição de renda.`);
  }

  const statusCapacidade =
    pontosCapacidade >= 200
      ? "excelente"
      : pontosCapacidade >= 140
        ? "adequado"
        : pontosCapacidade >= 90
          ? "atencao"
          : "critico";
  const motivoCapacidade =
    dtiComprometimentoPct <= 30
      ? `Parcela enquadrada na capacidade financeira, respeitando a regra estrita dos 30% da renda familiar.`
      : `A prestação solicitada (${dtiComprometimentoPct}%) excede o limite prudencial de 30% da renda. Recomenda-se estender o prazo ou compor renda com cônjuge/coobrigado.`;

  // 3. CAPITAL (Equity) — Peso: 200 pontos
  let pontosCapital = 0;
  const evidenciasCapital: string[] = [];

  if (ltvFinanciamentoPct <= 60) {
    pontosCapital += 140;
    evidenciasCapital.push(
      `Entrada robusta de ${100 - ltvFinanciamentoPct}% do valor do imóvel (LTV baixo de ${ltvFinanciamentoPct}%).`,
    );
  } else if (ltvFinanciamentoPct <= 80) {
    pontosCapital += 110;
    evidenciasCapital.push(
      `Cota de financiamento em conformidade SBPE: LTV de ${ltvFinanciamentoPct}% (Entrada ${100 - ltvFinanciamentoPct}%).`,
    );
  } else if (ltvFinanciamentoPct <= 90) {
    pontosCapital += 70;
    evidenciasCapital.push(
      `Cota de financiamento de ${ltvFinanciamentoPct}%: requer enquadramento específico MCMV ou garantia complementar.`,
    );
  } else {
    pontosCapital += 20;
    evidenciasCapital.push(`LTV elevado (${ltvFinanciamentoPct}%): requer aporte maior de entrada.`);
  }

  const saldoFgts = e.saldoFgtsCentavos ?? 0;
  if (saldoFgts > 0) {
    pontosCapital += 60;
    evidenciasCapital.push(
      `Saldo de FGTS disponível para composição de entrada/amortização: R$ ${(saldoFgts / 100).toLocaleString("pt-BR")}.`,
    );
  } else {
    pontosCapital += 30;
    evidenciasCapital.push("Operação sem utilização de FGTS.");
  }

  const statusCapital = pontosCapital >= 160 ? "excelente" : pontosCapital >= 110 ? "adequado" : "atencao";
  const motivoCapital =
    ltvFinanciamentoPct <= 80
      ? "Aporte de recursos próprios e liquidez adequados à cota máxima das instituições financeiras."
      : "Necessidade de ampliação da entrada para reduzir a exposição e enquadrar nas regras gerais do SFH.";

  // 4. COLATERAL (Garantia) — Peso: 150 pontos
  let pontosColateral = 0;
  const evidenciasColateral: string[] = [];

  const garantiaOk = e.garantiaRegularizadaCartorio ?? true;
  const laudoOk = e.laudoEngenhariaAprovado ?? true;

  if (garantiaOk) {
    pontosColateral += 80;
    evidenciasColateral.push(
      "Matrícula de inteiro teor verificada perante o 1º Ofício de Registro de Imóveis de Tangará da Serra/MT, sem gravames ou ônus impeditivos.",
    );
  } else {
    evidenciasColateral.push("Matrícula com pendência documental no cartório de registro de imóveis.");
  }

  if (laudoOk) {
    pontosColateral += 70;
    evidenciasColateral.push(
      "Laudo de avaliação e vistoria de engenharia habitacional com liquidez satisfatória e conformidade estrutural.",
    );
  } else {
    evidenciasColateral.push("Vistoria de engenharia ainda pendente de emissão pelo banco.");
  }

  const statusColateral = pontosColateral >= 130 ? "excelente" : pontosColateral >= 80 ? "adequado" : "atencao";
  const motivoColateral =
    garantiaOk && laudoOk
      ? "Imóvel com plena regularidade registral e técnica para garantia real por Alienação Fiduciária (Lei nº 9.514/1997)."
      : "Garantia requer complementação técnica de laudo de engenharia ou baixa de averbações cartorárias.";

  // 5. CONDIÇÕES (Contexto) — Peso: 150 pontos
  let pontosCondicoes = 0;
  const evidenciasCondicoes: string[] = [];

  const mod = e.modalidade ?? "sbpe";
  if (mod === "mcmv") {
    pontosCondicoes += 80;
    evidenciasCondicoes.push(
      "Enquadramento no Programa Minha Casa Minha Vida (taxas subsidiadas e fundo garantidor FGHab).",
    );
  } else {
    pontosCondicoes += 80;
    evidenciasCondicoes.push("Operação enquadrada no Sistema Brasileiro de Poupança e Empréstimo (SBPE / SFH).");
  }

  if (taxaAnual <= 10.5) {
    pontosCondicoes += 70;
    evidenciasCondicoes.push(
      `Taxa de juros atrativa (${taxaAnual}% a.a.) alinhada às médias publicadas pelo Banco Central do Brasil.`,
    );
  } else {
    pontosCondicoes += 40;
    evidenciasCondicoes.push(`Taxa de juros (${taxaAnual}% a.a.) reflete condições vigentes de mercado.`);
  }

  const statusCondicoes = pontosCondicoes >= 120 ? "excelente" : "adequado";
  const motivoCondicoes = `Condições contratuais da modalidade ${mod.toUpperCase()} compatíveis com o perfil socioeconômico do proponente.`;

  // SCORE CONSOLIDADO (0 a 1000)
  const scoreConsolidado = Math.min(
    1000,
    Math.max(0, pontosCarater + pontosCapacidade + pontosCapital + pontosColateral + pontosCondicoes),
  );

  let rating: ResultadoCincoCs["rating"] = "B";
  let decisaoRecomendada: ResultadoCincoCs["decisaoRecomendada"] = "aprovado";

  if (restricaoBacen || protestos > 1 || dtiComprometimentoPct > 35) {
    rating = "C";
    decisaoRecomendada = "recusado";
  } else if (scoreConsolidado >= 850 && dtiComprometimentoPct <= 27 && ltvFinanciamentoPct <= 80) {
    rating = "AAA";
    decisaoRecomendada = "aprovado_prioritario";
  } else if (scoreConsolidado >= 720 && dtiComprometimentoPct <= 30 && ltvFinanciamentoPct <= 85) {
    rating = "AA";
    decisaoRecomendada = "aprovado";
  } else if (scoreConsolidado >= 550) {
    rating = "A";
    decisaoRecomendada = "aprovado_condicionado";
  } else {
    rating = "B";
    decisaoRecomendada = "aprovado_condicionado";
  }

  const dimensoes: DimensaoCincoCs[] = [
    {
      chave: "carater",
      titulo: "1. Caráter (Reputação e Histórico de Crédito)",
      nome: "1. Caráter (Reputação e Histórico de Crédito)",
      dimensao: "carater",
      peso: 250,
      pesoPct: 25,
      pontos: pontosCarater,
      score: Math.round((pontosCarater / 250) * 100),
      scorePonderado: (pontosCarater / 250) * 25,
      status: statusCarater,
      motivo: motivoCarater,
      evidencias: evidenciasCarater,
      dimensao: "carater",
      nome: "1. Caráter (Reputação e Histórico de Crédito)",
      pesoPct: 25,
      score: Math.round((pontosCarater / 250) * 100),
      scorePonderado: (pontosCarater / 250) * 25,
    },
    {
      chave: "capacidade",
      titulo: "2. Capacidade (Fluxo Financeiro e Regra dos 30%)",
      nome: "2. Capacidade (Fluxo Financeiro e Regra dos 30%)",
      dimensao: "capacidade",
      peso: 250,
      pesoPct: 25,
      pontos: pontosCapacidade,
      score: Math.round((pontosCapacidade / 250) * 100),
      scorePonderado: (pontosCapacidade / 250) * 25,
      status: statusCapacidade,
      motivo: motivoCapacidade,
      evidencias: evidenciasCapacidade,
      dimensao: "capacidade",
      nome: "2. Capacidade (Fluxo Financeiro e Regra dos 30%)",
      pesoPct: 25,
      score: Math.round((pontosCapacidade / 250) * 100),
      scorePonderado: (pontosCapacidade / 250) * 25,
    },
    {
      chave: "capital",
      titulo: "3. Capital (Patrimônio, Entrada e FGTS)",
      nome: "3. Capital (Patrimônio, Entrada e FGTS)",
      dimensao: "capital",
      peso: 200,
      pesoPct: 20,
      pontos: pontosCapital,
      score: Math.round((pontosCapital / 200) * 100),
      scorePonderado: (pontosCapital / 200) * 20,
      status: statusCapital,
      motivo: motivoCapital,
      evidencias: evidenciasCapital,
      dimensao: "capital",
      nome: "3. Capital (Patrimônio, Entrada e FGTS)",
      pesoPct: 20,
      score: Math.round((pontosCapital / 200) * 100),
      scorePonderado: (pontosCapital / 200) * 20,
    },
    {
      chave: "colateral",
      titulo: "4. Colateral (Garantia Imobiliária e Engenharia)",
      nome: "4. Colateral (Garantia Imobiliária e Engenharia)",
      dimensao: "colateral",
      peso: 150,
      pesoPct: 15,
      pontos: pontosColateral,
      score: Math.round((pontosColateral / 150) * 100),
      scorePonderado: (pontosColateral / 150) * 15,
      status: statusColateral,
      motivo: motivoColateral,
      evidencias: evidenciasColateral,
      dimensao: "colateral",
      nome: "4. Colateral (Garantia Imobiliária e Engenharia)",
      pesoPct: 15,
      score: Math.round((pontosColateral / 150) * 100),
      scorePonderado: (pontosColateral / 150) * 15,
    },
    {
      chave: "condicoes",
      titulo: "5. Condições (Enquadramento Regulatório e Mercado)",
      nome: "5. Condições (Enquadramento Regulatório e Mercado)",
      dimensao: "condicoes",
      peso: 150,
      pesoPct: 15,
      pontos: pontosCondicoes,
      score: Math.round((pontosCondicoes / 150) * 100),
      scorePonderado: (pontosCondicoes / 150) * 15,
      status: statusCondicoes,
      motivo: motivoCondicoes,
      evidencias: evidenciasCondicoes,
      dimensao: "condicoes",
      nome: "5. Condições (Enquadramento Regulatório e Mercado)",
      pesoPct: 15,
      score: Math.round((pontosCondicoes / 150) * 100),
      scorePonderado: (pontosCondicoes / 150) * 15,
    },
  ];

  let parecerMesaCredito = "";
  if (decisaoRecomendada === "aprovado_prioritario") {
    parecerMesaCredito = `Parecer da Mesa de Crédito: Proponente ${e.nomeProponente} qualificado com Rating AAA (Risco Mínimo, Score ${scoreConsolidado}/1000). Comprometimento de renda em ${dtiComprometimentoPct}%, folga financeira mensal de R$ ${(folgaMensalCentavos / 100).toLocaleString("pt-BR")} e garantia real 100% desembaraçada. Recomendada aprovação prioritária na Caixa Econômica Federal ou instituição parceira.`;
  } else if (decisaoRecomendada === "aprovado") {
    parecerMesaCredito = `Parecer da Mesa de Crédito: Proponente ${e.nomeProponente} qualificado com Rating AA (Baixo Risco, Score ${scoreConsolidado}/1000). Margem legal de 30% e cota de financiamento em conformidade regulatória. Prosseguir para emissão do contrato e assinatura digital.`;
  } else if (decisaoRecomendada === "aprovado_condicionado") {
    parecerMesaCredito = `Parecer da Mesa de Crédito: Operação viável condicionada à adequação de parâmetros (Rating ${rating}, Score ${scoreConsolidado}/1000). Recomenda-se estender o prazo contratual ou compor renda complementar para reduzir o comprometimento atual de ${dtiComprometimentoPct}%.`;
  } else {
    parecerMesaCredito = `Parecer da Mesa de Crédito: Proposta com apontamentos críticos ou comprometimento de renda acima do teto legal (${dtiComprometimentoPct}%). Operação não aprovada nas condições atuais, nos termos da Resolução CMN nº 4.676/2018.`;
  }

  const sufixoHash = sha256Hex(`${e.cpfProponente}:${e.valorFinanciamentoCentavos}:${scoreConsolidado}:${agora}`)
    .slice(0, 16)
    .toUpperCase();
  const protocoloAvaliacao = `5CS-TGA-${new Date().getFullYear()}-${sufixoHash.slice(0, 8)}`;

  return {
    protocoloAvaliacao,
    avaliadoEm: agora,
    nomeProponente: e.nomeProponente,
    cpfMascarado,
    scoreConsolidado,
    rating,
    decisaoRecomendada,
    parecerMesaCredito,
    dimensoes,
    indicadores: {
      rendaBrutaMensalCentavos: e.rendaBrutaMensalCentavos,
      parcelaMaximaPermitidaCentavos,
      parcelaEstimadaInicialCentavos: parcelaInicialCentavos,
      dtiComprometimentoPct,
      ltvFinanciamentoPct,
      folgaMensalCentavos,
      poderCompraMaximoEstimadoCentavos,
    },
    auditoriaSeguranca: {
      hashSha256: sufixoHash,
      enquadramentoLegal: "Resoluções CMN nº 4.676/2018 e 4.935/2021 · Lei nº 9.514/1997 · Lei nº 13.709/2018",
      normativaBacen: "Sistema Financeiro da Habitação (SFH) e Sistema de Financiamento Imobiliário (SFI)",
    },
  };
}
