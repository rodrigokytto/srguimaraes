import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  executarCarimboTempoIcpServidor,
  solicitarCarimboTempo,
  verificarCarimboTempoEAssinatura,
} from "./carimbo-tempo-icp.ts";

const hash = "a".repeat(64);

describe("evidência temporal da Construtora", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("registra horário interno sem declarar ICP mesmo com um PFX configurado", () => {
    vi.stubEnv("GUIMARAES_CERT_PFX_BASE64", "certificado-ficticio");
    vi.stubEnv("GUIMARAES_CERT_SENHA", "senha-ficticia");
    const resultado = executarCarimboTempoIcpServidor(hash, { minuta: "ficticia" });
    expect(resultado).toMatchObject({
      carimboTempoAplicado: false,
      certificadoIcpBrasilConfigurado: false,
      assinadoDigitalmente: false,
      verificacaoValida: false,
    });
    expect(resultado.tokenCarimboTempoDerBase64).toBeUndefined();
    expect(resultado.hashCadeiaEvidencia).toMatch(/^[a-f0-9]{64}$/);
  });

  it("recusa tokens e assinaturas sem confiança configurada", async () => {
    vi.stubEnv("NOSSA_GUIMARAES_ACT_CONFIANCA_PEM", undefined);
    await expect(verificarCarimboTempoEAssinatura(hash, "YWJj", "ZGVm")).resolves.toMatchObject({
      valido: false,
      carimboVerificado: false,
      assinaturaVerificada: false,
      dataHoraUtc: null,
    });
  });

  it("recusa token que não pode ser verificado criptograficamente", async () => {
    vi.stubEnv("NOSSA_GUIMARAES_ACT_CONFIANCA_PEM", "PEM inválido");
    await expect(verificarCarimboTempoEAssinatura(hash, "YWJj")).resolves.toMatchObject({
      valido: false,
      carimboVerificado: false,
    });
  });

  it("só aceita um token RFC 3161 assinado para o resumo e a confiança fornecidos", async () => {
    const dir = mkdtempSync(join(tmpdir(), "nossaguimaraes-act-teste-"));
    const cli = (...args: string[]) => execFileSync("openssl", args, { cwd: dir, stdio: "pipe" });
    try {
      cli(
        "req",
        "-x509",
        "-newkey",
        "rsa:2048",
        "-nodes",
        "-days",
        "1",
        "-subj",
        "/CN=Autoridade ficticia de teste",
        "-addext",
        "basicConstraints=critical,CA:FALSE",
        "-addext",
        "keyUsage=critical,digitalSignature",
        "-addext",
        "extendedKeyUsage=critical,timeStamping",
        "-keyout",
        "chave.pem",
        "-out",
        "certificado.pem",
      );
      writeFileSync(join(dir, "serial"), "01\n");
      writeFileSync(
        join(dir, "tsa.cnf"),
        [
          "[ tsa ]",
          "default_tsa = teste",
          "[ teste ]",
          "serial = serial",
          "signer_cert = certificado.pem",
          "signer_key = chave.pem",
          "signer_digest = sha256",
          "default_policy = 1.2.3.4.5",
          "digests = sha256",
          "ess_cert_id_alg = sha256",
          "ess_cert_id_chain = no",
          "",
        ].join("\n"),
      );
      cli("ts", "-query", "-sha256", "-digest", hash, "-cert", "-out", "consulta.tsq");
      cli("ts", "-reply", "-config", "tsa.cnf", "-queryfile", "consulta.tsq", "-token_out", "-out", "token.der");
      const token = readFileSync(join(dir, "token.der")).toString("base64");

      const confiancaPem = readFileSync(join(dir, "certificado.pem"), "utf8");
      const configuracao = { endpoint: "https://act.example.com/carimbo", confiancaPem, politicaOid: "1.2.3.4.5" };
      const responder: typeof fetch = async (_url, init) => {
        if (!init) throw new Error("Consulta ausente.");
        expect(init.method).toBe("POST");
        expect(new Headers(init.headers).get("content-type")).toBe("application/timestamp-query");
        writeFileSync(join(dir, "recebida.tsq"), init.body as Uint8Array);
        cli("ts", "-reply", "-config", "tsa.cnf", "-queryfile", "recebida.tsq", "-out", "resposta.tsr");
        return new Response(new Uint8Array(readFileSync(join(dir, "resposta.tsr"))), {
          headers: { "Content-Type": "application/timestamp-reply" },
        });
      };
      const emitido = await solicitarCarimboTempo(hash, configuracao, responder);
      expect(emitido).toMatchObject({ hashSha256Documento: hash, politicaCarimboOid: "1.2.3.4.5" });
      await expect(
        solicitarCarimboTempo(
          hash,
          configuracao,
          async () =>
            new Response(new Uint8Array(readFileSync(join(dir, "resposta.tsr"))), {
              headers: { "Content-Type": "application/timestamp-reply" },
            }),
        ),
      ).rejects.toThrow("Não foi possível obter e verificar o carimbo");

      vi.stubEnv("NOSSA_GUIMARAES_ACT_CONFIANCA_PEM", undefined);
      await expect(verificarCarimboTempoEAssinatura(hash, token)).resolves.toMatchObject({ carimboVerificado: false });
      vi.stubEnv("NOSSA_GUIMARAES_ACT_CONFIANCA_PEM", readFileSync(join(dir, "certificado.pem"), "utf8"));
      vi.stubEnv("NOSSA_GUIMARAES_ACT_POLITICA_OID", undefined);
      await expect(verificarCarimboTempoEAssinatura(hash, token)).resolves.toMatchObject({ carimboVerificado: false });
      vi.stubEnv("NOSSA_GUIMARAES_ACT_POLITICA_OID", "1.2.3.4.6");
      await expect(verificarCarimboTempoEAssinatura(hash, token)).resolves.toMatchObject({ carimboVerificado: false });
      vi.stubEnv("NOSSA_GUIMARAES_ACT_POLITICA_OID", configuracao.politicaOid);
      await expect(verificarCarimboTempoEAssinatura(hash, token)).resolves.toMatchObject({
        valido: true,
        carimboVerificado: true,
        assinaturaVerificada: false,
        dataHoraUtc: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
      });
      await expect(verificarCarimboTempoEAssinatura("b".repeat(64), token)).resolves.toMatchObject({
        carimboVerificado: false,
      });
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 30000);
});
