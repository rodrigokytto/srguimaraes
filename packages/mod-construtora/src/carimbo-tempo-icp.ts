import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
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

const openssl = promisify(execFile);
const limiteToken = 128 * 1024;
const sha256 = /^[0-9a-f]{64}$/i;

/** Confere um token externo usando exclusivamente a confiança provisionada no servidor. */
export async function verificarCarimboTempoEAssinatura(
  hashSha256Documento: string,
  tokenCarimboTempoDerBase64?: string,
  assinaturaDigitalCmsBase64?: string,
) {
  const falha = {
    valido: false,
    carimboVerificado: false,
    assinaturaVerificada: false,
    algoritmo: "SHA-256",
    dataHoraUtc: null,
    mensagem: "A autoridade do carimbo ou a integridade do documento não pôde ser verificada.",
  };
  const confianca = process.env.NOSSACASA_ACT_CONFIANCA_PEM;
  if (
    !confianca?.trim() ||
    !sha256.test(hashSha256Documento) ||
    !tokenCarimboTempoDerBase64 ||
    tokenCarimboTempoDerBase64.length > Math.ceil(limiteToken / 3) * 4
  )
    return falha;
  const token = Buffer.from(tokenCarimboTempoDerBase64, "base64");
  if (!token.length || token.length > limiteToken) return falha;
  const dir = await mkdtemp(join(tmpdir(), "nossacasa-act-"));
  try {
    const resposta = join(dir, "token.der");
    const ca = join(dir, "confianca.pem");
    await writeFile(resposta, token, { mode: 0o600 });
    await writeFile(ca, confianca, { mode: 0o600 });
    const opcoes = { timeout: 5000, maxBuffer: 256 * 1024 };
    await openssl(
      "openssl",
      [
        "ts",
        "-verify",
        "-token_in",
        "-in",
        resposta,
        "-digest",
        hashSha256Documento,
        "-CAfile",
        ca,
        "-no-CApath",
        "-no-CAstore",
        "-partial_chain",
      ],
      opcoes,
    );
    const { stdout } = await openssl("openssl", ["ts", "-reply", "-token_in", "-in", resposta, "-text"], opcoes);
    const data = new Date(/^Time stamp:\s*(.+)$/m.exec(stdout)?.[1] ?? "");
    if (!Number.isFinite(data.getTime())) return falha;
    return {
      ...falha,
      valido: !assinaturaDigitalCmsBase64,
      carimboVerificado: true,
      algoritmo: "SHA-256 / RFC 3161",
      dataHoraUtc: data.toISOString(),
      mensagem: assinaturaDigitalCmsBase64
        ? "Carimbo verificado. Para validar o certificado e a assinatura do documento, use o módulo Documentos."
        : "Token RFC 3161 verificado com a confiança configurada no servidor.",
    };
  } catch {
    return falha;
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

/** Evidência interna do processo. A emissão de carimbo cabe à autoridade configurada. */
export function executarCarimboTempoIcpServidor(
  hashSha256Documento: string,
  metadados: Record<string, unknown> = {},
): ResultadoCarimboTempoIcp {
  const registradoEmUtc = new Date().toISOString();
  return {
    hashSha256Documento,
    hashCadeiaEvidencia: calcularHashSha256Canonico({ registradoEmUtc, hashSha256Documento, metadados }),
    registradoEmUtc,
    certificadoIcpBrasilConfigurado: false,
    statusSeloIcp: "sem_certificado_icp_a1",
    autoridadeCarimboTempo: "Relógio UTC do servidor (registro interno, sem carimbo de ACT)",
    assinadoDigitalmente: false,
    carimboTempoAplicado: false,
    padraoAssinatura: "Cadeia Canônica SHA-256",
    verificacaoValida: false,
    detalheAuditoria: "Registro interno de horário e resumo SHA-256 para conferência do conteúdo.",
  };
}
