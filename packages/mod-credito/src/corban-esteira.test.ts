import { describe, expect, it } from "vitest";
import {
  aprovarCreditoCasaNovaCorban,
  atualizarStatusDocumentoCorban,
  BANCOS_CORBAN,
  criarDocumentosIniciaisCorban,
  criarPropostaCorban,
  NOMES_ETAPAS_CORBAN,
  simularFinanciamentoCorban,
} from "./corban-esteira.ts";

describe("Esteira Soberana de Correspondente Bancário (Casa Nova Corban)", () => {
  it("contém os 7 bancos oficiais com canais Corban regulados", () => {
    expect(BANCOS_CORBAN.caixa?.nome).toContain("Caixa Econômica");
    expect(BANCOS_CORBAN.bb?.nome).toContain("Banco do Brasil");
    expect(BANCOS_CORBAN.itau?.nome).toContain("Itaú");
    expect(BANCOS_CORBAN.bradesco?.nome).toContain("Bradesco");
    expect(BANCOS_CORBAN.santander?.nome).toContain("Santander");
    expect(BANCOS_CORBAN.sicoob?.nome).toContain("Sicoob");
    expect(BANCOS_CORBAN.sicredi?.nome).toContain("Sicredi");
  });

  it("simula financiamento SAC com amortização e seguros MIP/DFI", () => {
    const sim = simularFinanciamentoCorban({
      valorImovelCentavos: 50000000, // R$ 500.000
      valorEntradaCentavos: 10000000, // R$ 100.000 (20%)
      prazoMeses: 360,
      rendaBrutaMensalCentavos: 1800000, // R$ 18.000
      banco: "caixa",
      sistema: "SAC",
      fgtsCentavos: 2000000, // R$ 20.000 de FGTS
    });

    expect(sim.valorFinanciadoCentavos).toBe(38000000); // R$ 380.000
    expect(sim.parcelaInicialCentavos).toBeGreaterThan(sim.parcelaFinalCentavos);
    expect(sim.seguroMipMensalCentavos).toBeGreaterThan(0);
    expect(sim.seguroDfiMensalCentavos).toBeGreaterThan(0);
    expect(sim.comprometimentoRendaPct).toBeLessThanOrEqual(30);
    expect(sim.aprovacaoPrevia).toBe(true);
    expect(sim.comissaoCorbanEstimadaCentavos).toBe(570000); // 1.5% de R$ 380k = R$ 5.700
  });

  it("detecta reprovação quando parcela excede 30% da renda bruta", () => {
    const sim = simularFinanciamentoCorban({
      valorImovelCentavos: 50000000,
      valorEntradaCentavos: 10000000,
      prazoMeses: 360,
      rendaBrutaMensalCentavos: 600000, // R$ 6.000 (insuficiente para parcela de ~R$ 4.000)
      banco: "caixa",
      sistema: "SAC",
    });

    expect(sim.aprovacaoPrevia).toBe(false);
    expect(sim.comprometimentoRendaPct).toBeGreaterThan(30);
    expect(sim.motivoReprovacao).toContain("limite regulatório Bacen é de 30%");
  });

  it("inicializa checklist documental completo com categorias regulatórias", () => {
    const docs = criarDocumentosIniciaisCorban();
    expect(docs.length).toBeGreaterThanOrEqual(9);
    expect(docs.some((d) => d.id === "rg_cnh_proponente" && d.categoria === "pessoal")).toBe(true);
    expect(docs.some((d) => d.id === "matricula_imovel" && d.categoria === "imovel")).toBe(true);
    expect(docs.some((d) => d.id === "cnd_vendedor_federal" && d.categoria === "vendedor")).toBe(true);
  });

  it("aprova crédito habitacional Casa Nova Corban emitindo certificado de 90 dias com SHA-256", () => {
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

    const { proposta: pAprovada, parecer } = aprovarCreditoCasaNovaCorban({
      proposta: prop,
      analistaResponsavel: "Rodrigo Gonçalves",
      parecerTecnico: "Aprovado sem restrições. Renda formal com margem superior ao teto de 30%.",
    });

    expect(pAprovada.aprovacaoCredito).toBeDefined();
    expect(parecer.aprovado).toBe(true);
    expect(parecer.validadeDias).toBe(90);
    expect(parecer.protocoloCertificado).toMatch(/^CERT-CORBAN-104-/);
    expect(parecer.hashSha256Certificado).toMatch(/^[0-9a-f]{64}$/);
    expect(parecer.bancoAprovador).toContain("Caixa");
    expect(parecer.condicoesEspeciais.length).toBeGreaterThan(0);
    expect(pAprovada.historicoEtapas.some((h) => h.etapa === "3_analise_risco_scr")).toBe(true);
  });

  it("atualiza status de documento individual e registra exigência", () => {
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

    const pAtualizada = atualizarStatusDocumentoCorban({
      proposta: prop,
      documentoId: "certidao_negativa_iptu",
      status: "exigencia",
      motivoExigencia: "Certidão apresentada refere-se ao exercício anterior. Apresentar certidão de 2026.",
      responsavel: "Analista de Crédito Casa Nova",
    });

    const doc = pAtualizada.documentosDetalhados?.find((d) => d.id === "certidao_negativa_iptu");
    expect(doc?.status).toBe("exigencia");
    expect(doc?.motivoExigencia).toContain("exercício anterior");
    expect(pAtualizada.documentosChecklist.certidao_negativa_iptu).toBe(false);
  });

  it("cria proposta Corban com protocolo canônico e 9 etapas rastreáveis", () => {
    const prop = criarPropostaCorban({
      nomeProponente: "Ana Paula Mendonça",
      cpfProponente: "123.456.789-10",
      dataNascimento: "1988-05-14",
      telefoneWhatsApp: "65999223344",
      email: "ana.mendonca@gmail.com",
      rendaBrutaMensalCentavos: 1600000,
      codigoImovel: "CA2235",
      tituloImovel: "Casa com 3 quartos no Parque do Bosque",
      bairroImovel: "Parque do Bosque",
      valorImovelCentavos: 65000000,
      valorEntradaCentavos: 15000000,
      prazoMeses: 360,
      bancoEscolhido: "caixa",
      sistemaAmortizacao: "SAC",
    });

    expect(prop.protocoloCorban).toMatch(/^CORBAN-104-20\d\d-[A-Z0-9]+$/);
    expect(prop.etapaAtual).toBe("1_simulacao_qualificacao");
    expect(prop.valorFinanciadoCentavos).toBe(50000000);
    expect(prop.comissaoCorbanCentavos).toBe(750000); // 1.5% de R$ 500k = R$ 7.500
    expect(Object.keys(NOMES_ETAPAS_CORBAN).length).toBe(9);
    expect(prop.historicoEtapas.length).toBe(1);
    expect(prop.documentosChecklist.documento_identidade_cnh).toBe(false);
  });
});
