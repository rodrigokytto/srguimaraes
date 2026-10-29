/**
 * Selo ICP-Brasil do PDF assinado (PAdES baseline B, subfiltro ETSI.CAdES.detached).
 *
 * Quem sela é a imobiliária, com o próprio certificado e-CNPJ A1 (ICP-Brasil), guardado no Secret Manager:
 *   DOCUMENTOS_CERT_P12_B64  arquivo .pfx/.p12 em base64
 *   DOCUMENTOS_CERT_SENHA    senha do arquivo
 * O PFX, a senha e a chave privada nunca vão para log, banco, resposta de API ou evento.
 *
 * A assinatura CMS leva os atributos assinados do CAdES-BES: tipo de conteúdo, resumo, hora da assinatura e
 * signing-certificate-v2 (RFC 5035), exigido pelo PAdES. O documento pode ser conferido no validador oficial
 * (validar.iti.gov.br). Cada pessoa que assina pelo sistema faz assinatura eletrônica avançada (Lei 14.063/2020,
 * art. 4º, II); o selo ICP-Brasil da imobiliária garante a integridade do arquivo final e a autoria do envio.
 */
import { createHash } from "node:crypto";
import { pdflibAddPlaceholder } from "@signpdf/placeholder-pdf-lib";
import { Signer, SignPdf } from "@signpdf/signpdf";
import forge from "node-forge";
import { PDFDocument } from "pdf-lib";

const asn1 = forge.asn1;
const OID_SIGNING_CERT_V2 = "1.2.840.113549.1.9.16.2.47";
const OID_CNPJ_ICP = "2.16.76.1.3.3";
const OID_CPF_ICP = "2.16.76.1.3.1";

export class ErroCertificado extends Error {
  readonly codigo: "nao_configurado" | "senha_ou_formato" | "sem_chave" | "vencido" | "ainda_nao_valido";
  constructor(mensagem: string, codigo: ErroCertificado["codigo"]) {
    super(mensagem);
    this.codigo = codigo;
    this.name = "ErroCertificado";
  }
}

export interface InfoCertificado {
  titular: string;
  emissor: string;
  /** CNPJ ou CPF do titular extraído das extensões ICP-Brasil (quando presentes). */
  documentoTitular: string | null;
  numeroSerie: string;
  validoDe: string;
  validoAte: string;
  /** Cadeia termina numa AC com "ICP-Brasil" no nome (conferência de nome; a validação plena é do ITI). */
  icpBrasil: boolean;
  diasParaVencer: number;
}

export interface CertificadoCarregado {
  info: InfoCertificado;
  chave: forge.pki.rsa.PrivateKey;
  certificado: forge.pki.Certificate;
  cadeia: forge.pki.Certificate[];
}

const nome = (attrs: forge.pki.CertificateField[]) =>
  attrs
    .filter((a) => a.shortName === "CN" || a.shortName === "O")
    .map((a) => String(a.value))
    .join(" / ");

/** Documento ICP-Brasil gravado no subjectAltName (otherName): CNPJ (2.16.76.1.3.3) ou CPF dentro de 2.16.76.1.3.1. */
function documentoIcp(cert: forge.pki.Certificate): string | null {
  const ext = cert.getExtension("subjectAltName") as { value?: string } | undefined;
  if (!ext?.value) return null;
  try {
    const bruto = asn1.fromDer(ext.value);
    for (const nomeAlt of (bruto.value as forge.asn1.Asn1[]) ?? []) {
      const partes = nomeAlt.value as forge.asn1.Asn1[];
      if (!Array.isArray(partes) || partes.length < 2) continue;
      const oid = asn1.derToOid(partes[0]?.value as string);
      if (oid === OID_CNPJ_ICP) {
        const m = /(\d{14})/.exec(textoAsn1(partes[1]));
        if (m) return m[1] ?? null;
      }
      if (oid === OID_CPF_ICP) {
        // Data de nascimento (8) + CPF (11) + ...
        const t = textoAsn1(partes[1]);
        if (/^\d{19}/.test(t)) return t.slice(8, 19);
      }
    }
  } catch {
    return null;
  }
  return null;
}
function textoAsn1(no: forge.asn1.Asn1 | undefined): string {
  if (!no) return "";
  if (typeof no.value === "string") return no.value;
  return (no.value as forge.asn1.Asn1[]).map(textoAsn1).join("");
}

/** Abre o PFX (aceita também os formatos antigos RC2/3DES que o OpenSSL 3 recusa). */
export function carregarCertificado(pfxBase64: string | undefined, senha: string | undefined, agora = new Date()) {
  if (!pfxBase64?.trim() || !senha)
    throw new ErroCertificado(
      "Certificado ICP-Brasil não configurado (DOCUMENTOS_CERT_P12_B64 e DOCUMENTOS_CERT_SENHA).",
      "nao_configurado",
    );
  let p12: forge.pkcs12.Pkcs12Pfx;
  try {
    const der = forge.util.decode64(pfxBase64.trim());
    p12 = forge.pkcs12.pkcs12FromAsn1(asn1.fromDer(der), false, senha);
  } catch {
    throw new ErroCertificado("Não foi possível abrir o certificado: senha ou formato inválido.", "senha_ou_formato");
  }
  const oidChaveCifrada = forge.pki.oids.pkcs8ShroudedKeyBag as string;
  const oidChave = forge.pki.oids.keyBag as string;
  const oidCert = forge.pki.oids.certBag as string;
  const chaves: forge.pkcs12.Bag[] = [
    ...(p12.getBags({ bagType: oidChaveCifrada })[oidChaveCifrada] ?? []),
    ...(p12.getBags({ bagType: oidChave })[oidChave] ?? []),
  ];
  const chave = chaves.find((b) => b.key)?.key as forge.pki.rsa.PrivateKey | undefined;
  if (!chave) throw new ErroCertificado("O arquivo não tem chave privada.", "sem_chave");
  const certs = (p12.getBags({ bagType: oidCert })[oidCert] ?? [])
    .map((b: forge.pkcs12.Bag) => b.cert)
    .filter((c): c is forge.pki.Certificate => !!c);
  // O certificado do titular é o que tem a mesma chave pública da chave privada.
  const certificado = certs.find(
    (c: forge.pki.Certificate) =>
      (c.publicKey as forge.pki.rsa.PublicKey).n.compareTo((chave as forge.pki.rsa.PrivateKey).n) === 0,
  );
  if (!certificado) throw new ErroCertificado("O arquivo não tem o certificado da chave privada.", "sem_chave");
  const validoDe = certificado.validity.notBefore;
  const validoAte = certificado.validity.notAfter;
  if (agora < validoDe) throw new ErroCertificado("Certificado ainda não é válido.", "ainda_nao_valido");
  if (agora > validoAte) throw new ErroCertificado("Certificado vencido.", "vencido");
  const cadeia = certs.filter((c: forge.pki.Certificate) => c !== certificado);
  const icpBrasil = [certificado, ...cadeia].some((c: forge.pki.Certificate) =>
    c.issuer.attributes.some((a: forge.pki.CertificateField) => /ICP-Brasil/i.test(String(a.value))),
  );
  const info: InfoCertificado = {
    titular: nome(certificado.subject.attributes),
    emissor: nome(certificado.issuer.attributes),
    documentoTitular: documentoIcp(certificado),
    numeroSerie: certificado.serialNumber,
    validoDe: validoDe.toISOString(),
    validoAte: validoAte.toISOString(),
    icpBrasil,
    diasParaVencer: Math.floor((validoAte.getTime() - agora.getTime()) / 86_400_000),
  };
  return { info, chave, certificado, cadeia } satisfies CertificadoCarregado;
}

/** Assinante CMS (CAdES-BES) com signing-certificate-v2, montado sobre o node-forge. */
class AssinanteCades extends Signer {
  private readonly c: CertificadoCarregado;
  constructor(c: CertificadoCarregado) {
    super();
    this.c = c;
  }
  async sign(conteudo: Buffer, hora?: Date): Promise<Buffer> {
    const { chave, certificado, cadeia } = this.c;
    const quando = hora ?? new Date();
    const resumo = createHash("sha256").update(conteudo).digest();
    const certDer = asn1.toDer(forge.pki.certificateToAsn1(certificado)).getBytes();
    const hashCert = forge.md.sha256.create().update(certDer).digest().getBytes();
    const emissorAsn1 = forge.pki.distinguishedNameToAsn1(certificado.issuer);
    const serie = forge.util.hexToBytes(
      certificado.serialNumber.length % 2 ? `0${certificado.serialNumber}` : certificado.serialNumber,
    );
    const seq = (v: forge.asn1.Asn1[]) => asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SEQUENCE, true, v);
    const set = (v: forge.asn1.Asn1[]) => asn1.create(asn1.Class.UNIVERSAL, asn1.Type.SET, true, v);
    const oid = (o: string) => asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OID, false, asn1.oidToDer(o).getBytes());
    const octetos = (b: string) => asn1.create(asn1.Class.UNIVERSAL, asn1.Type.OCTETSTRING, false, b);
    const inteiro = (b: string) => asn1.create(asn1.Class.UNIVERSAL, asn1.Type.INTEGER, false, b);
    const atributo = (o: string, valor: forge.asn1.Asn1) => seq([oid(o), set([valor])]);
    const utc = asn1.create(asn1.Class.UNIVERSAL, asn1.Type.UTCTIME, false, asn1.dateToUtcTime(quando));
    // ESSCertIDv2 com SHA-256 (algoritmo padrão: pode ser omitido) e IssuerSerial.
    const issuerSerial = seq([seq([asn1.create(asn1.Class.CONTEXT_SPECIFIC, 4, true, [emissorAsn1])]), inteiro(serie)]);
    const signingCertV2 = seq([seq([seq([octetos(hashCert), issuerSerial])])]);
    const atributos = [
      atributo(forge.pki.oids.contentType as string, oid(forge.pki.oids.data as string)),
      atributo(forge.pki.oids.signingTime as string, utc),
      atributo(forge.pki.oids.messageDigest as string, octetos(resumo.toString("binary"))),
      atributo(OID_SIGNING_CERT_V2, signingCertV2),
    ];
    // Assina o DER do SET de atributos (RFC 5652, 5.4).
    const derAtributos = asn1.toDer(set(atributos)).getBytes();
    const md = forge.md.sha256.create().update(derAtributos);
    const assinatura = chave.sign(md);
    const algSha256 = seq([
      oid(forge.pki.oids.sha256 as string),
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, ""),
    ]);
    const algRsa = seq([
      oid(forge.pki.oids.rsaEncryption as string),
      asn1.create(asn1.Class.UNIVERSAL, asn1.Type.NULL, false, ""),
    ]);
    const signerInfo = seq([
      inteiro(String.fromCharCode(1)),
      seq([emissorAsn1, inteiro(serie)]),
      algSha256,
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, atributos),
      algRsa,
      octetos(assinatura),
    ]);
    const certificados = [certificado, ...cadeia].map((c) => forge.pki.certificateToAsn1(c));
    const signedData = seq([
      inteiro(String.fromCharCode(1)),
      set([algSha256]),
      seq([oid(forge.pki.oids.data as string)]),
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, certificados),
      set([signerInfo]),
    ]);
    const contentInfo = seq([
      oid(forge.pki.oids.signedData as string),
      asn1.create(asn1.Class.CONTEXT_SPECIFIC, 0, true, [signedData]),
    ]);
    return Buffer.from(asn1.toDer(contentInfo).getBytes(), "binary");
  }
}

/**
 * Sela o PDF com o certificado da imobiliária: assinatura PAdES (ETSI.CAdES.detached) no arquivo inteiro.
 * Qualquer alteração posterior aparece no validador (conteúdo fora da faixa assinada).
 */
export async function selarPdf(
  pdf: Uint8Array,
  c: CertificadoCarregado,
  dados: { motivo: string; local: string; contato: string; quando?: Date },
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  pdflibAddPlaceholder({
    pdfDoc: doc,
    reason: dados.motivo,
    contactInfo: dados.contato,
    name: c.info.titular,
    location: dados.local,
    signingTime: dados.quando,
    signatureLength: 16_384,
    subFilter: "ETSI.CAdES.detached",
    appName: "Plataforma do grupo",
  });
  const comEspaco = Buffer.from(await doc.save({ useObjectStreams: false }));
  const assinado = await new SignPdf().sign(comEspaco, new AssinanteCades(c), dados.quando);
  return new Uint8Array(assinado);
}

/** Para testes e homologação: certificado autoassinado (NÃO é ICP-Brasil) em PFX base64. */
export function gerarCertificadoTeste(titular: string, senha: string, agora = new Date()) {
  const par = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  cert.publicKey = par.publicKey;
  cert.serialNumber = "01a2b3";
  cert.validity.notBefore = new Date(agora.getTime() - 86_400_000);
  cert.validity.notAfter = new Date(agora.getTime() + 365 * 86_400_000);
  const attrs = [
    { shortName: "CN", value: titular },
    { shortName: "O", value: "Teste (sem validade jurídica)" },
  ];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.setExtensions([{ name: "keyUsage", digitalSignature: true, nonRepudiation: true }]);
  cert.sign(par.privateKey, forge.md.sha256.create());
  const p12 = forge.pkcs12.toPkcs12Asn1(par.privateKey, [cert], senha, { algorithm: "3des" });
  return forge.util.encode64(asn1.toDer(p12).getBytes());
}
