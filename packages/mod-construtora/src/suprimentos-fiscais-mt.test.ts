import { createHash } from "node:crypto";
import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import {
  aliquotaInterestadual,
  calcularDifal,
  entradaAliquota,
  ServicoSuprimentosFiscaisMt,
  situacaoCertidao,
} from "./suprimentos-fiscais-mt.ts";

const T = "00000000-0000-4000-8000-000000000001";
const T2 = "00000000-0000-4000-8000-000000000002";
const E = "00000000-0000-4000-8000-0000000000e1";
const E2 = "00000000-0000-4000-8000-0000000000e2";
const agora = () => new Date("2026-11-28T12:00:00Z");
// CNPJ sintético com dígitos verificadores válidos (não pertence a fornecedor real conhecido).
const CNPJ = "11222333000181";

const aliquotaMt = {
  uf: "MT",
  aliquotaPct: 17,
  vigenteDesde: "2026-01-01",
  norma: "Norma informada pela equipe para o teste",
  fonteUrl: "https://exemplo.invalid/norma",
  registradoPor: "u1",
};

describe("alíquota interestadual (regra das Resoluções do Senado)", () => {
  it("7% de Sul/Sudeste (exceto ES) para MT, 12% das demais, 4% importado e nada na operação interna", () => {
    expect(aliquotaInterestadual("SP", "MT", false)?.pct).toBe(7);
    expect(aliquotaInterestadual("MG", "MT", false)?.pct).toBe(7);
    expect(aliquotaInterestadual("ES", "MT", false)?.pct).toBe(12);
    expect(aliquotaInterestadual("GO", "MT", false)?.pct).toBe(12);
    expect(aliquotaInterestadual("MT", "SP", false)?.pct).toBe(12);
    expect(aliquotaInterestadual("SP", "RJ", false)?.pct).toBe(12);
    expect(aliquotaInterestadual("SP", "MT", true)?.pct).toBe(4);
    expect(aliquotaInterestadual("MT", "MT", false)).toBeNull();
  });
});

describe("DIFAL com alíquota interna gravada", () => {
  it("sem alíquota interna gravada para a UF de destino, não calcula", () => {
    const r = calcularDifal({ ufOrigem: "SP", ufDestino: "MT", valorCentavos: 1_000_000, data: "2026-11-28" }, []);
    expect(r).toMatchObject({ disponivel: false });
    if (!r.disponivel) expect(r.motivo).toMatch(/alíquota interna/i);
  });

  it("usa a alíquota vigente na data, com norma e vigência na resposta", () => {
    const antiga = { ...aliquotaMt, aliquotaPct: 16, vigenteDesde: "2020-01-01", norma: "antiga" };
    const r = calcularDifal({ ufOrigem: "SP", ufDestino: "MT", valorCentavos: 1_000_000, data: "2026-11-28" }, [
      { ...antiga, registradoEm: "x" },
      { ...aliquotaMt, registradoEm: "x" },
    ]);
    expect(r).toMatchObject({
      disponivel: true,
      aliquotaInternaPct: 17,
      aliquotaInterestadualPct: 7,
      difalPct: 10,
      valorDifalCentavos: 100_000,
    });
    if (r.disponivel) expect(r.vigencia).toMatchObject({ vigenteDesde: "2026-01-01", norma: aliquotaMt.norma });
    const em2025 = calcularDifal({ ufOrigem: "SP", ufDestino: "MT", valorCentavos: 1_000_000, data: "2025-06-01" }, [
      { ...antiga, registradoEm: "x" },
      { ...aliquotaMt, registradoEm: "x" },
    ]);
    expect(em2025).toMatchObject({ disponivel: true, aliquotaInternaPct: 16, difalPct: 9 });
  });

  it("operação interna não tem DIFAL", () => {
    expect(
      calcularDifal({ ufOrigem: "MT", ufDestino: "MT", valorCentavos: 1_000, data: "2026-11-28" }, [
        { ...aliquotaMt, registradoEm: "x" },
      ]),
    ).toMatchObject({ disponivel: true, difalPct: 0, valorDifalCentavos: 0 });
  });
});

describe("situação da certidão pela validade gravada", () => {
  it("válida, a vencer em até 15 dias, vencida; nunca 'regular' fixo", () => {
    expect(situacaoCertidao("2027-01-31", agora())).toMatchObject({ situacao: "valida" });
    expect(situacaoCertidao("2026-12-05", agora())).toMatchObject({ situacao: "a_vencer", diasRestantes: 7 });
    expect(situacaoCertidao("2026-11-27", agora())).toMatchObject({ situacao: "vencida" });
    expect(situacaoCertidao("2026-11-28", agora())).toMatchObject({ situacao: "a_vencer", diasRestantes: 0 });
  });
});

describe("serviço por tenant e empresa", () => {
  it("grava alíquota interna com vigência e norma, exige norma e rejeita UF inválida", async () => {
    const s = new ServicoSuprimentosFiscaisMt({ repositorio: new RegistrosMemoria(), agora });
    await expect(s.registrarAliquota(T, E, { ...aliquotaMt, norma: "" })).rejects.toThrow();
    await expect(s.registrarAliquota(T, E, { ...aliquotaMt, uf: "XX" })).rejects.toThrow();
    await s.registrarAliquota(T, E, aliquotaMt);
    expect(await s.aliquotas(T, E)).toHaveLength(1);
    expect(await s.aliquotas(T, E2)).toHaveLength(0);
    expect(await s.aliquotas(T2, E)).toHaveLength(0);
    const r = await s.difalFrete(T, E, { ufOrigem: "GO", valorMercadoriaCentavos: 1_000_000 });
    expect(r.difal).toMatchObject({ disponivel: true, difalPct: 5 });
    expect(r.frete).toEqual({ valorCentavos: null, mensagem: expect.stringMatching(/cotação/) });
    expect(r.custoEntregueCentavos).toBeNull();
    const comFrete = await s.difalFrete(T, E, {
      ufOrigem: "GO",
      valorMercadoriaCentavos: 1_000_000,
      valorFreteCentavos: 50_000,
    });
    expect(comFrete.custoEntregueCentavos).toBe(1_000_000 + 50_000 + 50_000);
  });

  it("registra CND estadual com SHA-256 do arquivo enviado e calcula a situação pela validade", async () => {
    const s = new ServicoSuprimentosFiscaisMt({ repositorio: new RegistrosMemoria(), agora });
    expect(await s.situacaoFornecedor(T, E, CNPJ)).toMatchObject({ situacao: "nao_registrada", certidao: null });

    const conteudo = Buffer.from("%PDF-1.4 certidão de teste sintética");
    await expect(
      s.registrarCertidao(T, E, {
        fornecedorCnpj: "11222333000100",
        validaAte: "2027-01-31",
        arquivo: { nome: "cnd.pdf", mime: "application/pdf", conteudoBase64: conteudo.toString("base64") },
        registradaPor: "u1",
      }),
    ).rejects.toThrow(/CNPJ/);
    await expect(
      s.registrarCertidao(T, E, {
        fornecedorCnpj: CNPJ,
        validaAte: "2027-01-31",
        arquivo: {
          nome: "cnd.exe",
          mime: "application/x-msdownload" as "application/pdf",
          conteudoBase64: conteudo.toString("base64"),
        },
        registradaPor: "u1",
      }),
    ).rejects.toThrow();

    const c = await s.registrarCertidao(T, E, {
      fornecedorCnpj: "11.222.333/0001-81",
      numero: "123/2026",
      emitidaEm: "2026-11-01",
      validaAte: "2027-01-31",
      arquivo: { nome: "cnd.pdf", mime: "application/pdf", conteudoBase64: conteudo.toString("base64") },
      registradaPor: "u1",
    });
    expect(c.arquivo.sha256).toBe(createHash("sha256").update(conteudo).digest("hex"));
    expect(c.arquivo.tamanhoBytes).toBe(conteudo.length);
    expect(c.fornecedorCnpj).toBe(CNPJ);

    const sit = await s.situacaoFornecedor(T, E, CNPJ);
    expect(sit).toMatchObject({ situacao: "valida", certidao: { id: c.id, validaAte: "2027-01-31" } });
    const arquivo = await s.arquivoCertidao(T, E, c.id);
    expect(arquivo?.conteudoBase64).toBe(conteudo.toString("base64"));
    // Outra empresa e outro tenant não veem a certidão nem o arquivo.
    expect(await s.situacaoFornecedor(T, E2, CNPJ)).toMatchObject({ situacao: "nao_registrada" });
    expect(await s.arquivoCertidao(T2, E, c.id)).toBeNull();
    expect(await s.arquivoCertidao(T, E2, c.id)).toBeNull();

    // Certidão vencida mais recente não esconde a válida; a situação usa a de maior validade.
    await s.registrarCertidao(T, E, {
      fornecedorCnpj: CNPJ,
      validaAte: "2026-10-01",
      arquivo: { nome: "antiga.pdf", mime: "application/pdf", conteudoBase64: conteudo.toString("base64") },
      registradaPor: "u1",
    });
    expect((await s.situacaoFornecedor(T, E, CNPJ)).situacao).toBe("valida");
    expect(await s.certidoes(T, E, CNPJ)).toHaveLength(2);
  });

  it("só vencidas = vencida", async () => {
    const s = new ServicoSuprimentosFiscaisMt({ repositorio: new RegistrosMemoria(), agora });
    await s.registrarCertidao(T, E, {
      fornecedorCnpj: CNPJ,
      validaAte: "2026-10-01",
      arquivo: { nome: "a.pdf", mime: "application/pdf", conteudoBase64: Buffer.from("%PDF-1.4 x").toString("base64") },
      registradaPor: "u1",
    });
    expect((await s.situacaoFornecedor(T, E, CNPJ)).situacao).toBe("vencida");
  });
});

describe("URL da norma", () => {
  it("só aceita http(s), nunca javascript:", () => {
    expect(entradaAliquota.safeParse(aliquotaMt).success).toBe(true);
    expect(entradaAliquota.safeParse({ ...aliquotaMt, fonteUrl: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("arquivo da certidão", () => {
  it("o conteúdo precisa ser do tipo declarado (HTML com nome .pdf é recusado)", async () => {
    const s = new ServicoSuprimentosFiscaisMt({ repositorio: new RegistrosMemoria(), agora });
    await expect(
      s.registrarCertidao(T, E, {
        fornecedorCnpj: CNPJ,
        validaAte: "2027-01-31",
        arquivo: {
          nome: "cnd.pdf",
          mime: "application/pdf",
          conteudoBase64: Buffer.from("<html><script>x</script></html>").toString("base64"),
        },
        registradaPor: "u1",
      }),
    ).rejects.toThrow(/não confere/);
  });
});
