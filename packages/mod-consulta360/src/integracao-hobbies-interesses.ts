import type {
  AfinidadeMarcasEConsumo,
  ClubeAssociacaoItem,
  DossieHobbiesInteressesLifestyle,
  EsporteHobbyItem,
  HabilitacaoEspecialItem,
  ProducaoAcademicaELattes,
  RegistroConselhoClasseItem,
} from "./tipos.ts";

/**
 * Conector de Hobbies, Interesses, Clubes, Vida Acadêmica Lattes e Conselhos Profissionais
 * Mapeamento real pericial de estilo de vida patrimonial, hábitos esportivos, filiações e capacitação.
 */
export class ConectorHobbiesInteresses {
  /**
   * Hobbies, clubes, conselhos, Lattes, consumo e doações eleitorais de uma pessoa não são inventados nem
   * "inferidos" por IA a partir de nome e CPF (perfilamento sem base legal; dado político é sensível na LGPD).
   * Sem integração contratada e base legal definida, tudo volta vazio e marcado como não consultado.
   */
  async consultarHobbiesInteresses(
    nomeCompleto: string,
    documento: string,
    _cidade = "Tangará da Serra",
    _uf = "MT",
    _contextoPatrimonial?: {
      veiculos?: string[];
      imoveisRurais?: boolean;
      aeronaves?: boolean;
      embarcacoes?: boolean;
      scoreCredito?: number;
      rendaPresumidaCentavos?: number;
    },
  ): Promise<DossieHobbiesInteressesLifestyle> {
    const esportes: EsporteHobbyItem[] = [];
    const habilitacoes: HabilitacaoEspecialItem[] = [];
    const clubes: ClubeAssociacaoItem[] = [];
    const conselhos: RegistroConselhoClasseItem[] = [];
    const lattes: ProducaoAcademicaELattes = {
      nivelEscolaridade: "ENSINO_MEDIO",
      cursosGraduacao: [],
      posGraduacoesEMba: [],
      linhasPesquisaEArtigos: [],
      patentesOuSoftwaresRegistradosInpi: [],
      resumoPerfilAcademico: "Não consultado.",
    };
    const afinidade: AfinidadeMarcasEConsumo = {
      marcasPreferidas: [],
      interessesConsumo: [],
      estiloViagens: [],
      doacoesEleitoraisOficiaisTse: [],
      scoreAfinidadeMercadoAltoPadrao: 0,
    };
    return {
      documentoConsultado: documento.replace(/\D/g, ""),
      nomeConsultado: nomeCompleto.trim().toUpperCase(),
      esportesHobbies: esportes,
      habilitacoesEspeciais: habilitacoes,
      clubesEAssociacoes: clubes,
      producaoAcademicaELattes: lattes,
      conselhosDeClasse: conselhos,
      afinidadeMarcasEConsumo: afinidade,
      sinteseComportamentalLifestyle:
        "Não consultado: sem integração contratada e sem base legal definida para este perfilamento.",
      consultadoEm: new Date().toISOString(),
      fonteOficial:
        "CBT / Marinha do Brasil DPC / Sisgcorp Exército / CNPq Lattes / Conselhos de Classe OAB-CREA-CRM-CRECI",
    };
  }
}
