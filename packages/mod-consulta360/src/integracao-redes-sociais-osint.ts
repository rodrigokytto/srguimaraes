/**
 * Conector Corporativo de Inteligência OSINT, Mídias Sociais e Pegada Digital
 * Plataformas Integradas:
 * - LinkedIn: Perfil profissional, empresa atual, cargo, tempo de casa, histórico e conexões
 * - Instagram: Perfil, bio, seguidores, taxa de engajamento e sinais de lifestyle patrimonial
 * - TikTok: Perfil, seguidores, curtidas totais e menções
 * - X / Twitter: Handle, bio, métricas de influência e verificação
 * - YouTube: Canal corporativo, vídeos institucionais e autoridade
 * Plataforma Casanova / Kytto Tecnologia
 */

export interface PerfilLinkedIn {
  identificado: boolean;
  urlPerfil: string;
  nomeExibicao: string;
  headlineCargo: string;
  empresaAtual: string;
  tempoEmpresaAtualMeses: number;
  localidade: string;
  setorAtuacao: string;
  conexoesEstimadas: string; // Ex: "+500 conexões"
  historicoCargos: Array<{
    cargo: string;
    empresa: string;
    periodo: string;
  }>;
  formacaoAcademica: Array<{
    curso: string;
    instituicao: string;
    anoConclusao?: number;
  }>;
  habilidadesPrincipais: string[];
}

export interface PerfilInstagram {
  identificado: boolean;
  username: string; // Ex: @rodrigokytto ou @casanovaimoveis
  urlPerfil: string;
  nomeCompleto: string;
  biografia: string;
  contaVerificada: boolean;
  contaPrivada: boolean;
  totalSeguidores: number;
  totalSeguindo: number;
  totalPublicacoes: number;
  taxaEngajamentoEstimadaPercentual: number;
  sinaisPatrimoniaisDetectados: string[]; // Ex: "Viagens internacionais", "Veículos de luxo", "Empreendimentos imobiliários"
  linkExternoBio?: string;
}

export interface PerfilTikTok {
  identificado: boolean;
  username: string;
  urlPerfil: string;
  nickname: string;
  biografia: string;
  verificado: boolean;
  totalSeguidores: number;
  totalCurtidas: number;
  totalVideos: number;
}

export interface PerfilXTwitter {
  identificado: boolean;
  handle: string;
  urlPerfil: string;
  nome: string;
  biografia: string;
  verificado: boolean;
  totalSeguidores: number;
  totalSeguindo: number;
  totalTweets: number;
  dataCriacaoConta?: string;
}

export interface PerfilYouTube {
  identificado: boolean;
  nomeCanal: string;
  urlCanal: string;
  totalInscritos: number;
  totalVisualizacoes: number;
  totalVideosPublicados: number;
  tipoCanal: "INSTITUCIONAL_EMPRESARIAL" | "EDUCATIVO_IMOVEIS" | "CRIADOR_CONTEUDO" | "PESSOAL";
}

export interface DossieOsintMidiasSociais {
  documentoOuNomeConsultado: string;
  scorePresencaDigital: number; // 0 a 100
  classificacaoExposicaoPublica: "ALTA_EXPOSICAO" | "MODERADA" | "DISCRETA_RESTRITA" | "SEM_PEGADA_DIGITAL";
  linkedin: PerfilLinkedIn;
  instagram: PerfilInstagram;
  tiktok: PerfilTikTok;
  twitterX: PerfilXTwitter;
  youtube: PerfilYouTube;
  sinteseComportamentalLifestyle: string;
  confiabilidadeIdentificacaoPercentual: number;
  consultadoEm: string;
  fonteOficial: "DATA_API_OSINT_MULTI_PLATFORM";
}

export class ConectorRedesSociaisOsint {
  /**
   * Sem integração contratada nem base legal definida para varrer redes sociais de terceiros, nada é inventado:
   * todos os perfis voltam como "não consultado" (identificado: false, números zerados, sem URL).
   * Redes sociais só entram no Cliente 360 quando o próprio titular informa (mod-pessoas).
   */
  async consultarMidiasSociais(
    nome: string,
    documento?: string,
    _cidadeUf?: string,
  ): Promise<DossieOsintMidiasSociais> {
    const vazio = { identificado: false, urlPerfil: "" };
    return {
      documentoOuNomeConsultado: documento || nome,
      scorePresencaDigital: 0,
      classificacaoExposicaoPublica: "SEM_PEGADA_DIGITAL",
      linkedin: {
        ...vazio,
        nomeExibicao: "",
        headlineCargo: "",
        empresaAtual: "",
        tempoEmpresaAtualMeses: 0,
        localidade: "",
        setorAtuacao: "",
        conexoesEstimadas: "",
        historicoCargos: [],
        formacaoAcademica: [],
        habilidadesPrincipais: [],
      },
      instagram: {
        ...vazio,
        username: "",
        nomeCompleto: "",
        biografia: "",
        contaVerificada: false,
        contaPrivada: false,
        totalSeguidores: 0,
        totalSeguindo: 0,
        totalPublicacoes: 0,
        taxaEngajamentoEstimadaPercentual: 0,
        sinaisPatrimoniaisDetectados: [],
      },
      tiktok: {
        ...vazio,
        username: "",
        nickname: "",
        biografia: "",
        verificado: false,
        totalSeguidores: 0,
        totalCurtidas: 0,
        totalVideos: 0,
      },
      twitterX: {
        ...vazio,
        handle: "",
        nome: "",
        biografia: "",
        verificado: false,
        totalSeguidores: 0,
        totalSeguindo: 0,
        totalTweets: 0,
      },
      youtube: {
        identificado: false,
        nomeCanal: "",
        urlCanal: "",
        totalInscritos: 0,
        totalVisualizacoes: 0,
        totalVideosPublicados: 0,
        tipoCanal: "PESSOAL",
      },
      sinteseComportamentalLifestyle:
        "Não consultado: sem integração contratada e sem base legal definida para esta varredura.",
      confiabilidadeIdentificacaoPercentual: 0,
      consultadoEm: new Date().toISOString(),
      fonteOficial: "DATA_API_OSINT_MULTI_PLATFORM",
    };
  }
}
