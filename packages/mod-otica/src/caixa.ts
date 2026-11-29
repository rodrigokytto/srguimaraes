import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { ErroOtica, FORMAS_PAGAMENTO, type Venda } from "./dominio.ts";

/*
 * Caixa da loja com fechamento cego: o operador abre com o troco, vende e, no fechamento, informa só o dinheiro
 * contado na gaveta, sem ver o esperado. O esperado é calculado das vendas gravadas (pagas na loja durante o
 * turno), por forma de pagamento. Antes, o "sistema" recebia os totais de quem chamava.
 */

const TIPO = "caixa";
type Forma = (typeof FORMAS_PAGAMENTO)[number];

export const aberturaCaixa = z
  .object({ lojaId: z.string().uuid(), saldoAberturaCentavos: z.number().int().nonnegative().max(100_000_000) })
  .strict();
export const fechamentoCaixa = z
  .object({
    caixaId: z.string().uuid(),
    /** Dinheiro contado na gaveta (cego: o operador não vê o esperado antes de informar). */
    dinheiroContadoCentavos: z.number().int().nonnegative().max(100_000_000),
    observacao: z.string().trim().max(500).optional(),
  })
  .strict();

export interface Caixa {
  id: string;
  empresaId: string;
  lojaId: string;
  operador: string;
  saldoAberturaCentavos: number;
  abertoEm: string;
  status: "aberto" | "fechado";
  fechamento: {
    dinheiroContadoCentavos: number;
    esperado: Record<Forma, number> & { dinheiroNaGaveta: number; totalVendas: number };
    vendasConsideradas: number;
    diferencaCentavos: number;
    situacao: "conforme" | "sobra" | "falta";
    observacao: string | null;
    fechadoEm: string;
    fechadoPor: string;
    /** SHA-256 do fechamento (caixa + esperado + contado + vendas consideradas). */
    hashSha256: string;
  } | null;
}

/** Totais por forma das vendas pagas na loja dentro do turno [abertura, fechamento]. */
export function apurarVendas(vendas: Venda[], lojaId: string, de: string, ate: string) {
  const consideradas = vendas.filter(
    (v) => v.lojaId === lojaId && v.status === "paga" && v.pagaEm !== null && v.pagaEm >= de && v.pagaEm <= ate,
  );
  const porForma = Object.fromEntries(FORMAS_PAGAMENTO.map((f) => [f, 0])) as Record<Forma, number>;
  for (const v of consideradas) porForma[v.formaPagamento] += v.totalCentavos;
  return { porForma, consideradas };
}

export class CaixasOtica {
  constructor(
    private readonly repo: RepositorioRegistros,
    private readonly vendas: (tenant: string, empresa: string) => Promise<Venda[]>,
    private readonly lojaAtiva: (tenant: string, empresa: string, lojaId: string) => Promise<boolean>,
    private readonly agora: () => Date = () => new Date(),
  ) {}

  /** Lista sem o esperado dos caixas abertos (mantém o fechamento cego). */
  async listar(tenant: string, empresa: string, lojaId?: string) {
    const lista = await this.repo.transacao(tenant, (tx) => tx.listar<Caixa>(TIPO, empresa));
    return lista
      .filter((c) => c.empresaId === empresa && (!lojaId || c.lojaId === lojaId))
      .sort((a, b) => b.abertoEm.localeCompare(a.abertoEm));
  }

  async abrir(tenant: string, empresa: string, autor: string, dados: z.input<typeof aberturaCaixa>) {
    const d = aberturaCaixa.parse(dados);
    if (!(await this.lojaAtiva(tenant, empresa, d.lojaId))) throw new ErroOtica("Loja não encontrada.");
    return this.repo.transacao(tenant, async (tx) => {
      const abertos = (await tx.listar<Caixa>(TIPO, empresa)).filter(
        (c) => c.lojaId === d.lojaId && c.status === "aberto",
      );
      if (abertos.length) throw new ErroOtica("Já há um caixa aberto nesta loja: feche-o antes.");
      const caixa: Caixa = {
        id: randomUUID(),
        empresaId: empresa,
        lojaId: d.lojaId,
        operador: autor,
        saldoAberturaCentavos: d.saldoAberturaCentavos,
        abertoEm: this.agora().toISOString(),
        status: "aberto",
        fechamento: null,
      };
      await tx.salvar(TIPO, caixa.id, empresa, caixa);
      return caixa;
    });
  }

  async fechar(tenant: string, empresa: string, autor: string, dados: z.input<typeof fechamentoCaixa>) {
    const d = fechamentoCaixa.parse(dados);
    const vendas = await this.vendas(tenant, empresa);
    const agora = this.agora().toISOString();
    return this.repo.transacao(tenant, async (tx) => {
      const caixa = await tx.obter<Caixa>(TIPO, d.caixaId, empresa);
      if (!caixa || caixa.empresaId !== empresa) throw new ErroOtica("Caixa não encontrado.");
      if (caixa.status === "fechado") throw new ErroOtica("Este caixa já foi fechado.");
      const { porForma, consideradas } = apurarVendas(vendas, caixa.lojaId, caixa.abertoEm, agora);
      const dinheiroNaGaveta = caixa.saldoAberturaCentavos + porForma.dinheiro;
      const diferenca = d.dinheiroContadoCentavos - dinheiroNaGaveta;
      const esperado = {
        ...porForma,
        dinheiroNaGaveta,
        totalVendas: Object.values(porForma).reduce((s, v) => s + v, 0),
      };
      const vendasIds = consideradas.map((v) => v.id).sort();
      const fechamento: NonNullable<Caixa["fechamento"]> = {
        dinheiroContadoCentavos: d.dinheiroContadoCentavos,
        esperado,
        vendasConsideradas: consideradas.length,
        diferencaCentavos: diferenca,
        situacao: diferenca === 0 ? "conforme" : diferenca > 0 ? "sobra" : "falta",
        observacao: d.observacao ?? null,
        fechadoEm: agora,
        fechadoPor: autor,
        hashSha256: createHash("sha256")
          .update(
            JSON.stringify({
              caixa: caixa.id,
              abertoEm: caixa.abertoEm,
              agora,
              esperado,
              contado: d.dinheiroContadoCentavos,
              vendasIds,
            }),
          )
          .digest("hex"),
      };
      const fechado: Caixa = { ...caixa, status: "fechado", fechamento };
      await tx.salvar(TIPO, caixa.id, empresa, fechado);
      return fechado;
    });
  }
}
