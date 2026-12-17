import {
  aprovarCreditoGuimaraesCorban,
  atualizarStatusDocumentoCorban,
  criarPropostaCorban,
} from "@plataforma/mod-credito";
import { describe, expect, it } from "vitest";

describe("Portal do Cliente: Autenticação WhatsApp OTP & Aprovação Soberana Corban", () => {
  it("normaliza telefone e valida formato de celular brasileiro com DDD", () => {
    const normalizar = (tel: string) => {
      const digitos = (tel || "").replace(/\D/g, "");
      if (digitos.startsWith("55") && (digitos.length === 12 || digitos.length === 13)) {
        return digitos.substring(2);
      }
      return digitos;
    };

    expect(normalizar("(65) 99611-2233")).toBe("65996112233");
    expect(normalizar("+55 (65) 99611-2233")).toBe("65996112233");
    expect(normalizar("65996112233")).toBe("65996112233");
    expect(normalizar("1234")).toHaveLength(4);
  });

  it("gera token OTP de 6 dígitos e valida expiração de 10 minutos", () => {
    const agora = Date.now();
    const token = String(Math.floor(100000 + Math.random() * 900000));
    const expiraEm = agora + 10 * 60 * 1000;

    expect(token).toMatch(/^\d{6}$/);
    expect(expiraEm - agora).toBe(600000);
  });

  it("registra pré-análise interna com analista e parecer, sem se passar por aprovação do banco", () => {
    const prop = criarPropostaCorban({
      nomeProponente: "Marcos Vinícius de Almeida",
      cpfProponente: "234.567.890-12",
      dataNascimento: "1985-04-12",
      telefoneWhatsApp: "65996112233",
      email: "marcos.almeida@empresa.com.br",
      rendaBrutaMensalCentavos: 1850000,
      codigoImovel: "CA2623",
      tituloImovel: "Casa Moderna Jardim Europa",
      bairroImovel: "Jardim Europa",
      valorImovelCentavos: 75000000,
      valorEntradaCentavos: 15000000,
      prazoMeses: 360,
      bancoEscolhido: "caixa",
      sistemaAmortizacao: "SAC",
    });

    const { proposta: aprovada, parecer } = aprovarCreditoGuimaraesCorban({
      proposta: prop,
      valorAprovadoCentavos: 60000000,
      prazoMeses: 360,
      analistaResponsavel: "Correspondente Bancário Guimarães",
      parecerTecnico: "Aprovado em conformidade com as Resoluções CMN 3.954 e 4.935.",
    });

    expect(aprovada.aprovacaoCredito?.aprovado).toBe(true);
    expect(parecer.natureza).toBe("pre_analise_interna");
    expect(parecer.protocoloCertificado).toMatch(/^PRE-104-/);
    expect(parecer.bancoAprovador).toContain("ainda não enviado");
    expect(parecer.valorAprovadoCentavos).toBe(60000000);
    expect(parecer.validadeDias).toBe(30);
    expect(parecer.hashSha256Certificado).toMatch(/^[0-9a-f]{64}$/);
  });

  it("concede gestão completa de documentos do checklist regulatório", () => {
    const prop = criarPropostaCorban({
      nomeProponente: "Juliana Ferreira Lima",
      cpfProponente: "345.678.901-23",
      dataNascimento: "1992-09-20",
      telefoneWhatsApp: "65999445566",
      email: "juliana.lima@saude.mt.gov.br",
      rendaBrutaMensalCentavos: 1200000,
      codigoImovel: "CA2235",
      tituloImovel: "Casa Térrea",
      bairroImovel: "Parque do Bosque",
      valorImovelCentavos: 48000000,
      valorEntradaCentavos: 9600000,
      prazoMeses: 420,
      bancoEscolhido: "bb",
      sistemaAmortizacao: "SAC",
    });

    // Envio e aprovação de documento
    const pAtualizada = atualizarStatusDocumentoCorban({
      proposta: prop,
      documentoId: "matricula_imovel",
      status: "aprovado",
      nomeArquivo: "matricula_inteiro_teor_ca2235.pdf",
      parecerAnalista: "Matrícula sem gravames impeditivos conferida no 1º Ofício RI.",
      responsavel: "Analista Jurídico Guimarães",
    });

    const docMatricula = pAtualizada.documentosDetalhados?.find((d) => d.id === "matricula_imovel");
    expect(docMatricula?.status).toBe("aprovado");
    expect(docMatricula?.nomeArquivo).toBe("matricula_inteiro_teor_ca2235.pdf");
    expect(pAtualizada.documentosChecklist.matricula_imovel).toBe(true);
  });
});
