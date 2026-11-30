import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { CifraKmsGcp, lerCertificadoA1, ServicoCofreCertificados } from "./cofre-certificado-a1.ts";

// Certificado autoassinado SINTÉTICO, gerado só para teste (chave descartável, CNPJ de exemplo, sem valor jurídico).
const SENHA = "senha-teste-123";
const PFX_AES = Buffer.from(
  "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" +
    "i1zjz1frxSI2BAhdMUfs0qf8PAICCAA=",
  "base64",
);
// Mesmo certificado exportado com criptografia legada (RC2/3DES).
const PFX_LEGADO = Buffer.from(
  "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" +
    "mi2BtBGsXZqVBAj0eq7G3b8MQgICCAA=",
  "base64",
);
const TENANT = "00000000-0000-4000-8000-00000000f021";
const EMP_A = "00000000-0000-4000-8000-0000000000a1";
const EMP_B = "00000000-0000-4000-8000-0000000000b1";
const CHAVE_KMS = "projects/p-teste/locations/southamerica-east1/keyRings/fiscal/cryptoKeys/certificados";

/** KMS falso: "cifra" a chave de dados invertendo os bytes e exige o mesmo AAD na volta. */
function kmsFalso() {
  const chamadas: string[] = [];
  const requisitar = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    chamadas.push(u);
    if (u.includes("metadata.google.internal"))
      return new Response(JSON.stringify({ access_token: "tok", expires_in: 3600 }));
    const corpo = JSON.parse(String(init?.body));
    if (u.endsWith(":encrypt"))
      return new Response(
        JSON.stringify({
          ciphertext: Buffer.from(`${corpo.additionalAuthenticatedData}|${corpo.plaintext}`).toString("base64"),
        }),
      );
    const [aad, claro] = Buffer.from(corpo.ciphertext, "base64").toString().split("|");
    if (aad !== corpo.additionalAuthenticatedData) return new Response("{}", { status: 400 });
    return new Response(JSON.stringify({ plaintext: claro }));
  }) as unknown as typeof fetch;
  return { cifra: new CifraKmsGcp(CHAVE_KMS, requisitar), chamadas };
}

describe("Cofre do certificado A1", () => {
  it("lê titular, CNPJ, emissor e validade do .pfx com a senha", () => {
    const info = lerCertificadoA1(PFX_AES, SENHA);
    expect(info.titular).toBe("EMPRESA SINTETICA DE TESTE LTDA");
    expect(info.cnpj).toBe("11222333000181");
    expect(Date.parse(info.validoAte)).toBeGreaterThan(Date.parse(info.validoDe));
  });

  it("senha errada e PFX legado são recusados com mensagem clara", () => {
    expect(() => lerCertificadoA1(PFX_AES, "errada")).toThrow(/Senha incorreta/);
    expect(() => lerCertificadoA1(PFX_LEGADO, SENHA)).toThrow(/legada/);
  });

  it("sem KMS, o envio responde 503 e nada é gravado", async () => {
    const cofre = new ServicoCofreCertificados({ repositorio: new RegistrosMemoria() });
    await expect(cofre.enviar(TENANT, EMP_A, "admin", PFX_AES, SENHA)).rejects.toMatchObject({ status: 503 });
    expect((await cofre.situacao(TENANT, EMP_A)).situacao).toBe("ausente");
  });

  it("guarda com envelope KMS, decifra só com o contexto da empresa e isola por empresa", async () => {
    const { cifra, chamadas } = kmsFalso();
    const repo = new RegistrosMemoria();
    const info = lerCertificadoA1(PFX_AES, SENHA);
    const agora = new Date(Date.parse(info.validoDe) + 86_400_000);
    const cofre = new ServicoCofreCertificados({ repositorio: repo, cifra, agora: () => agora });
    await cofre.enviar(TENANT, EMP_A, "admin", PFX_AES, SENHA, "11222333000181");
    expect(chamadas.some((u) => u.endsWith(":encrypt"))).toBe(true);
    const s = await cofre.situacao(TENANT, EMP_A);
    expect(s.situacao).toBe("valido");
    expect(JSON.stringify(s)).not.toContain(SENHA);
    const volta = await cofre.carregar(TENANT, EMP_A);
    expect(volta?.senha).toBe(SENHA);
    expect(volta?.pfx.equals(PFX_AES)).toBe(true);
    expect((await cofre.situacao(TENANT, EMP_B)).situacao).toBe("ausente");
    expect(await cofre.carregar(TENANT, EMP_B)).toBeNull();
    // O registro gravado não tem a senha nem o arquivo em claro.
    const bruto = await repo.transacao(TENANT, (tx) => tx.listar("fiscal_certificado_a1"));
    expect(JSON.stringify(bruto)).not.toContain(SENHA);
    expect(JSON.stringify(bruto)).not.toContain(PFX_AES.toString("base64").slice(0, 40));
  });

  it("CNPJ do certificado diferente do cadastrado é recusado", async () => {
    const { cifra } = kmsFalso();
    const info = lerCertificadoA1(PFX_AES, SENHA);
    const cofre = new ServicoCofreCertificados({
      repositorio: new RegistrosMemoria(),
      cifra,
      agora: () => new Date(Date.parse(info.validoDe) + 1000),
    });
    await expect(cofre.enviar(TENANT, EMP_A, "admin", PFX_AES, SENHA, "00000000000191")).rejects.toMatchObject({
      status: 422,
    });
  });

  it("alerta de vencimento nas faixas de 30, 15 e 7 dias", async () => {
    expect(ServicoCofreCertificados.faixaAlerta(45)).toBeNull();
    expect(ServicoCofreCertificados.faixaAlerta(30)).toBe(30);
    expect(ServicoCofreCertificados.faixaAlerta(16)).toBe(30);
    expect(ServicoCofreCertificados.faixaAlerta(15)).toBe(15);
    expect(ServicoCofreCertificados.faixaAlerta(7)).toBe(7);
    expect(ServicoCofreCertificados.faixaAlerta(0)).toBe(7);
    expect(ServicoCofreCertificados.faixaAlerta(-1)).toBe("vencido");
    const { cifra } = kmsFalso();
    const info = lerCertificadoA1(PFX_AES, SENHA);
    let agora = new Date(Date.parse(info.validoDe) + 1000);
    const cofre = new ServicoCofreCertificados({ repositorio: new RegistrosMemoria(), cifra, agora: () => agora });
    await cofre.enviar(TENANT, EMP_A, "admin", PFX_AES, SENHA);
    agora = new Date(Date.parse(info.validoAte) - 10 * 86_400_000 - 1000);
    const s = await cofre.situacao(TENANT, EMP_A);
    expect(s.situacao).toBe("vencendo");
    expect(s.alerta).toBe(15);
    expect((await cofre.fonteAlerta(TENANT, EMP_A))?.certificado.diasParaVencer).toBe(10);
  });
});
