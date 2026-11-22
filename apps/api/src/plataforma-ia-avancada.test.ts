import { describe, expect, it } from "vitest";
import {
  consolidarAtendimentoPosVendaIa,
  consultarBaseCanonicaComCitacao,
  deliberarMesaCreditoColegiada,
  validarCpfMódulo11,
} from "./plataforma-ia-avancada.js";

describe("Módulo Plataforma & IA Avançada - Casa Nova Kytto", () => {
  // 1. Teste de Pós-Venda Unificado por IA
  it("1. Consolida atendimento de pós-venda integrando faturas e ordens de serviço reais", () => {
    const relatorio = consolidarAtendimentoPosVendaIa(
      { cpfCnpjCliente: "123.456.789-00", telefoneCliente: "65999998888" },
      [
        {
          id: "FAT-01",
          moduloOrigem: "IMOBILIARIA_LOCACAO",
          competencia: "2026-11",
          valorCentavos: 250000,
          dataVencimento: "2026-11-20",
          status: "VENCIDO",
        },
      ],
      [
        {
          protocolo: "RES-2026-0812",
          moduloOrigem: "RESOLVE",
          descricaoServico: "Revisão e limpeza preventiva de calhas",
          status: "EM_EXECUCAO",
          dataPrevisao: "2026-11-23",
        },
      ],
    );

    expect(relatorio.totalFaturasEmAberto).toBe(1);
    expect(relatorio.totalFaturasVencidas).toBe(1);
    expect(relatorio.totalOrdensServicoAtivas).toBe(1);
    expect(relatorio.mensagemSintetizadaCasito).toContain("IMOBILIARIA_LOCACAO");
    expect(relatorio.mensagemSintetizadaCasito).toContain("RES-2026-0812");
  });

  // 2. Teste da Base Canônica com Citação Exata
  it("2. Consulta base canônica sobre recuos em Tangará da Serra citando LC 042 e página exata", () => {
    const resultado = consultarBaseCanonicaComCitacao("Qual o recuo obrigatório para obra residencial no Tarumã?");

    expect(resultado.documentoId).toBe("DOC-LC-042-TGA");
    expect(resultado.documentoTitulo).toContain("Código de Obras");
    expect(resultado.paginaCitada).toBe(34);
    expect(resultado.secaoCitada).toContain("Art. 45");
    expect(resultado.trechoExato).toContain("recuo frontal mínimo é de 4,00m");
    expect(resultado.hashDocumentoSha256.length).toBe(64);
  });

  it("3. Consulta base canônica sobre limite de renda habitacional Caixa Aqui citando página exata", () => {
    const resultado = consultarBaseCanonicaComCitacao("Qual o limite de comprometimento de renda na tabela SAC?");

    expect(resultado.documentoId).toBe("DOC-CEF-HAB-2026");
    expect(resultado.paginaCitada).toBe(22);
    expect(resultado.trechoExato).toContain("30,00% da renda líquida familiar");
  });

  // 3. Teste de Mesa de Crédito Colegiada (1º e 2º Voto)
  it("4. Delibera proposta de crédito com aprovação colegiada unânime (1º e 2º voto)", () => {
    const deliberacao = deliberarMesaCreditoColegiada({
      propostaId: "PROP-CRED-2026-09",
      clienteNome: "Mariana Souza",
      cpfCliente: "529.982.247-25",
      rendaLiquidaFamiliarCentavos: 1500000, // R$ 15.000,00
      valorFinanciamentoSolicitadoCentavos: 35000000, // R$ 350.000,00
      valorParcelaInicialCentavos: 320000, // R$ 3.200,00 -> 21.33% de comprometimento (< 30%)
      scoreSerasaBiro: 820,
      garantiaImovelCentavos: 50000000, // LTV 70%
      primeiroVotoAnalista: {
        analistaNome: "Lucas Corban",
        matricula: "AN-8891",
        voto: "APROVAR",
        parecer: "Capacidade financeira e idoneidade cadastral comprovadas.",
        dataHora: "2026-11-21T14:00:00Z",
      },
      segundoVotoComite: {
        diretorOuPresidenteNome: "Rodrigo Gonçalves",
        voto: "APROVADO_UNANIME",
        parecer: "Aprovado em comitê de risco com garantia hipotecária formal.",
        dataHora: "2026-11-21T15:30:00Z",
      },
    });

    expect(deliberacao.comprometimentoRendaPct).toBe(21.33);
    expect(deliberacao.classificacaoRiscoRating).toBe("A");
    expect(deliberacao.aprovacaoColegiadaConcluida).toBe(true);
    expect(deliberacao.decisaoFinal).toBe("APROVADO");
    expect(deliberacao.hashParecerSha256.length).toBe(64);
  });

  it("5. Recusa proposta quando o comprometimento de renda estoura o teto de 30% do BACEN", () => {
    const deliberacao = deliberarMesaCreditoColegiada({
      propostaId: "PROP-CRED-2026-10",
      clienteNome: "João Inadimplente",
      cpfCliente: "111.444.777-35",
      rendaLiquidaFamiliarCentavos: 500000, // R$ 5.000,00
      valorFinanciamentoSolicitadoCentavos: 30000000,
      valorParcelaInicialCentavos: 250000, // R$ 2.500,00 -> 50% de comprometimento (> 30%)
      scoreSerasaBiro: 420,
      garantiaImovelCentavos: 30000000,
      primeiroVotoAnalista: {
        analistaNome: "Lucas Corban",
        matricula: "AN-8891",
        voto: "RECUSAR",
        parecer: "Comprometimento excessivo.",
        dataHora: "2026-11-21T14:00:00Z",
      },
    });

    expect(deliberacao.comprometimentoRendaPct).toBe(50.0);
    expect(deliberacao.decisaoFinal).toBe("RECUSADO");
  });

  // 4. Teste do Validador de CPF (Módulo 11)
  it("6. Valida CPFs autênticos e rejeita números matematicamente inválidos", () => {
    // CPFs com DV correto
    expect(validarCpfMódulo11("52998224725")).toBe(true);
    // CPF com dígito inválido
    expect(validarCpfMódulo11("52998224726")).toBe(false);
    // Sequência repetida
    expect(validarCpfMódulo11("11111111111")).toBe(false);
  });
});
