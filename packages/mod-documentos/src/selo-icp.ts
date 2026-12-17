/** Assinatura CMS/CAdES da empresa com OpenSSL. O aceite por código não é certificado pessoal ICP. */
import { execFileSync } from "node:child_process";
import { createPublicKey, generateKeyPairSync, randomBytes, X509Certificate } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pdflibAddPlaceholder } from "@signpdf/placeholder-pdf-lib";
import { Signer, SignPdf } from "@signpdf/signpdf";
import { PDFDocument } from "pdf-lib";

export class ErroCertificado extends Error {
  readonly codigo: "nao_configurado" | "senha_ou_formato" | "sem_chave" | "vencido" | "ainda_nao_valido";
  constructor(
    mensagem: string,
    codigo: "nao_configurado" | "senha_ou_formato" | "sem_chave" | "vencido" | "ainda_nao_valido",
  ) {
    super(mensagem);
    this.name = "ErroCertificado";
    this.codigo = codigo;
  }
}
export interface InfoCertificado {
  titular: string;
  emissor: string;
  documentoTitular: string | null;
  numeroSerie: string;
  validoDe: string;
  validoAte: string;
  /** Indício nominal apenas. A confiança é conferida separadamente contra raízes fixadas. */
  icpBrasil: boolean;
  diasParaVencer: number;
}
export interface CertificadoCarregado {
  info: InfoCertificado;
  /** PEM privado em memória; nunca serializar ou devolver ao navegador. */
  chave: string;
  certificado: X509Certificate;
  cadeia: X509Certificate[];
}
function temporario<T>(fn: (dir: string) => T): T {
  const dir = mkdtempSync(join(tmpdir(), "guimaraes-cert-")); // mkdtemp cria diretório privado, modo 0700.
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
    maxBuffer: 1024 * 1024,
  });
}
function guardar(dir: string, nome: string, conteudo: string | Buffer) {
  const arquivo = join(dir, nome);
  writeFileSync(arquivo, conteudo, { mode: 0o600 });
  return arquivo;
}

/** Leitura DER limitada exclusivamente às extensões públicas; criptografia fica com Node/OpenSSL. */
interface Der {
  tag: number;
  valor: Buffer;
  filhos: Der[];
}
function lerDer(bytes: Buffer): Der[] {
  let nos = 0;
  function ler(b: Buffer, nivel: number): Der[] {
    if (nivel > 20) throw Error("DER excessivo");
    const lista: Der[] = [];
    let i = 0;
    while (i < b.length) {
      if (++nos > 4096 || i + 2 > b.length) throw Error("DER inválido");
      const tag = b[i++]!;
      let tamanho = b[i++]!;
      if (tamanho & 128) {
        const n = tamanho & 127;
        if (!n || n > 4 || i + n > b.length) throw Error("DER inválido");
        tamanho = 0;
        for (let k = 0; k < n; k++) tamanho = tamanho * 256 + b[i++]!;
      }
      if (i + tamanho > b.length) throw Error("DER truncado");
      const valor = b.subarray(i, i + tamanho);
      i += tamanho;
      lista.push({ tag, valor, filhos: tag & 32 ? ler(valor, nivel + 1) : [] });
    }
    return lista;
  }
  return ler(bytes, 0);
}
/** A1 documental: política ICP A1, chave de assinatura e finalidade compatível. */
export function certificadoPermiteAssinar(cert: X509Certificate): boolean {
  if (cert.ca) return false;
  try {
    const extensoes: Der[] = [];
    function visitar(nos: Der[]) {
      for (const n of nos) {
        if (n.filhos[0]?.tag === 6 && ["551d20", "551d0f"].includes(n.filhos[0].valor.toString("hex")))
          extensoes.push(n);
        visitar(n.filhos);
      }
    }
    visitar(lerDer(cert.raw));
    let politicaA1 = false,
      usoAssinatura = false;
    for (const ext of extensoes) {
      const oid = ext.filhos[0]!.valor.toString("hex"),
        octetos = ext.filhos.find((n) => n.tag === 4);
      if (!octetos) continue;
      const nos = lerDer(octetos.valor);
      if (oid === "551d0f") usoAssinatura = !!((nos[0]?.valor[1] ?? 0) & 0xc0);
      function politica(lista: Der[]) {
        for (const n of lista) {
          if (n.tag === 6 && n.valor.length > 5 && n.valor.subarray(0, 5).toString("hex") === "604c010201")
            politicaA1 = true;
          politica(n.filhos);
        }
      }
      if (oid === "551d20") politica(nos);
    }
    const eku = cert.keyUsage;
    const finalidade =
      !eku?.length ||
      eku.some((oid) => ["2.5.29.37.0", "1.3.6.1.5.5.7.3.2", "1.3.6.1.5.5.7.3.4", "1.3.6.1.5.5.7.3.36"].includes(oid));
    return politicaA1 && usoAssinatura && finalidade;
  } catch {
    return false;
  }
}

function documentoIcp(cert: X509Certificate): string | null {
  try {
    const extensoes: Der[] = [];
    function visitar(nos: Der[]) {
      for (const n of nos) {
        if (n.filhos[0]?.tag === 6 && n.filhos[0].valor.toString("hex") === "551d11") extensoes.push(n);
        visitar(n.filhos);
      }
    }
    visitar(lerDer(cert.raw));
    for (const ext of extensoes) {
      const octetos = ext.filhos.find((f) => f.tag === 4);
      if (!octetos) continue;
      const nomes = lerDer(octetos.valor)[0]?.filhos ?? [];
      for (const nome of nomes) {
        if (nome.tag !== 160 || nome.filhos[0]?.tag !== 6) continue;
        const oid = nome.filhos[0].valor.toString("hex");
        const textos: string[] = [];
        function texto(n: Der) {
          if ([4, 12, 19, 22].includes(n.tag)) textos.push(n.valor.toString("utf8"));
          for (const f of n.filhos) texto(f);
        }
        for (const n of nome.filhos.slice(1)) texto(n);
        const valor = textos.join("");
        if (oid === "604c010303") {
          const cnpj = /\d{14}/.exec(valor)?.[0];
          if (cnpj) return cnpj;
        }
        if (oid === "604c010301" && /^\d{19}/.test(valor)) return valor.slice(8, 19);
      }
    }
  } catch {
    /* Metadado não reconhecido não é identidade comprovada. */
  }
  return null;
}
export function carregarCertificado(
  pfxBase64: string | undefined,
  senha: string | undefined,
  agora = new Date(),
): CertificadoCarregado {
  if (!pfxBase64?.trim() || !senha)
    throw new ErroCertificado("Certificado da empresa não configurado.", "nao_configurado");
  const pfx = Buffer.from(pfxBase64, "base64");
  if (!pfx.length || pfx.length > 64 * 1024 || /[\r\n]/.test(senha))
    throw new ErroCertificado("Arquivo ou senha fora do formato aceito.", "senha_ou_formato");
  let pem: string;
  try {
    pem = temporario((dir) =>
      openssl(
        ["pkcs12", "-legacy", "-in", guardar(dir, "entrada.p12", pfx), "-passin", "stdin", "-nodes"],
        `${senha}\n`,
      ).toString("utf8"),
    );
  } catch {
    throw new ErroCertificado(
      "Não foi possível abrir o certificado: senha ou formato inválido, ou serviço criptográfico indisponível.",
      "senha_ou_formato",
    );
  }
  const chave = /-----BEGIN (?:RSA )?PRIVATE KEY-----[\s\S]+?-----END (?:RSA )?PRIVATE KEY-----/.exec(pem)?.[0];
  if (!chave) throw new ErroCertificado("O arquivo não tem chave privada.", "sem_chave");
  const certs = [...pem.matchAll(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g)].map(
    (m) => new X509Certificate(m[0]),
  );
  const publica = createPublicKey(chave).export({ type: "spki", format: "der" });
  const certificado = certs.find((c) => c.publicKey.export({ type: "spki", format: "der" }).equals(publica));
  if (!certificado) throw new ErroCertificado("O arquivo não tem o certificado da chave privada.", "sem_chave");
  const validoDe = new Date(certificado.validFrom),
    validoAte = new Date(certificado.validTo);
  if (agora < validoDe) throw new ErroCertificado("Certificado ainda não é válido.", "ainda_nao_valido");
  if (agora >= validoAte) throw new ErroCertificado("Certificado vencido.", "vencido");
  const cadeia = certs.filter((c) => !c.raw.equals(certificado.raw));
  const nome = (s: string) =>
    s
      .split("\n")
      .filter((l) => /^(CN|O)=/.test(l))
      .map((l) => l.replace(/^[^=]+=/, ""))
      .join(" / ");
  return {
    chave,
    certificado,
    cadeia,
    info: {
      titular: nome(certificado.subject),
      emissor: nome(certificado.issuer),
      documentoTitular: documentoIcp(certificado),
      numeroSerie: certificado.serialNumber,
      validoDe: validoDe.toISOString(),
      validoAte: validoAte.toISOString(),
      icpBrasil: [certificado, ...cadeia].some((c) => /ICP-Brasil/i.test(c.issuer)),
      diasParaVencer: Math.floor((validoAte.getTime() - agora.getTime()) / 86400000),
    },
  };
}
class AssinanteCades extends Signer {
  private readonly c: CertificadoCarregado;
  constructor(c: CertificadoCarregado) {
    super();
    this.c = c;
  }
  async sign(conteudo: Buffer): Promise<Buffer> {
    try {
      return temporario((dir) => {
        const args = [
          "cms",
          "-sign",
          "-binary",
          "-cades",
          "-md",
          "sha256",
          "-nosmimecap",
          "-signer",
          guardar(dir, "cert.pem", this.c.certificado.toString()),
          "-inkey",
          guardar(dir, "chave.pem", this.c.chave),
          "-outform",
          "DER",
        ];
        if (this.c.cadeia.length)
          args.push("-certfile", guardar(dir, "cadeia.pem", this.c.cadeia.map((c) => c.toString()).join("\n")));
        return openssl(args, conteudo);
      });
    } catch {
      throw new Error(
        "Não foi possível gerar o selo criptográfico da empresa. Retome a finalização após conferir o serviço.",
      );
    }
  }
}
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
    signatureLength: 16384,
    subFilter: "ETSI.CAdES.detached",
    appName: "Plataforma do grupo",
  });
  return new Uint8Array(
    await new SignPdf().sign(
      Buffer.from(await doc.save({ useObjectStreams: false })),
      new AssinanteCades(c),
      dados.quando,
    ),
  );
}
/** Somente testes locais: autoassinado, sem confiança ICP-Brasil. Datas explícitas para testes reproduzíveis. */
export function gerarCertificadoTeste(titular: string, senha: string, agora = new Date()) {
  return temporario((dir) => {
    const chave = generateKeyPairSync("rsa", {
      modulusLength: 2048,
      privateKeyEncoding: { type: "pkcs8", format: "pem" },
      publicKeyEncoding: { type: "spki", format: "pem" },
    }).privateKey;
    const key = guardar(dir, "chave.pem", chave),
      csr = join(dir, "pedido.pem"),
      cert = join(dir, "cert.pem");
    guardar(dir, "index", "");
    guardar(dir, "serial", randomBytes(12).toString("hex"));
    const config = guardar(
      dir,
      "config",
      `[ca]\ndefault_ca=CA\n[CA]\ndatabase=${dir}/index\nnew_certs_dir=${dir}\nserial=${dir}/serial\ndefault_md=sha256\npolicy=politica\nx509_extensions=ext\n[politica]\ncommonName=supplied\n[ext]\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,nonRepudiation\n`,
    );
    openssl(["req", "-new", "-utf8", "-key", key, "-subj", `/CN=${titular.replace(/[/\\\r\n]/g, " ")}`, "-out", csr]);
    const data = (d: Date) =>
      d
        .toISOString()
        .replace(/[-:T]/g, "")
        .replace(/\.\d{3}Z$/, "Z");
    openssl([
      "ca",
      "-selfsign",
      "-batch",
      "-notext",
      "-config",
      config,
      "-keyfile",
      key,
      "-in",
      csr,
      "-startdate",
      data(new Date(agora.getTime() - 86400000)),
      "-enddate",
      data(new Date(agora.getTime() + 365 * 86400000)),
      "-out",
      cert,
    ]);
    const pfx = join(dir, "teste.p12");
    openssl(["pkcs12", "-export", "-inkey", key, "-in", cert, "-passout", "stdin", "-out", pfx], `${senha}\n`);
    return readFileSync(pfx).toString("base64");
  });
}
