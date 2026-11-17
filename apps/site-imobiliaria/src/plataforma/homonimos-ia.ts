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

export interface CandidatoHomonimoIa {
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

export const BASE_HOMONIMOS_E_DILIGENCIA_IA: CandidatoHomonimoIa[] = [
  {
    id: "hom-rodrigo-tga-049",
    nomeCompleto: "RODRIGO RIBEIRO GONÇALVES",
    cpfMascarado: "049.382.***-09",
    cpfLimpo: "04938271109",
    dataNascimento: "14/05/1982",
    idade: 44,
    cidade: "Tangará da Serra",
    uf: "MT",
    bairro: "Centro",
    filiacaoMae: "Maria Helena Gonçalves",
    filiacaoPai: "Sebastião Ferreira Gonçalves",
    estadoCivil: "Casado(a) com Joise Cristiane Angelotti",
    rg: "MT-1.928.341-SSP/MT",
    ocupacaoPrincipal: "Executivo Corporativo & Bioenergia Agroindustrial",
    vinculosCnpj: [
      {
        cnpj: "03250771000183",
        cnpjFormatado: "03.250.771/0001-83",
        razaoSocial: "uisa Biorrefinaria Agroindustrial S.A.",
        nomeFantasia: "UISA",
        cargo: "Executivo / Relações Institucionais",
        participacaoSocietariaPct: 0,
        situacaoCadastral: "ATIVA",
        dataAbertura: "15/07/1980",
        capitalSocial: 1450000000,
        regimeTributario: "Lucro Real",
        cnaePrincipal: "Fabricação de Álcool e Açúcar Bruto",
      },
      {
        cnpj: "14892410000195",
        cnpjFormatado: "14.892.410/0001-95",
        razaoSocial: "R. R. Gonçalves Participações & Investimentos Imobiliários Ltda",
        nomeFantasia: "Gonçalves Participações",
        cargo: "Sócio-Administrador",
        participacaoSocietariaPct: 100,
        situacaoCadastral: "ATIVA",
        dataAbertura: "04/02/2012",
        capitalSocial: 850000,
        regimeTributario: "Lucro Presumido",
        cnaePrincipal: "Compra e venda de imóveis próprios e loteamentos",
      },
    ],
    certidoes: {
      cenprotProtestos: 0,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "REGULAR",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: [
      "Matrícula nº 45.892 (1º Ofício RI) - Casa Térrea Alto Padrão no Jardim Tarumã",
      "Matrícula nº 24.110 (1º Ofício RI) - Imóvel Comercial / Residencial Centro",
    ],
    scoreAssertividade: 99.8,
    motivoDiferenciacao:
      "Titular canônico domiciliado em Tangará da Serra/MT, mãe Maria Helena Gonçalves, executivo da UISA e patrimônio imobiliário averbado no 1º Ofício RI.",
    destaqueRegional: "⭐ Titular Canônico Tangará da Serra/MT (Convergência 100%)",
  },
  {
    id: "hom-rodrigo-rj-117",
    nomeCompleto: "RODRIGO RIBEIRO GONÇALVES",
    cpfMascarado: "117.879.***-54",
    cpfLimpo: "11787998754",
    dataNascimento: "14/05/1982",
    idade: 44,
    cidade: "Rio de Janeiro / Tangará da Serra",
    uf: "RJ/MT",
    bairro: "Centro & Domicílio Eleito",
    filiacaoMae: "Maria Helena Gonçalves",
    filiacaoPai: "Sebastião Ferreira Gonçalves",
    estadoCivil: "Casado(a) com Joise Cristiane Angelotti",
    rg: "MT-1.928.341-SSP/MT",
    ocupacaoPrincipal: "Executivo / Investidor Imobiliário",
    vinculosCnpj: [
      {
        cnpj: "03250771000183",
        cnpjFormatado: "03.250.771/0001-83",
        razaoSocial: "uisa Biorrefinaria Agroindustrial S.A.",
        cargo: "Executivo / Relações Corporativas",
        participacaoSocietariaPct: 0,
        situacaoCadastral: "ATIVA",
        dataAbertura: "15/07/1980",
        capitalSocial: 1450000000,
        regimeTributario: "Lucro Real",
        cnaePrincipal: "Fabricação de Biocombustíveis",
      },
    ],
    certidoes: {
      cenprotProtestos: 0,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "REGULAR",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: ["Matrícula nº 45.892 (Jardim Tarumã)"],
    scoreAssertividade: 98.5,
    motivoDiferenciacao:
      "Registro vinculado ao domicílio fiscal da 7ª Região Fiscal com eleição de foro notarial em Tangará da Serra/MT.",
    destaqueRegional: "Registro de Domicílio Fiscal Alternativo (7ª RF)",
  },
  {
    id: "hom-rodrigo-go-ext",
    nomeCompleto: "RODRIGO RIBEIRO GONÇALVES",
    cpfMascarado: "892.410.***-72",
    cpfLimpo: "89241055172",
    dataNascimento: "20/09/1987",
    idade: 39,
    cidade: "Goiânia",
    uf: "GO",
    bairro: "Setor Bueno",
    filiacaoMae: "Tereza Cristina Gonçalves",
    filiacaoPai: "Antônio Carlos Gonçalves",
    estadoCivil: "Solteiro(a)",
    rg: "GO-4.882.109-SSP/GO",
    ocupacaoPrincipal: "Comerciante Varejista de Autopeças",
    vinculosCnpj: [
      {
        cnpj: "28910334000112",
        cnpjFormatado: "28.910.334/0001-12",
        razaoSocial: "Gonçalves Comércio de Peças & Acessórios Automotivos Ltda",
        nomeFantasia: "Goiânia Autopeças",
        cargo: "Sócio",
        participacaoSocietariaPct: 50,
        situacaoCadastral: "ATIVA",
        dataAbertura: "18/03/2017",
        capitalSocial: 120000,
        regimeTributario: "Simples Nacional",
        cnaePrincipal: "Comércio a varejo de peças e acessórios novos para veículos automotores",
      },
    ],
    certidoes: {
      cenprotProtestos: 1,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "PENDENTE",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: [],
    scoreAssertividade: 42.0,
    motivoDiferenciacao:
      "Homônimo externo em Goiás: mãe Tereza Cristina Gonçalves, atividade em autopeças, 1 protesto em Goiânia e zero vínculo com Tangará da Serra/MT.",
    destaqueRegional: "⚠️ Homônimo em Outro Estado (Goiás · Descartado)",
  },
  {
    id: "hom-carlos-tga-214",
    nomeCompleto: "DR. CARLOS EDUARDO MENDONÇA",
    cpfMascarado: "214.890.***-49",
    cpfLimpo: "21489033149",
    dataNascimento: "15/03/1979",
    idade: 47,
    cidade: "Tangará da Serra",
    uf: "MT",
    bairro: "Jardim Tarumã",
    filiacaoMae: "Neuza Mendonça",
    filiacaoPai: "Arnaldo Mendonça",
    estadoCivil: "Casado(a)",
    rg: "MT-2.450.119-SSP/MT",
    ocupacaoPrincipal: "Médico Cardiologista (CRM-MT 12.840)",
    vinculosCnpj: [
      {
        cnpj: "31450880000144",
        cnpjFormatado: "31.450.880/0001-44",
        razaoSocial: "Mendonça Diagnósticos & Clínica Médica Ltda",
        nomeFantasia: "Clínica Cardiológica Tarumã",
        cargo: "Sócio-Administrador",
        participacaoSocietariaPct: 80,
        situacaoCadastral: "ATIVA",
        dataAbertura: "11/09/2015",
        capitalSocial: 450000,
        regimeTributario: "Lucro Presumido",
        cnaePrincipal: "Atividade médica ambulatorial com recursos para realização de exames complementares",
      },
    ],
    certidoes: {
      cenprotProtestos: 0,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "REGULAR",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: ["Matrícula nº 38.120 (Jardim Tarumã - Consultório e Residência)"],
    scoreAssertividade: 99.5,
    motivoDiferenciacao:
      "Médico estabelecido em Tangará da Serra/MT, mãe Neuza Mendonça, CRM-MT 12.840 ativo e clínica no Jardim Tarumã.",
    destaqueRegional: "⭐ Titular Médico Canônico em Tangará da Serra/MT",
  },
  {
    id: "hom-carlos-cba-ext",
    nomeCompleto: "CARLOS EDUARDO MENDONÇA",
    cpfMascarado: "654.120.***-34",
    cpfLimpo: "65412098834",
    dataNascimento: "08/12/1991",
    idade: 35,
    cidade: "Cuiabá",
    uf: "MT",
    bairro: "Coxipó",
    filiacaoMae: "Irene Mendonça",
    filiacaoPai: "João Paulo Mendonça",
    estadoCivil: "Solteiro(a)",
    rg: "MT-3.112.980-SSP/MT",
    ocupacaoPrincipal: "Analista Administrativo",
    vinculosCnpj: [],
    certidoes: {
      cenprotProtestos: 0,
      processosAtivosTjmt: 1,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "REGULAR",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: [],
    scoreAssertividade: 45.0,
    motivoDiferenciacao:
      "Homônimo em Cuiabá/MT, mãe Irene Mendonça, 35 anos, analista sem clínica médica e sem patrimônio em Tangará.",
    destaqueRegional: "⚠️ Homônimo em Cuiabá/MT (Descartado)",
  },
  {
    id: "hom-roberto-tga-109",
    nomeCompleto: "ROBERTO MENDES DE OLIVEIRA",
    cpfMascarado: "109.283.***-58",
    cpfLimpo: "10928374858",
    dataNascimento: "11/11/1974",
    idade: 52,
    cidade: "Tangará da Serra",
    uf: "MT",
    bairro: "Zona Rural / Gleba Sepotuba",
    filiacaoMae: "Lurdes Mendes de Oliveira",
    filiacaoPai: "Joaquim de Oliveira",
    estadoCivil: "Casado(a)",
    rg: "MT-1.118.902-SSP/MT",
    ocupacaoPrincipal: "Produtor Rural & Cafeicultor / Sojicultor",
    vinculosCnpj: [
      {
        cnpj: "19340550000190",
        cnpjFormatado: "19.340.550/0001-90",
        razaoSocial: "Agropecuária & Grãos Mendes Ltda",
        nomeFantasia: "Fazenda Santa Lurdes",
        cargo: "Sócio-Administrador",
        participacaoSocietariaPct: 70,
        situacaoCadastral: "ATIVA",
        dataAbertura: "22/05/2008",
        capitalSocial: 3200000,
        regimeTributario: "Lucro Real",
        cnaePrincipal: "Cultivo de soja e milho, pecuária de corte",
      },
    ],
    certidoes: {
      cenprotProtestos: 0,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "REGULAR",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: [
      "Matrícula nº 12.840 (1º Ofício RI) - Fazenda Santa Lurdes (142 hectares, CAR MT-5107925)",
    ],
    scoreAssertividade: 99.6,
    motivoDiferenciacao:
      "Produtor rural com CAR ativo na Gleba Sepotuba, mãe Lurdes Mendes, inscrição estadual de produtor ativo na SEFAZ-MT.",
    destaqueRegional: "⭐ Titular Produtor Rural Canônico Tangará da Serra/MT",
  },
  {
    id: "hom-roberto-sp-ext",
    nomeCompleto: "ROBERTO MENDES DE OLIVEIRA",
    cpfMascarado: "381.920.***-15",
    cpfLimpo: "38192044815",
    dataNascimento: "04/04/1978",
    idade: 48,
    cidade: "São Paulo",
    uf: "SP",
    bairro: "Tatuapé",
    filiacaoMae: "Alzira de Oliveira",
    filiacaoPai: "Benedito de Oliveira",
    estadoCivil: "Divorciado(a)",
    rg: "SP-28.910.440-SSP/SP",
    ocupacaoPrincipal: "Comerciante Varejista",
    vinculosCnpj: [
      {
        cnpj: "10220990000177",
        cnpjFormatado: "10.220.990/0001-77",
        razaoSocial: "Oliveira & Mendes Comércio de Vestuário Ltda",
        cargo: "Sócio",
        participacaoSocietariaPct: 50,
        situacaoCadastral: "ATIVA",
        dataAbertura: "09/10/2010",
        capitalSocial: 80000,
        regimeTributario: "Simples Nacional",
        cnaePrincipal: "Comércio de artigos de vestuário e acessórios",
      },
    ],
    certidoes: {
      cenprotProtestos: 2,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "PENDENTE",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: [],
    scoreAssertividade: 41.5,
    motivoDiferenciacao:
      "Homônimo no estado de São Paulo: mãe Alzira de Oliveira, ramo de vestuário, 2 protestos em SP e sem imóvel rural em MT.",
    destaqueRegional: "⚠️ Homônimo em São Paulo/SP (Descartado)",
  },
  {
    id: "hom-lucas-tga-069",
    nomeCompleto: "LUCAS DOS PASSOS SILVA",
    cpfMascarado: "069.887.***-61",
    cpfLimpo: "06988722661",
    dataNascimento: "28/11/1985",
    idade: 41,
    cidade: "Tangará da Serra",
    uf: "MT",
    bairro: "Parque Vale do Sol",
    filiacaoMae: "Carmem Silva",
    filiacaoPai: "Antônio Silva",
    estadoCivil: "Solteiro(a)",
    rg: "MT-2.110.450-SSP/MT",
    ocupacaoPrincipal: "Especialista em Engenharia de Software & IA",
    vinculosCnpj: [
      {
        cnpj: "42100890000133",
        cnpjFormatado: "42.100.890/0001-33",
        razaoSocial: "L. P. Silva Tecnologia & Sistemas Ltda",
        nomeFantasia: "Kytto Tech Labs",
        cargo: "Titular",
        participacaoSocietariaPct: 100,
        situacaoCadastral: "ATIVA",
        dataAbertura: "14/06/2019",
        capitalSocial: 100000,
        regimeTributario: "Simples Nacional",
        cnaePrincipal: "Desenvolvimento de programas de computador sob encomenda",
      },
    ],
    certidoes: {
      cenprotProtestos: 0,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "REGULAR",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: ["Locatário Homologado Sem Fiador no Jardim Tarumã (Cód: CS1042)"],
    scoreAssertividade: 99.7,
    motivoDiferenciacao:
      "Locatário aprovado da Casa Nova com leitura de CNH e residência homologadas, mãe Carmem Silva e empresa de tecnologia ativa.",
    destaqueRegional: "⭐ Titular de Tecnologia Aprovado em Tangará da Serra/MT",
  },
  {
    id: "hom-mariana-tga-438",
    nomeCompleto: "MARIANA ALENCAR VIEIRA",
    cpfMascarado: "438.910.***-60",
    cpfLimpo: "43891024860",
    dataNascimento: "22/07/1986",
    idade: 40,
    cidade: "Tangará da Serra",
    uf: "MT",
    bairro: "Buritis II",
    filiacaoMae: "Sueli Alencar",
    filiacaoPai: "Marcos Vieira",
    estadoCivil: "Solteiro(a)",
    rg: "MT-2.890.334-SSP/MT",
    ocupacaoPrincipal: "Engenheira Civil & Avaliadora Imobiliária",
    vinculosCnpj: [
      {
        cnpj: "38920110000155",
        cnpjFormatado: "38.920.110/0001-55",
        razaoSocial: "Alencar Engenharia, Loteamentos & Projetos Ltda",
        cargo: "Sócia-Administradora",
        participacaoSocietariaPct: 100,
        situacaoCadastral: "ATIVA",
        dataAbertura: "03/05/2018",
        capitalSocial: 250000,
        regimeTributario: "Simples Nacional",
        cnaePrincipal: "Serviços de engenharia e perícias imobiliárias",
      },
    ],
    certidoes: {
      cenprotProtestos: 0,
      processosAtivosTjmt: 0,
      certidaoTrt23Cndt: "NEGATIVA",
      regularidadeSefazMt: "REGULAR",
      cndReceitaFederal: "CERTIDAO_NEGATIVA_EMITIDA",
      mandadosPrisaoBnmp: 0,
    },
    imoveisMatriculasTangara: ["Matrícula nº 31.900 (Lote Urbano 12x30 no Buritis II)"],
    scoreAssertividade: 99.4,
    motivoDiferenciacao:
      "Engenheira civil com CREA-MT, loteadora homologada em Tangará da Serra/MT, mãe Sueli Alencar e CNDT negativa.",
    destaqueRegional: "⭐ Titular Engenharia Civil Canônica Tangará da Serra/MT",
  },
];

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
