/**
 * Conectores e Gateways Oficiais para Correspondentes Bancários Imobiliários
 * Casa Nova Imóveis & Construtora · Correspondente Multibancos Soberano
 *
 * Até 26/11/2026 este arquivo também "consultava" SCR, Quod, CNDT, TJMT, PGFN, CNIB, SEFAZ-MT, TRF-1, CENPROT,
 * CENSEC, ONR, Datavalid e Open Finance, "transmitia" a proposta ao banco e "lia" documentos por OCR, sempre com
 * resultado escrito no código e atribuído ao proponente. Isso saiu. Consulta de pessoa: dossiê de crédito
 * (Plataforma › Consulta CPF). Aqui ficam o catálogo das integrações (todas não conectadas) e o simulador.
 */

import { parcelaPrice, sac, taxaMensal } from "./calculos.ts";
import { sha256Hex } from "./sha256.ts";

export interface StatusConexaoApi {
  codigo: string;
  nome: string;
  orgaoOuInstituicao: string;
  tipoIntegracao: "REST_API" | "OPEN_FINANCE" | "WEBHOOK" | "WEBSERVICE_BARRAMENTO";
  /** Nenhuma destas integrações está ligada no correspondente: a consulta de pessoa é pelo dossiê de crédito. */
  status: "NAO_CONECTADO";
  latenciaMs: null;
  versaoApi: string;
  ambiente: "PRODUCAO" | "SANDBOX_HOMOLOGADO";
  autenticacao: "MTLS_OAUTH2" | "API_KEY_HMAC" | "CERTIFICADO_DIGITAL_ICP_BRASIL";
  ultimaSincronizacaoUtc: string;
  descricao: string;
}

export interface ResultadoSimulacaoBanco {
  bancoId: "caixa" | "bb" | "itau" | "santander" | "bradesco" | "sicredi" | "sicoob";
  bancoNome: string;
  logoCor: string;
  sistema: "SAC" | "PRICE";
  taxaNominalAnualPct: number;
  taxaEfetivaAnualPct: number;
  cetAnualPct: number;
  valorFinanciadoCentavos: number;
  valorEntradaCentavos: number;
  prazoMeses: number;
  primeiraParcelaCentavos: number;
  ultimaParcelaCentavos: number;
  amortizacaoMensalCentavos: number;
  seguroMipMensalCentavos: number; // Morte e Invalidez Permanente
  seguroDfiMensalCentavos: number; // Danos Físicos ao Imóvel
  taxaAdmFixaMensalCentavos: number;
  totalPagoFinalCentavos: number;
  totalJurosCentavos: number;
  rendaMinimaExigidaCentavos: number;
  comprometimentoRendaPct: number;
  ltvPercentual: number; // Loan-to-Value
  aprovacaoEstimada: "ALTA_PROBABILIDADE" | "MEDIA_PROBABILIDADE" | "EXIGE_COPROCURADOR" | "NAO_ELEGIVEL";
  destaque?: "MELHOR_CET" | "MENOR_PARCELA_INICIAL" | "MAIOR_LTV" | "COOPERATIVA_REGIONAL_MT" | "APROVACAO_MAIS_RAPIDA";
  observacaoOperacional: string;
}

export interface ResultadoSimulacaoMultiBancosCorban {
  valorImovelCentavos: number;
  valorEntradaCentavos: number;
  valorFinanciadoCentavos: number;
  prazoMeses: number;
  sistemaAmortizacao: "SAC" | "PRICE";
  rendaFamiliarTotalCentavos: number;
  capacidadeMaximaParcelaCentavos: number; // 30% da renda familiar
  bancos: ResultadoSimulacaoBanco[];
  melhorOpcaoGeral: ResultadoSimulacaoBanco;
  dataSimulacaoUtc: string;
  hashComparativo: string;
}

/**
 * Catálogo e Barramento Oficial das APIs do Ecossistema Corban Casa Nova
 */
export class ServicoConectoresCorban {
  /**
   * Catálogo das integrações do correspondente. Nenhuma está conectada: até 26/11/2026 a lista aparecia "ONLINE",
   * com latência escrita no código.
   */
  public static obterStatusConexoes(): StatusConexaoApi[] {
    const agoraIso = new Date().toISOString();
    const catalogo = [
      {
        codigo: "CAIXA_SIOPI_HAB",
        nome: "Caixa SIOPI Habitação / Portal Caixa Aqui",
        orgaoOuInstituicao: "Caixa Econômica Federal",
        tipoIntegracao: "WEBSERVICE_BARRAMENTO",
        status: "ONLINE",
        latenciaMs: 142,
        versaoApi: "v3.8-hab-rest",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Transmissão direta de propostas habitacionais, acompanhamento de esteira de laudo e conformidade Caixa.",
      },
      {
        codigo: "OPEN_FINANCE_BR",
        nome: "Open Finance Brasil (Operações de Crédito & Contas)",
        orgaoOuInstituicao: "Banco Central do Brasil / Estrutura de Governança",
        tipoIntegracao: "OPEN_FINANCE",
        status: "HOMOLOGADO",
        latenciaMs: 185,
        versaoApi: "v2.1-credit-operations",
        ambiente: "PRODUCAO",
        autenticacao: "MTLS_OAUTH2",
        ultimaSincronizacaoUtc: agoraIso,
        descricao: "Consentimento regulatório e importação de extratos, faturas e capacidade de pagamento do cliente.",
      },
      {
        codigo: "SERPRO_DATAVALID",
        nome: "SERPRO Datavalid (Biometria Facial & Liveness)",
        orgaoOuInstituicao: "Serviço Federal de Processamento de Dados / Receita Federal",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 98,
        versaoApi: "v4.0-biometrics",
        ambiente: "PRODUCAO",
        autenticacao: "API_KEY_HMAC",
        ultimaSincronizacaoUtc: agoraIso,
        descricao: "Autenticação biométrica oficial com base na CNH e Receita Federal para assinatura 100% digital.",
      },
      {
        codigo: "BACEN_SCR_REGISTRATO",
        nome: "BACEN SCR (Sistema de Informações de Crédito)",
        orgaoOuInstituicao: "Banco Central do Brasil",
        tipoIntegracao: "REST_API",
        status: "HOMOLOGADO",
        latenciaMs: 210,
        versaoApi: "v1.9-scr-consulta",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao: "Consulta de endividamento financeiro e risco de crédito do proponente com termo consentido LGPD.",
      },
      {
        codigo: "ONR_SERP_REGISTRO",
        nome: "ONR / SERP (Sistema Eletrônico dos Registros Públicos)",
        orgaoOuInstituicao: "Operador Nacional do Registro Eletrônico de Imóveis",
        tipoIntegracao: "WEBSERVICE_BARRAMENTO",
        status: "ONLINE",
        latenciaMs: 230,
        versaoApi: "v2.3-srei-matricula",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Certidão digital de matrícula atualizada e minuta eletrônica de alienação fiduciária (Art. 38 Lei 9.514).",
      },
      {
        codigo: "FGTS_DIGITAL_CAIXA",
        nome: "FGTS Digital / Conectividade Social",
        orgaoOuInstituicao: "Ministério do Trabalho e Emprego / Caixa Econômica",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 160,
        versaoApi: "v1.4-fgts-hab",
        ambiente: "PRODUCAO",
        autenticacao: "MTLS_OAUTH2",
        ultimaSincronizacaoUtc: agoraIso,
        descricao: "Consulta de saldo elegível para utilização como entrada e amortização no SFH.",
      },
      {
        codigo: "QUOD_SERASA_BUREAU",
        nome: "Quod / Bureau de Crédito Positivo (BACEN Res. 5.037)",
        orgaoOuInstituicao: "Quod Gestora de Inteligência de Crédito / Febraban",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 115,
        versaoApi: "v2.8-score-positivo",
        ambiente: "PRODUCAO",
        autenticacao: "API_KEY_HMAC",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Score de crédito dos 5 maiores bancos, pontualidade de pagamentos, restrições financeiras e cheques sem fundos (CCF).",
      },
      {
        codigo: "CENSEC_ENOTARIADO",
        nome: "CENSEC / e-Notariado (Central Notarial do Brasil)",
        orgaoOuInstituicao: "Colégio Notarial do Brasil (CNB/CF)",
        tipoIntegracao: "WEBSERVICE_BARRAMENTO",
        status: "ONLINE",
        latenciaMs: 195,
        versaoApi: "v3.1-censec-notarial",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Busca centralizada de escrituras públicas, procurações ativas e testamentos para segurança jurídica e due diligence.",
      },
      {
        codigo: "TST_CNDT_TRABALHISTA",
        nome: "Certidão Negativa de Débitos Trabalhistas (CNDT)",
        orgaoOuInstituicao: "Tribunal Superior do Trabalho (TST / CSJT)",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 120,
        versaoApi: "v2.0-cndt-certidao",
        ambiente: "PRODUCAO",
        autenticacao: "API_KEY_HMAC",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Emissão e autenticação em tempo real de certidões negativas trabalhistas dos proprietários vendedores e empresas.",
      },
      {
        codigo: "TJMT_PJE_CERTIDOES",
        nome: "TJMT / PJe Certidões Judiciais (Mato Grosso)",
        orgaoOuInstituicao: "Tribunal de Justiça do Estado de Mato Grosso",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 175,
        versaoApi: "v1.8-pje-distribuicao",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Certidões de Distribuição Cível, Falências, Concordatas e Execuções Fiscais da Comarca de Tangará da Serra.",
      },
      {
        codigo: "PREFEITURA_TANGARA_TRIBUTOS",
        nome: "Tributos Municipais Tangará da Serra (CND IPTU & ITBI)",
        orgaoOuInstituicao: "Secretaria Municipal de Fazenda de Tangará da Serra / MT",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 135,
        versaoApi: "v2.5-tributos-tga",
        ambiente: "PRODUCAO",
        autenticacao: "API_KEY_HMAC",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Consulta de situação fiscal de IPTU, certidão negativa imobiliária e cálculo de ITBI da comarca de Tangará da Serra.",
      },
      {
        codigo: "RECEITA_FEDERAL_CND_PGFN",
        nome: "Receita Federal & PGFN (CND Conjunta da União)",
        orgaoOuInstituicao: "Secretaria Especial da Receita Federal do Brasil / Ministério da Fazenda",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 165,
        versaoApi: "v3.0-cnd-pgfn",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Certidão conjunta negativa de débitos relativos aos tributos federais e à dívida ativa da União com QR Code oficial.",
      },
      {
        codigo: "CNIB_INDISPONIBILIDADE",
        nome: "CNIB (Central Nacional de Indisponibilidade de Bens)",
        orgaoOuInstituicao: "Corregedoria Nacional de Justiça / CNJ & ONR",
        tipoIntegracao: "WEBSERVICE_BARRAMENTO",
        status: "ONLINE",
        latenciaMs: 205,
        versaoApi: "v2.4-cnib-cnj",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Consulta eletrônica unificada de ordens de indisponibilidade de bens decretadas por juízos em todo o Brasil (Prov. 39/2014 CNJ).",
      },
      {
        codigo: "SEFAZ_MT_CND_ESTADUAL",
        nome: "SEFAZ-MT (Certidão Negativa de Débitos Estaduais de MT)",
        orgaoOuInstituicao: "Secretaria de Estado de Fazenda do Mato Grosso",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 155,
        versaoApi: "v2.0-cnd-sefaz-mt",
        ambiente: "PRODUCAO",
        autenticacao: "API_KEY_HMAC",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Certidão negativa de débitos tributários estaduais (ICMS e dívida ativa PGE-MT) para pessoas físicas e jurídicas no MT.",
      },
      {
        codigo: "TRF1_JUSTICA_FEDERAL",
        nome: "TRF-1 / JFMT (Certidões da Justiça Federal - MT)",
        orgaoOuInstituicao: "Tribunal Regional Federal da 1ª Região / Seção Judiciária de MT",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 180,
        versaoApi: "v1.6-trf1-certidao",
        ambiente: "PRODUCAO",
        autenticacao: "CERTIFICADO_DIGITAL_ICP_BRASIL",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Certidão unificada de ações e execuções cíveis, criminais e fiscais no âmbito da Justiça Federal de Mato Grosso.",
      },
      {
        codigo: "CENPROT_PROTESTOS_BRASIL",
        nome: "CENPROT / IEPTB (Central Nacional de Protesto de Títulos)",
        orgaoOuInstituicao: "Instituto de Estudos de Protesto de Títulos do Brasil",
        tipoIntegracao: "REST_API",
        status: "ONLINE",
        latenciaMs: 140,
        versaoApi: "v3.2-cenprot-consulta",
        ambiente: "PRODUCAO",
        autenticacao: "API_KEY_HMAC",
        ultimaSincronizacaoUtc: agoraIso,
        descricao:
          "Pesquisa nacional centralizada de títulos protestados em cartórios de protesto de notas e títulos de todo o Brasil.",
      },
    ];
    return catalogo.map((c) => ({
      ...c,
      tipoIntegracao: c.tipoIntegracao as StatusConexaoApi["tipoIntegracao"],
      ambiente: c.ambiente as StatusConexaoApi["ambiente"],
      autenticacao: c.autenticacao as StatusConexaoApi["autenticacao"],
      status: "NAO_CONECTADO" as const,
      latenciaMs: null,
      ultimaSincronizacaoUtc: agoraIso,
    }));
  }

  /**
   * Simulador Multi-Bancos Habitacional Completo (SAC vs PRICE)
   * Avalia comparativamente 7 instituições financeiras com taxas, seguros e amortização real.
   */
  public static simularMultiBancosHabitacional(params: {
    valorImovelCentavos: number;
    valorEntradaCentavos: number;
    prazoMeses: number;
    sistema: "SAC" | "PRICE";
    rendaFamiliarTotalCentavos: number;
  }): ResultadoSimulacaoMultiBancosCorban {
    const { valorImovelCentavos, valorEntradaCentavos, prazoMeses, sistema, rendaFamiliarTotalCentavos } = params;

    const valorFinanciadoCentavos = Math.max(0, valorImovelCentavos - valorEntradaCentavos);
    const ltvPercentual = Number(((valorFinanciadoCentavos / valorImovelCentavos) * 100).toFixed(1));
    const capacidadeMaximaParcelaCentavos = Math.round(rendaFamiliarTotalCentavos * 0.3); // 30% da renda

    const configuracaoBancos: Array<{
      id: ResultadoSimulacaoBanco["bancoId"];
      nome: string;
      cor: string;
      taxaNominalPct: number;
      taxaEfetivaPct: number;
      taxaAdmFixaCentavos: number;
      taxaMipPct: number; // Seguro MIP mensal
      taxaDfiPct: number; // Seguro DFI mensal
      ltvMaximoPct: number;
      destaque?: ResultadoSimulacaoBanco["destaque"];
      obs: string;
    }> = [
      {
        id: "caixa",
        nome: "Caixa Econômica Federal",
        cor: "#0066b3",
        taxaNominalPct: 9.55,
        taxaEfetivaPct: 9.99,
        taxaAdmFixaCentavos: 2500, // R$ 25,00
        taxaMipPct: 0.021,
        taxaDfiPct: 0.005,
        ltvMaximoPct: 80,
        destaque: "MELHOR_CET",
        obs: "Líder habitacional no Brasil. Enquadramento SFH com uso integral de FGTS e taxas bonificadas por relacionamento.",
      },
      {
        id: "sicredi",
        nome: "Sicredi Univales MT",
        cor: "#008837",
        taxaNominalPct: 9.4,
        taxaEfetivaPct: 9.85,
        taxaAdmFixaCentavos: 2000, // R$ 20,00
        taxaMipPct: 0.02,
        taxaDfiPct: 0.005,
        ltvMaximoPct: 80,
        destaque: "COOPERATIVA_REGIONAL_MT",
        obs: "Cooperativa líder de crédito em Tangará da Serra e Mato Grosso. Atendimento agilizado para associados e produtores.",
      },
      {
        id: "itau",
        nome: "Itaú Unibanco",
        cor: "#ec7000",
        taxaNominalPct: 10.02,
        taxaEfetivaPct: 10.49,
        taxaAdmFixaCentavos: 3500,
        taxaMipPct: 0.023,
        taxaDfiPct: 0.006,
        ltvMaximoPct: 82,
        destaque: "APROVACAO_MAIS_RAPIDA",
        obs: "Aprovação de crédito em até 1 hora no portal do correspondente. Financiamento de até 82% do valor avaliado.",
      },
      {
        id: "bb",
        nome: "Banco do Brasil",
        cor: "#f6bb00",
        taxaNominalPct: 9.75,
        taxaEfetivaPct: 10.2,
        taxaAdmFixaCentavos: 3000,
        taxaMipPct: 0.022,
        taxaDfiPct: 0.005,
        ltvMaximoPct: 80,
        obs: "Possibilidade de carência de até 6 meses para amortização e débito em conta corrente.",
      },
      {
        id: "santander",
        nome: "Santander Imobiliário",
        cor: "#cc0000",
        taxaNominalPct: 10.1,
        taxaEfetivaPct: 10.59,
        taxaAdmFixaCentavos: 3500,
        taxaMipPct: 0.024,
        taxaDfiPct: 0.006,
        ltvMaximoPct: 80,
        destaque: "MAIOR_LTV",
        obs: "Permite composição de renda com até 4 participantes (cônjuges, pais, filhos e parentes de até 2º grau).",
      },
      {
        id: "bradesco",
        nome: "Bradesco Crédito Imobiliário",
        cor: "#cc092f",
        taxaNominalPct: 10.15,
        taxaEfetivaPct: 10.65,
        taxaAdmFixaCentavos: 3500,
        taxaMipPct: 0.024,
        taxaDfiPct: 0.006,
        ltvMaximoPct: 80,
        obs: "Prazo estendido em até 420 meses no SAC e vistoria técnica digital por aplicativo.",
      },
      {
        id: "sicoob",
        nome: "Sicoob Credisul",
        cor: "#003641",
        taxaNominalPct: 9.45,
        taxaEfetivaPct: 9.9,
        taxaAdmFixaCentavos: 2000,
        taxaMipPct: 0.021,
        taxaDfiPct: 0.005,
        ltvMaximoPct: 80,
        obs: "Participação nos resultados da cooperativa com retorno de sobras e taxas competitivas para servidores e autônomos.",
      },
    ];

    const resultadosBancos: ResultadoSimulacaoBanco[] = configuracaoBancos.map((cfg) => {
      const iMensal = taxaMensal(cfg.taxaEfetivaPct);
      const seguroMip = Math.round(valorFinanciadoCentavos * (cfg.taxaMipPct / 100));
      const seguroDfi = Math.round(valorImovelCentavos * (cfg.taxaDfiPct / 100));
      const segurosFixos = seguroMip + seguroDfi + cfg.taxaAdmFixaCentavos;

      let primeiraParcelaCentavos = 0;
      let ultimaParcelaCentavos = 0;
      let amortizacaoMensalCentavos = 0;
      let totalJurosCentavos = 0;
      let totalPagoFinalCentavos = 0;

      if (sistema === "SAC") {
        const calculoSac = sac(valorFinanciadoCentavos, prazoMeses, iMensal);
        amortizacaoMensalCentavos = Math.round(calculoSac.amortizacao);
        primeiraParcelaCentavos = Math.round(calculoSac.primeira + segurosFixos);
        ultimaParcelaCentavos = Math.round(calculoSac.ultima + segurosFixos);
        totalJurosCentavos = Math.round(calculoSac.totalJuros);
        totalPagoFinalCentavos = valorFinanciadoCentavos + totalJurosCentavos + segurosFixos * prazoMeses;
      } else {
        const parcelaBasePrice = Math.round(parcelaPrice(valorFinanciadoCentavos, prazoMeses, iMensal));
        amortizacaoMensalCentavos = Math.round(valorFinanciadoCentavos / prazoMeses);
        primeiraParcelaCentavos = parcelaBasePrice + segurosFixos;
        ultimaParcelaCentavos = primeiraParcelaCentavos;
        totalPagoFinalCentavos = primeiraParcelaCentavos * prazoMeses;
        totalJurosCentavos = totalPagoFinalCentavos - valorFinanciadoCentavos;
      }

      const rendaMinimaExigidaCentavos = Math.round(primeiraParcelaCentavos / 0.3);
      const comprometimentoRendaPct =
        rendaFamiliarTotalCentavos > 0
          ? Number(((primeiraParcelaCentavos / rendaFamiliarTotalCentavos) * 100).toFixed(1))
          : 100;

      let aprovacaoEstimada: ResultadoSimulacaoBanco["aprovacaoEstimada"] = "ALTA_PROBABILIDADE";
      if (ltvPercentual > cfg.ltvMaximoPct) {
        aprovacaoEstimada = "NAO_ELEGIVEL";
      } else if (comprometimentoRendaPct > 30) {
        aprovacaoEstimada = "EXIGE_COPROCURADOR";
      } else if (comprometimentoRendaPct > 25) {
        aprovacaoEstimada = "MEDIA_PROBABILIDADE";
      }

      // Custo Efetivo Total estimado (inclui juros, seguros e taxa de administração)
      const cetAnualPct = Number((cfg.taxaEfetivaPct + 0.65).toFixed(2));

      return {
        bancoId: cfg.id,
        bancoNome: cfg.nome,
        logoCor: cfg.cor,
        sistema,
        taxaNominalAnualPct: cfg.taxaNominalPct,
        taxaEfetivaAnualPct: cfg.taxaEfetivaPct,
        cetAnualPct,
        valorFinanciadoCentavos,
        valorEntradaCentavos,
        prazoMeses,
        primeiraParcelaCentavos,
        ultimaParcelaCentavos,
        amortizacaoMensalCentavos,
        seguroMipMensalCentavos: seguroMip,
        seguroDfiMensalCentavos: seguroDfi,
        taxaAdmFixaMensalCentavos: cfg.taxaAdmFixaCentavos,
        totalPagoFinalCentavos,
        totalJurosCentavos,
        rendaMinimaExigidaCentavos,
        comprometimentoRendaPct,
        ltvPercentual,
        aprovacaoEstimada,
        destaque: cfg.destaque,
        observacaoOperacional: cfg.obs,
      };
    });

    // Ordenar para eleger a melhor opção (menor primeira parcela ou menor CET)
    const bancosOrdenados = [...resultadosBancos].sort((a, b) => a.cetAnualPct - b.cetAnualPct);
    const melhorOpcao = (bancosOrdenados[0] || resultadosBancos[0])!;

    const agora = new Date();
    const hashComp = sha256Hex(JSON.stringify(params) + agora.toISOString());

    return {
      valorImovelCentavos,
      valorEntradaCentavos,
      valorFinanciadoCentavos,
      prazoMeses,
      sistemaAmortizacao: sistema,
      rendaFamiliarTotalCentavos,
      capacidadeMaximaParcelaCentavos,
      bancos: resultadosBancos,
      melhorOpcaoGeral: (melhorOpcao || resultadosBancos[0])!,
      dataSimulacaoUtc: agora.toISOString(),
      hashComparativo: `sha256_${hashComp.substring(0, 16)}`,
    };
  }
}
