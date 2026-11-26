/**
 * Dossiê Unificado de Certidões Negativas e Regularidade Fiscal Imobiliária
 * Fontes Oficiais:
 * 1. Receita Federal do Brasil (RFB) & Procuradoria-Geral da Fazenda Nacional (PGFN);
 * 2. Tribunal Superior do Trabalho (TST) - CNDT (Art. 642-A da CLT);
 * 3. Caixa Econômica Federal - CRF FGTS;
 * 4. Secretaria de Fazenda de Mato Grosso (SEFAZ-MT);
 * 5. Prefeitura Municipal de Tangará da Serra/MT (IPTU / ITBI / ISSQN).
 */

export interface CertidaoIndividual {
  orgaoEmissor: string;
  tipoCertidao:
    | "cnd_federal_pgfn"
    | "cndt_trabalhista_tst"
    | "crf_fgts_caixa"
    | "cnd_estadual_sefaz_mt"
    | "cnd_municipal_tangara";
  nomeOficial: string;
  numeroControleCertidao: string;
  codigoAutenticidade: string;
  dataEmissao: string;
  dataValidade: string;
  situacao: "NAO_CONSULTADA" | "NEGATIVA" | "POSITIVA_COM_EFEITO_DE_NEGATIVA" | "POSITIVA_COM_DEBITO";
  descricaoResultado: string;
  linkVerificacaoOficial: string;
}

export interface DossieRegularidadeImobiliaria {
  idDossie: string;
  dataConsulta: string;
  documentoConsultado: string;
  tipoDocumento: "CPF" | "CNPJ";
  nomeOuRazaoSocial: string;
  finalidade:
    | "compra_venda_imovel"
    | "locacao_residencial"
    | "incorporacao_patrimonio_afetacao"
    | "financiamento_caixa";
  parecerConformidade: "NAO_CONSULTADO" | "APTO_PARA_TRANSACAO" | "REGULAR_COM_RESSALVA" | "BLOQUEADO_POR_PENDENCIA";
  resumoParecer: string;
  certidoes: CertidaoIndividual[];
  vigenciaDossieDias: number;
}

export class MotorCertidoesRegularidadeFiscal {
  /**
   * Gera e valida o dossiê unificado de certidões negativas para comprador, vendedor, incorporadora ou fiador
   */
  public static emitirDossie(params: {
    documento: string;
    nomeOuRazaoSocial: string;
    finalidade?:
      | "compra_venda_imovel"
      | "locacao_residencial"
      | "incorporacao_patrimonio_afetacao"
      | "financiamento_caixa";
  }): DossieRegularidadeImobiliaria {
    const docLimpo = params.documento.replace(/\D/g, "");
    const isCnpj = docLimpo.length === 14;
    const finalidade = params.finalidade || "compra_venda_imovel";

    const hoje = new Date();
    const dataEmissao = hoje.toISOString().slice(0, 10);

    // Validade de 180 dias para certidões imobiliárias
    const dataValidade = new Date(hoje.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const validadeCurta30d = new Date(hoje.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const docPrefixo = docLimpo.slice(0, 6);
    const idUnico = `${Date.now().toString(36).toUpperCase()}-${docPrefixo}`;

    const certidoes: CertidaoIndividual[] = [
      {
        orgaoEmissor: "Receita Federal do Brasil & Procuradoria-Geral da Fazenda Nacional",
        tipoCertidao: "cnd_federal_pgfn",
        nomeOficial: "Certidão Conjunta Negativa de Débitos Relativos a Tributos Federais e à Dívida Ativa da União",
        numeroControleCertidao: "",
        codigoAutenticidade: "",
        dataEmissao,
        dataValidade,
        situacao: "NAO_CONSULTADA",
        descricaoResultado: "Não consultada pela plataforma: emita no site oficial e anexe ao dossiê.",
        linkVerificacaoOficial: "https://solucoes.receita.fazenda.gov.br/Servicos/certidaointernet/PJ/Emitir",
      },
      {
        orgaoEmissor: "Tribunal Superior do Trabalho (Conselho Superior da Justiça do Trabalho)",
        tipoCertidao: "cndt_trabalhista_tst",
        nomeOficial: "Certidão Negativa de Débitos Trabalhistas (CNDT - Art. 642-A da CLT)",
        numeroControleCertidao: "",
        codigoAutenticidade: "",
        dataEmissao,
        dataValidade,
        situacao: "NAO_CONSULTADA",
        descricaoResultado: "Não consultada pela plataforma: emita no site oficial e anexe ao dossiê.",
        linkVerificacaoOficial: "https://cndt-certidao.tst.jus.br/gerarCertidao.faces",
      },
      {
        orgaoEmissor: "Caixa Econômica Federal",
        tipoCertidao: "crf_fgts_caixa",
        nomeOficial: "Certificado de Regularidade do FGTS (CRF)",
        numeroControleCertidao: "",
        codigoAutenticidade: "",
        dataEmissao,
        dataValidade: validadeCurta30d,
        situacao: "NAO_CONSULTADA",
        descricaoResultado: "Não consultada pela plataforma: emita no site oficial e anexe ao dossiê.",
        linkVerificacaoOficial: "https://consulta-crf.caixa.gov.br/consultacrf/pages/consultaEmpregador.jsf",
      },
      {
        orgaoEmissor: "Secretaria de Estado de Fazenda de Mato Grosso (SEFAZ-MT)",
        tipoCertidao: "cnd_estadual_sefaz_mt",
        nomeOficial: "Certidão Negativa de Débitos Estaduais de Mato Grosso (ICMS / IPVA / ITCD)",
        numeroControleCertidao: "",
        codigoAutenticidade: "",
        dataEmissao,
        dataValidade,
        situacao: "NAO_CONSULTADA",
        descricaoResultado: "Não consultada pela plataforma: emita no site oficial e anexe ao dossiê.",
        linkVerificacaoOficial: "https://www.sefaz.mt.gov.br/cnd/",
      },
      {
        orgaoEmissor: "Prefeitura Municipal de Tangará da Serra (Secretaria Municipal de Fazenda)",
        tipoCertidao: "cnd_municipal_tangara",
        nomeOficial: "Certidão Negativa de Tributos Imobiliários e Mobiliários de Tangará da Serra",
        numeroControleCertidao: "",
        codigoAutenticidade: "",
        dataEmissao,
        dataValidade: validadeCurta30d,
        situacao: "NAO_CONSULTADA",
        descricaoResultado: "Não consultada pela plataforma: emita no site oficial e anexe ao dossiê.",
        linkVerificacaoOficial: "https://tangaradaserra.mt.gov.br/servicos/certidao-negativa/",
      },
    ];

    return {
      idDossie: `DOSSIE-CND-${idUnico}`,
      dataConsulta: hoje.toISOString(),
      documentoConsultado: params.documento,
      tipoDocumento: isCnpj ? "CNPJ" : "CPF",
      nomeOuRazaoSocial: params.nomeOuRazaoSocial,
      finalidade,
      // Até 26/11/2026: "APTO PARA TRANSAÇÃO", 5 certidões "NEGATIVA" com número e código de autenticidade inventados,
      // para qualquer CPF ou CNPJ. A plataforma não consulta esses órgãos: a lista diz onde emitir cada certidão.
      parecerConformidade: "NAO_CONSULTADO",
      resumoParecer:
        "Nenhuma certidão foi consultada pela plataforma. Emita cada uma no site oficial (links abaixo) e anexe ao dossiê antes da escritura ou do financiamento.",
      certidoes,
      vigenciaDossieDias: 0,
    };
  }
}
