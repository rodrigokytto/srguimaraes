import type { DossieHobbiesInteressesLifestyle } from "./tipos.ts";

/**
 * Conector de Hobbies e Interesses (Descontinuado por diretriz LGPD de 17/11)
 * Retorna estrutura neutra e vazia em conformidade com Art. 11 e Art. 20 da LGPD,
 * eliminando scraping de pessoas físicas e chamadas externas diretas de LLM fora do Cérebro.
 */
export class ConectorHobbiesInteresses {
  async consultarHobbiesInteresses(
    nomeCompleto: string,
    documento: string,
    _cidade: string = "Tangará da Serra",
    _uf: string = "MT",
    _contextoPatrimonial?: any,
  ): Promise<DossieHobbiesInteressesLifestyle> {
    const agora = new Date().toISOString();
    return {
      documentoConsultado: documento,
      nomeConsultado: nomeCompleto,
      esportesHobbies: [],
      habilitacoesEspeciais: [],
      clubesEAssociacoes: [],
      producaoAcademicaELattes: {
        nivelEscolaridade: "ENSINO_SUPERIOR_COMPLETO",
        cursosGraduacao: [],
        posGraduacoesEMba: [],
        linhasPesquisaEArtigos: [],
        patentesOuSoftwaresRegistradosInpi: [],
        resumoPerfilAcademico: "Função descontinuada (decisão LGPD 17/11).",
      },
      conselhosDeClasse: [],
      afinidadeMarcasEConsumo: {
        marcasPreferidas: [],
        interessesConsumo: [],
        estiloViagens: [],
        doacoesEleitoraisOficiaisTse: [],
        scoreAfinidadeMercadoAltoPadrao: 0,
      },
      sinteseComportamentalLifestyle: "Função descontinuada (decisão LGPD 17/11). Tratamento suspenso.",
      consultadoEm: agora,
      fonteOficial: "DESCONTINUADO_LGPD_17_11",
    };
  }
}
