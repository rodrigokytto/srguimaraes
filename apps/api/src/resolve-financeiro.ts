/**
 * Parâmetros financeiros e fiscais da Resolve por empresa, gravados pela equipe (itens 15 e 16 da auditoria v37),
 * e a transferência Pix do Asaas para o repasse aos parceiros.
 *
 * Antes, a taxa da plataforma (18%) e o ISS (3%) estavam escritos no código. Agora:
 * - cada empresa grava a taxa padrão da plataforma, o ISS retido no repasse e os dados da NFS-e;
 * - sem parâmetro gravado, o cálculo não inventa: o repasse fica pendente e diz o que falta;
 * - o repasse pode ir por Pix pela transferência do Asaas (quando a chave da API existe) e só vira "pago" quando o
 *   Asaas avisa que a transferência foi concluída; sem Asaas, a equipe registra o pagamento feito no banco.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { criarProtecao, type DepsProtecao } from "./ia-onda33.ts";
import { ErroHttp } from "./imobiliaria-operacao-tipos.ts";

const TIPO = "resolve_parametros";

export interface ParametrosResolve {
  /** Parte da plataforma sobre a ordem quando o parceiro não tem percentual próprio (repasse = 100 − taxa). */
  taxaPlataformaPct: number | null;
  /** ISS retido do parceiro no repasse (quando a empresa é substituta tributária). */
  issRetidoPct: number | null;
  /** Dados da NFS-e da Resolve (emitente e serviço), usados pelo emissor do módulo Fiscal. */
  nfse: {
    razaoSocial: string;
    cnpj: string;
    inscricaoMunicipal: string;
    codigoMunicipio: string;
    itemListaServico: string;
    codigoTributarioMunicipio: string;
    aliquotaIssPct: number;
    optanteSimples: boolean;
  } | null;
  atualizadoEm: string;
  atualizadoPor: string;
}

const entrada = z.object({
  taxaPlataformaPct: z.number().min(0).max(100).nullable().default(null),
  issRetidoPct: z.number().min(0).max(5).nullable().default(null),
  nfse: z
    .object({
      razaoSocial: z.string().trim().min(2).max(160),
      cnpj: z
        .string()
        .transform((v) => v.replace(/\D/g, ""))
        .refine((v) => v.length === 14, "CNPJ com 14 dígitos."),
      inscricaoMunicipal: z.string().trim().min(1).max(30),
      codigoMunicipio: z.string().regex(/^\d{7}$/, "Código IBGE do município com 7 dígitos."),
      itemListaServico: z.string().regex(/^\d{1,2}\.\d{2}$/, "Item da LC 116 no formato 7.02."),
      codigoTributarioMunicipio: z.string().trim().min(1).max(30),
      aliquotaIssPct: z.number().min(0).max(5),
      optanteSimples: z.boolean(),
    })
    .nullable()
    .default(null),
});

export class ServicoParametrosResolve {
  private repo: RepositorioRegistros;
  private agora: () => Date;
  constructor(repo: RepositorioRegistros, agora: () => Date = () => new Date()) {
    this.repo = repo;
    this.agora = agora;
  }
  obter(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, (tx) => tx.obter<ParametrosResolve>(TIPO, empresa, empresa));
  }
  async salvar(tenant: string, empresa: string, autor: string, corpo: unknown) {
    const d = entrada.parse(corpo);
    const p: ParametrosResolve = { ...d, atualizadoEm: this.agora().toISOString(), atualizadoPor: autor };
    await this.repo.transacao(tenant, (tx) => tx.salvar(TIPO, empresa, empresa, p));
    return p;
  }
}

/** Cálculo do repasse: percentual do parceiro (ou 100 − taxa da plataforma) e ISS retido gravados. */
export function calcularRepasse(
  baseCentavos: number,
  percentualParceiro: number | null,
  p: Pick<ParametrosResolve, "taxaPlataformaPct" | "issRetidoPct"> | null,
) {
  const percentual = percentualParceiro ?? (p?.taxaPlataformaPct != null ? 100 - p.taxaPlataformaPct : null);
  if (percentual === null) return null;
  const bruto = Math.round((baseCentavos * percentual) / 100);
  const iss = p?.issRetidoPct ? Math.round((bruto * p.issRetidoPct) / 100) : 0;
  return { percentual, brutoCentavos: bruto, issRetidoCentavos: iss, liquidoCentavos: bruto - iss };
}

// ---------------------------------------------------------------------------------------------------------------
// Transferência Pix do Asaas (repasse)
// ---------------------------------------------------------------------------------------------------------------

export interface TransferenciaPix {
  transferir(p: {
    valorCentavos: number;
    chavePix: string;
    descricao: string;
    referenciaExterna: string;
  }): Promise<{ id: string; situacao: string }>;
}

/** Tipo da chave Pix pelo formato (telefone precisa vir com +55 para não confundir com CPF). */
export function tipoChavePix(chave: string): "EMAIL" | "EVP" | "PHONE" | "CNPJ" | "CPF" | null {
  const c = chave.trim();
  if (/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c)) return "EMAIL";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return "EVP";
  if (/^\+55\d{10,11}$/.test(c.replace(/[\s()-]/g, ""))) return "PHONE";
  const d = c.replace(/\D/g, "");
  if (d.length === 14) return "CNPJ";
  if (d.length === 11) return "CPF";
  return null;
}

/** POST /v3/transfers do Asaas (mesma chave e ambiente do cliente de cobrança). */
export class ClienteAsaasTransferenciaHttp implements TransferenciaPix {
  private chave: string;
  private base: string;
  private requisitar: typeof fetch;
  constructor(chave: string, sandbox: boolean, requisitar: typeof fetch = fetch) {
    if (!chave) throw new Error("Chave do Asaas não configurada.");
    this.chave = chave;
    this.base = sandbox ? "https://sandbox.asaas.com/v3" : "https://api.asaas.com/v3";
    this.requisitar = requisitar;
  }
  async transferir(p: { valorCentavos: number; chavePix: string; descricao: string; referenciaExterna: string }) {
    const tipo = tipoChavePix(p.chavePix);
    if (!tipo) throw new Error("Chave Pix do parceiro em formato não reconhecido (telefone com +55).");
    const chave = tipo === "CPF" || tipo === "CNPJ" ? p.chavePix.replace(/\D/g, "") : p.chavePix.trim();
    const r = await this.requisitar(`${this.base}/transfers`, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
      headers: { "content-type": "application/json", access_token: this.chave },
      body: JSON.stringify({
        value: p.valorCentavos / 100,
        pixAddressKey: chave,
        pixAddressKeyType: tipo,
        description: p.descricao.slice(0, 140),
        externalReference: p.referenciaExterna,
      }),
    });
    if (!r.ok) throw new Error(`O Asaas recusou a transferência (HTTP ${r.status}).`);
    const j = (await r.json()) as { id?: string; status?: string };
    if (!j.id) throw new Error("O Asaas não devolveu o identificador da transferência.");
    return { id: j.id, situacao: j.status ?? "PENDING" };
  }
}

export const referenciaRepasse = (site: string, protocolo: string) => `resolve-repasse:${site}:${protocolo}`;
export function lerReferenciaRepasse(ref: string): { site: string; protocolo: string } | null {
  const m = /^resolve-repasse:([a-z0-9-]{2,60}):(RES-\d{4}-\d{6})$/i.exec(ref.trim());
  return m ? { site: m[1] as string, protocolo: (m[2] as string).toUpperCase() } : null;
}

const FINANCEIRO = [
  "financeiro.operar",
  "financeiro.admin",
  "portal.gerenciar",
  "acesso.gerenciar",
  "resolve.operacao",
];

export function registrarParametrosResolve(
  app: FastifyInstance,
  deps: DepsProtecao & { parametros: ServicoParametrosResolve },
) {
  const rota = criarProtecao(deps);
  app.get(
    "/api/resolve/equipe/parametros",
    rota(FINANCEIRO, async (e) => {
      const p = await deps.parametros.obter(e.tenantId, e.empresaId);
      return { ok: true, parametros: p, pendencias: p ? [] : ["Grave a taxa da plataforma e o ISS retido."] };
    }),
  );
  app.put(
    "/api/resolve/equipe/parametros",
    rota(["financeiro.admin", "acesso.gerenciar", "portal.gerenciar"], async (e, req) => {
      try {
        return { ok: true, parametros: await deps.parametros.salvar(e.tenantId, e.empresaId, e.usuarioId, req.body) };
      } catch (err) {
        if (err instanceof z.ZodError) throw new ErroHttp(400, err.issues[0]?.message ?? "Dados inválidos.");
        throw err;
      }
    }),
  );
}
