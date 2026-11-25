import { describe, expect, it } from "vitest";
import { verificarCadeiaIcp } from "./cadeia-icp.ts";
import { carregarCertificado, certificadoPermiteAssinar, gerarCertificadoTeste } from "./selo-icp.ts";

describe("confiança da cadeia ICP", () => {
  it("não confia em certificado autoassinado mesmo com nome ICP-Brasil e indicador adulterado", () => {
    const agora = new Date("2026-10-29T15:00:00Z");
    const c = carregarCertificado(gerarCertificadoTeste("ICP-Brasil", "teste", agora), "teste", agora);
    c.info.icpBrasil = true;
    expect(verificarCadeiaIcp(c, agora)).toBe(false);
  });
});

it("confere uma cadeia de laboratório sem incluí-la entre as raízes ICP confiáveis", async () => {
  const { execFileSync } = await import("node:child_process");
  const { generateKeyPairSync } = await import("node:crypto");
  const { mkdtempSync, rmSync, writeFileSync, readFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { conferirCadeiaCriptografica } = await import("./cadeia-icp.ts");
  const dir = mkdtempSync(join(tmpdir(), "cadeia-ficticia-"));
  const arquivo = (nome: string, conteudo: string) => {
    const p = join(dir, nome);
    writeFileSync(p, conteudo, { mode: 0o600 });
    return p;
  };
  const executar = (args: string[], input?: string) =>
    execFileSync("openssl", args, { input, stdio: ["pipe", "pipe", "pipe"], timeout: 5000 });
  const chave = () =>
    generateKeyPairSync("rsa", {
      modulusLength: 2048,
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
      publicKeyEncoding: { type: "spki", format: "pem" },
    }).privateKey;
  try {
    const rootKey = arquivo("raiz.key", chave()),
      rootCert = join(dir, "raiz.pem");
    executar([
      "req",
      "-new",
      "-x509",
      "-key",
      rootKey,
      "-subj",
      "/CN=Raiz FICTICIA sem confianca ICP",
      "-days",
      "30",
      "-addext",
      "basicConstraints=critical,CA:TRUE,pathlen:0",
      "-addext",
      "keyUsage=critical,keyCertSign,cRLSign",
      "-out",
      rootCert,
    ]);
    const leafKey = arquivo("titular.key", chave()),
      csr = join(dir, "titular.csr"),
      leafCert = join(dir, "titular.pem");
    executar(["req", "-new", "-key", leafKey, "-subj", "/CN=Empresa ficticia", "-out", csr]);
    const ext = arquivo(
      "ext",
      "basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,nonRepudiation\nsubjectAltName=otherName:2.16.76.1.3.3;UTF8:00000000000000\ncertificatePolicies=2.16.76.1.2.1.1\n",
    );
    executar([
      "x509",
      "-req",
      "-in",
      csr,
      "-CA",
      rootCert,
      "-CAkey",
      rootKey,
      "-CAcreateserial",
      "-days",
      "20",
      "-extfile",
      ext,
      "-out",
      leafCert,
    ]);
    const pfx = join(dir, "teste.p12");
    executar(
      [
        "pkcs12",
        "-export",
        "-inkey",
        leafKey,
        "-in",
        leafCert,
        "-certfile",
        rootCert,
        "-passout",
        "stdin",
        "-out",
        pfx,
      ],
      "teste-ficticio\n",
    );
    const agora = new Date();
    const c = carregarCertificado(readFileSync(pfx).toString("base64"), "teste-ficticio", agora);
    expect(c.info.documentoTitular).toBe("00000000000000");
    expect(certificadoPermiteAssinar(c.certificado)).toBe(true);
    expect(conferirCadeiaCriptografica(c, c.cadeia[0]!, agora)).toBe(true);
    expect(conferirCadeiaCriptografica(c, c.cadeia[0]!, new Date("2100-01-01T00:00:00Z"))).toBe(false);
    expect(verificarCadeiaIcp(c, agora)).toBe(false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}, 20000);
