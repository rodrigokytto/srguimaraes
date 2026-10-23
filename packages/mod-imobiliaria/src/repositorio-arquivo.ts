import { RepositorioMemoria } from "./repositorio.ts";

/**
 * Repositório em memória que se grava num arquivo JSON (ex.: um objeto privado no Cloud Storage).
 * Serve para o piloto rodar sem banco pago: o estado volta quando a instância sobe de novo.
 * Quem chama decide onde ler e gravar (ver apps/api/src/estado.ts).
 */

const VERSAO = 1;
const DATA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** JSON.parse que devolve as datas como Date. */
export function lerJsonComDatas(texto: string): unknown {
  return JSON.parse(texto, (_k, v) => (typeof v === "string" && DATA.test(v) ? new Date(v) : v));
}

export interface ArmazemEstado {
  ler(): Promise<string | null>;
  gravar(conteudo: string): Promise<void>;
}

const ESCRITAS = [
  "salvarSite",
  "salvarImovel",
  "proximoSequencial",
  "registrarVisualizacao",
  "salvarLead",
  "agendarVisita",
  "atualizarLead",
  "criarLeadSeAusente",
  "criarPedidoComEvento",
  "reservarEventosPendentes",
  "confirmarEvento",
  "falharEvento",
  "salvarProximaAcao",
  "registrarBusca",
  "salvarSugestao",
  "confirmarDecisao",
  "salvarExecucao",
  "salvarConfigAgentes",
  "registrarAuditoria",
] as const;

export class RepositorioArquivo extends RepositorioMemoria {
  private sujo = false;
  private ultimaGravacao = 0;
  private gravando: Promise<void> | null = null;
  private readonly armazem: ArmazemEstado;

  constructor(armazem: ArmazemEstado, inicial?: ConstructorParameters<typeof RepositorioMemoria>[0]) {
    super(inicial);
    this.armazem = armazem;
    // Toda escrita marca o estado como alterado; a gravação acontece em lote (gravarSePreciso).
    for (const nome of ESCRITAS) {
      const original = (this as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>)[nome]!.bind(this);
      (this as unknown as Record<string, unknown>)[nome] = async (...args: unknown[]) => {
        const r = await original(...args);
        this.sujo = true;
        return r;
      };
    }
  }

  exportar(): string {
    return JSON.stringify({
      versao: VERSAO,
      sites: [...this.sites.values()],
      imoveis: [...this.imoveis.values()],
      leads: [...this.leads.values()],
      buscas: this.buscas,
      sugestoes: [...this.sugestoes.values()],
      execucoes: this.execucoes,
      configAgentes: [...this.configAgentes.entries()],
      auditoria: this.auditoria,
      sequenciais: [...this.sequenciais.entries()],
      eventosPedidos: [...this.eventosPedidos.entries()],
    });
  }

  /** Carrega o estado gravado. Imóveis gravados vencem os do acervo inicial (são as edições do painel). */
  async carregar(): Promise<boolean> {
    const texto = await this.armazem.ler();
    if (!texto) return false;
    const e = lerJsonComDatas(texto) as Record<string, unknown> & { versao: number };
    if (e.versao !== VERSAO) throw new Error(`Estado salvo na versão ${e.versao}, esperado ${VERSAO}.`);
    for (const s of (e.sites as never[]) ?? []) this.sites.set((s as { chave: string }).chave, s);
    for (const i of (e.imoveis as never[]) ?? []) this.imoveis.set((i as { id: string }).id, i);
    for (const l of (e.leads as never[]) ?? []) this.leads.set((l as { id: string }).id, l);
    this.buscas = (e.buscas as never[]) ?? [];
    for (const s of (e.sugestoes as never[]) ?? []) this.sugestoes.set((s as { id: string }).id, s);
    this.execucoes = (e.execucoes as never[]) ?? [];
    this.configAgentes = new Map((e.configAgentes as never[]) ?? []);
    this.auditoria = (e.auditoria as never[]) ?? [];
    this.sequenciais = new Map((e.sequenciais as never[]) ?? []);
    this.eventosPedidos = new Map((e.eventosPedidos as never[]) ?? []);
    for (const registro of this.eventosPedidos.values()) {
      // O reviver do snapshot converte ISO em Date; envelopes de evento mantêm ISO textual.
      registro.evento.ocorridoEm = new Date(registro.evento.ocorridoEm).toISOString();
      // Snapshots anteriores à fila com reserva não tinham estes campos.
      registro.criadoEm ??= 0;
      registro.tentativas ??= 0;
      registro.proximaTentativaEm ??= 0;
      registro.ultimoErro ??= null;
    }
    this.sujo = false;
    return true;
  }

  /** Grava se mudou algo e a última gravação tem mais de `intervaloMs`. Uma gravação por vez. */
  async gravarSePreciso(intervaloMs = 2000): Promise<void> {
    if (!this.sujo || Date.now() - this.ultimaGravacao < intervaloMs) return;
    if (this.gravando) return this.gravando;
    this.sujo = false;
    this.gravando = this.armazem
      .gravar(this.exportar())
      .then(() => {
        this.ultimaGravacao = Date.now();
      })
      .catch((erro) => {
        this.sujo = true;
        throw erro;
      })
      .finally(() => (this.gravando = null));
    return this.gravando;
  }

  async gravarAgora(): Promise<void> {
    this.ultimaGravacao = 0;
    await this.gravarSePreciso(0);
  }
}
