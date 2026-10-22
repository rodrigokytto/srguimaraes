import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";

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
    adaptador: "planejado",
  },
  {
    id: "sicoob",
    nome: "Sicoob",
    fonte: "https://developers.sicoob.com.br/",
    interesse: ["cobranca", "pix"],
    adaptador: "planejado",
  },
  {
    id: "bb",
    nome: "Banco do Brasil",
    fonte: "https://developers.bb.com.br/",
    interesse: ["cobranca", "pix", "pagamentos", "credito"],
    adaptador: "planejado",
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
    fonte: "https://dev.efipay.com.br/docs/sdk/node/",
    interesse: ["cobranca", "pix", "pagamentos"],
    adaptador: "planejado",
  },
  {
    id: "asaas",
    nome: "Asaas",
    fonte: "https://docs.asaas.com/",
    interesse: ["cobranca", "pix", "pagamentos"],
    adaptador: "consulta_cobrancas",
  },
  {
    id: "mercadopago",
    nome: "Mercado Pago",
    fonte: "https://www.mercadopago.com.br/developers/pt/docs",
    interesse: ["cobranca", "pix"],
    adaptador: "planejado",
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
export type CobrancaExterna = {
  id: string;
  cliente: string;
  valorCentavos: number;
  vencimento: string;
  situacao: "aberta" | "paga" | "cancelada" | "estornada";
  pagoEm?: string;
  boletoUrl?: string;
  faturaUrl?: string;
  linhaDigitavel?: string;
  pix?: string;
  ambiente: "homologacao" | "producao";
};
export interface AdaptadorCobranca {
  consultar(id: string): Promise<CobrancaExterna>;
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
  invoiceUrl: z.string().nullish(),
  billingType: z.string(),
  deleted: z.boolean().optional(),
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
/** Consulta somente. Emissão/transferência exige adaptador e homologação específicos. */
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
  private async get(caminho: string) {
    const r = await this.chamar(`${this.base}${caminho}`, {
      headers: { access_token: this.token, "User-Agent": "NossaCasa-Portal/0.1" },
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
      faturaUrl: urlAsaas(p.invoiceUrl),
      linhaDigitavel,
      pix,
      ambiente: this.ambiente,
    };
  }
}
