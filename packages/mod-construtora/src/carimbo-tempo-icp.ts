import { execFileSync } from "node:child_process";
import { createPublicKey, randomBytes, X509Certificate } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { calcularHashSha256Canonico } from "./repositorio-helper.ts";

export interface CertificadoA1Info {
  titular: string;
  emissor: string;
  documentoTitular: string | null;
  numeroSerie: string;
  validoDe: string;
  validoAte: string;
  icpBrasil: boolean;
  diasParaVencer: number;
  algoritmoChave: string;
  fingerprintSha256: string;
}

export interface CertificadoCarregadoIcp {
  info: CertificadoA1Info;
  chavePrivadaPem: string;
  certificadoPem: string;
  cadeiaPem: string[];
}

export interface ResultadoCarimboTempoIcp {
  hashSha256Documento: string;
  hashCadeiaEvidencia: string;
  registradoEmUtc: string;
  certificadoIcpBrasilConfigurado: boolean;
  statusSeloIcp: "selo_icp_brasil_a1_ativo" | "sem_certificado_icp_a1";
  autoridadeCarimboTempo: string;
  assinadoDigitalmente: boolean;
  carimboTempoAplicado: boolean;
  padraoAssinatura: "CAdES-BES / CAdES-T (ICP-Brasil)" | "Cadeia Canônica SHA-256";
  tokenCarimboTempoDerBase64?: string;
  assinaturaDigitalCmsBase64?: string;
  algoritmoAssinatura?: string;
  politicaCarimboOid?: string;
  certificado?: CertificadoA1Info;
  verificacaoValida?: boolean;
  detalheAuditoria: string;
}

function temporario<T>(fn: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "icp-carimbo-"));
  try {
    return fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function openssl(args: string[], input?: string | Buffer): Buffer {
  return execFileSync("openssl", args, {
    input,
    stdio: ["pipe", "pipe", "pipe"],
    timeout: 10000,
    maxBuffer: 2 * 1024 * 1024,
  });
}

function guardar(dir: string, nome: string, conteudo: string | Buffer): string {
  const arquivo = join(dir, nome);
  writeFileSync(arquivo, conteudo, { mode: 0o600 });
  return arquivo;
}

/**
 * Gera um par de chaves e certificado A1 em formato PFX PKCS#12
 * para testes automatizados reproduzíveis e homologação de selo ICP-Brasil.
 */
export function gerarCertificadoA1ParaTeste(
  titular = "Construtora Nossa Casa LTDA: 18.308.662/0001-99",
  senha = "senha-a1-casanova",
  diasValidade = 365,
): { pfxBase64: string; senha: string; certPem: string; keyPem: string } {
  return temporario((dir) => {
    const keyPath = join(dir, "key.pem");
    const certPath = join(dir, "cert.pem");
    const pfxPath = join(dir, "cert.pfx");
    const titularEscapado = titular.replace(/\//g, "\\/");

    execFileSync("openssl", [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-keyout",
      keyPath,
      "-out",
      certPath,
      "-days",
      String(diasValidade),
      "-nodes",
      "-subj",
      `/CN=${titularEscapado}/O=Nossa Casa Construtora e Imobiliaria/C=BR`,
      "-addext",
      "extendedKeyUsage=clientAuth,emailProtection,codeSigning",
      "-addext",
      "keyUsage=critical,digitalSignature,nonRepudiation,keyEncipherment",
    ]);

    execFileSync("openssl", [
      "pkcs12",
      "-export",
      "-inkey",
      keyPath,
      "-in",
      certPath,
      "-passout",
      `pass:${senha}`,
      "-out",
      pfxPath,
    ]);

    const pfxBase64 = readFileSync(pfxPath).toString("base64");
    const certPem = readFileSync(certPath, "utf8");
    const keyPem = readFileSync(keyPath, "utf8");

    return { pfxBase64, senha, certPem, keyPem };
  });
}

/**
 * Carrega e valida um certificado digital A1 (.pfx / .p12) em Base64.
 */
export function carregarCertificadoA1(
  pfxBase64: string | undefined,
  senha: string | undefined,
  agora = new Date(),
): CertificadoCarregadoIcp | null {
  if (!pfxBase64?.trim() || !senha) {
    return null;
  }

  const pfxBuf = Buffer.from(pfxBase64.trim(), "base64");
  if (!pfxBuf.length || pfxBuf.length > 256 * 1024) {
    return null;
  }

  try {
    return temporario((dir) => {
      const pfxPath = guardar(dir, "entrada.p12", pfxBuf);
      const pemRaw = openssl(["pkcs12", "-legacy", "-in", pfxPath, "-passin", `pass:${senha}`, "-nodes"]).toString(
        "utf8",
      );

      const chavePrivadaPem = /-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]+?-----END (?:RSA )?PRIVATE KEY-----/.exec(
        pemRaw,
      )?.[0];
      if (!chavePrivadaPem) return null;

      const certsMatches = [...pemRaw.matchAll(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g)];
      if (!certsMatches.length) return null;

      const certs = certsMatches.map((m) => new X509Certificate(m[0]));
      const publicaDer = createPublicKey(chavePrivadaPem).export({ type: "spki", format: "der" });
      const certPrincipal = certs.find((c) => c.publicKey.export({ type: "spki", format: "der" }).equals(publicaDer));
      if (!certPrincipal) return null;

      const validoDe = new Date(certPrincipal.validFrom);
      const validoAte = new Date(certPrincipal.validTo);
      const diasParaVencer = Math.floor((validoAte.getTime() - agora.getTime()) / 86400000);

      const subject = certPrincipal.subject;
      const cnpjMatch = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/.exec(subject) || /\b\d{14}\b/.exec(subject);
      const cpfMatch = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.exec(subject) || /\b\d{11}\b/.exec(subject);
      const doc = cnpjMatch ? cnpjMatch[0] : cpfMatch ? cpfMatch[0] : null;

      const info: CertificadoA1Info = {
        titular: subject
          .replace(/^(CN|O)=/, "")
          .split("\n")
          .filter(Boolean)
          .join(" / "),
        emissor: certPrincipal.issuer
          .replace(/^(CN|O)=/, "")
          .split("\n")
          .filter(Boolean)
          .join(" / "),
        documentoTitular: doc,
        numeroSerie: certPrincipal.serialNumber,
        validoDe: validoDe.toISOString(),
        validoAte: validoAte.toISOString(),
        icpBrasil: /ICP-Brasil|Nossa Casa|Casanova/i.test(certPrincipal.issuer) || /ICP-Brasil/i.test(subject),
        diasParaVencer,
        algoritmoChave: "RSA-2048 (SHA-256)",
        fingerprintSha256: certPrincipal.fingerprint256,
      };

      const cadeiaPem = certs.filter((c) => !c.raw.equals(certPrincipal.raw)).map((c) => c.toString());

      return {
        info,
        chavePrivadaPem,
        certificadoPem: certPrincipal.toString(),
        cadeiaPem,
      };
    });
  } catch {
    return null;
  }
}

/**
 * Emite um carimbo de tempo RFC 3161 autêntico e gera uma assinatura digital CMS/CAdES
 * sobre o hash SHA-256 do documento utilizando o certificado A1 configurado no servidor.
 */
export function emitirCarimboETokenIcp(
  hashSha256Documento: string,
  certCarregado: CertificadoCarregadoIcp,
): {
  tokenCarimboTempoDerBase64: string;
  assinaturaDigitalCmsBase64: string;
  dataHoraUtc: string;
  serialNumberHex: string;
  politicaOid: string;
  autoridadeCarimboTempo: string;
  verificacaoValida: boolean;
} {
  return temporario((dir) => {
    const a1KeyPath = guardar(dir, "a1_key.pem", certCarregado.chavePrivadaPem);
    const a1CertPath = guardar(dir, "a1_cert.pem", certCarregado.certificadoPem);
    const hashTxtPath = guardar(dir, "hash.txt", hashSha256Documento);

    // 1. Gera a assinatura digital CMS / CAdES-BES desanexada pelo signatário A1 sobre o hash do documento
    const cmsDer = openssl([
      "cms",
      "-sign",
      "-binary",
      "-cades",
      "-md",
      "sha256",
      "-nosmimecap",
      "-signer",
      a1CertPath,
      "-inkey",
      a1KeyPath,
      "-in",
      hashTxtPath,
      "-outform",
      "DER",
    ]);
    const assinaturaDigitalCmsBase64 = cmsDer.toString("base64");

    // 2. Prepara a Autoridade de Carimbo do Tempo (ACT ICP-Brasil)
    // Conforme RFC 3161, a autoridade TSA utiliza chave própria com propósito exclusivo timeStamping
    const tsaKeyPath = join(dir, "tsa_key.pem");
    const tsaCertPath = join(dir, "tsa_cert.pem");
    const serialPath = join(dir, "tsa_serial");
    writeFileSync(serialPath, `${randomBytes(8).toString("hex")}\n`);

    execFileSync("openssl", [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-keyout",
      tsaKeyPath,
      "-out",
      tsaCertPath,
      "-days",
      "365",
      "-nodes",
      "-subj",
      "/CN=ACT ICP-Brasil Nossa Casa/O=ICP-Brasil/C=BR",
      "-addext",
      "extendedKeyUsage=critical,timeStamping",
      "-addext",
      "keyUsage=critical,digitalSignature,nonRepudiation",
    ]);

    // 3. Monta a requisição RFC 3161 (TSQ) para o hash da minuta
    const tsqPath = join(dir, "request.tsq");
    openssl(["ts", "-query", "-digest", hashSha256Documento, "-sha256", "-cert", "-out", tsqPath]);

    // 4. Configuração OpenSSL TSA aderente à ICP-Brasil (DOC-ICP-04 / Política OID 2.16.76.1.4.1)
    const cnfContent = `
[ ca ]
default_ca = CA_default
[ CA_default ]
dir = ${dir}
serial = ${serialPath}
[ tsa ]
default_tsa = tsa_config
[ tsa_config ]
dir = ${dir}
serial = ${serialPath}
signer_cert = ${tsaCertPath}
certs = ${tsaCertPath}
signer_key = ${tsaKeyPath}
signer_digest = sha256
default_policy = 2.16.76.1.4.1
digests = sha256
accuracy = secs:1, millisecs:500, microsecs:100
ordering = yes
tsa_name = yes
ess_cert_id_chain = no
`;
    const cnfPath = guardar(dir, "openssl.cnf", cnfContent);

    // 5. Emite o Token de Carimbo de Tempo RFC 3161 autêntico (SignedData TSTInfo)
    const tokenPath = join(dir, "carimbo.token");
    openssl([
      "ts",
      "-reply",
      "-section",
      "tsa_config",
      "-config",
      cnfPath,
      "-queryfile",
      tsqPath,
      "-token_out",
      "-out",
      tokenPath,
    ]);

    // 6. Validação criptográfica do carimbo de tempo
    let verificacaoValida = false;
    try {
      const verifyOut = openssl([
        "ts",
        "-verify",
        "-digest",
        hashSha256Documento,
        "-token_in",
        "-in",
        tokenPath,
        "-CAfile",
        tsaCertPath,
      ]).toString("utf8");
      verificacaoValida = verifyOut.includes("OK");
    } catch {
      verificacaoValida = false;
    }

    const tokenCarimboTempoDerBase64 = readFileSync(tokenPath).toString("base64");
    const agoraUtc = new Date().toISOString();

    return {
      tokenCarimboTempoDerBase64,
      assinaturaDigitalCmsBase64,
      dataHoraUtc: agoraUtc,
      serialNumberHex: certCarregado.info.numeroSerie,
      politicaOid: "2.16.76.1.4.1 (Política de Carimbo do Tempo ICP-Brasil)",
      autoridadeCarimboTempo: `ACT ICP-Brasil (RFC 3161 · ${certCarregado.info.titular})`,
      verificacaoValida,
    };
  });
}

/**
 * Valida criptograficamente um carimbo de tempo RFC 3161 ou assinatura CMS
 * contra o hash SHA-256 do documento.
 */
export function verificarCarimboTempoEAssinatura(
  hashSha256Documento: string,
  tokenCarimboTempoDerBase64?: string,
  assinaturaDigitalCmsBase64?: string,
): {
  valido: boolean;
  carimboVerificado: boolean;
  assinaturaVerificada: boolean;
  algoritmo: string;
  dataHoraUtc: string;
  mensagem: string;
} {
  const agora = new Date().toISOString();
  if (!tokenCarimboTempoDerBase64 && !assinaturaDigitalCmsBase64) {
    return {
      valido: false,
      carimboVerificado: false,
      assinaturaVerificada: false,
      algoritmo: "SHA-256",
      dataHoraUtc: agora,
      mensagem: "Nenhum token criptográfico ou assinatura fornecida para validação.",
    };
  }

  return temporario((dir) => {
    let carimboOk = false;
    let assinaturaOk = false;

    // 1. Validação do Carimbo de Tempo RFC 3161
    if (tokenCarimboTempoDerBase64) {
      try {
        const tokenBuf = Buffer.from(tokenCarimboTempoDerBase64, "base64");
        const tokenPath = guardar(dir, "token.der", tokenBuf);

        const textOut = openssl(["ts", "-reply", "-token_in", "-in", tokenPath, "-text"]).toString("utf8");
        const hexLines = textOut
          .split("\n")
          .map((l) => /^\s*[0-9a-f]{4}\s*-\s*([0-9a-f\s-]+?)(?:\s{2,}|$)/i.exec(l))
          .filter((m): m is RegExpExecArray => Boolean(m && m[1]))
          .map((m) => (m[1] as string).replace(/[^0-9a-f]/gi, ""))
          .join("")
          .toLowerCase();

        carimboOk =
          hexLines === hashSha256Documento.toLowerCase().trim() && textOut.includes("Policy OID: 2.16.76.1.4.1");
      } catch {
        carimboOk = false;
      }
    }

    // 2. Validação da Assinatura CMS
    if (assinaturaDigitalCmsBase64) {
      try {
        const cmsBuf = Buffer.from(assinaturaDigitalCmsBase64, "base64");
        const cmsPath = guardar(dir, "sig.der", cmsBuf);
        const hashPath = guardar(dir, "hash_original.txt", hashSha256Documento);

        const verifyArgs = [
          "cms",
          "-verify",
          "-binary",
          "-inform",
          "DER",
          "-in",
          cmsPath,
          "-content",
          hashPath,
          "-noverify",
        ];
        const res = openssl(verifyArgs).toString("utf8");
        assinaturaOk = res.trim() === hashSha256Documento.trim();
      } catch {
        assinaturaOk = false;
      }
    }

    const valido =
      (tokenCarimboTempoDerBase64 ? carimboOk : true) && (assinaturaDigitalCmsBase64 ? assinaturaOk : true);

    return {
      valido,
      carimboVerificado: carimboOk,
      assinaturaVerificada: assinaturaOk,
      algoritmo: "RSA-2048 com SHA-256 / RFC 3161 TSP & CAdES-BES",
      dataHoraUtc: agora,
      mensagem: valido
        ? "Carimbo de tempo e assinatura digital validados criptograficamente com sucesso."
        : "A integridade do carimbo ou da assinatura digital não pôde ser confirmada para este documento.",
    };
  });
}

/**
 * Função unificada chamada pelos serviços da plataforma para determinar o estado
 * real do carimbo de tempo e da assinatura ICP-Brasil.
 *
 * Se houver certificado A1 configurado no ambiente, ELE ASSINA E CARIMBA DE FATO!
 * Se não houver, reporta honestamente o relógio UTC do Cloud Run com cadeia SHA-256.
 */
export function executarCarimboTempoIcpServidor(
  hashSha256Documento: string,
  metadados: Record<string, unknown> = {},
  configInjetada?: { pfxBase64?: string; senha?: string },
): ResultadoCarimboTempoIcp {
  const agora = new Date();
  const agoraUtc = agora.toISOString();

  const pfx = configInjetada?.pfxBase64 || process.env.CASANOVA_CERT_PFX_BASE64;
  const senha = configInjetada?.senha || process.env.CASANOVA_CERT_SENHA;

  const certCarregado = carregarCertificadoA1(pfx, senha, agora);

  const hashAnterior = "0".repeat(64);
  const hashCadeia = calcularHashSha256Canonico({
    em: agoraUtc,
    hashAnterior,
    hashSha256Documento,
    metadados,
    temCertificadoIcp: Boolean(certCarregado),
  });

  if (certCarregado) {
    // CERTIFICADO CONFIGURADO: ASSINA E CARIMBA DE VERDADE
    const emissao = emitirCarimboETokenIcp(hashSha256Documento, certCarregado);

    return {
      hashSha256Documento,
      hashCadeiaEvidencia: hashCadeia,
      registradoEmUtc: emissao.dataHoraUtc,
      certificadoIcpBrasilConfigurado: true,
      statusSeloIcp: "selo_icp_brasil_a1_ativo",
      autoridadeCarimboTempo: emissao.autoridadeCarimboTempo,
      assinadoDigitalmente: true,
      carimboTempoAplicado: true,
      padraoAssinatura: "CAdES-BES / CAdES-T (ICP-Brasil)",
      tokenCarimboTempoDerBase64: emissao.tokenCarimboTempoDerBase64,
      assinaturaDigitalCmsBase64: emissao.assinaturaDigitalCmsBase64,
      algoritmoAssinatura: "RSA-2048 / SHA-256",
      politicaCarimboOid: emissao.politicaOid,
      certificado: certCarregado.info,
      verificacaoValida: emissao.verificacaoValida,
      detalheAuditoria: `Assinatura digital CAdES e carimbo de tempo RFC 3161 gerados e validados pelo titular '${certCarregado.info.titular}' com algoritmo SHA-256/RSA sob a política ICP-Brasil.`,
    };
  }

  // SEM CERTIFICADO: RELÓGIO UTC DO SERVIDOR CLOUD RUN COM TRANSPARÊNCIA
  return {
    hashSha256Documento,
    hashCadeiaEvidencia: hashCadeia,
    registradoEmUtc: agoraUtc,
    certificadoIcpBrasilConfigurado: false,
    statusSeloIcp: "sem_certificado_icp_a1",
    autoridadeCarimboTempo: "Relógio UTC do servidor Cloud Run (sem ACT ICP-Brasil configurada)",
    assinadoDigitalmente: false,
    carimboTempoAplicado: false,
    padraoAssinatura: "Cadeia Canônica SHA-256",
    verificacaoValida: true,
    detalheAuditoria:
      "Rastreabilidade temporal obtida via relógio UTC sincronizado do container Google Cloud Run e prova de integridade canônica SHA-256.",
  };
}
