import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import type { CobrancaExterna, EmissorCobranca, PedidoEmissao } from "./tipos-bancarios.ts";

export type { CobrancaExterna } from "./tipos-bancarios.ts";

/** Catálogo de pesquisa: disponibilidade comercial não significa integração implementada. */
export const instituicoes = [
  {
    id: "inter",
    nome: "Banco Inter",
    fonte: "https://developers.inter.co/docs/introducao/nossas-apis",
    interesse: ["cobranca", "pix", "pagamentos", "extrato"],
    adaptador: "planejado",
  },
  {
    id: "sicredi",
    nome: "Sicredi",
    fonte: "https://developers.sicredi.com.br/public/docs/general-information",
    interesse: ["cobranca", "pix", "pagamentos", "extrato"],
    adaptador: "consulta_conciliacao",
  },
  {
    id: "sicoob",
    nome: "Sicoob",
    fonte: "https://developers.sicoob.com.br/",
    interesse: ["cobranca", "pix"],
    adaptador: "consulta_conciliacao",
  },
  {
    id: "bb",
    nome: "Banco do Brasil",
    fonte: "https://developers.bb.com.br/",
    interesse: ["cobranca", "pix", "pagamentos", "credito"],
    adaptador: "consulta_conciliacao",
  },
  {
    id: "itau",
    nome: "Itaú",
    fonte: "https://devportal.itau.com.br/",
    interesse: ["cobranca", "pix", "pagamentos", "credito"],
    adaptador: "planejado",
  },
  {
    id: "santander",
    nome: "Santander",
    fonte: "https://developer.santander.com.br/",
    interesse: ["cobranca", "pix", "pagamentos", "credito"],
    adaptador: "planejado",
  },
  {
    id: "bradesco",
    nome: "Bradesco",
    fonte: "https://banco.bradesco/pix/",
    interesse: ["cobranca", "pix", "pagamentos", "credito"],
    adaptador: "planejado",
  },
  {
    id: "caixa",
    nome: "CAIXA",
    fonte: "https://www.caixa.gov.br/voce/habitacao/Paginas/default.aspx",
    interesse: ["cobranca", "credito"],
    adaptador: "planejado",
  },
  {
    id: "efi",
    nome: "Efí",
    fonte: "https://dev.efipay.com.br/docs/api-pix/cobrancas-com-vencimento/",
    interesse: ["cobranca", "pix"],
    adaptador: "consulta_conciliacao",
  },
  {
    id: "asaas",
    nome: "Asaas",
    fonte: "https://docs.asaas.com/",
    interesse: ["cobranca", "pix", "pagamentos"],
    adaptador: "cobrancas_emissao_consulta",
  },
  {
    id: "mercadopago",
    nome: "Mercado Pago",
    fonte:
      "https://www.mercadopago.com.br/developers/pt/reference/online-payments/checkout-api-payments/get-payment/get",
    interesse: ["cobranca", "pix"],
    adaptador: "consulta_conciliacao",
  },
  {
    id: "pagarme",
    nome: "Pagar.me",
    fonte: "https://docs.pagar.me/",
    interesse: ["cobranca", "pix"],
    adaptador: "planejado",
  },
] as const;
export const entradaConexao = z.object({
  instituicao: z.enum(instituicoes.map((i) => i.id)),
  nome: z.string().trim().min(3).max(100),
  ambiente: z.enum(["homologacao", "producao"]),
  credencialRef: z.string().regex(/^PORTAL_BANCO_[A-Z0-9_]+_TOKEN$/),
  ativo: z.boolean().default(true),
});
export type ConexaoBancaria = z.infer<typeof entradaConexao> & { id: string; empresa: string; criadoEm: string };
export class ConexoesBancarias {
  private repo: RepositorioRegistros;
  private producao: boolean;
  constructor(repo: RepositorioRegistros, producao: boolean) {
    this.repo = repo;
    this.producao = producao;
  }
  async listar(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.listar<ConexaoBancaria>("conexao", empresa));
  }
  async salvar(tenant: string, empresa: string, ator: string, entrada: z.input<typeof entradaConexao>) {
    if (this.producao && this.repo.modo !== "postgres") throw new Error("Conexões exigem persistência em produção.");
    const d = entradaConexao.parse(entrada);
    return this.repo.transacao(tenant, async (tx) => {
      const lista = await tx.listar<ConexaoBancaria>("conexao", empresa);
      if (lista.some((c) => c.credencialRef === d.credencialRef && c.ambiente === d.ambiente))
        throw new Error("Referência já cadastrada neste ambiente.");
      const c = { ...d, id: randomUUID(), empresa, criadoEm: new Date().toISOString() };
      await tx.salvar("conexao", c.id, empresa, c);
      await tx.salvar("auditoria", randomUUID(), empresa, {
        ator,
        acao: "conexao.cadastrada",
        alvo: c.id,
        em: c.criadoEm,
      });
      return c;
    });
  }
  async obter(tenant: string, empresa: string, id: string) {
    const c = await this.repo.transacao(tenant, (tx) => tx.obter<ConexaoBancaria>("conexao", id));
    if (!c || c.empresa !== empresa || !c.ativo) throw new Error("Conexão não disponível.");
    return c;
  }
}
export interface AdaptadorCobranca {
  consultar(id: string): Promise<CobrancaExterna>;
  emissor?: EmissorCobranca;
}
const pagamentoAsaas = z.object({
  id: z.string().regex(/^pay_[\w]+$/),
  customer: z.string(),
  value: z.number().positive(),
  dueDate: z.string().date(),
  status: z.string(),
  paymentDate: z.string().date().nullish(),
  clientPaymentDate: z.string().date().nullish(),
  bankSlipUrl: z.string().nullish(),
  transactionReceiptUrl: z.string().nullish(),
  invoiceUrl: z.string().nullish(),
  billingType: z.string(),
  deleted: z.boolean().optional(),
  externalReference: z.string().nullish(),
});
export function urlAsaas(valor: string | null | undefined): string | undefined {
  if (!valor) return undefined;
  try {
    const u = new URL(valor);
    return u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      (u.hostname === "asaas.com" || u.hostname.endsWith(".asaas.com"))
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
}
/** Consulta e emissão com referência estável; o serviço persiste a reserva antes de enviar. */
export class AsaasConsulta implements AdaptadorCobranca {
  private base: string;
  private token: string;
  private ambiente: "homologacao" | "producao";
  private chamar: typeof fetch;
  constructor(token: string, ambiente: "homologacao" | "producao", chamar: typeof fetch = fetch) {
    this.token = token;
    this.ambiente = ambiente;
    this.chamar = chamar;
    this.base = ambiente === "producao" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3";
  }
  get emissor(): EmissorCobranca {
    return this;
  }
  async emitir(pedido: PedidoEmissao, referencia: string): Promise<CobrancaExterna> {
    const r = await this.chamar(`${this.base}/payments`, {
      method: "POST",
      headers: {
        access_token: this.token,
        "content-type": "application/json",
        "User-Agent": "NossaGuimaraes-Portal/0.1",
      },
      body: JSON.stringify({
        customer: pedido.clienteExterno,
        billingType: pedido.forma,
        value: pedido.valorCentavos / 100,
        dueDate: pedido.vencimento,
        description: pedido.descricao,
        externalReference: referencia,
      }),
      signal: AbortSignal.timeout(15000),
      redirect: "error",
    });
    if (!r.ok) throw new Error("Não foi possível confirmar a emissão no provedor.");
    const p = pagamentoAsaas.parse(await r.json());
    if (p.externalReference !== referencia) throw new Error("Referência divergente.");
    return this.consultar(p.id);
  }
  async recuperar(referencia: string): Promise<CobrancaExterna | null> {
    const lista = z
      .object({ hasMore: z.boolean(), data: z.array(pagamentoAsaas) })
      .parse(await this.get(`/payments?externalReference=${encodeURIComponent(referencia)}&limit=2`));
    if (lista.hasMore || lista.data.length > 1) throw new Error("Mais de uma cobrança exige revisão financeira.");
    const p = lista.data[0];
    if (!p) return null;
    if (p.externalReference !== referencia) throw new Error("Referência divergente.");
    return this.consultar(p.id);
  }
  private async get(caminho: string) {
    const r = await this.chamar(`${this.base}${caminho}`, {
      headers: { access_token: this.token, "User-Agent": "NossaGuimaraes-Portal/0.1" },
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    if (!r.ok) throw new Error(`Provedor indisponível para esta consulta (${r.status}).`);
    return r.json();
  }
  async consultar(id: string): Promise<CobrancaExterna> {
    z.string()
      .regex(/^pay_[\w]{3,100}$/)
      .parse(id);
    const p = pagamentoAsaas.parse(await this.get(`/payments/${id}`));
    if (p.id !== id) throw new Error("Identificador divergente no provedor.");
    const situacao = p.deleted
      ? "cancelada"
      : ["RECEIVED", "RECEIVED_IN_CASH"].includes(p.status)
        ? "paga"
        : p.status === "REFUNDED"
          ? "estornada"
          : [
                "PENDING",
                "OVERDUE",
                "CONFIRMED",
                "AWAITING_RISK_ANALYSIS",
                "DUNNING_REQUESTED",
                "DUNNING_RECEIVED",
              ].includes(p.status)
            ? "aberta"
            : null;
    if (!situacao) throw new Error("Situação do provedor exige revisão financeira.");
    let linhaDigitavel: string | undefined, pix: string | undefined;
    // Falha ao obter instrumento não impede conciliar um recebimento confirmado.
    if (situacao === "aberta") {
      if (p.billingType === "BOLETO")
        try {
          const b = z
            .object({ identificationField: z.string().regex(/^\d{47,48}$/) })
            .parse(await this.get(`/payments/${id}/identificationField`));
          linhaDigitavel = b.identificationField;
        } catch {}
      if (["PIX", "BOLETO", "UNDEFINED"].includes(p.billingType))
        try {
          const q = z
            .object({ payload: z.string().max(1000), expirationDate: z.string().optional() })
            .parse(await this.get(`/payments/${id}/pixQrCode`));
          if (!q.expirationDate || Date.parse(q.expirationDate) > Date.now()) pix = q.payload;
        } catch {}
    }
    return {
      id: p.id,
      cliente: p.customer,
      valorCentavos: Math.round(p.value * 100),
      vencimento: p.dueDate,
      situacao,
      pagoEm: p.paymentDate ?? p.clientPaymentDate ?? undefined,
      boletoUrl: urlAsaas(p.bankSlipUrl),
      comprovanteUrl: situacao === "paga" ? urlAsaas(p.transactionReceiptUrl) : undefined,
      faturaUrl: urlAsaas(p.invoiceUrl),
      linhaDigitavel,
      pix,
      ambiente: this.ambiente,
    };
  }
}
