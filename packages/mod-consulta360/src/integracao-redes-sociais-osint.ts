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

/**
 * Busca de pessoa em redes sociais por nome ou CPF: DESATIVADA (sem base legal, LGPD).
 * Rede social entra só como canal oficial da empresa ou perfil informado pelo próprio titular.
 * O conector devolve sempre "não consultado", sem perfis nem inferências.
 */
export class ConectorRedesSociaisOsint {
  async consultarMidiasSociais(
    nome: string,
    _documento?: string,
    _cidadeUf?: string,
  ): Promise<DossieOsintMidiasSociais> {
    const vazio = { identificado: false };
    return {
      documentoOuNomeConsultado: (nome || "").trim() ? "informado" : "",
      scorePresencaDigital: 0,
      classificacaoExposicaoPublica: "SEM_PEGADA_DIGITAL",
      linkedin: {
        ...vazio,
        urlPerfil: "",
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
        urlPerfil: "",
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
        urlPerfil: "",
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
        urlPerfil: "",
        nome: "",
        biografia: "",
        verificado: false,
        totalSeguidores: 0,
        totalSeguindo: 0,
        totalTweets: 0,
      },
      youtube: {
        ...vazio,
        nomeCanal: "",
        urlCanal: "",
        totalInscritos: 0,
        totalVisualizacoes: 0,
        totalVideosPublicados: 0,
        tipoCanal: "PESSOAL",
      },
      sinteseComportamentalLifestyle: "Não consultado: busca de pessoa em redes sociais desativada (LGPD).",
      confiabilidadeIdentificacaoPercentual: 0,
      consultadoEm: new Date().toISOString(),
      fonteOficial: "DATA_API_OSINT_MULTI_PLATFORM",
    };
  }
}
