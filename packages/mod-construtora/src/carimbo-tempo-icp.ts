import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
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
const oid = /^[0-2](\.\d+){2,20}$/;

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
  const confianca = process.env.NOSSA_GUIMARAES_ACT_CONFIANCA_PEM;
  const politicaOid = process.env.NOSSA_GUIMARAES_ACT_POLITICA_OID;
  if (
    !confianca?.trim() ||
    !politicaOid ||
    !oid.test(politicaOid) ||
    !sha256.test(hashSha256Documento) ||
    !tokenCarimboTempoDerBase64 ||
    tokenCarimboTempoDerBase64.length > Math.ceil(limiteToken / 3) * 4
  )
    return falha;
  const token = Buffer.from(tokenCarimboTempoDerBase64, "base64");
  if (!token.length || token.length > limiteToken) return falha;
  const dir = await mkdtemp(join(tmpdir(), "nossaguimaraes-act-"));
  try {
    const resposta = join(dir, "token.der");
    const ca = join(dir, "confianca.pem");
    await writeFile(resposta, token, { mode: 0o600 });
    await writeFile(ca, confianca, { mode: 0o600 });
    const opcoes = { timeout: 5000, maxBuffer: 256 * 1024 };
    const consulta = join(dir, "politica.tsq");
    // A consulta original pode não estar disponível na verificação avulsa.
    // Exige o resumo e a política, sem gerar um nonce diferente do original.
    await openssl(
      "openssl",
      [
        "ts",
        "-query",
        "-sha256",
        "-digest",
        hashSha256Documento,
        "-tspolicy",
        politicaOid,
        "-no_nonce",
        "-out",
        consulta,
      ],
      opcoes,
    );
    await openssl(
      "openssl",
      ["ts", "-verify", "-token_in", "-in", resposta, "-queryfile", consulta, "-CAfile", ca, "-partial_chain"],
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

/** Configuração comum de consumo da ACT, usada por Compras e pela API de Documentos. */
export function lerConfiguracaoCarimboTempo() {
  const endpoint = process.env.NOSSA_GUIMARAES_ACT_ENDPOINT;
  const confiancaPem = process.env.NOSSA_GUIMARAES_ACT_CONFIANCA_PEM;
  const politicaOid = process.env.NOSSA_GUIMARAES_ACT_POLITICA_OID;
  if (!endpoint || !confiancaPem || !politicaOid) return undefined;
  return { endpoint, confiancaPem, politicaOid, autorizacao: process.env.NOSSA_GUIMARAES_ACT_AUTORIZACAO };
}

/** Solicita um carimbo usando o resumo e valida a resposta contra a consulta original. */
export async function solicitarCarimboTempo(
  hash: string,
  configuracao: { endpoint: string; confiancaPem: string; politicaOid: string; autorizacao?: string },
  enviar: typeof fetch = fetch,
) {
  const endpoint = new URL(configuracao.endpoint);
  if (
    !sha256.test(hash) ||
    endpoint.protocol !== "https:" ||
    endpoint.username ||
    endpoint.password ||
    endpoint.hash ||
    !configuracao.confiancaPem.trim() ||
    !oid.test(configuracao.politicaOid)
  ) {
    throw new Error("Configuração de carimbo inválida.");
  }

  const dir = await mkdtemp(join(tmpdir(), "nossaguimaraes-act-solicitacao-"));
  try {
    const consulta = join(dir, "consulta.der");
    const resposta = join(dir, "resposta.der");
    const token = join(dir, "token.der");
    const ca = join(dir, "confianca.pem");
    const opcoes = { timeout: 5000, maxBuffer: 256 * 1024 };
    await writeFile(ca, configuracao.confiancaPem, { mode: 0o600 });
    await openssl(
      "openssl",
      ["ts", "-query", "-sha256", "-digest", hash, "-tspolicy", configuracao.politicaOid, "-cert", "-out", consulta],
      opcoes,
    );
    const http = await enviar(endpoint, {
      method: "POST",
      body: new Uint8Array(await readFile(consulta)),
      headers: {
        "Content-Type": "application/timestamp-query",
        Accept: "application/timestamp-reply",
        ...(configuracao.autorizacao ? { Authorization: configuracao.autorizacao } : {}),
      },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (
      !http.ok ||
      http.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/timestamp-reply" ||
      !http.body
    ) {
      await http.body?.cancel();
      throw new Error("A autoridade não retornou uma resposta RFC 3161.");
    }
    const leitor = http.body.getReader();
    const partes: Uint8Array[] = [];
    let tamanho = 0;
    try {
      for (;;) {
        const parte = await leitor.read();
        if (parte.done) break;
        tamanho += parte.value.byteLength;
        if (tamanho > limiteToken) throw new Error("Resposta da autoridade acima do limite.");
        partes.push(parte.value);
      }
    } finally {
      await leitor.cancel().catch(() => {});
      leitor.releaseLock();
    }
    await writeFile(resposta, Buffer.concat(partes, tamanho), { mode: 0o600 });
    await openssl(
      "openssl",
      ["ts", "-verify", "-in", resposta, "-queryfile", consulta, "-CAfile", ca, "-partial_chain"],
      opcoes,
    );
    await openssl("openssl", ["ts", "-reply", "-in", resposta, "-token_out", "-out", token], opcoes);
    const { stdout } = await openssl("openssl", ["ts", "-reply", "-in", resposta, "-text"], opcoes);
    const data = new Date(/^Time stamp:\s*(.+)$/m.exec(stdout)?.[1] ?? "");
    if (!Number.isFinite(data.getTime())) throw new Error("Data do carimbo inválida.");
    return {
      hashSha256Documento: hash.toLowerCase(),
      politicaCarimboOid: configuracao.politicaOid,
      dataHoraUtc: data.toISOString(),
      tokenCarimboTempoDerBase64: (await readFile(token)).toString("base64"),
    };
  } catch {
    throw new Error("Não foi possível obter e verificar o carimbo da autoridade configurada.");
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
