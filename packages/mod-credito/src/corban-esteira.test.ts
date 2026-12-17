import { describe, expect, it } from "vitest";
import {
  aprovarCreditoGuimaraesCorban,
  atualizarStatusDocumentoCorban,
  BANCOS_CORBAN,
  compararMultiBancosCorban,
  criarDocumentosIniciaisCorban,
  criarPropostaCorban,
  enquadrarMcmv,
  NOMES_ETAPAS_CORBAN,
  type ReferenciaTaxasBcb,
  registrarEnvioBancoCorban,
  registrarRetornoBancoCorban,
  registrarSegundoVotoColegiadoCorban,
  simularFinanciamentoCorban,
} from "./corban-esteira.ts";

// Dados inteiramente fictícios; o CPF é de teste (dígitos válidos, sem titular real usado aqui).
const proposta = (extra: Partial<Parameters<typeof criarPropostaCorban>[0]> = {}) =>
  criarPropostaCorban({
    nomeProponente: "Proponente fictício",
    cpfProponente: "000.000.012-44",
    dataNascimento: "1990-01-01",
    telefoneWhatsApp: "",
    email: "",
    rendaBrutaMensalCentavos: 1_600_000,
    codigoImovel: "",
    tituloImovel: "Imóvel fictício",
    bairroImovel: "",
    valorImovelCentavos: 65_000_000,
    valorEntradaCentavos: 15_000_000,
    prazoMeses: 360,
    bancoEscolhido: "caixa",
    sistemaAmortizacao: "SAC",
    taxaAnualPercent: 11,
    fonteTaxa: "teste",
    ...extra,
  });

const referencia: ReferenciaTaxasBcb = {
  descricao: "Financiamento imobiliário com taxas de mercado - Pós-fixado referenciado em TR",
  inicio: "2026-09-01",
  fim: "2026-09-30",
  fonte: "https://olinda.bcb.gov.br/…",
  consultadaEm: "2026-11-15T12:00:00Z",
  aviso: "Taxas agregadas.",
  instituicoes: [
    { cnpjBase: "00360305", instituicao: "CAIXA ECONOMICA FEDERAL", taxaMensal: 0.9, taxaAnual: 11.35 },
    { cnpjBase: "60701190", instituicao: "ITAÚ UNIBANCO S.A.", taxaMensal: 0.95, taxaAnual: 12.01 },
  ],
};

const retornoAprovado = {
  decisao: "aprovado" as const,
  protocoloBanco: "SIOPI-123456",
  evidencia: "Carta de crédito fictícia nº 1",
  observacao: "Aprovado com taxa de 11,2% a.a. e prazo de 360 meses.",
  responsavel: "equipe",
  taxaAnualPercent: 11.2,
};

describe("Corban Guimarães: esteira sem taxa, protocolo ou aprovação inventados", () => {
  it("bancos sem taxa nem comissão escritas no código, com CNPJ para achar a taxa no BCB", () => {
    for (const b of Object.values(BANCOS_CORBAN)) {
      expect(b.taxaNominalAa).toBe(0);
      expect(b.comissaoCorbanPct).toBe(0);
      expect(b.cnpjBase).toMatch(/^\d{8}$/);
    }
    expect(BANCOS_CORBAN.caixa.nome).toContain("Caixa Econômica");
  });

  it("simula SAC com a taxa informada e recusa simular sem taxa", () => {
    const base = {
      valorImovelCentavos: 50_000_000,
      valorEntradaCentavos: 10_000_000,
      prazoMeses: 360,
      rendaBrutaMensalCentavos: 1_800_000,
      banco: "caixa" as const,
      sistema: "SAC" as const,
      fgtsCentavos: 2_000_000,
    };
    const sim = simularFinanciamentoCorban({ ...base, taxaAnualPercent: 11 });
    expect(sim.valorFinanciadoCentavos).toBe(38_000_000);
    expect(sim.parcelaInicialCentavos).toBeGreaterThan(sim.parcelaFinalCentavos);
    expect(sim.aprovacaoPrevia).toBe(true);
    const semTaxa = simularFinanciamentoCorban(base);
    expect(semTaxa.parcelaInicialCentavos).toBe(0);
    expect(semTaxa.aprovacaoPrevia).toBe(false);
    expect(semTaxa.motivoReprovacao).toContain("Sem taxa");
  });

  it("parcela acima de 30% da renda fica fora da política, sem citar norma do Bacen", () => {
    const sim = simularFinanciamentoCorban({
      valorImovelCentavos: 50_000_000,
      valorEntradaCentavos: 10_000_000,
      prazoMeses: 360,
      rendaBrutaMensalCentavos: 600_000,
      banco: "caixa",
      sistema: "SAC",
      taxaAnualPercent: 11,
    });
    expect(sim.aprovacaoPrevia).toBe(false);
    expect(sim.motivoReprovacao).toContain("os bancos costumam aceitar até 30%");
    expect(sim.motivoReprovacao).not.toContain("Bacen");
  });

  it("enquadra no MCMV pelas faixas de 2026, inclusive a Faixa 4", () => {
    expect(enquadrarMcmv(300_000, 20_000_000, true)).toBe("MCMV_FAIXA1");
    expect(enquadrarMcmv(480_000, 25_000_000, true)).toBe("MCMV_FAIXA2");
    expect(enquadrarMcmv(900_000, 39_000_000, true)).toBe("MCMV_FAIXA3");
    expect(enquadrarMcmv(900_000, 45_000_000, true)).toBe("SBPE");
    expect(enquadrarMcmv(1_250_000, 55_000_000, true)).toBe("MCMV_FAIXA4");
    expect(enquadrarMcmv(1_400_000, 30_000_000, true)).toBe("SBPE");
    expect(enquadrarMcmv(300_000, 20_000_000, false)).toBe("SBPE");
  });

  it("documentos começam todos pendentes", () => {
    const docs = criarDocumentosIniciaisCorban();
    expect(docs.length).toBeGreaterThanOrEqual(9);
    expect(docs.every((d) => d.status === "pendente" && !d.dataEnvio && !d.nomeArquivo)).toBe(true);
  });

  it("proposta nasce não enviada, com origem da taxa e protocolo interno", () => {
    const p = proposta();
    expect(p.protocoloCorban).toMatch(/^CORBAN-104-20\d\d-[A-Z0-9]{10}$/);
    expect(p.statusBanco).toBe("pendente_envio");
    expect(p.fonteTaxa).toBe("teste");
    expect(p.taxaJurosNominalAa).toBe(11);
    expect(p.comissaoCorbanCentavos).toBe(0);
    expect(Object.keys(NOMES_ETAPAS_CORBAN).length).toBe(9);
    expect(p.historicoEtapas[0]?.observacao).toContain("Ainda não enviada ao banco");
  });

  it("pré-análise interna exige analista e parecer e não se passa por aprovação do banco", () => {
    expect(() => aprovarCreditoGuimaraesCorban({ proposta: proposta() })).toThrow("analista e o parecer");
    const { parecer } = aprovarCreditoGuimaraesCorban({
      proposta: proposta(),
      analistaResponsavel: "Analista fictício",
      parecerTecnico: "Renda comprovada por holerites; parcela em 24% da renda.",
    });
    expect(parecer.natureza).toBe("pre_analise_interna");
    expect(parecer.protocoloCertificado).toMatch(/^PRE-104-/);
    expect(parecer.validadeDias).toBe(30);
    expect(parecer.condicoesEspeciais).toEqual([]);
    expect(parecer.bancoAprovador).toContain("ainda não enviado");
  });

  it("envio ao banco só com o protocolo que o banco devolveu", () => {
    const p = proposta();
    expect(() => registrarEnvioBancoCorban(p, { protocoloBanco: "", responsavel: "equipe" })).toThrow("protocolo");
    const r = registrarEnvioBancoCorban(p, { protocoloBanco: "SIOPI-123456", responsavel: "equipe" });
    expect(r.proposta.statusBanco).toBe("transmitido_banco");
    expect(r.proposta.envioBanco).toMatchObject({ protocoloBanco: "SIOPI-123456", registradoPor: "equipe" });
    expect(r.protocoloBanco).toBe("SIOPI-123456");
  });

  it("retorno do banco exige envio, documento e descrição, e não marca documentos", () => {
    const p = proposta();
    expect(() => registrarRetornoBancoCorban(p, retornoAprovado)).toThrow("envio");
    registrarEnvioBancoCorban(p, { protocoloBanco: "SIOPI-123456", responsavel: "equipe" });
    expect(() => registrarRetornoBancoCorban(p, { ...retornoAprovado, evidencia: "" })).toThrow("documento do banco");
    const r = registrarRetornoBancoCorban(p, retornoAprovado);
    expect(r.proposta.statusBanco).toBe("aprovado_banco");
    expect(r.proposta.taxaJurosNominalAa).toBe(11.2);
    expect(r.proposta.retornoBanco?.evidencia).toContain("Carta de crédito");
    expect(Object.values(r.proposta.documentosChecklist).some(Boolean)).toBe(false);

    const outra = proposta();
    registrarEnvioBancoCorban(outra, { protocoloBanco: "SIOPI-654321", responsavel: "equipe" });
    expect(
      registrarRetornoBancoCorban(outra, { ...retornoAprovado, protocoloBanco: "SIOPI-654321", decisao: "exigencia" })
        .proposta.statusBanco,
    ).toBe("exigencia_banco");
  });

  it("comparador usa a taxa média do BCB e deixa sem simulação quem não publicou", () => {
    const { bancos, referencia: ref } = compararMultiBancosCorban(proposta(), referencia);
    expect(ref.inicio).toBe("2026-09-01");
    const caixa = bancos.find((b) => b.chave === "caixa")!;
    expect(caixa.taxaNominalAa).toBe(11.35);
    expect(caixa.parcelaInicialCentavos).toBeGreaterThan(0);
    expect(caixa.fonteTaxa).toContain("BCB");
    const bb = bancos.find((b) => b.chave === "bb")!;
    expect(bb.taxaNominalAa).toBeNull();
    expect(bb.parcelaInicialCentavos).toBeNull();
    expect(bancos.at(-1)?.parcelaInicialCentavos).toBeNull();
    expect(bancos[0]?.chave).toBe("caixa");
  });

  it("registra exigência em documento", () => {
    const p = atualizarStatusDocumentoCorban({
      proposta: proposta(),
      documentoId: "certidao_negativa_iptu",
      status: "exigencia",
      motivoExigencia: "Certidão do exercício anterior.",
      responsavel: "equipe",
    });
    expect(p.documentosDetalhados?.find((d) => d.id === "certidao_negativa_iptu")?.status).toBe("exigencia");
    expect(p.documentosChecklist.certidao_negativa_iptu).toBe(false);
  });
  it("delibera segundo voto colegiado para liberação definitiva de envio bancário", () => {
    const p = proposta();
    // 1º Voto do Analista Técnico
    const { parecer } = aprovarCreditoGuimaraesCorban({
      proposta: p,
      analistaResponsavel: "Rodrigo Gonçalves (Analista Sênior)",
      parecerTecnico:
        "Cadastro aprovado com margem consignável regular e certidões negativas sem apontamentos no 1º Ofício.",
    });
    expect(parecer.primeiroVoto?.tipo).toBe("analista_tecnico");
    expect(parecer.colegiadoAprovado).toBe(false);

    // 2º Voto do Gestor Colegiado
    const resultadoColegiado = registrarSegundoVotoColegiadoCorban({
      proposta: p,
      gestorResponsavel: "Diretoria de Crédito Imobiliário Guimarães",
      decisao: "favoravel",
      parecerColegiado:
        "Deliberação colegiada favorável em conformidade com as diretrizes do CMN e regras de governança Corban.",
    });

    expect(resultadoColegiado.aprovadoDefinitivo).toBe(true);
    expect(p.aprovacaoCredito?.colegiadoAprovado).toBe(true);
    expect(p.aprovacaoCredito?.segundoVoto?.ordem).toBe(2);
    expect(p.aprovacaoCredito?.segundoVoto?.responsavel).toContain("Diretoria de Crédito");
    expect(resultadoColegiado.hashSegundoVotoSha256).toMatch(/^[a-f0-9]{64}$/);
  });
});
