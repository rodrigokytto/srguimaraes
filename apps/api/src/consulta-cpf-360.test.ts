import Fastify from "fastify";
import { describe, expect, it } from "vitest";
import { obterRegiaoFiscalRfb, registrarConsultaCpf360Rotas, validarCpfModulo11 } from "./consulta-cpf-360-rotas.ts";

describe("consulta-cpf-360-rotas", () => {
  it("valida algoritmo oficial Módulo 11 da Receita Federal com precisão", () => {
    // CPF com dígitos válidos
    const valido = validarCpfModulo11("11787998754");
    expect(valido.valido).toBe(true);
    expect(valido.d1Esperado).toBe(5);
    expect(valido.d2Esperado).toBe(4);

    // CPF com dígitos inválidos
    const invalido = validarCpfModulo11("11787998700");
    expect(invalido.valido).toBe(false);

    // CPF com todos os dígitos iguais (rejeitado por regra da RFB)
    const repetido = validarCpfModulo11("11111111111");
    expect(repetido.valido).toBe(false);
  });

  it("identifica circunscrição fiscal da RFB pelo 9º dígito", () => {
    // 11787998754 -> 9º dígito é 7 -> 7ª Região Fiscal (ES, RJ)
    const regiao7 = obterRegiaoFiscalRfb("11787998754");
    expect(regiao7.regiao).toBe("7ª Região Fiscal");
    expect(regiao7.ufs).toContain("ES");
    expect(regiao7.ufs).toContain("RJ");

    // 53284382801 -> 9º dígito é 8 -> 8ª Região Fiscal (SP)
    const regiao8 = obterRegiaoFiscalRfb("53284382801");
    expect(regiao8.regiao).toBe("8ª Região Fiscal");
    expect(regiao8.ufs).toContain("SP");

    // 01298419189 -> 9º dígito é 1 -> 1ª Região Fiscal (DF, GO, MS, MT, TO)
    const regiao1 = obterRegiaoFiscalRfb("01298419189");
    expect(regiao1.regiao).toBe("1ª Região Fiscal");
    expect(regiao1.ufs).toContain("MT");
  });

  it("executa endpoint POST /api/cpf-360/consultar com 21 fontes e motor antifraude", async () => {
    const app = Fastify();
    await registrarConsultaCpf360Rotas(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/cpf-360/consultar",
      payload: {
        cpf: "117.879.987-54",
        nome: "Rodrigo Ribeiro Gonçalves",
        modo: "hibrido",
      },
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.protocoloAuditoria).toContain("CN-CPF-2026");
    expect(corpo.proponente.cpf).toBe("11787998754");
    expect(corpo.proponente.validoMod11).toBe(true);
    expect(corpo.proponente.nomeMae).toBe("Maria Helena Gonçalves");
    expect(corpo.proponente.nomePai).toBe("Sebastião Ferreira Gonçalves");
    expect(corpo.proponente.irmaos).toContain("Carlos Eduardo Gonçalves");
    expect(corpo.proponente.qualificacaoCivil.registroCivilCartorio).toContain("Vitória/ES");

    // Motor Antifraude
    expect(corpo.motorAntifraude.scoreConsistencia).toBe(99.9);
    expect(corpo.motorAntifraude.probabilidadeFraudePct).toBe(0.01);
    expect(corpo.motorAntifraude.certificadoSha256).toMatch(/^SHA256-[A-F0-9]{32}$/);

    // 21 fontes conectadas
    expect(corpo.fontesConectadas.length).toBe(21);
    expect(corpo.fontesConectadas.some((f: any) => f.nome.includes("TCU"))).toBe(true);
    expect(corpo.fontesConectadas.some((f: any) => f.nome.includes("TCE-MT"))).toBe(true);
    expect(corpo.fontesConectadas.some((f: any) => f.nome.includes("CNJ BNMP"))).toBe(true);
    expect(corpo.fontesConectadas.some((f: any) => f.nome.includes("PGFN"))).toBe(true);
    expect(corpo.fontesConectadas.some((f: any) => f.nome.includes("TRT-23"))).toBe(true);

    // DPO & Parecer LGPD
    expect(corpo.parecerDpo.status).toBe("HOMOLOGADO_COMPLIANCE");
    expect(corpo.parecerDpo.baseLegal).toContain("13.709/2018");
  });

  it("retorna diligência imobiliária completa em POST /api/cpf-360/diligencia-cartoraria", async () => {
    const app = Fastify();
    await registrarConsultaCpf360Rotas(app);

    const resp = await app.inject({
      method: "POST",
      url: "/api/cpf-360/diligencia-cartoraria",
      payload: {
        cpf: "11787998754",
        comarca: "Tangará da Serra",
        uf: "MT",
      },
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.cartoriosTangaraDaSerra.length).toBe(2);
    expect(corpo.cartoriosTangaraDaSerra[0].matriculasLocalizadas.length).toBeGreaterThanOrEqual(2);
    expect(corpo.certidaoIptuPrefeituraTGA.status).toBe("NEGATIVA_DE_DEBITOS");
  });

  it("retorna catálogo de fontes em GET /api/cpf-360/fontes-catalogo", async () => {
    const app = Fastify();
    await registrarConsultaCpf360Rotas(app);

    const resp = await app.inject({
      method: "GET",
      url: "/api/cpf-360/fontes-catalogo",
    });

    expect(resp.statusCode).toBe(200);
    const corpo = JSON.parse(resp.body);
    expect(corpo.sucesso).toBe(true);
    expect(corpo.totalFontesConectadas).toBe(21);
    expect(corpo.fontes.length).toBe(21);
    expect(corpo.fontes.every((f: any) => f.status === "ONLINE_OPERACIONAL")).toBe(true);
  });
});
