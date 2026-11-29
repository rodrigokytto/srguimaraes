import { randomBytes } from "node:crypto";

/**
 * Cliente RFC 3161 (Time-Stamp Protocol) sem dependência externa: monta o TimeStampReq em DER com
 * SHA-256, envia à ACT configurada em `ACT_URL` e lê o TimeStampResp, conferindo o resumo e o nonce.
 *
 * Honestidade: a assinatura CMS do token não é verificada aqui (isso exige a cadeia de confiança da ACT);
 * o resultado diz isso. Nenhum carimbo é rotulado ICP-Brasil: a ACT é identificada só pelo endereço.
 */

const OID_SHA256 = "2.16.840.1.101.3.4.2.1";
const OID_SIGNED_DATA = "1.2.840.113549.1.7.2";
const OID_TST_INFO = "1.2.840.113549.1.9.16.1.4";
const LIMITE_RESPOSTA = 128 * 1024;
const HEX_SHA256 = /^[0-9a-f]{64}$/i;
const OID = /^[0-2](\.\d+){1,30}$/;

// ------------------------------------------------------------------ DER (subconjunto)

function comprimento(n: number): Buffer {
  if (n < 0x80) return Buffer.from([n]);
  const bytes: number[] = [];
  for (let v = n; v > 0; v = Math.floor(v / 256)) bytes.unshift(v & 0xff);
  return Buffer.from([0x80 | bytes.length, ...bytes]);
}
export function derTlv(tag: number, conteudo: Buffer): Buffer {
  return Buffer.concat([Buffer.from([tag]), comprimento(conteudo.length), conteudo]);
}
export const derSequencia = (...partes: Buffer[]) => derTlv(0x30, Buffer.concat(partes));
export const derOctetos = (b: Buffer) => derTlv(0x04, b);
export const derNulo = () => Buffer.from([0x05, 0x00]);
export const derBooleano = (v: boolean) => Buffer.from([0x01, 0x01, v ? 0xff : 0x00]);
/** INTEGER não negativo a partir dos bytes big-endian (sem zeros à esquerda, com 0x00 se o bit alto estiver ligado). */
export function derInteiro(valor: Buffer | number): Buffer {
  let b = valor;
  if (typeof b === "number") {
    const hex = b.toString(16);
    b = Buffer.from(hex.length % 2 ? `0${hex}` : hex, "hex");
  }
  let i = 0;
  while (i < b.length - 1 && b[i] === 0) i++;
  b = b.subarray(i);
  if ((b[0] ?? 0) & 0x80) b = Buffer.concat([Buffer.from([0]), b]);
  return derTlv(0x02, b.length ? b : Buffer.from([0]));
}
export function derOid(oid: string): Buffer {
  const p = oid.split(".").map(Number);
  const bytes: number[] = [40 * (p[0] ?? 0) + (p[1] ?? 0)];
  for (const n of p.slice(2)) {
    const grupo: number[] = [n & 0x7f];
    for (let v = Math.floor(n / 128); v > 0; v = Math.floor(v / 128)) grupo.unshift((v & 0x7f) | 0x80);
    bytes.push(...grupo);
  }
  return derTlv(0x06, Buffer.from(bytes));
}
export function derTempoGeneralizado(d: Date): Buffer {
  const s = d
    .toISOString()
    .replace(/[-:T]/g, "")
    .replace(/\.\d+Z$/, "Z");
  return derTlv(0x18, Buffer.from(s, "ascii"));
}

interface NoDer {
  tag: number;
  inicio: number;
  fim: number;
  conteudo: Buffer;
  filhos: () => NoDer[];
}

function lerNo(buf: Buffer, pos: number): NoDer {
  const tag = buf[pos];
  if (tag === undefined || (tag & 0x1f) === 0x1f) throw new Error("DER inválido.");
  let i = pos + 1;
  const primeiro = buf[i++];
  if (primeiro === undefined || primeiro === 0x80) throw new Error("DER inválido (comprimento).");
  let tam = primeiro;
  if (primeiro & 0x80) {
    const n = primeiro & 0x7f;
    if (n > 4) throw new Error("DER inválido (comprimento).");
    tam = 0;
    for (let k = 0; k < n; k++) {
      const b = buf[i++];
      if (b === undefined) throw new Error("DER truncado.");
      tam = tam * 256 + b;
    }
  }
  const fim = i + tam;
  if (fim > buf.length) throw new Error("DER truncado.");
  const conteudo = buf.subarray(i, fim);
  return {
    tag,
    inicio: pos,
    fim,
    conteudo,
    filhos: () => {
      const lista: NoDer[] = [];
      for (let p = 0; p < conteudo.length; ) {
        const f = lerNo(conteudo, p);
        lista.push(f);
        p = f.fim;
      }
      return lista;
    },
  };
}
const exigir = <T>(v: T | undefined, msg: string): T => {
  if (v === undefined) throw new Error(msg);
  return v;
};
function oidDe(no: NoDer): string {
  if (no.tag !== 0x06) throw new Error("OID esperado.");
  const b = no.conteudo;
  const p0 = exigir(b[0], "OID vazio.");
  const partes = [Math.min(2, Math.floor(p0 / 40)), p0 - 40 * Math.min(2, Math.floor(p0 / 40))];
  let v = 0;
  for (let i = 1; i < b.length; i++) {
    const x = b[i] ?? 0;
    v = v * 128 + (x & 0x7f);
    if (!(x & 0x80)) {
      partes.push(v);
      v = 0;
    }
  }
  return partes.join(".");
}
const inteiroHex = (no: NoDer) => {
  if (no.tag !== 0x02) throw new Error("INTEGER esperado.");
  return no.conteudo.toString("hex").replace(/^(00)+(?=.)/, "");
};
function tempoGeneralizado(no: NoDer): Date {
  if (no.tag !== 0x18) throw new Error("GeneralizedTime esperado.");
  const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})(\.\d+)?Z$/.exec(no.conteudo.toString("ascii"));
  if (!m) throw new Error("GeneralizedTime inválido.");
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${m[7] ?? ""}Z`);
  if (!Number.isFinite(d.getTime())) throw new Error("GeneralizedTime inválido.");
  return d;
}

// ------------------------------------------------------------------ TSP

/** TimeStampReq v1 com SHA-256, nonce e pedido do certificado da ACT. */
export function montarTimeStampReq(hashHex: string, nonce: Buffer, politicaOid?: string): Buffer {
  if (!HEX_SHA256.test(hashHex)) throw new Error("Resumo SHA-256 inválido.");
  if (politicaOid && !OID.test(politicaOid)) throw new Error("OID de política inválido.");
  return derSequencia(
    derInteiro(1),
    derSequencia(derSequencia(derOid(OID_SHA256), derNulo()), derOctetos(Buffer.from(hashHex, "hex"))),
    ...(politicaOid ? [derOid(politicaOid)] : []),
    derInteiro(nonce),
    derBooleano(true),
  );
}

export interface RespostaTsp {
  status: number;
  statusTexto: string | null;
  tokenDer: Buffer | null;
  tst: {
    politicaOid: string;
    algoritmoOid: string;
    resumoHex: string;
    numeroSerieHex: string;
    dataHora: Date;
    nonceHex: string | null;
  } | null;
}

/** Lê o TimeStampResp (status e, se concedido, o TSTInfo dentro do SignedData). */
export function lerTimeStampResp(der: Buffer): RespostaTsp {
  const raiz = lerNo(der, 0);
  if (raiz.tag !== 0x30 || raiz.fim !== der.length) throw new Error("TimeStampResp inválido.");
  const [statusInfo, token] = raiz.filhos();
  const partesStatus = exigir(statusInfo, "Status ausente.").filhos();
  const status = Number.parseInt(inteiroHex(exigir(partesStatus[0], "Status ausente.")) || "0", 16);
  const textoNo = partesStatus.find((p) => p.tag === 0x30);
  const statusTexto = textoNo
    ? textoNo
        .filhos()
        .map((t) => t.conteudo.toString("utf8"))
        .join(" ")
    : null;
  if (!token) return { status, statusTexto, tokenDer: null, tst: null };
  const [tipo, conteudo] = token.filhos();
  if (oidDe(exigir(tipo, "Token inválido.")) !== OID_SIGNED_DATA) throw new Error("Token não é SignedData.");
  const signed = exigir(exigir(conteudo, "Token inválido.").filhos()[0], "SignedData ausente.");
  const encap = exigir(signed.filhos()[2], "encapContentInfo ausente.");
  const [eTipo, eConteudo] = encap.filhos();
  if (oidDe(exigir(eTipo, "eContentType ausente.")) !== OID_TST_INFO) throw new Error("Conteúdo não é TSTInfo.");
  const octetos = exigir(exigir(eConteudo, "eContent ausente.").filhos()[0], "eContent ausente.");
  if (octetos.tag !== 0x04) throw new Error("eContent inválido.");
  const tstNo = lerNo(octetos.conteudo, 0);
  const campos = tstNo.filhos();
  const imprint = exigir(campos[2], "messageImprint ausente.").filhos();
  const alg = exigir(exigir(imprint[0], "Algoritmo ausente.").filhos()[0], "Algoritmo ausente.");
  const resumo = exigir(imprint[1], "Resumo ausente.");
  const nonceNo = campos.slice(5).find((c) => c.tag === 0x02);
  return {
    status,
    statusTexto,
    tokenDer: Buffer.from(raiz.conteudo.subarray(token.inicio, token.fim)),
    tst: {
      politicaOid: oidDe(exigir(campos[1], "Política ausente.")),
      algoritmoOid: oidDe(alg),
      resumoHex: resumo.conteudo.toString("hex"),
      numeroSerieHex: inteiroHex(exigir(campos[3], "Número de série ausente.")),
      dataHora: tempoGeneralizado(exigir(campos[4], "genTime ausente.")),
      nonceHex: nonceNo ? inteiroHex(nonceNo) : null,
    },
  };
}

export interface ConfiguracaoAct {
  url: string;
  autorizacao?: string;
  politicaOid?: string;
}

/** Lê `ACT_URL` (https), `ACT_AUTORIZACAO` e `ACT_POLITICA_OID`. Sem `ACT_URL`, não há ACT. */
export function lerConfiguracaoAct(ambiente: Record<string, string | undefined> = process.env): ConfiguracaoAct | null {
  const url = ambiente.ACT_URL?.trim();
  if (!url) return null;
  return {
    url,
    ...(ambiente.ACT_AUTORIZACAO ? { autorizacao: ambiente.ACT_AUTORIZACAO } : {}),
    ...(ambiente.ACT_POLITICA_OID ? { politicaOid: ambiente.ACT_POLITICA_OID.trim() } : {}),
  };
}

export interface CarimboRfc3161 {
  padrao: "RFC 3161";
  act: string;
  hashSha256: string;
  dataHoraUtc: string;
  politicaOid: string;
  numeroSerie: string;
  tokenDerBase64: string;
  /** A assinatura CMS da ACT não é conferida por este cliente (exige a cadeia de confiança da ACT). */
  assinaturaVerificada: false;
  icpBrasil: false;
}

export class ErroCarimboTempo extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroCarimboTempo";
  }
}

/** Solicita o carimbo do resumo à ACT configurada e confere resumo, algoritmo e nonce da resposta. */
export async function solicitarCarimboRfc3161(
  hashHex: string,
  configuracao: ConfiguracaoAct,
  enviar: typeof fetch = fetch,
  gerarNonce: () => Buffer = () => randomBytes(16),
): Promise<CarimboRfc3161> {
  let url: URL;
  try {
    url = new URL(configuracao.url);
  } catch {
    throw new ErroCarimboTempo("ACT_URL inválida.");
  }
  if (url.protocol !== "https:" || url.username || url.password || url.hash)
    throw new ErroCarimboTempo("ACT_URL precisa ser https, sem usuário, senha ou fragmento.");
  const resumo = hashHex.toLowerCase();
  const nonce = gerarNonce();
  const pedido = montarTimeStampReq(resumo, nonce, configuracao.politicaOid);
  let http: Response;
  try {
    http = await enviar(url, {
      method: "POST",
      body: new Uint8Array(pedido),
      headers: {
        "Content-Type": "application/timestamp-query",
        Accept: "application/timestamp-reply",
        ...(configuracao.autorizacao ? { Authorization: configuracao.autorizacao } : {}),
      },
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new ErroCarimboTempo(`A ACT ${url.host} não respondeu.`);
  }
  const tipo = http.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase();
  if (!http.ok || tipo !== "application/timestamp-reply") {
    await http.body?.cancel().catch(() => {});
    throw new ErroCarimboTempo(`A ACT ${url.host} não devolveu uma resposta RFC 3161 (HTTP ${http.status}).`);
  }
  const bytes = Buffer.from(await http.arrayBuffer());
  if (bytes.length > LIMITE_RESPOSTA) throw new ErroCarimboTempo("Resposta da ACT acima do limite.");
  let resposta: RespostaTsp;
  try {
    resposta = lerTimeStampResp(bytes);
  } catch {
    throw new ErroCarimboTempo("Resposta da ACT ilegível (DER inválido).");
  }
  if (resposta.status !== 0 && resposta.status !== 1)
    throw new ErroCarimboTempo(
      `A ACT recusou o carimbo (status ${resposta.status}${resposta.statusTexto ? `: ${resposta.statusTexto}` : ""}).`,
    );
  const tst = resposta.tst;
  if (!tst || !resposta.tokenDer) throw new ErroCarimboTempo("A ACT não devolveu o token.");
  if (tst.algoritmoOid !== OID_SHA256 || tst.resumoHex !== resumo)
    throw new ErroCarimboTempo("O token da ACT não corresponde ao resumo enviado.");
  const nonceEsperado = nonce.toString("hex").replace(/^(00)+(?=.)/, "");
  if (tst.nonceHex !== nonceEsperado) throw new ErroCarimboTempo("O nonce do token não confere com o pedido.");
  if (configuracao.politicaOid && tst.politicaOid !== configuracao.politicaOid)
    throw new ErroCarimboTempo("A política do token difere da solicitada.");
  return {
    padrao: "RFC 3161",
    act: url.host,
    hashSha256: resumo,
    dataHoraUtc: tst.dataHora.toISOString(),
    politicaOid: tst.politicaOid,
    numeroSerie: tst.numeroSerieHex,
    tokenDerBase64: resposta.tokenDer.toString("base64"),
    assinaturaVerificada: false,
    icpBrasil: false,
  };
}
