/**
 * Cliente HTTP comum da API do Asaas (v3), usado pela cobrança da imobiliária e pelo financeiro do ERP.
 *
 * - Sem chave (ASAAS_API_KEY ou a chave da subconta), toda chamada falha com 503 "não configurado": nada é simulado.
 * - Erro do provedor vira 502 com o código HTTP; o corpo da resposta (que pode ter dados do pagador) não vai para
 *   a mensagem nem para log.
 * - CPF/CNPJ nunca vai em URL: o cliente é buscado pela referência externa, um hash do documento.
 * - Com `escopo` (ERP), o hash leva tenant e empresa (`cli-<sha256>`): a mesma chave Asaas usada por vários
 *   tenants não faz um reaproveitar o cadastro (e-mail/telefone) do outro. Sem `escopo` fica o esquema antigo
 *   da imobiliária (`doc-<sha256>` só do documento), para continuar achando os clientes já cadastrados.
 */
import { createHash } from "node:crypto";

export type FormaCobrancaAsaas = "BOLETO" | "PIX" | "CREDIT_CARD" | "UNDEFINED";

export interface PagamentoAsaas {
  id: string;
  status: string;
  value: number;
  netValue?: number;
  billingType?: string;
  dueDate?: string;
  paymentDate?: string | null;
  clientPaymentDate?: string | null;
  confirmedDate?: string | null;
  nossoNumero?: string | null;
  invoiceUrl?: string | null;
  bankSlipUrl?: string | null;
  externalReference?: string | null;
}

export interface SubcontaAsaas {
  id: string;
  walletId: string;
  apiKey?: string;
  name?: string;
}

export interface MovimentoExtratoAsaas {
  id: string;
  value: number;
  balance?: number;
  type: string;
  date: string;
  description?: string;
  paymentId?: string | null;
  transferId?: string | null;
}

export interface TransferenciaAsaas {
  id: string;
  status: string;
  value: number;
  netValue?: number;
  transferFee?: number;
  effectiveDate?: string | null;
  scheduleDate?: string | null;
  walletId?: string | null;
}

/** Status do Asaas que significam dinheiro recebido. */
export const STATUS_PAGO_ASAAS = new Set(["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH"]);

export class ErroAsaas extends Error {
  status: number;
  /** Status HTTP que o próprio Asaas devolveu (ex.: 404 = recurso inexistente), quando houve resposta. */
  statusProvedor: number | null;
  constructor(mensagem: string, status: number, statusProvedor: number | null = null) {
    super(mensagem);
    this.name = "ErroAsaas";
    this.status = status;
    this.statusProvedor = statusProvedor;
  }
}

export const ASAAS_NAO_CONFIGURADO = "Integração Asaas não configurada (ASAAS_API_KEY).";

export class ClienteAsaas {
  private readonly apiKey: string;
  readonly baseUrl: string;
  private readonly http: typeof fetch;

  constructor(apiKey?: string, opcoes: { ambiente?: "homologacao" | "producao"; fetch?: typeof fetch } = {}) {
    this.apiKey = (apiKey ?? process.env.ASAAS_API_KEY ?? "").trim();
    const ambiente = opcoes.ambiente ?? "producao";
    this.baseUrl =
      ambiente === "producao" && !process.env.ASAAS_SANDBOX
        ? "https://api.asaas.com/v3"
        : "https://sandbox.asaas.com/v3";
    this.http = opcoes.fetch ?? fetch;
  }

  get ambiente(): "homologacao" | "producao" {
    return this.baseUrl.includes("sandbox") ? "homologacao" : "producao";
  }

  temChave(): boolean {
    return this.apiKey.length > 0;
  }

  /** Mesmo ambiente, outra chave (a da subconta da empresa). */
  comChave(apiKey: string): ClienteAsaas {
    return new ClienteAsaas(apiKey, { ambiente: this.ambiente, fetch: this.http });
  }

  async requisitar<T>(metodo: "GET" | "POST" | "DELETE", caminho: string, corpo?: unknown): Promise<T> {
    if (!this.temChave()) throw new ErroAsaas(ASAAS_NAO_CONFIGURADO, 503);
    const r = await this.http(`${this.baseUrl}${caminho}`, {
      method: metodo,
      headers: { "Content-Type": "application/json", access_token: this.apiKey, "User-Agent": "plataforma-erp/1.0" },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    });
    if (!r.ok) throw new ErroAsaas(`O Asaas recusou a operação (HTTP ${r.status}).`, 502, r.status);
    return (await r.json()) as T;
  }

  /** Busca o cliente pela referência (hash do documento, e do tenant/empresa quando há escopo) ou cadastra. */
  async garantirCliente(p: {
    nome: string;
    cpfCnpj: string;
    email?: string | null;
    telefone?: string | null;
    escopo?: { tenant: string; empresa: string };
  }): Promise<string> {
    const doc = p.cpfCnpj.replace(/\D/g, "");
    const referencia = p.escopo
      ? `cli-${createHash("sha256").update(`${p.escopo.tenant}:${p.escopo.empresa}:${doc}`).digest("hex").slice(0, 32)}`
      : `doc-${createHash("sha256").update(doc).digest("hex").slice(0, 32)}`;
    try {
      const achados = await this.requisitar<{ data?: Array<{ id: string }> }>(
        "GET",
        `/customers?externalReference=${referencia}`,
      );
      const id = achados.data?.[0]?.id;
      if (id) return id;
    } catch (e) {
      if (e instanceof ErroAsaas && e.status === 503) throw e;
      // Busca falhou: tenta cadastrar mesmo assim.
    }
    const novo = await this.requisitar<{ id: string }>("POST", "/customers", {
      name: p.nome,
      cpfCnpj: doc,
      externalReference: referencia,
      email: p.email || undefined,
      mobilePhone: p.telefone?.replace(/\D/g, "") || undefined,
    });
    return novo.id;
  }

  criarCobranca(p: {
    cliente: string;
    forma: FormaCobrancaAsaas;
    valorCentavos: number;
    vencimento: string;
    descricao: string;
    referenciaExterna: string;
  }): Promise<PagamentoAsaas> {
    return this.requisitar<PagamentoAsaas>("POST", "/payments", {
      customer: p.cliente,
      billingType: p.forma,
      value: p.valorCentavos / 100,
      dueDate: p.vencimento,
      description: p.descricao,
      externalReference: p.referenciaExterna,
      postalService: false,
    });
  }

  obterCobranca(id: string): Promise<PagamentoAsaas> {
    return this.requisitar<PagamentoAsaas>("GET", `/payments/${encodeURIComponent(id)}`);
  }

  /** Linha digitável e código de barras do boleto (vazio se a forma não tiver boleto). */
  async linhaDigitavel(id: string): Promise<{ linhaDigitavel: string; codigoBarras: string; nossoNumero: string }> {
    try {
      const d = await this.requisitar<{ identificationField?: string; barCode?: string; nossoNumero?: string }>(
        "GET",
        `/payments/${encodeURIComponent(id)}/identificationField`,
      );
      return {
        linhaDigitavel: d.identificationField ?? "",
        codigoBarras: d.barCode ?? "",
        nossoNumero: d.nossoNumero ?? "",
      };
    } catch {
      return { linhaDigitavel: "", codigoBarras: "", nossoNumero: "" };
    }
  }

  /** QR Code do Pix dinâmico gerado pelo Asaas para a cobrança (vazio se a forma não tiver Pix). */
  async pixQrCode(id: string): Promise<{ imagem: string; copiaECola: string }> {
    try {
      const d = await this.requisitar<{ encodedImage?: string; payload?: string }>(
        "GET",
        `/payments/${encodeURIComponent(id)}/pixQrCode`,
      );
      return {
        imagem: d.encodedImage ? `data:image/png;base64,${d.encodedImage}` : "",
        copiaECola: d.payload ?? "",
      };
    } catch {
      return { imagem: "", copiaECola: "" };
    }
  }

  // ----- conta digital (subcontas, saldo, extrato e transferências) -----

  criarSubconta(dados: Record<string, unknown>): Promise<SubcontaAsaas> {
    return this.requisitar<SubcontaAsaas>("POST", "/accounts", dados);
  }

  saldo(): Promise<{ balance: number }> {
    return this.requisitar<{ balance: number }>("GET", "/finance/balance");
  }

  extrato(p: { inicio: string; fim: string; offset?: number; limite?: number }) {
    const q = new URLSearchParams({
      startDate: p.inicio,
      finishDate: p.fim,
      offset: String(p.offset ?? 0),
      limit: String(p.limite ?? 50),
    });
    return this.requisitar<{ data: MovimentoExtratoAsaas[]; hasMore?: boolean; totalCount?: number }>(
      "GET",
      `/financialTransactions?${q.toString()}`,
    );
  }

  transferirParaCarteira(p: { valorCentavos: number; walletId: string; descricao?: string }) {
    return this.requisitar<TransferenciaAsaas>("POST", "/transfers", {
      value: p.valorCentavos / 100,
      walletId: p.walletId,
      description: p.descricao,
    });
  }

  obterTransferencia(id: string) {
    return this.requisitar<TransferenciaAsaas>("GET", `/transfers/${encodeURIComponent(id)}`);
  }
}
