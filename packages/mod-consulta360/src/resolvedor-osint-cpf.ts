/**
 * Motor de Resolução Cadastral OSINT (Descontinuado por decisão LGPD 17/11)
 * Busca de pessoas físicas em fontes abertas da internet desativada.
 */
import type { DadoEscolaridade, ProcessoJudicial, VinculoEmpregaticio, VinculoSocietario } from "./tipos.ts";
import { formatarCpf } from "./validadores.ts";

export interface ResultadoResolucaoRealCpf {
  cpfLimpo: string;
  cpfFormatado: string;
  localizadoEmFontesPublicas: boolean;
  fontesComprovadas: string[];
  nomeCompleto: string;
  dataNascimento?: string;
  idadeAnos?: number;
  nomeMae?: string;
  nomePai?: string;
  municipioPrincipal: string;
  ufPrincipal: string;
  enderecosReais: Array<{
    logradouro: string;
    numero: string;
    bairro: string;
    cidade: string;
    uf: string;
    cep: string;
    tipo: "RESIDENCIAL" | "COMERCIAL";
    codigoIbge?: string;
  }>;
  telefonesReais: Array<{
    ddd: string;
    numero: string;
    tipo: "CELULAR" | "FIXO" | "WHATSAPP" | "COMERCIAL";
    confianca: number;
  }>;
  emailsReais: Array<{
    endereco: string;
    confianca: number;
    validado: boolean;
  }>;
  societarioConfirmadoRfb: VinculoSocietario[];
  empregoExecutivoConfirmado: VinculoEmpregaticio[];
  escolaridadeConfirmada: DadoEscolaridade;
  processosConfirmadosDataJud: ProcessoJudicial[];
  linkedinReal?: {
    identificado: boolean;
    urlPerfil: string;
    nomeExibicao: string;
    headlineCargo: string;
    empresaAtual: string;
    localidade: string;
    resumoExperiencia: string;
  };
  instagramReal?: {
    identificado: boolean;
    username: string;
    urlPerfil: string;
    biografia: string;
  };
  resumoEvidenciaPublica: string;
}

export class ResolvedorOsintCpf {
  static async resolverPorCpf(cpf: string, _nomeSugerido?: string): Promise<ResultadoResolucaoRealCpf> {
    const limpo = String(cpf || "").replace(/\D/g, "");
    return {
      cpfLimpo: limpo,
      cpfFormatado: formatarCpf(limpo),
      localizadoEmFontesPublicas: false,
      fontesComprovadas: [],
      nomeCompleto: "Função descontinuada (decisão LGPD 17/11)",
      municipioPrincipal: "Tangará da Serra",
      ufPrincipal: "MT",
      enderecosReais: [],
      telefonesReais: [],
      emailsReais: [],
      societarioConfirmadoRfb: [],
      empregoExecutivoConfirmado: [],
      escolaridadeConfirmada: {
        nivelInstrucao: "MEDIO_COMPLETO",
        cursoPrincipal: "Não informado",
        instituicao: "Não informado",
      },
      processosConfirmadosDataJud: [],
      resumoEvidenciaPublica: "Função descontinuada (decisão LGPD 17/11).",
    };
  }

  async resolverPorCpf(cpf: string, nomeSugerido?: string): Promise<ResultadoResolucaoRealCpf> {
    return ResolvedorOsintCpf.resolverPorCpf(cpf, nomeSugerido);
  }

  async resolverPessoaFisicaReal(params: {
    cpfLimpo: string;
    nomeInformado?: string;
    ufInformada?: string;
    cidadeInformada?: string;
  }): Promise<ResultadoResolucaoRealCpf> {
    return ResolvedorOsintCpf.resolverPorCpf(params.cpfLimpo, params.nomeInformado);
  }
}
