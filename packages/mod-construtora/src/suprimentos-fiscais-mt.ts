import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { validarCnpj } from "@plataforma/modulo-sdk";
import { z } from "zod";

/**
 * Suprimentos da construtora em MT: DIFAL, frete e CND estadual do fornecedor.
 *
 * - DIFAL: a alíquota interestadual segue as Resoluções do Senado (regra fixa em lei); a alíquota interna da
 *   UF de destino vem de uma tabela gravada pela equipe com vigência e norma. Sem alíquota gravada, não calcula.
 * - Frete: só o valor da cotação informada; sem cotação, custo entregue fica nulo.
 * - CND estadual (SEFAZ-MT): a emissão no portal tem captcha e não há consulta pública por API. A equipe
 *   envia o arquivo emitido; gravamos metadados, validade e SHA-256. A situação sai só da validade gravada.
 */

export const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
/** Origens que usam 7% quando o destino é N, NE, CO ou ES (Resolução do Senado Federal nº 22/1989). */
const SUL_SUDESTE_SEM_ES = new Set(["SP", "RJ", "MG", "PR", "SC", "RS"]);

export function aliquotaInterestadual(
  ufOrigem: string,
  ufDestino: string,
  importado: boolean,
): { pct: number; norma: string } | null {
  const o = ufOrigem.toUpperCase();
  const d = ufDestino.toUpperCase();
  if (o === d) return null;
  if (importado) return { pct: 4, norma: "Resolução do Senado Federal nº 13/2012 (bem importado)" };
  if (SUL_SUDESTE_SEM_ES.has(o) && !SUL_SUDESTE_SEM_ES.has(d))
    return { pct: 7, norma: "Resolução do Senado Federal nº 22/1989" };
  return { pct: 12, norma: "Resolução do Senado Federal nº 22/1989" };
}

const DATA = /^\d{4}-\d{2}-\d{2}$/;

export const entradaAliquota = z.object({
  uf: z
    .string()
    .trim()
    .toUpperCase()
    .refine((u) => UFS.includes(u), "UF inválida."),
  aliquotaPct: z.number().min(0).max(40),
  /** Adicional de fundo de pobreza (FCP/FECOEP), só quando a norma o prevê para a mercadoria. */
  adicionalFcpPct: z.number().min(0).max(5).optional(),
  vigenteDesde: z.string().regex(DATA, "Vigência no formato AAAA-MM-DD."),
  norma: z.string().trim().min(5, "Informe a norma (lei, decreto ou regulamento) que fixa a alíquota.").max(300),
  fonteUrl: z
    .string()
    .trim()
    .url("URL da norma inválida.")
    .refine((u) => /^https?:\/\//i.test(u), "URL deve ser http(s).")
    .optional(),
  registradoPor: z.string().trim().min(1).max(120),
});
export type EntradaAliquota = z.input<typeof entradaAliquota>;
export type AliquotaInternaIcms = z.output<typeof entradaAliquota> & { registradoEm: string };

export function aliquotaVigente(lista: AliquotaInternaIcms[], uf: string, data: string) {
  return (
    lista
      .filter((a) => a.uf === uf.toUpperCase() && a.vigenteDesde <= data)
      .sort((a, b) => b.vigenteDesde.localeCompare(a.vigenteDesde))[0] ?? null
  );
}

export type ResultadoDifal =
  | { disponivel: false; motivo: string }
  | {
      disponivel: true;
      aliquotaInternaPct: number;
      adicionalFcpPct: number;
      aliquotaInterestadualPct: number;
      difalPct: number;
      valorDifalCentavos: number;
      normaInterestadual: string | null;
      vigencia: Pick<AliquotaInternaIcms, "uf" | "vigenteDesde" | "norma" | "fonteUrl"> | null;
      observacao: string;
    };

export function calcularDifal(
  p: { ufOrigem: string; ufDestino: string; valorCentavos: number; importado?: boolean; data: string },
  aliquotas: AliquotaInternaIcms[],
): ResultadoDifal {
  const inter = aliquotaInterestadual(p.ufOrigem, p.ufDestino, !!p.importado);
  const observacao = "Base simples sobre o valor da operação. Confira na NF-e benefícios fiscais e base dupla.";
  if (!inter)
    return {
      disponivel: true,
      aliquotaInternaPct: 0,
      adicionalFcpPct: 0,
      aliquotaInterestadualPct: 0,
      difalPct: 0,
      valorDifalCentavos: 0,
      normaInterestadual: null,
      vigencia: null,
      observacao: "Operação interna: não há DIFAL.",
    };
  const interna = aliquotaVigente(aliquotas, p.ufDestino, p.data);
  if (!interna)
    return {
      disponivel: false,
      motivo: `Sem alíquota interna de ICMS gravada para ${p.ufDestino.toUpperCase()} vigente em ${p.data}. Cadastre a alíquota com a norma.`,
    };
  const fcp = interna.adicionalFcpPct ?? 0;
  const difalPct = Math.max(0, Math.round((interna.aliquotaPct + fcp - inter.pct) * 100) / 100);
  return {
    disponivel: true,
    aliquotaInternaPct: interna.aliquotaPct,
    adicionalFcpPct: fcp,
    aliquotaInterestadualPct: inter.pct,
    difalPct,
    valorDifalCentavos: Math.round((p.valorCentavos * difalPct) / 100),
    normaInterestadual: inter.norma,
    vigencia: { uf: interna.uf, vigenteDesde: interna.vigenteDesde, norma: interna.norma, fonteUrl: interna.fonteUrl },
    observacao,
  };
}

// ------------------------------------------------------------------ certidões

export type SituacaoCertidao = "valida" | "a_vencer" | "vencida";
export const DIAS_ALERTA_VENCIMENTO = 15;
export const PORTAL_CND_SEFAZ_MT = "https://www.sefaz.mt.gov.br/cnd/";

/** Data de hoje no fuso de Mato Grosso, "AAAA-MM-DD". */
export function hojeMt(agora: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Cuiaba" }).format(agora);
}

export function situacaoCertidao(
  validaAte: string,
  agora: Date,
): { situacao: SituacaoCertidao; diasRestantes: number } {
  const hoje = Date.parse(`${hojeMt(agora)}T00:00:00Z`);
  const fim = Date.parse(`${validaAte}T00:00:00Z`);
  const diasRestantes = Math.round((fim - hoje) / 86_400_000);
  if (diasRestantes < 0) return { situacao: "vencida", diasRestantes };
  return { situacao: diasRestantes <= DIAS_ALERTA_VENCIMENTO ? "a_vencer" : "valida", diasRestantes };
}

const MIMES_CERTIDAO = ["application/pdf", "image/png", "image/jpeg"] as const;
/** Limite do arquivo da certidão (o PDF da SEFAZ-MT tem poucas centenas de KB). */
export const LIMITE_ARQUIVO_CERTIDAO_BYTES = 3 * 1024 * 1024;

/** Assinatura dos primeiros bytes de cada tipo aceito: o conteúdo precisa ser do tipo declarado. */
const ASSINATURAS_CERTIDAO: Record<(typeof MIMES_CERTIDAO)[number], number[]> = {
  "application/pdf": [0x25, 0x50, 0x44, 0x46, 0x2d],
  "image/png": [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  "image/jpeg": [0xff, 0xd8, 0xff],
};

export const entradaCertidao = z.object({
  fornecedorCnpj: z
    .string()
    .transform((v) => v.toUpperCase().replace(/[^0-9A-Z]/g, ""))
    .refine(validarCnpj, "CNPJ do fornecedor inválido."),
  tipo: z.literal("cnd_estadual_mt").default("cnd_estadual_mt"),
  numero: z.string().trim().max(60).optional(),
  codigoAutenticidade: z.string().trim().max(80).optional(),
  emitidaEm: z.string().regex(DATA).optional(),
  validaAte: z.string().regex(DATA, "Validade no formato AAAA-MM-DD."),
  arquivo: z.object({
    nome: z.string().trim().min(1).max(200),
    mime: z.enum(MIMES_CERTIDAO, "Envie a certidão em PDF, PNG ou JPEG."),
    conteudoBase64: z.string().min(4),
  }),
  registradaPor: z.string().trim().min(1).max(120),
});
export type EntradaCertidao = z.input<typeof entradaCertidao>;

export interface CertidaoFornecedor {
  id: string;
  fornecedorCnpj: string;
  tipo: "cnd_estadual_mt";
  numero?: string;
  codigoAutenticidade?: string;
  emitidaEm?: string;
  validaAte: string;
  arquivo: { nome: string; mime: string; tamanhoBytes: number; sha256: string };
  registradaPor: string;
  registradaEm: string;
}

/** Arquivo da certidão inválido (vazio ou grande demais): erro do dado enviado, não do servidor. */
export class ErroArquivoCertidao extends Error {}

const TIPO_ALIQUOTA = "construtora_aliquota_icms";
const TIPO_CERTIDAO = "construtora_certidao_fornecedor";
const TIPO_ARQUIVO = "construtora_certidao_arquivo";

export class ServicoSuprimentosFiscaisMt {
  private readonly repo: RepositorioRegistros;
  private readonly agora: () => Date;

  constructor(c: { repositorio: RepositorioRegistros; agora?: () => Date }) {
    this.repo = c.repositorio;
    this.agora = c.agora ?? (() => new Date());
  }

  async registrarAliquota(tenant: string, empresa: string, entrada: EntradaAliquota): Promise<AliquotaInternaIcms> {
    const d = entradaAliquota.parse(entrada);
    const registro: AliquotaInternaIcms = { ...d, registradoEm: this.agora().toISOString() };
    await this.repo.transacao(tenant, (tx) =>
      tx.salvar(TIPO_ALIQUOTA, `${empresa}:${d.uf}:${d.vigenteDesde}`, empresa, registro),
    );
    return registro;
  }

  async aliquotas(tenant: string, empresa: string): Promise<AliquotaInternaIcms[]> {
    const lista = await this.repo.transacao(tenant, (tx) => tx.listar<AliquotaInternaIcms>(TIPO_ALIQUOTA, empresa));
    return lista.sort((a, b) => a.uf.localeCompare(b.uf) || b.vigenteDesde.localeCompare(a.vigenteDesde));
  }

  async difalFrete(
    tenant: string,
    empresa: string,
    p: {
      ufOrigem: string;
      ufDestino?: string;
      valorMercadoriaCentavos: number;
      importado?: boolean;
      valorFreteCentavos?: number;
    },
  ) {
    const difal = calcularDifal(
      {
        ufOrigem: p.ufOrigem,
        ufDestino: p.ufDestino ?? "MT",
        valorCentavos: p.valorMercadoriaCentavos,
        importado: p.importado,
        data: hojeMt(this.agora()),
      },
      await this.aliquotas(tenant, empresa),
    );
    const temFrete = typeof p.valorFreteCentavos === "number" && p.valorFreteCentavos >= 0;
    const frete = temFrete
      ? { valorCentavos: p.valorFreteCentavos as number, origem: "cotação informada" }
      : {
          valorCentavos: null,
          mensagem: "Informe o frete da cotação da transportadora para calcular o custo entregue.",
        };
    const custoEntregueCentavos =
      temFrete && difal.disponivel
        ? p.valorMercadoriaCentavos + difal.valorDifalCentavos + (p.valorFreteCentavos as number)
        : null;
    return { difal, frete, custoEntregueCentavos };
  }

  async registrarCertidao(tenant: string, empresa: string, entrada: EntradaCertidao): Promise<CertidaoFornecedor> {
    const d = entradaCertidao.parse(entrada);
    const bytes = Buffer.from(d.arquivo.conteudoBase64, "base64");
    if (!bytes.length) throw new ErroArquivoCertidao("Arquivo da certidão vazio.");
    if (bytes.length > LIMITE_ARQUIVO_CERTIDAO_BYTES)
      throw new ErroArquivoCertidao("Arquivo da certidão maior que 3 MB.");
    if (!ASSINATURAS_CERTIDAO[d.arquivo.mime].every((b, i) => bytes[i] === b))
      throw new ErroArquivoCertidao("O conteúdo do arquivo não confere com PDF, PNG ou JPEG.");
    const certidao: CertidaoFornecedor = {
      id: randomUUID(),
      fornecedorCnpj: d.fornecedorCnpj,
      tipo: d.tipo,
      ...(d.numero ? { numero: d.numero } : {}),
      ...(d.codigoAutenticidade ? { codigoAutenticidade: d.codigoAutenticidade } : {}),
      ...(d.emitidaEm ? { emitidaEm: d.emitidaEm } : {}),
      validaAte: d.validaAte,
      arquivo: {
        nome: d.arquivo.nome,
        mime: d.arquivo.mime,
        tamanhoBytes: bytes.length,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      },
      registradaPor: d.registradaPor,
      registradaEm: this.agora().toISOString(),
    };
    await this.repo.transacao(tenant, async (tx) => {
      await tx.salvar(TIPO_CERTIDAO, `${empresa}:${certidao.id}`, empresa, certidao);
      await tx.salvar(TIPO_ARQUIVO, `${empresa}:${certidao.id}`, empresa, {
        mime: certidao.arquivo.mime,
        nome: certidao.arquivo.nome,
        conteudoBase64: bytes.toString("base64"),
      });
    });
    return certidao;
  }

  /** Certidões do fornecedor (ou de todos), com a situação calculada pela validade. */
  async certidoes(tenant: string, empresa: string, cnpj?: string) {
    const alvo = cnpj?.toUpperCase().replace(/[^0-9A-Z]/g, "");
    const lista = await this.repo.transacao(tenant, (tx) => tx.listar<CertidaoFornecedor>(TIPO_CERTIDAO, empresa));
    const agora = this.agora();
    return lista
      .filter((c) => !alvo || c.fornecedorCnpj === alvo)
      .sort((a, b) => b.validaAte.localeCompare(a.validaAte) || b.registradaEm.localeCompare(a.registradaEm))
      .map((c) => ({ ...c, ...situacaoCertidao(c.validaAte, agora) }));
  }

  async situacaoFornecedor(tenant: string, empresa: string, cnpj: string) {
    const [maisLonga] = await this.certidoes(tenant, empresa, cnpj);
    if (!maisLonga)
      return {
        situacao: "nao_registrada" as const,
        certidao: null,
        mensagem: "Nenhuma CND estadual registrada. Emita no portal da SEFAZ-MT e envie o arquivo.",
        portalEmissao: PORTAL_CND_SEFAZ_MT,
      };
    return {
      situacao: maisLonga.situacao,
      diasRestantes: maisLonga.diasRestantes,
      certidao: maisLonga,
      mensagem:
        maisLonga.situacao === "vencida"
          ? `CND vencida em ${maisLonga.validaAte}. Emita nova certidão no portal da SEFAZ-MT.`
          : `CND válida até ${maisLonga.validaAte} (conforme o arquivo enviado pela equipe).`,
      portalEmissao: PORTAL_CND_SEFAZ_MT,
    };
  }

  async arquivoCertidao(
    tenant: string,
    empresa: string,
    id: string,
  ): Promise<{ nome: string; mime: string; conteudoBase64: string } | null> {
    return this.repo.transacao(tenant, (tx) =>
      tx.obter<{ nome: string; mime: string; conteudoBase64: string }>(TIPO_ARQUIVO, `${empresa}:${id}`, empresa),
    );
  }
}
