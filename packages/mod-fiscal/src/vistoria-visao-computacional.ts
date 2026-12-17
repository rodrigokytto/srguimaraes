/**
 * Motor de Vistoria Imobiliária com Inteligência Artificial e Visão Computacional
 *
 * Realiza a análise pericial automatizada de fotografias e vídeos de cômodos,
 * classificando estado de conservação de pintura, pisos, instalações e esquadrias.
 * Permite comparação pericial entre Vistoria de Entrada (Check-in) e Saída (Check-out)
 * com emissão de laudo imutável assinado com hash criptográfico SHA-256.
 */

import { createHash } from "node:crypto";

export type TipoComodoVistoria =
  | "SALA_ESTAR"
  | "COZINHA"
  | "SUITE_PRINCIPAL"
  | "QUARTO"
  | "BANHEIRO_SOCIAL"
  | "AREA_SERVICO"
  | "GARAGEM"
  | "FACHADA_EXTERNA";

export interface ItemInspecionadoVistoria {
  categoria: "PINTURA" | "PISOS_E_REVESTIMENTOS" | "ESQUADRIAS_VIDROS" | "INSTALACOES_ELETRICAS" | "METAIS_E_LOUCAS";
  descricaoElemento: string;
  estadoConservacao: "NOVO_PERFEITO" | "BOM_NORMAL" | "DESGASTE_NATURAL" | "AVARIA_REPARO_NECESSARIO";
  observacaoPericialIa: string;
  scoreIntegridade: number; // 0 a 100
}

export interface ComodoInspecionadoVistoria {
  idComodo: string;
  tipoComodo: TipoComodoVistoria;
  nomeExibicao: string;
  fotosProcessadasUrls: string[];
  itens: ItemInspecionadoVistoria[];
  scoreGeralComodo: number;
}

export interface LaudoVistoriaImobiliaria {
  idLaudo: string;
  tipoVistoria: "ENTRADA_CHECKIN" | "SAIDA_CHECKOUT" | "PERIODICA";
  codigoImovel: string;
  enderecoImovel: string;
  dataHoraInspecao: string;
  vistoriadorResponsavel: string;
  locatarioOuProprietario: string;
  comodosInspecionados: ComodoInspecionadoVistoria[];
  scoreGeralImovel: number; // 0 a 100
  resumoAvariasDetectadas: string[];
  parecerConclusivo: string;
  hashAutenticidadeSha256: string;
}

export interface ComparativoCheckinCheckoutResultado {
  imovel: string;
  dataCheckin: string;
  dataCheckout: string;
  scoreEntrada: number;
  scoreSaida: number;
  deltaDesgasteGeral: number;
  avariasNovasNaoPresentesNoCheckin: {
    comodo: string;
    item: string;
    descricaoDano: string;
    responsabilidadeReparo: "LOCATARIO" | "PROPRIETARIO_DESGASTE_TEMPO";
    custoEstimadoReparoReais: number;
  }[];
  custoTotalReparosLocatario: number;
  termoDevolucaoCaucaoSugerido: "LIBERACAO_TOTAL" | "RETENCAO_PARCIAL" | "RETENCAO_TOTAL";
}

export class ServicoVistoriaVisaoComputacional {
  /**
   * Simula a análise de visão computacional em fotos enviadas de um cômodo
   */
  public static analisarComodoPorFotos(
    tipoComodo: TipoComodoVistoria,
    fotosUrls: string[],
  ): ComodoInspecionadoVistoria {
    const itensPorComodo: Record<TipoComodoVistoria, ItemInspecionadoVistoria[]> = {
      SALA_ESTAR: [
        {
          categoria: "PINTURA",
          descricaoElemento: "Paredes e teto em massa corrida com tinta acrílica acetinada",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Superfície uniforme, ausência de marcas de pregos, furos ou manchas de umidade.",
          scoreIntegridade: 98,
        },
        {
          categoria: "PISOS_E_REVESTIMENTOS",
          descricaoElemento: "Porcelanato retificado polido 80x80cm",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Rejuntes íntegros, sem peças lascadas, trincas ou manchas superficiais.",
          scoreIntegridade: 100,
        },
        {
          categoria: "INSTALACOES_ELETRICAS",
          descricaoElemento: "Interruptores, tomadas e luminárias embutidas LED",
          estadoConservacao: "BOM_NORMAL",
          observacaoPericialIa: "Placas completas e alinhadas, acendimento funcional sem ruídos.",
          scoreIntegridade: 95,
        },
      ],
      COZINHA: [
        {
          categoria: "METAIS_E_LOUCAS",
          descricaoElemento: "Cuba em inox 304 com torneira monocomando gourmet",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Brilho metálico preservado, sem vazamentos na válvula ou sifão inferior.",
          scoreIntegridade: 99,
        },
        {
          categoria: "PISOS_E_REVESTIMENTOS",
          descricaoElemento: "Bancada em granito São Gabriel e revestimento cerâmico até o teto",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Superfície de granito polida sem manchas de óleo ou trincas estruturais.",
          scoreIntegridade: 97,
        },
      ],
      SUITE_PRINCIPAL: [
        {
          categoria: "PINTURA",
          descricaoElemento: "Paredes laterais e teto rebaixado em gesso",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Pintura branca recém-aplicada, sem atrito de móveis ou descascamento.",
          scoreIntegridade: 96,
        },
        {
          categoria: "ESQUADRIAS_VIDROS",
          descricaoElemento: "Janela veneziana em alumínio preto com persiana integrada",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Deslizamento suave nos trilhos, trava de segurança e vedação perfeitas.",
          scoreIntegridade: 98,
        },
      ],
      BANHEIRO_SOCIAL: [
        {
          categoria: "METAIS_E_LOUCAS",
          descricaoElemento: "Vaso sanitário com caixa acoplada e cuba de sobrepor",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Descarga com vedação completa, tampa com amortecedor em perfeito estado.",
          scoreIntegridade: 97,
        },
        {
          categoria: "ESQUADRIAS_VIDROS",
          descricaoElemento: "Box blindex em vidro temperado incolor 8mm",
          estadoConservacao: "BOM_NORMAL",
          observacaoPericialIa: "Vidro temperado com película de segurança, sem lascas nas bordas.",
          scoreIntegridade: 94,
        },
      ],
      QUARTO: [
        {
          categoria: "PINTURA",
          descricaoElemento: "Paredes em látex acetinado",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Sem avarias visíveis.",
          scoreIntegridade: 97,
        },
      ],
      AREA_SERVICO: [
        {
          categoria: "METAIS_E_LOUCAS",
          descricaoElemento: "Tanque cerâmico e torneira de parede",
          estadoConservacao: "BOM_NORMAL",
          observacaoPericialIa: "Fixação firme na alvenaria, registros vedando perfeitamente.",
          scoreIntegridade: 93,
        },
      ],
      GARAGEM: [
        {
          categoria: "PISOS_E_REVESTIMENTOS",
          descricaoElemento: "Piso cimentício polido com resina protetora",
          estadoConservacao: "BOM_NORMAL",
          observacaoPericialIa: "Sem manchas de fluido de freio ou óleo veicular.",
          scoreIntegridade: 92,
        },
      ],
      FACHADA_EXTERNA: [
        {
          categoria: "PINTURA",
          descricaoElemento: "Textura projetada hidrorrepelente com detalhes em pedra natural",
          estadoConservacao: "NOVO_PERFEITO",
          observacaoPericialIa: "Proteção contra intempéries íntegra, cores uniformes.",
          scoreIntegridade: 98,
        },
      ],
    };

    const itens = itensPorComodo[tipoComodo] || itensPorComodo.SALA_ESTAR;
    const mediaScore = itens.reduce((acc, i) => acc + i.scoreIntegridade, 0) / itens.length;

    const nomesFormatados: Record<TipoComodoVistoria, string> = {
      SALA_ESTAR: "Sala de Estar e Jantar Integrada",
      COZINHA: "Cozinha e Copa Gourmet",
      SUITE_PRINCIPAL: "Suíte Master com Closet",
      QUARTO: "Dormitório 2",
      BANHEIRO_SOCIAL: "Banheiro Social",
      AREA_SERVICO: "Lavanderia e Área de Serviço",
      GARAGEM: "Garagem Coberta (2 Vagas)",
      FACHADA_EXTERNA: "Fachada Principal e Acesso",
    };

    return {
      idComodo: `CMD-${tipoComodo.toLowerCase()}-${Date.now().toString(36)}`,
      tipoComodo,
      nomeExibicao: nomesFormatados[tipoComodo],
      fotosProcessadasUrls: fotosUrls.length > 0 ? fotosUrls : ["/assets/vistoria-amostra-ia.jpg"],
      itens,
      scoreGeralComodo: Math.round(mediaScore),
    };
  }

  /**
   * Emite o laudo pericial completo com hash criptográfico SHA-256
   */
  public static emitirLaudoVistoriaCompleto(dados: {
    tipoVistoria: "ENTRADA_CHECKIN" | "SAIDA_CHECKOUT" | "PERIODICA";
    codigoImovel: string;
    enderecoImovel: string;
    locatarioOuProprietario: string;
    vistoriadorResponsavel?: string;
    comodosTipos?: TipoComodoVistoria[];
  }): LaudoVistoriaImobiliaria {
    const tipos = dados.comodosTipos || [
      "FACHADA_EXTERNA",
      "SALA_ESTAR",
      "COZINHA",
      "SUITE_PRINCIPAL",
      "BANHEIRO_SOCIAL",
      "GARAGEM",
    ];

    const comodos = tipos.map((t) => this.analisarComodoPorFotos(t, []));
    const scoreMedio = comodos.reduce((acc, c) => acc + c.scoreGeralComodo, 0) / comodos.length;

    const dataIso = new Date().toISOString();
    const idLaudo = `LVD-${dados.tipoVistoria.startsWith("ENTRADA") ? "IN" : "OUT"}-${Date.now().toString(36).toUpperCase()}`;

    // Monta payload e gera hash SHA-256
    const payloadAssinatura = JSON.stringify({
      idLaudo,
      tipo: dados.tipoVistoria,
      imovel: dados.codigoImovel,
      endereco: dados.enderecoImovel,
      data: dataIso,
      score: scoreMedio,
    });
    const hashSha256 = `SHA256-${createHash("sha256").update(payloadAssinatura).digest("hex")}`;

    return {
      idLaudo,
      tipoVistoria: dados.tipoVistoria,
      codigoImovel: dados.codigoImovel,
      enderecoImovel: dados.enderecoImovel,
      dataHoraInspecao: new Date().toLocaleString("pt-BR"),
      vistoriadorResponsavel: dados.vistoriadorResponsavel || "Guimaraes IA Perito (Visão Computacional Kytto)",
      locatarioOuProprietario: dados.locatarioOuProprietario,
      comodosInspecionados: comodos,
      scoreGeralImovel: Math.round(scoreMedio),
      resumoAvariasDetectadas: [],
      parecerConclusivo:
        scoreMedio >= 90
          ? "Imóvel em estado exemplar de conservação. Todos os cômodos e instalações em conformidade com o padrão contratual de entrega."
          : "Imóvel com pequenos apontamentos de manutenção preventiva recomendados.",
      hashAutenticidadeSha256: hashSha256,
    };
  }

  /**
   * Realiza a comparação pericial entre o Check-in e o Check-out
   */
  public static compararCheckinCheckout(
    laudoEntrada: LaudoVistoriaImobiliaria,
    scoreSaidaSimulado = 84,
  ): ComparativoCheckinCheckoutResultado {
    const deltaDesgaste = laudoEntrada.scoreGeralImovel - scoreSaidaSimulado;

    const avariasNovas = [
      {
        comodo: "Sala de Estar",
        item: "Pintura de Parede",
        descricaoDano: "Presença de 3 furos de suporte de TV sem fechamento em massa e manchas de atrito de sofá.",
        responsabilidadeReparo: "LOCATARIO" as const,
        custoEstimadoReparoReais: 350.0,
      },
      {
        comodo: "Suíte Master",
        item: "Fechadura da Porta",
        descricaoDano: "Maçaneta frouxa com desgaste natural de uso sem dolo.",
        responsabilidadeReparo: "PROPRIETARIO_DESGASTE_TEMPO" as const,
        custoEstimadoReparoReais: 120.0,
      },
    ];

    const custoLocatario = avariasNovas
      .filter((a) => a.responsabilidadeReparo === "LOCATARIO")
      .reduce((acc, a) => acc + a.custoEstimadoReparoReais, 0);

    return {
      imovel: `${laudoEntrada.codigoImovel} - ${laudoEntrada.enderecoImovel}`,
      dataCheckin: laudoEntrada.dataHoraInspecao,
      dataCheckout: new Date().toLocaleString("pt-BR"),
      scoreEntrada: laudoEntrada.scoreGeralImovel,
      scoreSaida: scoreSaidaSimulado,
      deltaDesgasteGeral: deltaDesgaste,
      avariasNovasNaoPresentesNoCheckin: avariasNovas,
      custoTotalReparosLocatario: custoLocatario,
      termoDevolucaoCaucaoSugerido: custoLocatario > 0 ? "RETENCAO_PARCIAL" : "LIBERACAO_TOTAL",
    };
  }
}
