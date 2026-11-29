/**
 * Cofre do certificado digital A1 (e-CNPJ) por empresa.
 *
 * - O .pfx e a senha são abertos com o próprio Node (tls/X509Certificate, sem dependência nova) para ler
 *   titular, CNPJ, emissor, série e validade. Senha errada ou arquivo inválido não grava nada.
 * - Guarda com cifra envelope: chave de dados AES-256-GCM aleatória por envio, embrulhada no Google Cloud KMS
 *   (KMS_CHAVE_CERTIFICADOS, API REST com token do metadata server). Sem KMS, o envio responde 503.
 * - O arquivo e a senha nunca voltam em resposta, log ou evento; a tela vê só os metadados.
 * - Alerta de vencimento nas faixas de 30, 15 e 7 dias (e vencido).
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes, X509Certificate } from "node:crypto";
import { createSecureContext } from "node:tls";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { ErroFiscal } from "./emissao-focus.ts";

export interface InfoCertificadoA1 {
  titular: string;
  cnpj: string | null;
  emissor: string;
  numeroSerie: string;
  validoDe: string;
  validoAte: string;
  impressaoDigitalSha256: string;
}

const campo = (dn: string, nome: string) =>
  dn
    .split("\n")
    .map((l) => l.trim())
    .find((l) => l.startsWith(`${nome}=`))
    ?.slice(nome.length + 1) ?? null;

/** Abre o PKCS#12 com a senha e lê o certificado. Erros viram mensagens sem eco de senha ou conteúdo. */
export function lerCertificadoA1(pfx: Buffer, senha: string): InfoCertificadoA1 {
  let der: Buffer;
  try {
    const ctx = createSecureContext({ pfx, passphrase: senha });
    der = (ctx.context as unknown as { getCertificate(): Buffer | null }).getCertificate() ?? Buffer.alloc(0);
  } catch (e) {
    const m = e instanceof Error ? e.message : "";
    if (/unsupported/i.test(m))
      throw new ErroFiscal(
        "Arquivo PKCS#12 com criptografia legada (RC2/3DES). Reexporte o .pfx com AES-256 e envie de novo.",
        422,
      );
    throw new ErroFiscal("Senha incorreta ou arquivo .pfx inválido.", 422);
  }
  if (!der.length) throw new ErroFiscal("O arquivo .pfx não contém certificado com chave privada.", 422);
  const x = new X509Certificate(der);
  const cn = campo(x.subject, "CN") ?? x.subject.replace(/\n/g, ", ");
  // e-CNPJ ICP-Brasil: o CN termina em ":<CNPJ>".
  const cnpj = /:(\d{14})$/.exec(cn)?.[1] ?? null;
  return {
    titular: cnpj ? cn.slice(0, -15) : cn,
    cnpj,
    emissor: campo(x.issuer, "CN") ?? campo(x.issuer, "O") ?? "desconhecido",
    numeroSerie: x.serialNumber,
    validoDe: new Date(x.validFrom).toISOString(),
    validoAte: new Date(x.validTo).toISOString(),
    impressaoDigitalSha256: x.fingerprint256,
  };
}

// ------------------------------------------------------------------ cifra envelope

export interface EnvelopeCifrado {
  algoritmo: "AES-256-GCM";
  chaveKms: string;
  chaveDadosCifrada: string;
  iv: string;
  tag: string;
  dados: string;
}
export interface CifraEnvelope {
  cifrar(dados: Buffer, contexto: string): Promise<EnvelopeCifrado>;
  decifrar(envelope: EnvelopeCifrado, contexto: string): Promise<Buffer>;
}

const URL_TOKEN = "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token";

/** Envelope com Google Cloud KMS pela API REST (token da conta de serviço pelo metadata server). */
export class CifraKmsGcp implements CifraEnvelope {
  private readonly chave: string;
  private readonly requisitar: typeof fetch;
  private token: { valor: string; expiraEm: number } | null = null;
  constructor(chave: string, requisitar: typeof fetch = fetch) {
    if (!/^projects\/[^/]+\/locations\/[^/]+\/keyRings\/[^/]+\/cryptoKeys\/[^/]+$/.test(chave))
      throw new ErroFiscal("KMS_CHAVE_CERTIFICADOS fora do formato projects/.../cryptoKeys/<chave>.", 503);
    this.chave = chave;
    this.requisitar = requisitar;
  }
  private async tokenAcesso() {
    if (this.token && this.token.expiraEm > Date.now()) return this.token.valor;
    const r = await this.requisitar(URL_TOKEN, {
      headers: { "Metadata-Flavor": "Google" },
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw new ErroFiscal("Sem credencial do Google Cloud para o KMS.", 503);
    const d = z.object({ access_token: z.string(), expires_in: z.number() }).parse(await r.json());
    this.token = { valor: d.access_token, expiraEm: Date.now() + (d.expires_in - 60) * 1000 };
    return d.access_token;
  }
  private async kms(op: "encrypt" | "decrypt", corpo: Record<string, string>) {
    const r = await this.requisitar(`https://cloudkms.googleapis.com/v1/${this.chave}:${op}`, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
      headers: { authorization: `Bearer ${await this.tokenAcesso()}`, "content-type": "application/json" },
      body: JSON.stringify(corpo),
    });
    if (!r.ok) throw new ErroFiscal(`O KMS recusou a operação (HTTP ${r.status}).`, 502);
    return (await r.json()) as Record<string, string>;
  }
  async cifrar(dados: Buffer, contexto: string): Promise<EnvelopeCifrado> {
    const chaveDados = randomBytes(32);
    const iv = randomBytes(12);
    const c = createCipheriv("aes-256-gcm", chaveDados, iv);
    c.setAAD(Buffer.from(contexto));
    const cifrado = Buffer.concat([c.update(dados), c.final()]);
    const r = await this.kms("encrypt", {
      plaintext: chaveDados.toString("base64"),
      additionalAuthenticatedData: Buffer.from(contexto).toString("base64"),
    });
    chaveDados.fill(0);
    if (!r.ciphertext) throw new ErroFiscal("Resposta do KMS sem chave cifrada.", 502);
    return {
      algoritmo: "AES-256-GCM",
      chaveKms: this.chave,
      chaveDadosCifrada: r.ciphertext,
      iv: iv.toString("base64"),
      tag: c.getAuthTag().toString("base64"),
      dados: cifrado.toString("base64"),
    };
  }
  async decifrar(e: EnvelopeCifrado, contexto: string): Promise<Buffer> {
    const r = await this.kms("decrypt", {
      ciphertext: e.chaveDadosCifrada,
      additionalAuthenticatedData: Buffer.from(contexto).toString("base64"),
    });
    if (!r.plaintext) throw new ErroFiscal("Resposta do KMS sem chave de dados.", 502);
    const chaveDados = Buffer.from(r.plaintext, "base64");
    const d = createDecipheriv("aes-256-gcm", chaveDados, Buffer.from(e.iv, "base64"));
    d.setAAD(Buffer.from(contexto));
    d.setAuthTag(Buffer.from(e.tag, "base64"));
    const claro = Buffer.concat([d.update(Buffer.from(e.dados, "base64")), d.final()]);
    chaveDados.fill(0);
    return claro;
  }
}

// ------------------------------------------------------------------ serviço

export const LIMITE_PFX_BYTES = 64 * 1024;
export const FAIXAS_ALERTA_DIAS = [30, 15, 7] as const;

interface RegistroCertificadoA1 {
  empresaId: string;
  info: InfoCertificadoA1;
  envelope: EnvelopeCifrado;
  sha256: string;
  enviadoPor: string;
  enviadoEm: string;
}
export interface EventoCertificadoA1 {
  acao: "enviado" | "substituido" | "removido";
  titular: string;
  validoAte: string;
  por: string;
  em: string;
  motivo: string | null;
}

const TIPO = { certificado: "fiscal_certificado_a1", historico: "fiscal_certificado_a1_historico" } as const;
const contextoCifra = (tenant: string, empresa: string) => `fiscal-certificado-a1:${tenant}:${empresa}`;

export class ServicoCofreCertificados {
  private readonly repo: RepositorioRegistros;
  private readonly cifra: CifraEnvelope | undefined;
  private readonly agora: () => Date;
  constructor(d: { repositorio: RepositorioRegistros; cifra?: CifraEnvelope; agora?: () => Date }) {
    this.repo = d.repositorio;
    this.cifra = d.cifra;
    this.agora = d.agora ?? (() => new Date());
  }

  get kmsConfigurado() {
    return !!this.cifra;
  }

  private ler(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) =>
      tx.obter<RegistroCertificadoA1 | null>(TIPO.certificado, empresa, empresa),
    );
  }

  /** Faixa de alerta de vencimento: 30, 15 ou 7 dias, "vencido" ou null (fora das faixas). */
  static faixaAlerta(diasParaVencer: number): 30 | 15 | 7 | "vencido" | null {
    if (diasParaVencer < 0) return "vencido";
    for (const f of [...FAIXAS_ALERTA_DIAS].reverse()) if (diasParaVencer <= f) return f;
    return null;
  }

  async situacao(tenant: string, empresa: string) {
    const reg = await this.ler(tenant, empresa);
    const historico = (
      await this.repo.transacao(tenant, (tx) => tx.listar<EventoCertificadoA1>(TIPO.historico, empresa))
    )
      .sort((a, b) => b.em.localeCompare(a.em))
      .slice(0, 20);
    if (!reg)
      return {
        situacao: "ausente" as const,
        certificado: null,
        alerta: null,
        kmsConfigurado: this.kmsConfigurado,
        historico,
      };
    const dias = Math.floor((Date.parse(reg.info.validoAte) - this.agora().getTime()) / 86_400_000);
    const alerta = ServicoCofreCertificados.faixaAlerta(dias);
    return {
      situacao: dias < 0 ? ("vencido" as const) : alerta !== null ? ("vencendo" as const) : ("valido" as const),
      certificado: { ...reg.info, diasParaVencer: dias, enviadoPor: reg.enviadoPor, enviadoEm: reg.enviadoEm },
      alerta,
      kmsConfigurado: this.kmsConfigurado,
      historico,
    };
  }

  /** Formato da fonte de alertas da equipe (avisos-equipe). Null quando a empresa não tem certificado aqui. */
  async fonteAlerta(tenant: string, empresa: string) {
    const s = await this.situacao(tenant, empresa);
    if (!s.certificado) return null;
    return {
      situacao: s.situacao,
      origem: "plataforma" as const,
      utilizavel: s.certificado.diasParaVencer >= 0,
      certificado: {
        titular: s.certificado.titular,
        documentoTitular: s.certificado.cnpj,
        emissor: s.certificado.emissor,
        validoDe: s.certificado.validoDe,
        validoAte: s.certificado.validoAte,
        diasParaVencer: s.certificado.diasParaVencer,
      },
    };
  }

  async enviar(tenant: string, empresa: string, autor: string, pfx: Buffer, senha: string, cnpjEmpresa?: string) {
    if (!this.cifra) throw new ErroFiscal("Cofre de certificados sem KMS configurado (KMS_CHAVE_CERTIFICADOS).", 503);
    if (!pfx.length || pfx.length > LIMITE_PFX_BYTES)
      throw new ErroFiscal("Envie o arquivo .pfx/.p12 do certificado A1 (até 64 KB).", 400);
    if (!senha) throw new ErroFiscal("Informe a senha do certificado.", 400);
    const info = lerCertificadoA1(pfx, senha);
    if (Date.parse(info.validoAte) <= this.agora().getTime())
      throw new ErroFiscal("Certificado vencido: envie o certificado renovado.", 422);
    if (cnpjEmpresa && info.cnpj && info.cnpj !== cnpjEmpresa)
      throw new ErroFiscal("O CNPJ do certificado é diferente do CNPJ cadastrado para a empresa.", 422);
    const envelope = await this.cifra.cifrar(
      Buffer.from(JSON.stringify({ pfx: pfx.toString("base64"), senha })),
      contextoCifra(tenant, empresa),
    );
    const agora = this.agora().toISOString();
    const sha256 = createHash("sha256").update(pfx).digest("hex");
    return this.repo.transacao(tenant, async (tx) => {
      const anterior = await tx.obter<RegistroCertificadoA1 | null>(TIPO.certificado, empresa, empresa);
      await tx.salvar(TIPO.certificado, empresa, empresa, {
        empresaId: empresa,
        info,
        envelope,
        sha256,
        enviadoPor: autor,
        enviadoEm: agora,
      } satisfies RegistroCertificadoA1);
      await tx.salvar(TIPO.historico, `${empresa}:${agora}:${sha256.slice(0, 8)}`, empresa, {
        acao: anterior ? "substituido" : "enviado",
        titular: info.titular,
        validoAte: info.validoAte,
        por: autor,
        em: agora,
        motivo: anterior ? `substituiu o válido até ${anterior.info.validoAte.slice(0, 10)}` : null,
      } satisfies EventoCertificadoA1);
      return info;
    });
  }

  /** Arquivo e senha decifrados, só para uso no servidor (assinatura ou envio ao provedor fiscal). */
  async carregar(tenant: string, empresa: string): Promise<{ pfx: Buffer; senha: string } | null> {
    const reg = await this.ler(tenant, empresa);
    if (!reg) return null;
    if (!this.cifra) throw new ErroFiscal("Cofre de certificados sem KMS configurado.", 503);
    const d = JSON.parse(
      (await this.cifra.decifrar(reg.envelope, contextoCifra(tenant, empresa))).toString("utf8"),
    ) as { pfx: string; senha: string };
    return { pfx: Buffer.from(d.pfx, "base64"), senha: d.senha };
  }

  async remover(tenant: string, empresa: string, autor: string, motivo: string) {
    const m = z.string().trim().min(5, "Informe o motivo da remoção.").max(300).parse(motivo);
    return this.repo.transacao(tenant, async (tx) => {
      const reg = await tx.obter<RegistroCertificadoA1 | null>(TIPO.certificado, empresa, empresa);
      if (!reg) throw new ErroFiscal("Não há certificado no cofre desta empresa.", 404);
      await tx.salvar(TIPO.certificado, empresa, empresa, null);
      const agora = this.agora().toISOString();
      await tx.salvar(TIPO.historico, `${empresa}:${agora}:removido`, empresa, {
        acao: "removido",
        titular: reg.info.titular,
        validoAte: reg.info.validoAte,
        por: autor,
        em: agora,
        motivo: m,
      } satisfies EventoCertificadoA1);
      return { removido: true };
    });
  }
}
