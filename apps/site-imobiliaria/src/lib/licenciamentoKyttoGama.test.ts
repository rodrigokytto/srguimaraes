import { beforeEach, describe, expect, it } from "vitest";
import { armazenarNovoContrato, listarContratosArmazenados, obterContratoPorId } from "./contratosArmazenamentoKytto";
import {
  CHAVE_LICENCA_OFICIAL_PADRAO,
  decodificarPayloadLicenca,
  obterInfoLicencaAtual,
  redefinirLicencaPadrao,
  simularRenovacaoLicenca,
  temModuloHabilitado,
  validarChaveLicenca,
} from "./licenciamentoKyttoGama";

describe("Módulo de Licenciamento Kytto para gamapatrimonial.com.br", () => {
  beforeEach(() => {
    redefinirLicencaPadrao();
  });

  it("1. Decodifica com perfeição o payload da licença oficial de gamapatrimonial.com.br", () => {
    const payload = decodificarPayloadLicenca(CHAVE_LICENCA_OFICIAL_PADRAO);
    expect(payload).not.toBeNull();
    expect(payload?.empresaId).toBe("c4c4ac01-8e50-4b61-8c79-de4aaa916da4");
    expect(payload?.cnpj).toBe("52.184.920/0001-00");
    expect(payload?.plano).toBe("enterprise");
    expect(payload?.dominio).toBe("gamapatrimonial.com.br");
    expect(payload?.empresaGestoraNome).toContain("KYTTO SISTEMAS INTELIGENTES");
    expect(payload?.limites.maxUsuariosAtivos).toBe(60);
    expect(payload?.limites.maxInstanciasWhatsapp).toBe(10);
  });

  it("2. Valida a integridade e vigência da chave oficial Kytto", () => {
    const res = validarChaveLicenca(CHAVE_LICENCA_OFICIAL_PADRAO);
    expect(res.valido).toBe(true);
    expect(res.payload?.plano).toBe("enterprise");
  });

  it("3. Detecta e rejeita chaves corrompidas ou em formato inválido", () => {
    const res1 = validarChaveLicenca("CHAVE-QUALQUER-SEM-PREFIXO");
    expect(res1.valido).toBe(false);
    expect(res1.motivo).toContain("KYTTO-LIC.");

    const res2 = validarChaveLicenca("KYTTO-LIC.payloadInvalido.hash");
    expect(res2.valido).toBe(false);
  });

  it("4. Detecta licença com data de validade expirada", () => {
    // Cria payload com data no passado
    const payloadPassado = {
      empresaId: "c4c4ac01-8e50-4b61-8c79-de4aaa916da4",
      clienteNome: "Gama Patrimonial",
      cnpj: "52.184.920/0001-00",
      tipoDeploy: "saas",
      plano: "enterprise",
      limites: { maxUsuariosAtivos: 10 },
      modulos: ["crm"],
      validoAte: "2020-01-01T00:00:00.000Z",
      emitidoEm: "2019-01-01T00:00:00.000Z",
      emissor: "Kytto Authority",
    };
    const b64 = Buffer.from(JSON.stringify(payloadPassado)).toString("base64url");
    const chaveExpirada = `KYTTO-LIC.${b64}.assinaturatest1234567890`;

    const res = validarChaveLicenca(chaveExpirada);
    expect(res.valido).toBe(false);
    expect(res.expirada).toBe(true);
    expect(res.motivo).toContain("Licença expirou");
  });

  it("5. Retorna status atual e cálculo de dias restantes para o ERP Gama", () => {
    const info = obterInfoLicencaAtual();
    expect(info.status).toBe("ativa");
    expect(info.planoNome).toContain("Enterprise");
    expect(info.diasRestantes).toBeGreaterThan(300);
    expect(info.empresaGestoraNome).toContain("KYTTO SISTEMAS INTELIGENTES");
    expect(info.dominio).toBe("gamapatrimonial.com.br");
    expect(info.modulosAtivos).toContain("imobiliaria_crm");
  });

  it("6. Suporta simulação de renovação e extensão de validade temporal", () => {
    const antes = obterInfoLicencaAtual();
    const renovada = simularRenovacaoLicenca(365);
    expect(renovada.diasRestantes).toBeGreaterThan(antes.diasRestantes);
    expect(renovada.status).toBe("ativa");
  });

  it("7. Verifica liberação de módulos com base na licença Kytto", () => {
    expect(temModuloHabilitado("imobiliaria_crm")).toBe(true);
    expect(temModuloHabilitado("credito_consorcios")).toBe(true);
    expect(temModuloHabilitado("financeiro_razao")).toBe(true);
  });

  it("8. Valida dados de cliente ativo e modelo de assinatura mensal da Kytto", () => {
    const info = obterInfoLicencaAtual();
    expect(info.clienteKytto).toBe(true);
    expect(info.tipoCliente).toBe("cliente_ativo_mensal");
    expect(info.modeloCobranca).toBe("mensal");
    expect(info.valorMensalBRL).toBe(2490.0);
    expect(info.valorMensalFormatado).toBe("R$ 2.490,00");
    expect(info.diaVencimento).toBe(10);
    expect(info.statusAssinatura).toBe("ativo");
    expect(info.statusFinanceiro).toBe("em_dia");
  });

  it("9. Valida cofre digital de contratos assinados, permanência e hash SHA-256", () => {
    const contratos = listarContratosArmazenados();
    expect(contratos.length).toBeGreaterThanOrEqual(3);

    const master = contratos[0];
    if (!master) throw new Error("Contrato principal ausente");
    expect(master.id).toBe("ctr-kytto-gama-2026-001");
    expect(master.numeroContrato).toContain("CTR-KYTTO");
    expect(master.hashSha256).toBe("6163fbcef8fa1910fe64dcc0bed4ff92cc5a7569a90dcc0e111dafc6c401f486");
    expect(master.valorMensalFormatado).toBe("R$ 2.490,00");
    expect(master.diaVencimento).toBe(10);
    expect(master.fixadoPermanente).toBe(true);
    expect(master.arquivoUrl).toContain(".pdf");

    // Contrato SaaS Guilherme
    const saas = contratos.find((c) => c.id === "ctr-kytto-gama-saas-002");
    expect(saas).toBeDefined();
    expect(saas?.arquivoNome).toBe("Contrato_SaaS_Guilherme_assinado.pdf");
    expect(saas?.hashSha256).toBe("b79d7c7c498a0f2843b0ce0c4fb2ce94e7c17558c579ac6c6e83cc8e23a7f9e6");

    // Contrato Representação Comercial Guilherme
    const rep = contratos.find((c) => c.id === "ctr-kytto-gama-rep-003");
    expect(rep).toBeDefined();
    expect(rep?.arquivoNome).toBe("Contrato_Representacao_Comercial_Guilherme.pdf");
    expect(rep?.hashSha256).toBe("fdbc34ce7eb8d1d4cddb91defbe82f94671777fda8bbc02bab792fb2a1b8f1aa");

    // Novo contrato assinado
    const novo = armazenarNovoContrato({
      titulo: "Termo de Homologação e Licença Mensal Kytto 2027",
      tipo: "termo_adesao",
      valorMensalBRL: 2490.0,
      diaVencimento: 10,
    });
    expect(novo.id).toBeTruthy();
    expect(novo.hashSha256).toBeTruthy();
    expect(obterContratoPorId(novo.id)).not.toBeNull();
  });
});
