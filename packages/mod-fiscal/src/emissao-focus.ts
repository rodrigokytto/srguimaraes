/**
 * Emissão de NFS-e, NF-e (modelo 55) e NFC-e (modelo 65) pela Focus NFe, por empresa.
 *
 * - Os dados fiscais da empresa (CNPJ, IE/IM, município IBGE, regime e ambiente) ficam gravados por empresa.
 * - O token da conta Focus vem do servidor (cofre de segredos). Sem token, a emissão responde 503: nada de número,
 *   chave ou protocolo montado aqui. Chave de acesso, número, série e protocolo vêm só da resposta do provedor.
 * - Cada documento tem referência única na Focus (`ref`). Resultado desconhecido vira "incerta" e é conciliado
 *   pela mesma referência (consulta ou retorno do webhook), nunca por nova emissão.
 * - O webhook da Focus só dispara uma consulta ao provedor pela referência: o corpo recebido não é confiado.
 */
import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { cnpjValido, normalizarDocumento } from "@plataforma/mod-pessoas";
import { z } from "zod";

export class ErroFiscal extends Error {
  readonly status: number;
  constructor(mensagem: string, status = 400) {
    super(mensagem);
    this.name = "ErroFiscal";
    this.status = status;
  }
}

export type ModeloFiscal = "nfse" | "nfe" | "nfce";
export type AmbienteFiscal = "homologacao" | "producao";

const digitos = (v: string) => v.replace(/\D/g, "");
const textoCurto = (max: number) => z.string().trim().min(1).max(max);

export const empresaFiscalSchema = z
  .object({
    razaoSocial: z.string().trim().min(2).max(160),
    nomeFantasia: z.string().trim().max(160).optional(),
    cnpj: z.string().transform(digitos).refine(cnpjValido, "CNPJ inválido."),
    inscricaoEstadual: z.string().trim().max(20).optional(),
    inscricaoMunicipal: z.string().trim().max(30).optional(),
    uf: z
      .string()
      .trim()
      .length(2)
      .transform((v) => v.toUpperCase()),
    municipio: z.string().trim().min(2).max(100),
    codigoMunicipioIbge: z.string().regex(/^\d{7}$/, "Código IBGE do município com 7 dígitos."),
    cep: z
      .string()
      .transform(digitos)
      .refine((v) => v.length === 8, "CEP com 8 dígitos.")
      .optional(),
    logradouro: z.string().trim().max(120).optional(),
    numero: z.string().trim().max(20).optional(),
    bairro: z.string().trim().max(80).optional(),
    regimeTributario: z.enum(["simples_nacional", "simples_excesso", "normal"]),
    /** Regime de apuração do PIS/COFINS (regime normal): cumulativo (lucro presumido) ou não cumulativo (lucro real). */
    apuracaoPisCofins: z.enum(["cumulativo", "nao_cumulativo"]).optional(),
    ambiente: z.enum(["homologacao", "producao"]),
    contador: z
      .object({
        nome: z.string().trim().min(2).max(120),
        cpf: z
          .string()
          .transform(digitos)
          .refine((v) => v.length === 11, "CPF do contador com 11 dígitos."),
        crc: z.string().trim().min(3).max(20),
        cnpj: z.string().transform(digitos).refine(cnpjValido, "CNPJ do escritório inválido.").optional(),
        email: z.string().email().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();
export type EmpresaFiscal = z.output<typeof empresaFiscalSchema> & { atualizadoEm: string; atualizadoPor: string };

const documentoPessoa = z
  .string()
  .refine((v) => !!normalizarDocumento(v), "CPF/CNPJ inválido.")
  .transform((v) => normalizarDocumento(v)!.documento);
const enderecoSchema = z
  .object({
    logradouro: textoCurto(120),
    numero: textoCurto(20),
    bairro: textoCurto(80),
    municipio: textoCurto(100),
    codigoMunicipioIbge: z.string().regex(/^\d{7}$/),
    uf: z.string().trim().length(2),
    cep: z
      .string()
      .transform(digitos)
      .refine((v) => v.length === 8, "CEP com 8 dígitos."),
  })
  .strict();
const chaveIdempotencia = z.string().regex(/^[a-zA-Z0-9_:.-]{8,120}$/, "Chave de idempotência inválida.");
const origemSchema = z
  .object({ modulo: z.enum(["erp", "otica", "resolve", "imobiliaria"]), referencia: z.string().max(120).optional() })
  .strict();

export const nfseEmissaoSchema = z
  .object({
    chave: chaveIdempotencia,
    tomador: z
      .object({
        nome: z.string().trim().min(2).max(160),
        documento: documentoPessoa,
        email: z.string().email().optional(),
        endereco: enderecoSchema.optional(),
      })
      .strict(),
    discriminacao: z.string().trim().min(5).max(2000),
    valorCentavos: z.number().int().positive().max(100_000_000_000),
    itemListaServico: z.string().regex(/^\d{1,2}\.\d{2}$/, "Item da LC 116 no formato 7.02."),
    codigoTributarioMunicipio: z.string().trim().min(1).max(30),
    aliquotaIss: z.number().min(0).max(5),
    issRetido: z.boolean().default(false),
    origem: origemSchema.optional(),
  })
  .strict();

const FORMAS_PAGAMENTO = {
  dinheiro: "01",
  cheque: "02",
  credito: "03",
  debito: "04",
  crediario: "05",
  boleto: "15",
  pix: "17",
  outro: "99",
} as const;

const itemProdutoSchema = z
  .object({
    codigo: textoCurto(60),
    descricao: textoCurto(120),
    ncm: z
      .string()
      .transform(digitos)
      .refine((v) => v.length === 8, "NCM do item com 8 dígitos."),
    cest: z
      .string()
      .transform(digitos)
      .refine((v) => v.length === 7, "CEST com 7 dígitos.")
      .optional(),
    cfop: z
      .string()
      .regex(/^\d{4}$/)
      .default("5102"),
    unidade: z.string().trim().min(1).max(6).default("UN"),
    quantidade: z.number().positive().max(1_000_000),
    valorUnitarioCentavos: z.number().int().positive().max(10_000_000_000),
    gtin: z
      .string()
      .regex(/^\d{8,14}$/)
      .optional(),
    /** CST/CSOSN do ICMS. No Simples Nacional, o padrão é 102; no regime normal, é obrigatório. */
    icmsSituacaoTributaria: z
      .string()
      .regex(/^\d{2,3}$/)
      .optional(),
    icmsAliquota: z.number().min(0).max(40).optional(),
    pisSituacaoTributaria: z
      .string()
      .regex(/^\d{2}$/)
      .optional(),
    cofinsSituacaoTributaria: z
      .string()
      .regex(/^\d{2}$/)
      .optional(),
    origemMercadoria: z.number().int().min(0).max(8).default(0),
  })
  .strict();
const pagamentoSchema = z
  .object({
    forma: z.enum(
      Object.keys(FORMAS_PAGAMENTO) as [keyof typeof FORMAS_PAGAMENTO, ...(keyof typeof FORMAS_PAGAMENTO)[]],
    ),
    valorCentavos: z.number().int().positive(),
  })
  .strict();

export const nfeEmissaoSchema = z
  .object({
    chave: chaveIdempotencia,
    naturezaOperacao: z.string().trim().min(3).max(60).default("Venda de mercadoria"),
    destinatario: z
      .object({
        nome: z.string().trim().min(2).max(60),
        documento: documentoPessoa,
        inscricaoEstadual: z.string().trim().max(20).optional(),
        email: z.string().email().optional(),
        endereco: enderecoSchema,
      })
      .strict(),
    consumidorFinal: z.boolean().default(false),
    itens: z.array(itemProdutoSchema).min(1).max(990),
    pagamentos: z.array(pagamentoSchema).min(1).max(10),
    origem: origemSchema.optional(),
  })
  .strict();

export const nfceEmissaoSchema = z
  .object({
    chave: chaveIdempotencia,
    consumidor: z
      .object({ nome: z.string().trim().min(2).max(60).optional(), documento: documentoPessoa.optional() })
      .strict()
      .optional(),
    itens: z.array(itemProdutoSchema).min(1).max(990),
    pagamentos: z.array(pagamentoSchema).min(1).max(10),
    origem: origemSchema.optional(),
  })
  .strict();

export type EntradaNfse = z.input<typeof nfseEmissaoSchema>;
export type EntradaNfe = z.input<typeof nfeEmissaoSchema>;
export type EntradaNfce = z.input<typeof nfceEmissaoSchema>;

export type EstadoDocumentoFiscal =
  | "enviando"
  | "processando"
  | "autorizada"
  | "rejeitada"
  | "denegada"
  | "incerta"
  | "cancelada";

export interface DocumentoFiscal {
  id: string;
  ref: string;
  empresaId: string;
  modelo: ModeloFiscal;
  ambiente: AmbienteFiscal;
  cnpjEmitente: string;
  chaveIdempotencia: string;
  hashEntrada: string;
  estado: EstadoDocumentoFiscal;
  numero: string | null;
  serie: string | null;
  chaveAcesso: string | null;
  protocolo: string | null;
  codigoVerificacao: string | null;
  caminhoDanfe: string | null;
  caminhoXml: string | null;
  urlConsulta: string | null;
  qrcodeUrl: string | null;
  mensagem: string | null;
  valorTotalCentavos: number;
  destinatario: { nome: string | null; documentoMascarado: string | null };
  origem: z.output<typeof origemSchema> | null;
  historico: { acao: string; autor: string; em: string; motivo?: string }[];
  criadoEm: string;
  atualizadoEm: string;
}

export interface RetornoFocus {
  estado: Exclude<EstadoDocumentoFiscal, "enviando">;
  numero?: string;
  serie?: string;
  chaveAcesso?: string;
  protocolo?: string;
  codigoVerificacao?: string;
  caminhoDanfe?: string;
  caminhoXml?: string;
  urlConsulta?: string;
  qrcodeUrl?: string;
  mensagem?: string;
}

const respostaFocus = z
  .object({
    status: z.string(),
    status_sefaz: z.union([z.string(), z.number()]).optional(),
    mensagem_sefaz: z.string().optional(),
    mensagem: z.string().optional(),
    numero: z.union([z.string(), z.number()]).optional(),
    serie: z.union([z.string(), z.number()]).optional(),
    chave_nfe: z.string().optional(),
    protocolo: z.string().optional(),
    codigo_verificacao: z.string().optional(),
    caminho_danfe: z.string().optional(),
    url_danfse: z.string().optional(),
    caminho_xml_nota_fiscal: z.string().optional(),
    url: z.string().optional(),
    url_consulta_nf: z.string().optional(),
    qrcode_url: z.string().optional(),
    erros: z.array(z.object({ mensagem: z.string().optional() }).passthrough()).optional(),
  })
  .passthrough();

const curta = (t: string | undefined, max = 300) => (t ? t.slice(0, max) : undefined);
const texto = (v: string | number | undefined) => (v === undefined || v === null ? undefined : String(v));

/** Interpreta a resposta da Focus (emissão, consulta, cancelamento ou webhook). Chave só se tiver 44 dígitos. */
export function interpretarRespostaFocus(modelo: ModeloFiscal, corpo: unknown): RetornoFocus {
  const r = respostaFocus.safeParse(corpo);
  if (!r.success)
    return { estado: "incerta", mensagem: "Resposta do provedor fora do contrato. Consulte pela referência." };
  const d = r.data;
  const mensagem = curta(d.mensagem_sefaz ?? d.mensagem ?? d.erros?.[0]?.mensagem);
  const chave = d.chave_nfe ? digitos(d.chave_nfe) : undefined;
  const comum = {
    numero: texto(d.numero),
    serie: texto(d.serie),
    chaveAcesso: chave && chave.length === 44 ? chave : undefined,
    protocolo: d.protocolo,
    codigoVerificacao: d.codigo_verificacao,
    caminhoDanfe: d.caminho_danfe ?? d.url_danfse,
    caminhoXml: d.caminho_xml_nota_fiscal,
    urlConsulta: d.url_consulta_nf ?? d.url,
    qrcodeUrl: d.qrcode_url,
    mensagem,
  };
  switch (d.status) {
    case "autorizado": {
      const falta = modelo === "nfse" ? !comum.numero : !comum.chaveAcesso || !comum.numero;
      if (falta)
        return {
          estado: "incerta",
          mensagem: "Autorização sem número ou chave de acesso na resposta. Consulte pela referência.",
        };
      return { estado: "autorizada", ...comum };
    }
    case "cancelado":
      return { estado: "cancelada", ...comum };
    case "processando_autorizacao":
    case "processando_cancelamento":
      return { estado: "processando", ...comum };
    case "erro_autorizacao":
      return { estado: "rejeitada", ...comum, mensagem: mensagem ?? "O órgão fiscal rejeitou o documento." };
    case "denegado":
      return { estado: "denegada", ...comum, mensagem: mensagem ?? "Uso denegado pela SEFAZ." };
    default:
      return { estado: "incerta", ...comum, mensagem: mensagem ?? `Status "${d.status}" ainda não reconhecido.` };
  }
}

/** Cliente HTTP da Focus NFe (hosts oficiais fixos, sem seguir redirecionamento com credencial). */
export class ClienteFocusNfe {
  private readonly base: string;
  private readonly token: string;
  private readonly requisitar: typeof fetch;
  constructor(token: string, ambiente: AmbienteFiscal, requisitar: typeof fetch = fetch) {
    if (!token) throw new ErroFiscal("Focus NFe não configurada.", 503);
    this.token = token;
    this.requisitar = requisitar;
    this.base = ambiente === "producao" ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br";
  }
  private async chamar(modelo: ModeloFiscal, caminho: string, metodo: "POST" | "GET" | "DELETE", dados?: unknown) {
    const r = await this.requisitar(`${this.base}${caminho}`, {
      method: metodo,
      redirect: "error",
      signal: AbortSignal.timeout(30_000),
      headers: {
        authorization: `Basic ${Buffer.from(`${this.token}:`).toString("base64")}`,
        accept: "application/json",
        ...(dados ? { "content-type": "application/json" } : {}),
      },
      ...(dados ? { body: JSON.stringify(dados) } : {}),
    });
    const corpo = await r.json().catch(() => null);
    if (!r.ok) {
      const msg = curta((corpo as { mensagem?: string } | null)?.mensagem);
      if (metodo === "POST" && [400, 415, 422].includes(r.status))
        return { estado: "rejeitada", mensagem: msg ?? `O provedor recusou o documento (HTTP ${r.status}).` } as const;
      if (metodo === "DELETE" && [400, 422].includes(r.status))
        throw new ErroFiscal(msg ?? `O provedor recusou o cancelamento (HTTP ${r.status}).`, 422);
      // 401, 404, 409, 429 e 5xx não provam rejeição: conciliar pela mesma referência.
      throw new Error(`Resultado fiscal não confirmado (HTTP ${r.status}).`);
    }
    return interpretarRespostaFocus(modelo, corpo);
  }
  emitir(modelo: ModeloFiscal, ref: string, payload: unknown): Promise<RetornoFocus> {
    return this.chamar(modelo, `/v2/${modelo}?ref=${encodeURIComponent(ref)}`, "POST", payload);
  }
  consultar(modelo: ModeloFiscal, ref: string): Promise<RetornoFocus> {
    return this.chamar(modelo, `/v2/${modelo}/${encodeURIComponent(ref)}?completa=0`, "GET");
  }
  cancelar(modelo: ModeloFiscal, ref: string, justificativa: string): Promise<RetornoFocus> {
    return this.chamar(modelo, `/v2/${modelo}/${encodeURIComponent(ref)}`, "DELETE", { justificativa });
  }
}

// ------------------------------------------------------------------ payloads

const reais = (c: number) => Math.round(c) / 100;
const dataEmissao = (d: Date) => {
  // Horário de Cuiabá (UTC-4), formato aceito pela Focus.
  const local = new Date(d.getTime() - 4 * 3_600_000).toISOString().slice(0, 19);
  return `${local}-04:00`;
};
const docDestino = (doc: string, prefixo: string) =>
  doc.length === 11 ? { [`cpf${prefixo}`]: doc } : { [`cnpj${prefixo}`]: doc };

export function payloadNfseFocus(e: EmpresaFiscal, d: z.output<typeof nfseEmissaoSchema>, agora: Date) {
  return {
    data_emissao: dataEmissao(agora),
    natureza_operacao: 1,
    optante_simples_nacional: e.regimeTributario !== "normal",
    prestador: {
      cnpj: e.cnpj,
      inscricao_municipal: e.inscricaoMunicipal,
      codigo_municipio: e.codigoMunicipioIbge,
    },
    tomador: {
      ...(d.tomador.documento.length === 11 ? { cpf: d.tomador.documento } : { cnpj: d.tomador.documento }),
      razao_social: d.tomador.nome,
      ...(d.tomador.email ? { email: d.tomador.email } : {}),
      ...(d.tomador.endereco
        ? {
            endereco: {
              logradouro: d.tomador.endereco.logradouro,
              numero: d.tomador.endereco.numero,
              bairro: d.tomador.endereco.bairro,
              codigo_municipio: d.tomador.endereco.codigoMunicipioIbge,
              uf: d.tomador.endereco.uf.toUpperCase(),
              cep: d.tomador.endereco.cep,
            },
          }
        : {}),
    },
    servico: {
      discriminacao: d.discriminacao,
      valor_servicos: reais(d.valorCentavos),
      item_lista_servico: d.itemListaServico,
      codigo_tributario_municipio: d.codigoTributarioMunicipio,
      aliquota: d.aliquotaIss,
      iss_retido: d.issRetido,
      codigo_municipio: e.codigoMunicipioIbge,
    },
  };
}

function itensFocus(e: EmpresaFiscal, itens: z.output<typeof itemProdutoSchema>[]) {
  const simples = e.regimeTributario !== "normal";
  return itens.map((it, i) => {
    if (!simples && (!it.icmsSituacaoTributaria || !it.pisSituacaoTributaria || !it.cofinsSituacaoTributaria))
      throw new ErroFiscal(
        `Item ${i + 1}: no regime normal informe a tributação (CST de ICMS, PIS e COFINS) definida pela contabilidade.`,
      );
    const bruto = Math.round(it.quantidade * it.valorUnitarioCentavos);
    return {
      numero_item: i + 1,
      codigo_produto: it.codigo,
      descricao: it.descricao,
      cfop: it.cfop,
      codigo_ncm: it.ncm,
      ...(it.cest ? { cest: it.cest } : {}),
      codigo_barras_comercial: it.gtin ?? "SEM GTIN",
      codigo_barras_tributavel: it.gtin ?? "SEM GTIN",
      unidade_comercial: it.unidade,
      quantidade_comercial: it.quantidade,
      valor_unitario_comercial: reais(it.valorUnitarioCentavos),
      unidade_tributavel: it.unidade,
      quantidade_tributavel: it.quantidade,
      valor_unitario_tributavel: reais(it.valorUnitarioCentavos),
      valor_bruto: reais(bruto),
      icms_origem: it.origemMercadoria,
      icms_situacao_tributaria: it.icmsSituacaoTributaria ?? "102",
      ...(it.icmsAliquota !== undefined ? { icms_aliquota: it.icmsAliquota } : {}),
      pis_situacao_tributaria: it.pisSituacaoTributaria ?? "49",
      cofins_situacao_tributaria: it.cofinsSituacaoTributaria ?? "49",
    };
  });
}
const totalItens = (itens: z.output<typeof itemProdutoSchema>[]) =>
  itens.reduce((s, it) => s + Math.round(it.quantidade * it.valorUnitarioCentavos), 0);
function pagamentosFocus(pags: z.output<typeof pagamentoSchema>[], total: number) {
  const pago = pags.reduce((s, p) => s + p.valorCentavos, 0);
  if (pago < total) throw new ErroFiscal("O valor pago é menor que o total dos itens.");
  return pags.map((p) => ({ forma_pagamento: FORMAS_PAGAMENTO[p.forma], valor_pagamento: reais(p.valorCentavos) }));
}

export function payloadNfeFocus(e: EmpresaFiscal, d: z.output<typeof nfeEmissaoSchema>, agora: Date) {
  const total = totalItens(d.itens);
  const end = d.destinatario.endereco;
  return {
    natureza_operacao: d.naturezaOperacao,
    data_emissao: dataEmissao(agora),
    tipo_documento: 1,
    finalidade_emissao: 1,
    local_destino: end.uf.toUpperCase() === e.uf ? 1 : 2,
    consumidor_final: d.consumidorFinal ? 1 : 0,
    presenca_comprador: 1,
    cnpj_emitente: e.cnpj,
    inscricao_estadual_emitente: e.inscricaoEstadual,
    nome_destinatario: d.destinatario.nome,
    ...docDestino(d.destinatario.documento, "_destinatario"),
    ...(d.destinatario.inscricaoEstadual
      ? {
          inscricao_estadual_destinatario: d.destinatario.inscricaoEstadual,
          indicador_inscricao_estadual_destinatario: 1,
        }
      : { indicador_inscricao_estadual_destinatario: 9 }),
    ...(d.destinatario.email ? { email_destinatario: d.destinatario.email } : {}),
    logradouro_destinatario: end.logradouro,
    numero_destinatario: end.numero,
    bairro_destinatario: end.bairro,
    municipio_destinatario: end.municipio,
    codigo_municipio_destinatario: end.codigoMunicipioIbge,
    uf_destinatario: end.uf.toUpperCase(),
    cep_destinatario: end.cep,
    modalidade_frete: 9,
    items: itensFocus(e, d.itens),
    formas_pagamento: pagamentosFocus(d.pagamentos, total),
  };
}

export function payloadNfceFocus(e: EmpresaFiscal, d: z.output<typeof nfceEmissaoSchema>, agora: Date) {
  const total = totalItens(d.itens);
  return {
    natureza_operacao: "Venda ao consumidor",
    data_emissao: dataEmissao(agora),
    tipo_documento: 1,
    presenca_comprador: 1,
    consumidor_final: 1,
    finalidade_emissao: 1,
    local_destino: 1,
    modalidade_frete: 9,
    cnpj_emitente: e.cnpj,
    inscricao_estadual_emitente: e.inscricaoEstadual,
    ...(d.consumidor?.nome ? { nome_destinatario: d.consumidor.nome } : {}),
    ...(d.consumidor?.documento ? docDestino(d.consumidor.documento, "_destinatario") : {}),
    items: itensFocus(e, d.itens),
    formas_pagamento: pagamentosFocus(d.pagamentos, total),
  };
}

// ------------------------------------------------------------------ serviço

const TIPO = {
  empresa: "fiscal_empresa",
  documento: "fiscal_documento",
  idempotencia: "fiscal_documento_idem",
  ref: "fiscal_documento_ref",
} as const;
const hash = (d: unknown) => createHash("sha256").update(JSON.stringify(d)).digest("hex");
const mascarar = (doc?: string) => (doc ? `***${doc.slice(-4)}` : null);

export interface DepsEmissaoFiscal {
  repositorio: RepositorioRegistros;
  /** Token da conta Focus NFe para o ambiente. Sem ele, emissão, consulta e cancelamento respondem 503. */
  tokenFocus: (ambiente: AmbienteFiscal) => string | undefined;
  requisitar?: typeof fetch;
  agora?: () => Date;
}

export class ServicoEmissaoFiscal {
  private readonly d: DepsEmissaoFiscal;
  private readonly agora: () => Date;
  constructor(d: DepsEmissaoFiscal) {
    this.d = d;
    this.agora = d.agora ?? (() => new Date());
  }

  empresa(tenant: string, empresa: string) {
    return this.d.repositorio.transacao(tenant, (tx) => tx.obter<EmpresaFiscal>(TIPO.empresa, empresa, empresa));
  }

  async salvarEmpresa(tenant: string, empresa: string, autor: string, dados: unknown) {
    const e = empresaFiscalSchema.parse(dados);
    const registro: EmpresaFiscal = { ...e, atualizadoEm: this.agora().toISOString(), atualizadoPor: autor };
    await this.d.repositorio.transacao(tenant, (tx) => tx.salvar(TIPO.empresa, empresa, empresa, registro));
    return registro;
  }

  /** O que falta para emitir; vazio quando pronto. */
  async pendencias(tenant: string, empresa: string, modelo?: ModeloFiscal) {
    const e = await this.empresa(tenant, empresa);
    const p: string[] = [];
    if (!e) p.push("Cadastre os dados fiscais da empresa (CNPJ, município IBGE, regime e ambiente).");
    if (e && (modelo === "nfe" || modelo === "nfce") && !e.inscricaoEstadual)
      p.push("Cadastre a inscrição estadual da empresa para NF-e e NFC-e.");
    if (e && modelo === "nfse" && !e.inscricaoMunicipal)
      p.push("Cadastre a inscrição municipal da empresa para NFS-e.");
    if (!this.d.tokenFocus(e?.ambiente ?? "homologacao"))
      p.push("Focus NFe não configurada: falta o token da conta no cofre do servidor (FOCUS_NFE_TOKEN).");
    if (this.d.repositorio.modo !== "postgres" && e?.ambiente === "producao")
      p.push("Configure o banco persistente antes de emitir em produção.");
    return p;
  }

  private async preparar(tenant: string, empresa: string, modelo: ModeloFiscal) {
    const e = await this.empresa(tenant, empresa);
    if (!e)
      throw new ErroFiscal(
        "Cadastre os dados fiscais da empresa (CNPJ, IE/IM, município IBGE, regime e ambiente) antes de emitir.",
        409,
      );
    if ((modelo === "nfe" || modelo === "nfce") && !e.inscricaoEstadual)
      throw new ErroFiscal("Cadastre a inscrição estadual da empresa para emitir NF-e e NFC-e.", 409);
    if (modelo === "nfse" && !e.inscricaoMunicipal)
      throw new ErroFiscal("Cadastre a inscrição municipal da empresa para emitir NFS-e.", 409);
    if (e.ambiente === "producao" && this.d.repositorio.modo !== "postgres")
      throw new ErroFiscal("Emissão em produção exige banco persistente.", 503);
    const token = this.d.tokenFocus(e.ambiente);
    if (!token) throw new ErroFiscal("Focus NFe não configurada: emissão fiscal indisponível.", 503);
    return { e, cliente: new ClienteFocusNfe(token, e.ambiente, this.d.requisitar) };
  }

  emitirNfse(tenant: string, empresa: string, autor: string, entrada: EntradaNfse) {
    const d = nfseEmissaoSchema.parse(entrada);
    return this.emitir(tenant, empresa, autor, "nfse", d.chave, d, {
      valor: d.valorCentavos,
      destinatario: { nome: d.tomador.nome, documento: d.tomador.documento },
      origem: d.origem,
      payload: (e) => payloadNfseFocus(e, d, this.agora()),
    });
  }

  emitirNfe(tenant: string, empresa: string, autor: string, entrada: EntradaNfe) {
    const d = nfeEmissaoSchema.parse(entrada);
    return this.emitir(tenant, empresa, autor, "nfe", d.chave, d, {
      valor: totalItens(d.itens),
      destinatario: { nome: d.destinatario.nome, documento: d.destinatario.documento },
      origem: d.origem,
      payload: (e) => payloadNfeFocus(e, d, this.agora()),
    });
  }

  emitirNfce(tenant: string, empresa: string, autor: string, entrada: EntradaNfce) {
    const d = nfceEmissaoSchema.parse(entrada);
    return this.emitir(tenant, empresa, autor, "nfce", d.chave, d, {
      valor: totalItens(d.itens),
      destinatario: { nome: d.consumidor?.nome ?? null, documento: d.consumidor?.documento },
      origem: d.origem,
      payload: (e) => payloadNfceFocus(e, d, this.agora()),
    });
  }

  private async emitir(
    tenant: string,
    empresa: string,
    autor: string,
    modelo: ModeloFiscal,
    chave: string,
    entrada: unknown,
    x: {
      valor: number;
      destinatario: { nome: string | null; documento?: string };
      origem?: z.output<typeof origemSchema>;
      payload: (e: EmpresaFiscal) => unknown;
    },
  ) {
    const { e, cliente } = await this.preparar(tenant, empresa, modelo);
    const payload = x.payload(e);
    const hashEntrada = hash({ modelo, entrada, cnpj: e.cnpj, ambiente: e.ambiente });
    const agora = this.agora().toISOString();
    const { doc, novo } = await this.d.repositorio.transacao(tenant, async (tx) => {
      const idem = `${empresa}:${modelo}:${chave}`;
      const existente = await tx.obter<{ id: string }>(TIPO.idempotencia, idem, empresa);
      if (existente) {
        const anterior = await tx.obter<DocumentoFiscal>(TIPO.documento, existente.id, empresa);
        if (!anterior || anterior.hashEntrada !== hashEntrada)
          throw new ErroFiscal("Chave de idempotência já usada com outro documento.", 409);
        return { doc: anterior, novo: false };
      }
      const id = randomUUID();
      const novoDoc: DocumentoFiscal = {
        id,
        ref: `${modelo}${id.replace(/-/g, "")}`,
        empresaId: empresa,
        modelo,
        ambiente: e.ambiente,
        cnpjEmitente: e.cnpj,
        chaveIdempotencia: chave,
        hashEntrada,
        estado: "enviando",
        numero: null,
        serie: null,
        chaveAcesso: null,
        protocolo: null,
        codigoVerificacao: null,
        caminhoDanfe: null,
        caminhoXml: null,
        urlConsulta: null,
        qrcodeUrl: null,
        mensagem: null,
        valorTotalCentavos: x.valor,
        destinatario: { nome: x.destinatario.nome, documentoMascarado: mascarar(x.destinatario.documento) },
        origem: x.origem ?? null,
        historico: [{ acao: "envio_solicitado", autor, em: agora }],
        criadoEm: agora,
        atualizadoEm: agora,
      };
      await tx.salvar(TIPO.documento, id, empresa, novoDoc);
      await tx.salvar(TIPO.idempotencia, idem, empresa, { id });
      await tx.salvar(TIPO.ref, novoDoc.ref, empresa, { id });
      return { doc: novoDoc, novo: true };
    });
    if (!novo) return doc;
    let retorno: RetornoFocus;
    try {
      retorno = await cliente.emitir(modelo, doc.ref, payload);
    } catch {
      retorno = {
        estado: "incerta",
        mensagem: "Resultado do envio desconhecido. Consulte pela mesma referência; não emita de novo.",
      };
    }
    return this.aplicar(tenant, empresa, doc.id, retorno, autor);
  }

  private aplicar(tenant: string, empresa: string, id: string, r: RetornoFocus, autor: string, motivo?: string) {
    return this.d.repositorio.transacao(tenant, async (tx) => {
      const d = await tx.obter<DocumentoFiscal>(TIPO.documento, id, empresa);
      if (!d) throw new ErroFiscal("Documento fiscal não encontrado.", 404);
      if (d.estado === "cancelada") return d;
      if (d.estado === "autorizada" && r.estado !== "cancelada") {
        if (r.mensagem && r.mensagem !== d.mensagem) {
          d.mensagem = r.mensagem;
          await tx.salvar(TIPO.documento, id, empresa, d);
        }
        return d;
      }
      d.estado = r.estado;
      d.numero = r.numero ?? d.numero;
      d.serie = r.serie ?? d.serie;
      d.chaveAcesso = r.chaveAcesso ?? d.chaveAcesso;
      d.protocolo = r.protocolo ?? d.protocolo;
      d.codigoVerificacao = r.codigoVerificacao ?? d.codigoVerificacao;
      d.caminhoDanfe = r.caminhoDanfe ?? d.caminhoDanfe;
      d.caminhoXml = r.caminhoXml ?? d.caminhoXml;
      d.urlConsulta = r.urlConsulta ?? d.urlConsulta;
      d.qrcodeUrl = r.qrcodeUrl ?? d.qrcodeUrl;
      d.mensagem = r.mensagem ?? null;
      d.atualizadoEm = this.agora().toISOString();
      d.historico.push({ acao: `provedor_${r.estado}`, autor, em: d.atualizadoEm, ...(motivo ? { motivo } : {}) });
      await tx.salvar(TIPO.documento, id, empresa, d);
      return d;
    });
  }

  async obter(tenant: string, empresa: string, id: string) {
    return this.d.repositorio.transacao(tenant, (tx) => tx.obter<DocumentoFiscal>(TIPO.documento, id, empresa));
  }

  async listar(tenant: string, empresa: string, filtro: { modelo?: string; estado?: string } = {}) {
    const lista = await this.d.repositorio.transacao(tenant, (tx) =>
      tx.listar<DocumentoFiscal>(TIPO.documento, empresa),
    );
    return lista
      .filter((d) => d.empresaId === empresa)
      .filter((d) => !filtro.modelo || filtro.modelo === "todas" || d.modelo === filtro.modelo)
      .filter((d) => !filtro.estado || filtro.estado === "todas" || d.estado === filtro.estado)
      .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
  }

  private async clienteDoDocumento(tenant: string, empresa: string, id: string) {
    const doc = await this.obter(tenant, empresa, id);
    if (!doc) throw new ErroFiscal("Documento fiscal não encontrado.", 404);
    const token = this.d.tokenFocus(doc.ambiente);
    if (!token) throw new ErroFiscal("Focus NFe não configurada: consulta fiscal indisponível.", 503);
    return { doc, cliente: new ClienteFocusNfe(token, doc.ambiente, this.d.requisitar) };
  }

  async consultar(tenant: string, empresa: string, autor: string, id: string) {
    const { doc, cliente } = await this.clienteDoDocumento(tenant, empresa, id);
    let r: RetornoFocus;
    try {
      r = await cliente.consultar(doc.modelo, doc.ref);
    } catch {
      throw new ErroFiscal("O provedor fiscal não respondeu. Tente consultar de novo em instantes.", 502);
    }
    return this.aplicar(tenant, empresa, id, r, autor);
  }

  async cancelar(tenant: string, empresa: string, autor: string, id: string, justificativa: string) {
    const j = z
      .string()
      .trim()
      .min(15, "A justificativa precisa de ao menos 15 caracteres.")
      .max(255)
      .parse(justificativa);
    const { doc, cliente } = await this.clienteDoDocumento(tenant, empresa, id);
    if (doc.estado === "cancelada") return doc;
    if (doc.estado !== "autorizada") throw new ErroFiscal("Só documento autorizado pode ser cancelado.", 409);
    let r: RetornoFocus;
    try {
      r = await cliente.cancelar(doc.modelo, doc.ref, j);
    } catch (e) {
      if (e instanceof ErroFiscal) throw e;
      throw new ErroFiscal("O provedor não confirmou o cancelamento. Consulte o documento antes de repetir.", 502);
    }
    if (r.estado !== "cancelada" && r.estado !== "processando")
      throw new ErroFiscal(r.mensagem ?? "O cancelamento não foi aceito pelo órgão fiscal.", 422);
    return this.aplicar(tenant, empresa, id, r, autor, j);
  }

  /** Retorno da Focus (webhook): acha o documento pela referência e consulta o provedor; o corpo não é confiado. */
  async processarRetorno(tenant: string, ref: string) {
    if (!/^(nfse|nfe|nfce)[0-9a-f]{32}$/.test(ref)) throw new ErroFiscal("Referência inválida.", 400);
    const vinculo = await this.d.repositorio.transacao(tenant, (tx) => tx.obterRegistro<{ id: string }>(TIPO.ref, ref));
    if (!vinculo?.empresaId || !vinculo.valor) throw new ErroFiscal("Referência não encontrada.", 404);
    return this.consultar(tenant, vinculo.empresaId, "retorno-focus", vinculo.valor.id);
  }
}
