import { sha256Hex } from "./sha256.ts";

export type TipoDocumentoBancario =
  | "identificacao"
  | "renda"
  | "residencia"
  | "estado_civil"
  | "outorga_uxoria"
  | "conjuge_identificacao"
  | "irpf"
  | "fgts"
  | "certidoes"
  | "certidao_municipal"
  | "extratos_bancarios"
  | "imovel";

export type StatusConformidadeDoc = "aprovado" | "pendente" | "em_analise" | "vencido" | "divergente";

export interface DocumentoDossieCliente {
  id: string;
  tipo: TipoDocumentoBancario;
  titulo: string;
  nomeArquivo: string;
  tamanhoBytes: number;
  mimeType: string;
  antivirus: "limpo" | "verificado" | "em_analise";
  sha256: string;
  status: StatusConformidadeDoc;
  enviadoEm: string;
  validadeAte?: string;
  dadosExtraidos: {
    titularNome?: string;
    cpf?: string;
    rendaBrutaCentavos?: number;
    dataEmissao?: string;
    orgaoExpedidor?: string;
    confereCadastro: boolean;
    confiancaOcr: number;
  };
  exigenciasBancarias: Record<string, "obrigatorio" | "recomendado" | "dispensado">;
}

export interface ValidacaoBancoDossie {
  codigoBanco: "caixa" | "bb" | "itau" | "santander" | "bradesco";
  nomeBanco: string;
  linhaCredito: string;
  elegivel: boolean;
  status: "aprovado" | "ressalvas" | "pendente" | "reprovado";
  scoreConformidade: number; // 0 a 100
  taxaJurosAnual: string;
  carenciaMeses: number;
  prazoMaximoMeses: number;
  percentualFinanciamentoMaximo: number;
  protocoloIntegracao: string;
  dataConsultaUtc: string;
  requisitosAtendidos: string[];
  requisitosPendentes: string[];
  parecerTecnico: string;
}

export interface DossieCompletoCliente {
  clienteId: string;
  nome: string;
  cpf: string;
  rendaDeclaradaCentavos: number;
  cidade: string;
  uf: string;
  bancoAlvo: string;
  semaforo: "verde" | "amarelo" | "vermelho";
  percentualGeral: number;
  documentos: DocumentoDossieCliente[];
  validacoesBancos: ValidacaoBancoDossie[];
  dossieUnificado: {
    disponivel: boolean;
    titulo: string;
    numeroDossie: string;
    totalPaginas: number;
    tamanhoBytes: number;
    sha256: string;
    emitidoEm: string;
    responsavelTecnico: string;
  };
}

const REGRA_BANCOS_CONFIG = {
  caixa: {
    nome: "Caixa Econômica Federal",
    linha: "SBPE / Minha Casa Minha Vida - FGTS",
    taxa: "9,79% a.a. + TR",
    carencia: 6,
    prazoMaximo: 420,
    financiamentoMaximo: 80,
    exigeFgts: true,
    exigeIrpf: true,
  },
  bb: {
    nome: "Banco do Brasil",
    linha: "Crédito Imobiliário Aquisição PF",
    taxa: "10,15% a.a. + TR",
    carencia: 3,
    prazoMaximo: 360,
    financiamentoMaximo: 80,
    exigeFgts: false,
    exigeIrpf: true,
  },
  itau: {
    nome: "Itaú Unibanco",
    linha: "Imobiliário Digital Acelerado",
    taxa: "10,39% a.a. + TR",
    carencia: 0,
    prazoMaximo: 360,
    financiamentoMaximo: 82,
    exigeFgts: false,
    exigeIrpf: true,
  },
  santander: {
    nome: "Santander Brasil",
    linha: "Supercrédito Imobiliário Habitação",
    taxa: "10,49% a.a. + TR",
    carencia: 0,
    prazoMaximo: 420,
    financiamentoMaximo: 80,
    exigeFgts: false,
    exigeIrpf: true,
  },
  bradesco: {
    nome: "Banco Bradesco",
    linha: "Crédito Imobiliário Prime",
    taxa: "10,29% a.a. + TR",
    carencia: 0,
    prazoMaximo: 360,
    financiamentoMaximo: 80,
    exigeFgts: false,
    exigeIrpf: true,
  },
};

export function gerarHashSha256(conteudo: string): string {
  return sha256Hex(conteudo);
}

export function gerarDocumentosPadraoParaCliente(
  nome: string,
  cpf: string,
  rendaCentavos = 1200000,
): DocumentoDossieCliente[] {
  const primeiroNome = nome.split(" ")[0]?.toLowerCase() ?? "cliente";
  const docs: DocumentoDossieCliente[] = [
    {
      id: `doc-${primeiroNome}-cnh`,
      tipo: "identificacao",
      titulo: "CNH / RG Digital com CPF",
      nomeArquivo: `cnh_${primeiroNome}_oficial.pdf`,
      tamanhoBytes: 1_254_800,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`cnh_${nome}_${cpf}_kytto`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 5 * 86_400_000).toISOString(),
      validadeAte: "2032-08-20",
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        dataEmissao: "2022-08-20",
        orgaoExpedidor: "DETRAN/MT",
        confereCadastro: true,
        confiancaOcr: 0.99,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-renda`,
      tipo: "renda",
      titulo: "Comprovantes de Renda (Últimos 3 Holerites)",
      nomeArquivo: `holerites_trimestre_${primeiroNome}.pdf`,
      tamanhoBytes: 2_150_400,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`holerites_${nome}_${rendaCentavos}`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 4 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        rendaBrutaCentavos: rendaCentavos,
        confereCadastro: true,
        confiancaOcr: 0.98,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-irpf`,
      tipo: "irpf",
      titulo: "Declaração de IRPF + Recibo de Entrega RFB",
      nomeArquivo: `irpf_declaracao_recibo_${primeiroNome}.pdf`,
      tamanhoBytes: 3_420_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`irpf_${cpf}_recibo`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        confereCadastro: true,
        confiancaOcr: 1.0,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-residencia`,
      tipo: "residencia",
      titulo: "Comprovante de Endereço (Energia / Água)",
      nomeArquivo: `comprovante_residencia_${primeiroNome}.pdf`,
      tamanhoBytes: 940_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`residencia_${nome}_tga`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        confereCadastro: true,
        confiancaOcr: 0.97,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-estadocivil`,
      tipo: "estado_civil",
      titulo: "Certidão de Estado Civil Atualizada",
      nomeArquivo: `certidao_nascimento_casamento_${primeiroNome}.pdf`,
      tamanhoBytes: 1_120_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`certidao_civil_${nome}`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        confereCadastro: true,
        confiancaOcr: 0.99,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-fgts`,
      tipo: "fgts",
      titulo: "Extrato Analítico FGTS (Uso na Entrada)",
      nomeArquivo: `extrato_fgts_caixa_${primeiroNome}.pdf`,
      tamanhoBytes: 880_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`fgts_analitico_${cpf}`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 1 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        confereCadastro: true,
        confiancaOcr: 0.96,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "recomendado",
        itau: "dispensado",
        santander: "dispensado",
        bradesco: "dispensado",
      },
    },
    {
      id: `doc-${primeiroNome}-certidoes`,
      tipo: "certidoes",
      titulo: "Certidões Negativas CND Federal e Trabalhista",
      nomeArquivo: `cnd_conjunta_federal_trabalhista.pdf`,
      tamanhoBytes: 670_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`cnd_conjunta_${cpf}`),
      status: "aprovado",
      enviadoEm: new Date().toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        confereCadastro: true,
        confiancaOcr: 1.0,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-outorgauxoria`,
      tipo: "outorga_uxoria",
      titulo: "Outorga Uxória / Vênia Conjugal Registrada",
      nomeArquivo: `termo_outorga_uxoria_${primeiroNome}_mariana.pdf`,
      tamanhoBytes: 1_850_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`outorga_uxoria_${nome}_mariana_angelotti_tga`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: "Mariana Siqueira Angelotti Gonçalves",
        cpf: "645.912.831-20",
        dataEmissao: "2026-03-20",
        orgaoExpedidor: "Cartório do 1º Ofício de Tangará da Serra/MT",
        confereCadastro: true,
        confiancaOcr: 0.99,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-conjuge-cnh`,
      tipo: "conjuge_identificacao",
      titulo: "CNH / Documento Oficial do Cônjuge Outorgante",
      nomeArquivo: `cnh_conjuge_mariana_angelotti.pdf`,
      tamanhoBytes: 1_180_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`cnh_conjuge_mariana_64591283120`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 2 * 86_400_000).toISOString(),
      validadeAte: "2033-05-15",
      dadosExtraidos: {
        titularNome: "Mariana Siqueira Angelotti Gonçalves",
        cpf: "645.912.831-20",
        dataEmissao: "2023-05-15",
        orgaoExpedidor: "DETRAN/MT",
        confereCadastro: true,
        confiancaOcr: 0.99,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-matricula-imovel`,
      tipo: "imovel",
      titulo: "Certidão de Matrícula do Terreno (Lote 08 Q14 Jd. Tarumã)",
      nomeArquivo: `matricula_48219_1cri_tangara_lote08.pdf`,
      tamanhoBytes: 2_450_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`matricula_48219_taruma_tga`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        confereCadastro: true,
        confiancaOcr: 1.0,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-cnd-municipal`,
      tipo: "certidao_municipal",
      titulo: "Certidão Negativa Municipal (Tributos / IPTU Tangará da Serra)",
      nomeArquivo: `cnd_municipal_tangara_da_serra.pdf`,
      tamanhoBytes: 740_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`cnd_municipal_tga_${cpf}`),
      status: "aprovado",
      enviadoEm: new Date(Date.now() - 1 * 86_400_000).toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        confereCadastro: true,
        confiancaOcr: 1.0,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
    {
      id: `doc-${primeiroNome}-extratos`,
      tipo: "extratos_bancarios",
      titulo: "Extratos Bancários Consolidados (Últimos 6 Meses)",
      nomeArquivo: `extratos_bancarios_semestre_${primeiroNome}.pdf`,
      tamanhoBytes: 3_120_000,
      mimeType: "application/pdf",
      antivirus: "limpo",
      sha256: gerarHashSha256(`extratos_bancarios_6m_${nome}`),
      status: "aprovado",
      enviadoEm: new Date().toISOString(),
      dadosExtraidos: {
        titularNome: nome,
        cpf: cpf || "123.456.789-00",
        rendaBrutaCentavos: rendaCentavos,
        confereCadastro: true,
        confiancaOcr: 0.98,
      },
      exigenciasBancarias: {
        caixa: "obrigatorio",
        bb: "obrigatorio",
        itau: "obrigatorio",
        santander: "obrigatorio",
        bradesco: "obrigatorio",
      },
    },
  ];
  return docs;
}

export function validarDossieBancos(
  documentos: DocumentoDossieCliente[],
  _rendaCentavos: number,
): ValidacaoBancoDossie[] {
  const docsAprovados = new Set(documentos.filter((d) => d.status === "aprovado").map((d) => d.tipo));

  const chavesBancos: (keyof typeof REGRA_BANCOS_CONFIG)[] = ["caixa", "bb", "itau", "santander", "bradesco"];

  return chavesBancos.map((cod) => {
    const cfg = REGRA_BANCOS_CONFIG[cod];
    const atendidos: string[] = [];
    const pendentes: string[] = [];

    // Verificações
    if (docsAprovados.has("identificacao")) {
      atendidos.push("Identificação oficial com CPF (RG/CNH)");
    } else {
      pendentes.push("Identificação oficial com CPF (RG/CNH)");
    }

    if (docsAprovados.has("renda")) {
      atendidos.push("Comprovantes de renda dos últimos 3 meses");
    } else {
      pendentes.push("Comprovantes de renda dos últimos 3 meses");
    }

    if (docsAprovados.has("residencia")) {
      atendidos.push("Comprovante de residência atualizado");
    } else {
      pendentes.push("Comprovante de residência atualizado");
    }

    if (docsAprovados.has("estado_civil")) {
      atendidos.push("Certidão de estado civil");
    } else {
      pendentes.push("Certidão de estado civil");
    }

    if (cfg.exigeIrpf) {
      if (docsAprovados.has("irpf")) {
        atendidos.push("Declaração de IRPF com recibo de entrega");
      } else {
        pendentes.push("Declaração de IRPF com recibo de entrega");
      }
    }

    if (cfg.exigeFgts) {
      if (docsAprovados.has("fgts")) {
        atendidos.push("Extrato analítico do FGTS para entrada");
      } else {
        pendentes.push("Extrato analítico do FGTS para entrada");
      }
    }

    if (docsAprovados.has("certidoes")) {
      atendidos.push("Certidões Negativas de Débitos (CND)");
    } else {
      pendentes.push("Certidões Negativas de Débitos (CND)");
    }

    if (docsAprovados.has("outorga_uxoria")) {
      atendidos.push("Outorga uxória / vênia conjugal registrada em cartório");
    } else {
      pendentes.push("Outorga uxória / vênia conjugal registrada em cartório");
    }

    if (docsAprovados.has("conjuge_identificacao")) {
      atendidos.push("Identificação oficial do cônjuge outorgante");
    } else {
      pendentes.push("Identificação oficial do cônjuge outorgante");
    }

    if (docsAprovados.has("imovel")) {
      atendidos.push("Certidão de matrícula do terreno com ônus negativos");
    } else {
      pendentes.push("Certidão de matrícula do terreno com ônus negativos");
    }

    if (docsAprovados.has("certidao_municipal")) {
      atendidos.push("Certidão Negativa Municipal (Tangará da Serra)");
    }

    if (docsAprovados.has("extratos_bancarios")) {
      atendidos.push("Extratos bancários dos últimos 6 meses");
    }

    const total = atendidos.length + pendentes.length;
    const score = total > 0 ? Math.round((atendidos.length / total) * 100) : 0;
    const elegivel = score >= 80;
    const status: ValidacaoBancoDossie["status"] = score === 100 ? "aprovado" : score >= 80 ? "ressalvas" : "pendente";

    const hashProtocolo = gerarHashSha256(`${cod}-${Date.now()}-${score}`).slice(0, 12).toUpperCase();

    return {
      codigoBanco: cod,
      nomeBanco: cfg.nome,
      linhaCredito: cfg.linha,
      elegivel,
      status,
      scoreConformidade: score,
      taxaJurosAnual: cfg.taxa,
      carenciaMeses: cfg.carencia,
      prazoMaximoMeses: cfg.prazoMaximo,
      percentualFinanciamentoMaximo: cfg.financiamentoMaximo,
      protocoloIntegracao: `PROT-${cod.toUpperCase()}-${hashProtocolo}`,
      dataConsultaUtc: new Date().toISOString(),
      requisitosAtendidos: atendidos,
      requisitosPendentes: pendentes,
      parecerTecnico:
        status === "aprovado"
          ? `Dossiê 100% aderente aos normativos de crédito do ${cfg.nome}. Pronto para transmissão da minuta e emissão de contrato.`
          : status === "ressalvas"
            ? `Dossiê pré-aprovado com ressalvas documentais leves no ${cfg.nome}. Apresentar itens complementares antes da assinatura.`
            : `Dossiê com pendências cadastrais que impedem a aprovação preliminar no ${cfg.nome}.`,
    };
  });
}

export function gerarDossieCompleto(
  clienteId: string,
  nome: string,
  cpf: string,
  rendaCentavos = 1200000,
  cidade = "Tangará da Serra",
  uf = "MT",
  bancoAlvo = "caixa",
): DossieCompletoCliente {
  const documentos = gerarDocumentosPadraoParaCliente(nome, cpf, rendaCentavos);
  const validacoesBancos = validarDossieBancos(documentos, rendaCentavos);

  const valAlvo = validacoesBancos.find((v) => v.codigoBanco === bancoAlvo) ?? validacoesBancos[0];
  const score = valAlvo ? valAlvo.scoreConformidade : 85;
  const semaforo: DossieCompletoCliente["semaforo"] = score >= 90 ? "verde" : score >= 70 ? "amarelo" : "vermelho";

  const numDossie = `DOSSIE-${clienteId.slice(0, 8).toUpperCase()}-2026`;
  const shaDossie = gerarHashSha256(`${numDossie}-${nome}-${cpf}-${score}`);

  return {
    clienteId,
    nome,
    cpf,
    rendaDeclaradaCentavos: rendaCentavos,
    cidade,
    uf,
    bancoAlvo,
    semaforo,
    percentualGeral: score,
    documentos,
    validacoesBancos,
    dossieUnificado: {
      disponivel: true,
      titulo: `Dossiê Bancário Habitacional Integrado - ${nome}`,
      numeroDossie: numDossie,
      totalPaginas: 24,
      tamanhoBytes: 10_425_200,
      sha256: shaDossie,
      emitidoEm: new Date().toISOString(),
      responsavelTecnico: "Comitê de Crédito e Correspondente Bancário Casa Nova",
    },
  };
}

export function montarPayloadEventoInternoDossie(
  dossie: DossieCompletoCliente,
  destino: "nossagente_rh" | "ultra_operacoes" | "todos" = "todos",
) {
  const payload = {
    evento: "documentos.dossie.validado_bancario",
    clienteId: dossie.clienteId,
    nome: dossie.nome,
    cpf: dossie.cpf,
    numeroDossie: dossie.dossieUnificado.numeroDossie,
    bancoAlvo: dossie.bancoAlvo,
    percentualConformidade: dossie.percentualGeral,
    totalDocumentos: dossie.documentos.length,
    documentosAprovados: dossie.documentos.filter((d) => d.status === "aprovado").length,
    sha256DossieUnificado: dossie.dossieUnificado.sha256,
    bancosValidados: dossie.validacoesBancos.map((b) => ({
      banco: b.nomeBanco,
      elegivel: b.elegivel,
      status: b.status,
      taxa: b.taxaJurosAnual,
      protocolo: b.protocoloIntegracao,
    })),
    dataHoraUtc: new Date().toISOString(),
  };

  return {
    tipo: "nossagente.documentos.dossie_validado",
    origem: "nossacasa_construtora" as const,
    destino,
    aggregateId: dossie.clienteId,
    payload,
  };
}
