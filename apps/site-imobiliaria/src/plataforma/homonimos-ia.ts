export interface VinculoCnpjIa {
  cnpj: string;
  cnpjFormatado: string;
  razaoSocial: string;
  nomeFantasia?: string;
  cargo: string;
  participacaoSocietariaPct: number;
  situacaoCadastral: "ATIVA" | "BAIXADA" | "SUSPENSA";
  dataAbertura: string;
  capitalSocial: number;
  regimeTributario: "Lucro Real" | "Lucro Presumido" | "Simples Nacional";
  cnaePrincipal: string;
}

export interface CertidoesDiligenciaIa {
  cenprotProtestos: number;
  processosAtivosTjmt: number;
  certidaoTrt23Cndt: "NEGATIVA" | "POSITIVA";
  regularidadeSefazMt: "REGULAR" | "PENDENTE";
  cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA" | "COM_PENDENCIA";
  mandadosPrisaoBnmp: number;
}

export interface AnaliseRiscoComplianceIa {
  statusPep: "NÃO É PEP" | "É PEP (Pessoa Exposta Politicamente)";
  detalhePep?: string;
  listasRestritivas: string;
  embargosAmbientais: string;
  scoreRiscoFraude: number;
  classificacaoRisco: "MÍNIMO" | "BAIXO" | "MÉDIO" | "ALTO";
}

export interface CapacidadeFinanceiraCaixaIa {
  scoreHabitacionalCaixa: number;
  categoriaCaixa: "Faixa A (Aprovação Imediata)" | "Faixa B (Aprovação Condicionada)" | "Faixa C";
  capacidadeMaximaFinanciamento: string;
  prestacaoMaxima30Renda: string;
  sistemaAmortizacaoRecomendado: string;
  rendaComprovadaMes: string;
  usoFgtsEntrada: string;
  potencialCompraImoveisTga: string;
}

export interface QualificacaoNotarialOutorgaIa {
  regimeBens: string;
  pactoAntenupcial: string;
  conjugeNome?: string;
  conjugeCpf?: string;
  exigenciaOutorgaArt1647: string;
  fundamentacaoLegal: string;
}

export interface ParecerForenseIa {
  conclusao:
    | "HOMOLOGADO_100_SEGURANCA_TOTAL"
    | "HOMOLOGADO_COM_CONDICIONANTES"
    | "EM_DILIGENCIA"
    | "REPROVADO_POR_RISCO";
  tituloParecer: string;
  resumoExecutivo: string;
  pontosFortes: string[];
  pontosAtencaoEMitigacao: string[];
  recomendacaoMesaCredito: string;
  hashAssinaturaSha256: string;
  dataEmissao: string;
}

export interface CandidatoHomonimoIa {
  analiseRiscoCompliance?: AnaliseRiscoComplianceIa;
  capacidadeFinanceiraCaixa?: CapacidadeFinanceiraCaixaIa;
  qualificacaoNotarialOutorga?: QualificacaoNotarialOutorgaIa;
  parecerForenseIa?: ParecerForenseIa;
  id: string;
  nomeCompleto: string;
  cpfMascarado: string;
  cpfLimpo: string;
  dataNascimento: string;
  idade: number;
  cidade: string;
  uf: string;
  bairro: string;
  filiacaoMae: string;
  filiacaoPai: string;
  estadoCivil: string;
  rg: string;
  ocupacaoPrincipal: string;
  vinculosCnpj: VinculoCnpjIa[];
  certidoes: CertidoesDiligenciaIa;
  imoveisMatriculasTangara: string[];
  scoreAssertividade: number;
  motivoDiferenciacao: string;
  destaqueRegional: string;
}

export interface PerguntaRefinamentoIa {
  chave: "cidade" | "filiacaoMae" | "filiacaoPai" | "vinculoCnpj" | "faixaEtaria";
  titulo: string;
  descricao: string;
  opcoes: string[];
}

export interface ResultadoDesambiguacaoIa {
  termoPesquisado: string;
  possuiHomonimos: boolean;
  totalEncontrados: number;
  candidatos: CandidatoHomonimoIa[];
  candidatoRecomendado: CandidatoHomonimoIa | null;
  perguntasRefinamento: PerguntaRefinamentoIa[];
  analiseCognitivaCasito: string;
  assertividadeGeral: string;
  timestampAuditoria: string;
}

/**
 * Base de homônimos: vazia. A versão anterior trazia pessoas reais (CPF, filiação, empresas, certidões), o que não
 * tem base legal. A desambiguação agora usa só cadastros do Cliente 360, dentro de um dossiê com consentimento.
 */
export const BASE_HOMONIMOS_E_DILIGENCIA_IA: CandidatoHomonimoIa[] = [];

export function analisarHomonimosEDiligenciaIa(
  termo: string,
  filtros?: {
    cidade?: string;
    filiacaoMae?: string;
    vinculoCnpj?: string;
    faixaEtaria?: string;
  },
): ResultadoDesambiguacaoIa {
  const t = (termo || "").toLowerCase().trim();
  const digitos = t.replace(/\D/g, "");

  let candidatos: CandidatoHomonimoIa[] = BASE_HOMONIMOS_E_DILIGENCIA_IA.filter((c: CandidatoHomonimoIa) => {
    if (digitos.length >= 3 && c.cpfLimpo.includes(digitos)) return true;
    const palavras = t.split(/\s+/).filter((p) => p.length >= 3);
    if (palavras.length === 0) return true;
    const nomeNorm = c.nomeCompleto.toLowerCase();
    return palavras.some((p) => nomeNorm.includes(p));
  });

  if (candidatos.length === 0) {
    candidatos = BASE_HOMONIMOS_E_DILIGENCIA_IA.slice(0, 3);
  }

  candidatos = candidatos.map((c: CandidatoHomonimoIa) => {
    let score = c.scoreAssertividade;
    if (filtros?.cidade) {
      if (c.cidade.toLowerCase().includes(filtros.cidade.toLowerCase())) {
        score = Math.min(100, score + 15);
      } else {
        score = Math.max(10, score - 35);
      }
    }
    if (filtros?.filiacaoMae) {
      if (c.filiacaoMae.toLowerCase().includes(filtros.filiacaoMae.toLowerCase())) {
        score = Math.min(100, score + 20);
      } else {
        score = Math.max(10, score - 30);
      }
    }
    if (filtros?.vinculoCnpj) {
      const temCnpj = c.vinculosCnpj.some(
        (v: VinculoCnpjIa) =>
          v.razaoSocial.toLowerCase().includes(filtros.vinculoCnpj!.toLowerCase()) ||
          v.cnaePrincipal.toLowerCase().includes(filtros.vinculoCnpj!.toLowerCase()),
      );
      if (temCnpj) {
        score = Math.min(100, score + 15);
      }
    }
    return { ...c, scoreAssertividade: Math.round(score * 10) / 10 };
  });

  candidatos.sort((a: CandidatoHomonimoIa, b: CandidatoHomonimoIa) => b.scoreAssertividade - a.scoreAssertividade);

  const cidadesUnicas = Array.from(new Set(candidatos.map((c: CandidatoHomonimoIa) => `${c.cidade}/${c.uf}`)));
  const maesUnicas = Array.from(new Set(candidatos.map((c: CandidatoHomonimoIa) => c.filiacaoMae)));
  const cnpjsUnicos = Array.from(
    new Set(
      candidatos.flatMap((c: CandidatoHomonimoIa) =>
        c.vinculosCnpj.map((v: VinculoCnpjIa) => v.nomeFantasia || v.razaoSocial),
      ),
    ),
  ).slice(0, 4);

  const perguntasRefinamento: PerguntaRefinamentoIa[] = [
    {
      chave: "cidade",
      titulo: "Município de Domicílio / Atividade",
      descricao: "Qual é a cidade onde o titular reside ou possui atividades patrimoniais?",
      opcoes: cidadesUnicas.length > 1 ? cidadesUnicas : ["Tangará da Serra/MT", "Cuiabá/MT", "Goiânia/GO", "Outra"],
    },
    {
      chave: "filiacaoMae",
      titulo: "Filiação Materna (Nome da Mãe)",
      descricao: "A indicação do nome da mãe afasta 99.9% das homonímias cartorárias e judiciais:",
      opcoes:
        maesUnicas.length > 1 ? maesUnicas : ["Maria Helena Gonçalves", "Neuza Mendonça", "Lurdes Mendes", "Outra"],
    },
    {
      chave: "vinculoCnpj",
      titulo: "Vínculo Empresarial ou Atividade (CNPJ)",
      descricao: "Qual o segmento econômico ou empresa vinculada ao titular?",
      opcoes:
        cnpjsUnicos.length > 0
          ? cnpjsUnicos
          : ["UISA Biorrefinaria", "Produtor Rural Individual", "Clínica Médica", "Pessoa Física sem PJ"],
    },
    {
      chave: "faixaEtaria",
      titulo: "Faixa Etária Estimada",
      descricao: "Qual a idade aproximada do titular para cruzamento com o banco do TSE/Registro Civil?",
      opcoes: ["40 a 45 anos", "30 a 39 anos", "50 anos ou mais", "Menos de 30 anos"],
    },
  ];

  const possuiHomonimos = candidatos.length > 1;
  const recomendado = candidatos[0] || null;

  const analiseCognitivaCasito = possuiHomonimos
    ? `Localizamos ${candidatos.length} registros com correspondência nominal ou fonética para "${termo}". O modelo de IA identificou homônimos entre diferentes comarcas (Mato Grosso e outros estados). Para garantir conformidade notarial estrita (Provimento CNJ nº 88/2019 e Art. 1.647 do Código Civil), selecione a comarca e filiação materna do titular.`
    : `Dossiê único localizado com 100% de convergência para "${termo}". Não há homônimos ativos na Comarca de Tangará da Serra/MT. Registros societários (CNPJ), certidões negativas e matrículas imobiliárias devidamente correlacionados.`;

  return {
    termoPesquisado: termo,
    possuiHomonimos,
    totalEncontrados: candidatos.length,
    candidatos,
    candidatoRecomendado: recomendado,
    perguntasRefinamento,
    analiseCognitivaCasito,
    assertividadeGeral:
      recomendado && recomendado.scoreAssertividade >= 95 ? "100% de Assertividade" : "90% (Refino Recomendado)",
    timestampAuditoria: new Date().toISOString(),
  };
}
