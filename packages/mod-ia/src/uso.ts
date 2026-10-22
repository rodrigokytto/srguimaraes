/**
 * Uso e custo da IA: cada chamada entra num buffer circular (detalhe recente) e num agregado
 * diário por tarefa, provedor, modelo e empresa, persistido no schema `ia` (tipo "uso_dia").
 * A latência fica num histograma de baldes fixos, o que permite p50/p95 sem guardar cada chamada.
 * Chamadas de teste (playground, avaliações, bateria) não entram nos números de produção.
 */
import type { RepositorioRegistros } from "@plataforma/db";
import type { RegistroUso } from "./cerebro.ts";

/** Limites superiores dos baldes de latência, em ms (o último é infinito). */
export const BALDES_MS = [100, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, Number.POSITIVE_INFINITY];

export interface AgregadoDia {
  dia: string;
  tarefa: string;
  provedorId: string;
  modeloId: string;
  empresaId: string | null;
  chamadas: number;
  erros: number;
  reserva: number;
  tokensEntrada: number;
  tokensSaida: number;
  custoCentavos: number;
  msTotal: number;
  baldes: number[];
}

export interface LimiteGasto {
  /** "provedor" ou "empresa". */
  tipo: "provedor" | "empresa";
  id: string;
  nome: string;
  limiteMensalCentavos: number;
}

export interface UsoRegistrado extends RegistroUso {
  em: number;
}

const diaDe = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const chave = (a: Pick<AgregadoDia, "dia" | "tarefa" | "provedorId" | "modeloId" | "empresaId">) =>
  [a.dia, a.tarefa, a.provedorId, a.modeloId, a.empresaId ?? "-"].join("|");

/** Quantil a partir dos baldes somados (interpolação linear dentro do balde). */
export function quantilBaldes(baldes: number[], q: number): number | null {
  const total = baldes.reduce((t, n) => t + n, 0);
  if (total === 0) return null;
  const alvo = q * total;
  let acumulado = 0;
  let inferior = 0;
  for (let i = 0; i < BALDES_MS.length; i++) {
    const superior = BALDES_MS[i]!;
    const n = baldes[i] ?? 0;
    if (acumulado + n >= alvo && n > 0) {
      if (!Number.isFinite(superior)) return inferior;
      return Math.round(inferior + ((superior - inferior) * (alvo - acumulado)) / n);
    }
    acumulado += n;
    inferior = Number.isFinite(superior) ? superior : inferior;
  }
  return inferior;
}

function somarBaldes(lista: AgregadoDia[]): number[] {
  const b = BALDES_MS.map(() => 0);
  for (const a of lista) for (let i = 0; i < a.baldes.length; i++) b[i] = (b[i] ?? 0) + (a.baldes[i] ?? 0);
  return b;
}

function totais(lista: AgregadoDia[]) {
  const chamadas = lista.reduce((t, a) => t + a.chamadas, 0);
  const baldes = somarBaldes(lista);
  return {
    chamadas,
    erros: lista.reduce((t, a) => t + a.erros, 0),
    reserva: lista.reduce((t, a) => t + a.reserva, 0),
    tokensEntrada: lista.reduce((t, a) => t + a.tokensEntrada, 0),
    tokensSaida: lista.reduce((t, a) => t + a.tokensSaida, 0),
    custoCentavos: lista.reduce((t, a) => t + a.custoCentavos, 0),
    latenciaMediaMs: chamadas ? Math.round(lista.reduce((t, a) => t + a.msTotal, 0) / chamadas) : null,
    p50Ms: quantilBaldes(baldes, 0.5),
    p95Ms: quantilBaldes(baldes, 0.95),
    taxaErro: chamadas ? lista.reduce((t, a) => t + a.erros, 0) / chamadas : 0,
    taxaReserva: chamadas ? lista.reduce((t, a) => t + a.reserva, 0) / chamadas : 0,
  };
}

export class AgregadorUso {
  private readonly cache = new Map<string, Map<string, AgregadoDia>>();
  private readonly carregando = new Map<string, Promise<Map<string, AgregadoDia>>>();
  private readonly recentes: UsoRegistrado[] = [];
  private readonly repo?: RepositorioRegistros;
  private readonly agora: () => number;
  private readonly capacidade: number;

  constructor(opcoes: { repositorio?: RepositorioRegistros; agora?: () => number; capacidade?: number } = {}) {
    this.repo = opcoes.repositorio;
    this.agora = opcoes.agora ?? (() => Date.now());
    this.capacidade = opcoes.capacidade ?? 2000;
  }

  private async doTenant(tenantId: string): Promise<Map<string, AgregadoDia>> {
    const pronto = this.cache.get(tenantId);
    if (pronto) return pronto;
    let p = this.carregando.get(tenantId);
    if (!p) {
      p = (async () => {
        const mapa = new Map<string, AgregadoDia>();
        if (this.repo) {
          const lista = await this.repo.transacao(tenantId, (tx) => tx.listar<AgregadoDia>("uso_dia"));
          for (const a of lista) mapa.set(chave(a), a);
        }
        this.cache.set(tenantId, mapa);
        return mapa;
      })();
      this.carregando.set(tenantId, p);
    }
    try {
      return await p;
    } finally {
      this.carregando.delete(tenantId);
    }
  }

  async registrar(uso: RegistroUso): Promise<void> {
    const em = uso.em ?? this.agora();
    this.recentes.push({ ...uso, em });
    if (this.recentes.length > this.capacidade) this.recentes.splice(0, this.recentes.length - this.capacidade);
    if (uso.teste) return;
    const mapa = await this.doTenant(uso.tenantId);
    const base = {
      dia: diaDe(em),
      tarefa: uso.tarefa,
      provedorId: uso.provedorId,
      modeloId: uso.modeloId,
      empresaId: uso.empresaId ?? null,
    };
    const k = chave(base);
    const atual: AgregadoDia = mapa.get(k) ?? {
      ...base,
      chamadas: 0,
      erros: 0,
      reserva: 0,
      tokensEntrada: 0,
      tokensSaida: 0,
      custoCentavos: 0,
      msTotal: 0,
      baldes: BALDES_MS.map(() => 0),
    };
    const indice = BALDES_MS.findIndex((limite) => uso.ms <= limite);
    const novo: AgregadoDia = {
      ...atual,
      chamadas: atual.chamadas + 1,
      erros: atual.erros + (uso.sucesso ? 0 : 1),
      reserva: atual.reserva + (uso.usouReserva ? 1 : 0),
      tokensEntrada: atual.tokensEntrada + uso.tokensEntrada,
      tokensSaida: atual.tokensSaida + uso.tokensSaida,
      custoCentavos: atual.custoCentavos + uso.custoCentavos,
      msTotal: atual.msTotal + uso.ms,
      baldes: atual.baldes.map((n, i) => (i === indice ? n + 1 : n)),
    };
    mapa.set(k, novo);
    if (this.repo) await this.repo.transacao(uso.tenantId, (tx) => tx.salvar("uso_dia", k, null, novo));
  }

  /** Gasto do mês corrente (ou do mês informado, "AAAA-MM") por provedor. */
  async gastoNoMes(tenantId: string, provedorId: string, mes = diaDe(this.agora()).slice(0, 7)): Promise<number> {
    const mapa = await this.doTenant(tenantId);
    let total = 0;
    for (const a of mapa.values()) if (a.provedorId === provedorId && a.dia.startsWith(mes)) total += a.custoCentavos;
    return total;
  }

  /** Chamadas recentes (detalhe), mais novas por último. */
  recentesDo(tenantId: string, limite = 200): UsoRegistrado[] {
    return this.recentes.filter((u) => u.tenantId === tenantId).slice(-limite);
  }

  /** Painel da visão geral: totais, série diária por modelo, gasto × limite e reserva acionada. */
  async resumo(tenantId: string, opcoes: { dias?: number; limites?: LimiteGasto[] } = {}) {
    const dias = opcoes.dias ?? 30;
    const agora = this.agora();
    const desde = diaDe(agora - (dias - 1) * 86_400_000);
    const mes = diaDe(agora).slice(0, 7);
    const mapa = await this.doTenant(tenantId);
    const todos = [...mapa.values()];
    const periodo = todos.filter((a) => a.dia >= desde);
    const doMes = todos.filter((a) => a.dia.startsWith(mes));

    const agrupar = (lista: AgregadoDia[], f: (a: AgregadoDia) => string) => {
      const g = new Map<string, AgregadoDia[]>();
      for (const a of lista) g.set(f(a), [...(g.get(f(a)) ?? []), a]);
      return g;
    };
    const diasLista: string[] = [];
    for (let i = dias - 1; i >= 0; i--) diasLista.push(diaDe(agora - i * 86_400_000));

    const porModelo = [...agrupar(periodo, (a) => `${a.provedorId}/${a.modeloId}`)].map(([modelo, lista]) => {
      const porDia = agrupar(lista, (a) => a.dia);
      return {
        modelo,
        ...totais(lista),
        serie: diasLista.map((dia) => {
          const l = porDia.get(dia) ?? [];
          return {
            dia,
            chamadas: l.reduce((t, a) => t + a.chamadas, 0),
            custoCentavos: l.reduce((t, a) => t + a.custoCentavos, 0),
          };
        }),
      };
    });
    const porTarefa = [...agrupar(periodo, (a) => a.tarefa)].map(([tarefa, lista]) => ({ tarefa, ...totais(lista) }));

    const gastoMes = (tipo: "provedor" | "empresa", id: string) =>
      doMes
        .filter((a) => (tipo === "provedor" ? a.provedorId === id : a.empresaId === id))
        .reduce((t, a) => t + a.custoCentavos, 0);
    const limites = (opcoes.limites ?? []).map((l) => {
      const gasto = gastoMes(l.tipo, l.id);
      const fracao = l.limiteMensalCentavos > 0 ? gasto / l.limiteMensalCentavos : 0;
      return {
        ...l,
        gastoCentavos: gasto,
        fracao,
        alerta: fracao >= 1 ? ("estourado" as const) : fracao >= 0.8 ? ("atencao" as const) : null,
      };
    });
    const gastoPorEmpresa = [...agrupar(doMes, (a) => a.empresaId ?? "sem empresa")].map(([empresa, lista]) => ({
      empresa,
      custoCentavos: lista.reduce((t, a) => t + a.custoCentavos, 0),
      chamadas: lista.reduce((t, a) => t + a.chamadas, 0),
    }));

    const reserva24h = this.recentes
      .filter((u) => u.tenantId === tenantId && !u.teste && u.usouReserva && u.em >= agora - 86_400_000)
      .map((u) => ({
        em: u.em,
        tarefa: u.tarefa,
        modelo: `${u.provedorId}/${u.modeloId}`,
        motivo: u.motivoReserva ?? null,
      }))
      .reverse();

    return {
      dias,
      periodo: totais(periodo),
      mes: { mes, ...totais(doMes) },
      porModelo,
      porTarefa,
      limites,
      gastoPorEmpresa,
      reserva24h,
    };
  }
}
