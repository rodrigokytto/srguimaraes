import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import type { ReferenciaSinapi, RepositorioSinapi } from "./sinapi.ts";

/**
 * Monitor de índices da construção (INCC, IPCA, CUB-MT e SINAPI-MT).
 *
 * - INCC e IPCA vêm da API pública do SGS do Banco Central (variação % mensal). Cada leitura é gravada
 *   por tenant e empresa com a série, o mês de referência, a fonte e a data da consulta.
 * - CUB-MT (Sinduscon-MT) e SINAPI-MT (Caixa/IBGE) não têm API: a equipe informa a carga mensal
 *   (valor em R$/m², mês e a URL da publicação). Sem carga, o monitor responde "sem carga".
 * - O reajuste de contrato usa somente leituras gravadas; falta de mês = não calcula.
 */

export type IndiceConstrucao = "INCC" | "IPCA" | "CUB-MT" | "SINAPI-MT";
export type IndiceSgs = "INCC" | "IPCA";
export type IndiceCarga = "CUB-MT" | "SINAPI-MT";

/**
 * Séries do SGS (catálogo: https://www3.bcb.gov.br/sgspub). 192 = INCC (FGV, variação % mensal);
 * 433 = IPCA (IBGE, variação % mensal). A série 189 é o IGP-M e não serve para INCC.
 */
export const SERIES_SGS: Record<IndiceSgs, number> = { INCC: 192, IPCA: 433 };

export const ROTULOS_INDICES: Record<IndiceConstrucao, string> = {
  INCC: "INCC (FGV) — SGS 192",
  IPCA: "IPCA (IBGE) — SGS 433",
  "CUB-MT": "CUB-MT (Sinduscon-MT)",
  "SINAPI-MT": "SINAPI-MT — custo médio do m² (Caixa/IBGE)",
};

const ORDEM: IndiceConstrucao[] = ["INCC", "IPCA", "CUB-MT", "SINAPI-MT"];

export interface LeituraIndice {
  indice: IndiceConstrucao;
  /** Mês de referência "AAAA-MM". */
  referencia: string;
  /** SGS: variação % no mês. CUB/SINAPI: R$/m². */
  valor: number;
  unidade: "%_mes" | "R$/m2";
  fonte: string;
  fonteUrl: string;
  serieSgs?: number;
  /** Padrão do CUB (ex.: R8-N) ou regime do SINAPI (desonerado / não desonerado). */
  detalhe?: string;
  /** Data e hora da consulta ao SGS ou da carga pela equipe (ISO). */
  consultadoEm: string;
  registradoPor: string;
}

const TIPO_LEITURA = "construtora_indice_leitura";
const MES = /^\d{4}-(0[1-9]|1[0-2])$/;

type Buscar = (url: string, init?: RequestInit) => Promise<Response>;

const doisDigitos = (n: number) => String(n).padStart(2, "0");

export function urlSerieSgs(serie: number, dataInicial: Date): string {
  const d = `${doisDigitos(dataInicial.getUTCDate())}/${doisDigitos(dataInicial.getUTCMonth() + 1)}/${dataInicial.getUTCFullYear()}`;
  return `https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados?formato=json&dataInicial=${d}`;
}

/** Lê a série do SGS; erro de rede, status ou formato sobe (quem chama decide como mostrar). */
export async function coletarSerieSgs(
  indice: IndiceSgs,
  opcoes: { dataInicial: Date; buscar?: Buscar; agora?: () => Date },
): Promise<LeituraIndice[]> {
  const serie = SERIES_SGS[indice];
  const url = urlSerieSgs(serie, opcoes.dataInicial);
  const buscar = opcoes.buscar ?? fetch;
  const r = await buscar(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`SGS do Banco Central respondeu ${r.status} para a série ${serie}.`);
  const corpo = (await r.json().catch(() => null)) as unknown;
  if (!Array.isArray(corpo)) throw new Error(`SGS do Banco Central devolveu formato inesperado para a série ${serie}.`);
  const consultadoEm = (opcoes.agora?.() ?? new Date()).toISOString();
  const leituras: LeituraIndice[] = [];
  for (const linha of corpo as { data?: unknown; valor?: unknown }[]) {
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(linha?.data ?? ""));
    const valor = Number(String(linha?.valor ?? "").replace(",", "."));
    if (!m || !Number.isFinite(valor)) continue;
    leituras.push({
      indice,
      referencia: `${m[3]}-${m[2]}`,
      valor,
      unidade: "%_mes",
      fonte: `Banco Central do Brasil — SGS série ${serie}`,
      fonteUrl: url,
      serieSgs: serie,
      consultadoEm,
      registradoPor: "SGS/BCB (consulta automática)",
    });
  }
  return leituras;
}

/** "2026-10" + n meses. */
export function somarMeses(mes: string, n: number): string {
  const d = new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)) - 1 + n, 1));
  return `${d.getUTCFullYear()}-${doisDigitos(d.getUTCMonth() + 1)}`;
}

function mesesEntre(depoisDe: string, ate: string): string[] {
  const meses: string[] = [];
  for (let m = somarMeses(depoisDe, 1); m <= ate; m = somarMeses(m, 1)) meses.push(m);
  return meses;
}

export interface PedidoReajuste {
  indice: IndiceConstrucao;
  mesBase: string;
  mesReajuste: string;
  valorCentavos: number;
  /** Para CUB/SINAPI: o mesmo padrão/regime nas duas pontas. */
  detalhe?: string;
}

export type ResultadoReajuste =
  | {
      calculado: true;
      indice: IndiceConstrucao;
      mesBase: string;
      mesReajuste: string;
      fator: number;
      variacaoPct: number;
      valorOriginalCentavos: number;
      valorReajustadoCentavos: number;
      metodo: string;
      leiturasUsadas: Pick<LeituraIndice, "referencia" | "valor" | "fonte" | "fonteUrl" | "consultadoEm">[];
    }
  | { calculado: false; indice: IndiceConstrucao; motivo: string; mesesFaltando: string[] };

/**
 * Reajuste com as leituras gravadas.
 * - Índices de variação mensal (INCC, IPCA): fator = Π(1 + v/100) dos meses depois do mês-base até o mês de
 *   reajuste, inclusive (equivale a índice do mês de reajuste ÷ índice do mês-base).
 * - Índices de valor (CUB-MT, SINAPI-MT): fator = valor do mês de reajuste ÷ valor do mês-base.
 */
export function calcularReajusteIndice(leituras: LeituraIndice[], p: PedidoReajuste): ResultadoReajuste {
  if (!MES.test(p.mesBase) || !MES.test(p.mesReajuste) || p.mesReajuste <= p.mesBase)
    return {
      calculado: false,
      indice: p.indice,
      motivo: "Informe mês-base e mês de reajuste (AAAA-MM), com o reajuste depois da base.",
      mesesFaltando: [],
    };
  const doIndice = leituras.filter(
    (l) => l.indice === p.indice && (p.detalhe === undefined || (l.detalhe ?? "") === p.detalhe),
  );
  const porMes = new Map(doIndice.map((l) => [l.referencia, l]));
  const variacaoMensal = p.indice === "INCC" || p.indice === "IPCA";
  const necessarios = variacaoMensal ? mesesEntre(p.mesBase, p.mesReajuste) : [p.mesBase, p.mesReajuste];
  const faltando = necessarios.filter((m) => !porMes.has(m));
  if (faltando.length)
    return {
      calculado: false,
      indice: p.indice,
      motivo: `Sem leitura gravada de ${p.indice} para ${faltando.join(", ")}. Atualize ou carregue o índice antes de reajustar.`,
      mesesFaltando: faltando,
    };
  const usadas = necessarios.map((m) => porMes.get(m) as LeituraIndice);
  let fator: number;
  if (variacaoMensal) fator = usadas.reduce((a, l) => a * (1 + l.valor / 100), 1);
  else {
    const [base, atual] = usadas as [LeituraIndice, LeituraIndice];
    if (base.valor <= 0)
      return { calculado: false, indice: p.indice, motivo: "Valor do mês-base inválido.", mesesFaltando: [] };
    fator = atual.valor / base.valor;
  }
  return {
    calculado: true,
    indice: p.indice,
    mesBase: p.mesBase,
    mesReajuste: p.mesReajuste,
    fator,
    variacaoPct: (fator - 1) * 100,
    valorOriginalCentavos: p.valorCentavos,
    valorReajustadoCentavos: Math.round(p.valorCentavos * fator),
    metodo: variacaoMensal
      ? "Produto das variações mensais gravadas depois do mês-base até o mês de reajuste."
      : "Valor gravado do mês de reajuste dividido pelo valor gravado do mês-base.",
    leiturasUsadas: usadas.map(({ referencia, valor, fonte, fonteUrl, consultadoEm }) => ({
      referencia,
      valor,
      fonte,
      fonteUrl,
      consultadoEm,
    })),
  };
}

export const entradaCargaIndice = z.object({
  indice: z.enum(["CUB-MT", "SINAPI-MT"]),
  referencia: z.string().regex(MES, "Mês de referência no formato AAAA-MM."),
  valor: z.number().positive().max(1_000_000),
  detalhe: z.string().trim().max(40).optional(),
  fonte: z.string().trim().min(3, "Informe a fonte (Sinduscon-MT ou Caixa).").max(160),
  fonteUrl: z
    .string()
    .trim()
    .url("Informe a URL da publicação.")
    .refine((u) => u.startsWith("https://") || u.startsWith("http://"), "URL deve ser http(s)."),
  registradoPor: z.string().trim().min(1).max(120),
});
export type EntradaCargaIndice = z.input<typeof entradaCargaIndice>;

export interface SituacaoIndice {
  indice: IndiceConstrucao;
  rotulo: string;
  situacao: "com_carga" | "sem_carga";
  ultima: LeituraIndice | null;
  /** Só para índices de variação mensal com os 12 meses gravados; senão null. */
  acumulado12mPct: number | null;
  mesesFaltando12m: string[];
  mensagem?: string;
}

export interface MonitorIndices {
  indices: SituacaoIndice[];
  baseComposicoesSinapi: ReferenciaSinapi[];
}

export class ServicoIndicesConstrucao {
  private readonly repo: RepositorioRegistros;
  private readonly sinapi?: RepositorioSinapi;
  private readonly buscar?: Buscar;
  private readonly agora: () => Date;

  constructor(c: {
    repositorio: RepositorioRegistros;
    sinapi?: RepositorioSinapi;
    buscar?: Buscar;
    agora?: () => Date;
  }) {
    this.repo = c.repositorio;
    this.sinapi = c.sinapi;
    this.buscar = c.buscar;
    this.agora = c.agora ?? (() => new Date());
  }

  private chave(empresa: string, l: Pick<LeituraIndice, "indice" | "referencia" | "detalhe">) {
    return `${empresa}:${l.indice}:${l.detalhe ?? "-"}:${l.referencia}`;
  }

  private async gravar(tenant: string, empresa: string, leituras: LeituraIndice[]) {
    await this.repo.transacao(tenant, async (tx) => {
      for (const l of leituras) await tx.salvar(TIPO_LEITURA, this.chave(empresa, l), empresa, l);
    });
  }

  /** Consulta INCC e IPCA no SGS desde o 1º dia de `meses` meses atrás e grava cada leitura. */
  async atualizarBcb(
    tenant: string,
    empresa: string,
    meses = 13,
  ): Promise<{ indice: IndiceSgs; serieSgs: number; gravadas: number; erro?: string }[]> {
    const hoje = this.agora();
    const dataInicial = new Date(Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth() - meses, 1));
    const resultado: { indice: IndiceSgs; serieSgs: number; gravadas: number; erro?: string }[] = [];
    for (const indice of ["INCC", "IPCA"] as const) {
      try {
        const leituras = await coletarSerieSgs(indice, { dataInicial, buscar: this.buscar, agora: this.agora });
        await this.gravar(tenant, empresa, leituras);
        resultado.push({ indice, serieSgs: SERIES_SGS[indice], gravadas: leituras.length });
      } catch (e) {
        resultado.push({
          indice,
          serieSgs: SERIES_SGS[indice],
          gravadas: 0,
          erro: e instanceof Error ? e.message : "Falha ao consultar o SGS.",
        });
      }
    }
    return resultado;
  }

  async registrarCarga(tenant: string, empresa: string, entrada: EntradaCargaIndice): Promise<LeituraIndice> {
    const d = entradaCargaIndice.parse(entrada);
    const leitura: LeituraIndice = {
      indice: d.indice,
      referencia: d.referencia,
      valor: d.valor,
      unidade: "R$/m2",
      fonte: d.fonte,
      fonteUrl: d.fonteUrl,
      ...(d.detalhe ? { detalhe: d.detalhe } : {}),
      consultadoEm: this.agora().toISOString(),
      registradoPor: d.registradoPor,
    };
    await this.gravar(tenant, empresa, [leitura]);
    return leitura;
  }

  /** Leituras gravadas, da mais recente para a mais antiga. */
  async leituras(tenant: string, empresa: string, indice?: IndiceConstrucao): Promise<LeituraIndice[]> {
    const todas = await this.repo.transacao(tenant, (tx) => tx.listar<LeituraIndice>(TIPO_LEITURA, empresa));
    return todas
      .filter((l) => !indice || l.indice === indice)
      .sort((a, b) => b.referencia.localeCompare(a.referencia) || b.consultadoEm.localeCompare(a.consultadoEm));
  }

  async monitor(tenant: string, empresa: string): Promise<MonitorIndices> {
    const todas = await this.leituras(tenant, empresa);
    const indices = ORDEM.map((indice): SituacaoIndice => {
      const doIndice = todas.filter((l) => l.indice === indice);
      const ultima = doIndice[0] ?? null;
      if (!ultima)
        return {
          indice,
          rotulo: ROTULOS_INDICES[indice],
          situacao: "sem_carga",
          ultima: null,
          acumulado12mPct: null,
          mesesFaltando12m: [],
          mensagem:
            indice === "INCC" || indice === "IPCA"
              ? "Sem carga: atualize pelo SGS do Banco Central."
              : "Sem carga: informe o valor do mês com a URL da publicação.",
        };
      let acumulado12mPct: number | null = null;
      let mesesFaltando12m: string[] = [];
      if (indice === "INCC" || indice === "IPCA") {
        const r = calcularReajusteIndice(doIndice, {
          indice,
          mesBase: somarMeses(ultima.referencia, -12),
          mesReajuste: ultima.referencia,
          valorCentavos: 0,
        });
        if (r.calculado) acumulado12mPct = r.variacaoPct;
        else mesesFaltando12m = r.mesesFaltando;
      }
      return {
        indice,
        rotulo: ROTULOS_INDICES[indice],
        situacao: "com_carga",
        ultima,
        acumulado12mPct,
        mesesFaltando12m,
      };
    });
    const baseComposicoesSinapi = this.sinapi ? await this.sinapi.referencias(tenant) : [];
    return { indices, baseComposicoesSinapi };
  }

  async reajuste(tenant: string, empresa: string, p: PedidoReajuste): Promise<ResultadoReajuste> {
    return calcularReajusteIndice(await this.leituras(tenant, empresa, p.indice), p);
  }
}
