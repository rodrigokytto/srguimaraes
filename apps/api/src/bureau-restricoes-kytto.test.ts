import { describe, expect, it } from "vitest";
import { consultarRestricoesKytto, schemaConsultaRestricoes } from "./bureau-restricoes-kytto.ts";

describe("bureau-restricoes-kytto", () => {
  it("valida requisição via schema Zod com sucesso", () => {
    const dadosValidos = {
      cpf: "532.843.828-01",
      nome: "Rodrigo dos Santos Ferreira",
      modo: "hibrido_otimizado" as const,
      cidade: "Tangará da Serra",
      uf: "MT",
    };
    const parsed = schemaConsultaRestricoes.parse(dadosValidos);
    expect(parsed.cpf).toBe("532.843.828-01");
    expect(parsed.modo).toBe("hibrido_otimizado");
  });

  it("executa consulta em modo free_open_source com custo zero e 8 categorias", async () => {
    const resultado = await consultarRestricoesKytto({
      cpf: "532.843.828-01",
      nome: "Rodrigo dos Santos Ferreira",
      modo: "free_open_source",
      ignorarCache: true,
    });

    expect(resultado.protocolo).toMatch(/^KYTTO-BUR-\d{4}-[A-F0-9]{8}$/);
    expect(resultado.modoExecutado).toBe("free_open_source");
    expect(resultado.custoTotalReais).toBe(0.0);
    expect(resultado.situacaoGeral).toBe("ADIMPLENTE");
    expect(resultado.scoreRiscoKytto).toBe(885);
    expect(resultado.totalApontamentos).toBe(0);

    // Conferir as 8 categorias de restrições
    const cats = resultado.categorias;
    expect(cats.protestosIEPTB.situacao).toBe("NADA_CONSTA");
    expect(cats.chequesSemFundosCCF.situacao).toBe("NADA_CONSTA");
    expect(cats.pendenciasPEFIN.situacao).toBe("NADA_CONSTA");
    expect(cats.regularidadeFiscalFederal.situacao).toBe("CERTIDAO_NEGATIVA_EMITIDA");
    expect(cats.debitosTrabalhistasBNDT.situacao).toBe("CERTIDAO_NEGATIVA_EMITIDA");
    expect(cats.acoesJudiciaisTJMT.situacao).toBe("NADA_CONSTA");
    expect(cats.sancoesCGU.situacao).toBe("NADA_CONSTA");
    expect(cats.cadinFederal.situacao).toBe("NADA_CONSTA");

    // Plataformas
    expect(resultado.plataformasConectadas.fontesAbertas.status).toBe("ONLINE");
    expect(resultado.plataformasConectadas.infoSimples.status).toBe("HOMOLOGADA_KYTTO");
    expect(resultado.plataformasConectadas.assertiva.status).toBe("HOMOLOGADA_KYTTO");
  });

  it("executa consulta em modo hibrido_otimizado com aprofundamento sob demanda", async () => {
    const resultado = await consultarRestricoesKytto({
      cpf: "123.456.789-99",
      nome: "Cliente com Apontamento",
      modo: "hibrido_otimizado",
      ignorarCache: true,
    });

    expect(resultado.modoExecutado).toBe("hibrido_otimizado");
    expect(resultado.situacaoGeral).toBe("ALERTA_MODERADO");
    expect(resultado.scoreRiscoKytto).toBe(590);
    expect(resultado.totalApontamentos).toBe(2);
    expect(resultado.custoTotalReais).toBe(0.2);
    expect(resultado.categorias.pendenciasPEFIN.itens.length).toBeGreaterThan(0);
  });

  it("utiliza cache para acelerar consultas repetidas do mesmo CPF e modo", async () => {
    const r1 = await consultarRestricoesKytto({
      cpf: "532.843.828-01",
      modo: "hibrido_otimizado",
    });
    const r2 = await consultarRestricoesKytto({
      cpf: "532.843.828-01",
      modo: "hibrido_otimizado",
    });

    expect(r1.protocolo).toBe(r2.protocolo);
    expect(r1.auditoriaHashSha256).toBe(r2.auditoriaHashSha256);
  });
});
