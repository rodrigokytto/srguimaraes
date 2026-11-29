import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  derInteiro,
  derOctetos,
  derOid,
  derSequencia,
  derTempoGeneralizado,
  derTlv,
  lerConfiguracaoAct,
  lerTimeStampResp,
  montarTimeStampReq,
  solicitarCarimboRfc3161,
} from "./carimbo-tempo-rfc3161.ts";

const hash = createHash("sha256").update("conteúdo sintético de teste").digest("hex");
const nonceFixo = Buffer.from("8f00112233445566778899aabbccddee", "hex");

/** TimeStampResp sintético (assinatura vazia), suficiente para exercitar o leitor e as conferências. */
function respostaSintetica(opcoes: { status?: number; resumo?: string; nonce?: Buffer; semToken?: boolean }) {
  const statusInfo = derSequencia(derInteiro(opcoes.status ?? 0));
  if (opcoes.semToken) return derSequencia(statusInfo);
  const tst = derSequencia(
    derInteiro(1),
    derOid("1.2.3.4.1"),
    derSequencia(
      derSequencia(derOid("2.16.840.1.101.3.4.2.1"), Buffer.from([5, 0])),
      derOctetos(Buffer.from(opcoes.resumo ?? hash, "hex")),
    ),
    derInteiro(Buffer.from("0abc", "hex")),
    derTempoGeneralizado(new Date("2026-11-28T10:00:00Z")),
    derInteiro(opcoes.nonce ?? nonceFixo),
  );
  const signedData = derSequencia(
    derInteiro(3),
    derTlv(0x31, Buffer.alloc(0)),
    derSequencia(derOid("1.2.840.113549.1.9.16.1.4"), derTlv(0xa0, derOctetos(tst))),
    derTlv(0x31, Buffer.alloc(0)),
  );
  const token = derSequencia(derOid("1.2.840.113549.1.7.2"), derTlv(0xa0, signedData));
  return derSequencia(statusInfo, token);
}

const responder =
  (corpo: Buffer, tipo = "application/timestamp-reply", status = 200): typeof fetch =>
  async () =>
    new Response(new Uint8Array(corpo), { status, headers: { "content-type": tipo } });

const CONFIG = { url: "https://act.exemplo.test/tsr" };

describe("cliente RFC 3161 (DER manual, SHA-256)", () => {
  it("sem ACT_URL não há ACT configurada", () => {
    expect(lerConfiguracaoAct({})).toBeNull();
    expect(lerConfiguracaoAct({ ACT_URL: " https://freetsa.org/tsr " })).toEqual({ url: "https://freetsa.org/tsr" });
  });

  it("aceita resposta concedida com o mesmo resumo e nonce, sem rotular ICP-Brasil", async () => {
    const r = await solicitarCarimboRfc3161(hash, CONFIG, responder(respostaSintetica({})), () => nonceFixo);
    expect(r).toMatchObject({
      padrao: "RFC 3161",
      act: "act.exemplo.test",
      hashSha256: hash,
      dataHoraUtc: "2026-11-28T10:00:00.000Z",
      politicaOid: "1.2.3.4.1",
      numeroSerie: "0abc",
      assinaturaVerificada: false,
      icpBrasil: false,
    });
    expect(Buffer.from(r.tokenDerBase64, "base64")[0]).toBe(0x30);
  });

  it("recusa status de rejeição, resumo trocado, nonce trocado, tipo errado e http", async () => {
    await expect(
      solicitarCarimboRfc3161(
        hash,
        CONFIG,
        responder(respostaSintetica({ status: 2, semToken: true })),
        () => nonceFixo,
      ),
    ).rejects.toThrow(/recusou/);
    await expect(
      solicitarCarimboRfc3161(hash, CONFIG, responder(respostaSintetica({ resumo: "00".repeat(32) })), () => nonceFixo),
    ).rejects.toThrow(/não corresponde/);
    await expect(
      solicitarCarimboRfc3161(hash, CONFIG, responder(respostaSintetica({ nonce: Buffer.from([1]) })), () => nonceFixo),
    ).rejects.toThrow(/nonce/);
    await expect(
      solicitarCarimboRfc3161(hash, CONFIG, responder(Buffer.from("<html>"), "text/html"), () => nonceFixo),
    ).rejects.toThrow(/não devolveu/);
    await expect(
      solicitarCarimboRfc3161(hash, { url: "http://act.exemplo.test/" }, responder(Buffer.alloc(0))),
    ).rejects.toThrow(/https/);
  });
});

let opensslDisponivel = true;
try {
  execFileSync("openssl", ["version"], { stdio: "ignore" });
} catch {
  opensslDisponivel = false;
}

describe.skipIf(!opensslDisponivel)("conformidade com o OpenSSL (TSA local, sem rede)", () => {
  let dir = "";
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), "rfc3161-teste-"));
    writeFileSync(
      join(dir, "tsa.cnf"),
      [
        "[ req ]",
        "distinguished_name = dn",
        "prompt = no",
        "[ dn ]",
        "CN = ACT de teste local",
        "[ ext ]",
        "basicConstraints = critical,CA:false",
        "keyUsage = critical,digitalSignature",
        "extendedKeyUsage = critical,timeStamping",
        "[ tsa ]",
        "default_tsa = tsa_teste",
        "[ tsa_teste ]",
        `dir = ${dir}`,
        "serial = $dir/serial",
        "signer_digest = sha256",
        "default_policy = 1.2.3.4.1",
        "digests = sha256",
        "accuracy = secs:1",
        "ess_cert_id_alg = sha256",
        "",
      ].join("\n"),
    );
    writeFileSync(join(dir, "serial"), "01\n");
    execFileSync(
      "openssl",
      [
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-keyout",
        join(dir, "tsa.key"),
        "-out",
        join(dir, "tsa.crt"),
        "-days",
        "2",
        "-config",
        join(dir, "tsa.cnf"),
        "-extensions",
        "ext",
      ],
      { stdio: "ignore" },
    );
  });
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  const tsaLocal: typeof fetch = async (_url, init) => {
    const consulta = join(dir, "consulta.tsq");
    writeFileSync(consulta, Buffer.from((init?.body as Uint8Array) ?? new Uint8Array()));
    execFileSync(
      "openssl",
      [
        "ts",
        "-reply",
        "-config",
        join(dir, "tsa.cnf"),
        "-queryfile",
        consulta,
        "-signer",
        join(dir, "tsa.crt"),
        "-inkey",
        join(dir, "tsa.key"),
        "-out",
        join(dir, "resposta.tsr"),
      ],
      { stdio: "ignore" },
    );
    return new Response(new Uint8Array(readFileSync(join(dir, "resposta.tsr"))), {
      headers: { "content-type": "application/timestamp-reply" },
    });
  };

  it("o OpenSSL lê o TimeStampReq montado (SHA-256, nonce e certReq)", () => {
    const arquivo = join(dir, "pedido.tsq");
    writeFileSync(arquivo, montarTimeStampReq(hash, nonceFixo));
    const texto = execFileSync("openssl", ["ts", "-query", "-in", arquivo, "-text"]).toString();
    expect(texto).toMatch(/Hash Algorithm: sha256/);
    expect(texto).toMatch(/Certificate required: yes/);
    expect(texto.replace(/\s|:|-/g, "").toLowerCase()).toContain(hash.slice(0, 32));
  });

  it("lê a resposta de uma TSA real (OpenSSL) e o token é verificável contra o certificado", async () => {
    const r = await solicitarCarimboRfc3161(hash, CONFIG, tsaLocal);
    expect(r.politicaOid).toBe("1.2.3.4.1");
    expect(r.hashSha256).toBe(hash);
    expect(Math.abs(Date.parse(r.dataHoraUtc) - Date.now())).toBeLessThan(120_000);
    const token = join(dir, "token.der");
    writeFileSync(token, Buffer.from(r.tokenDerBase64, "base64"));
    const saida = execFileSync("openssl", [
      "ts",
      "-verify",
      "-token_in",
      "-in",
      token,
      "-digest",
      hash,
      "-CAfile",
      join(dir, "tsa.crt"),
      "-partial_chain",
    ]).toString();
    expect(saida).toMatch(/Verification: OK/);
    expect(lerTimeStampResp(readFileSync(join(dir, "resposta.tsr"))).status).toBe(0);
  });
});
