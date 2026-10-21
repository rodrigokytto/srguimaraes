import { createHash, randomUUID } from "node:crypto";
import type { RepositorioRegistros, TransacaoRegistros } from "@plataforma/db";
import { createMachine, transition } from "xstate";
import { z } from "zod";
export type EstadoExecucao =
  | "enfileirada"
  | "executando"
  | "aguardando_aprovacao"
  | "aguardando_tentativa"
  | "concluida"
  | "falhou"
  | "cancelada"
  | "incerta";
const maquina = createMachine({
  initial: "enfileirada",
  states: {
    enfileirada: { on: { RESERVAR: "executando", CANCELAR: "cancelada" } },
    executando: {
      on: {
        PROXIMO: "enfileirada",
        CONCLUIR: "concluida",
        REVISAR: "aguardando_aprovacao",
        REPETIR: "aguardando_tentativa",
        FALHAR: "falhou",
        INCERTO: "incerta",
        CANCELAR: "cancelada",
      },
    },
    aguardando_aprovacao: { on: { APROVAR: "enfileirada", CANCELAR: "cancelada" } },
    aguardando_tentativa: { on: { RESERVAR: "executando", CANCELAR: "cancelada" } },
    concluida: { type: "final" },
    falhou: { type: "final" },
    cancelada: { type: "final" },
    incerta: { on: { CANCELAR: "cancelada" } },
  },
});
export interface ContextoExecucao {
  tenantId: string;
  empresaId: string;
  site: string;
  ator: string;
  permissoes: string[];
}
export interface FerramentaOperacional {
  id: string;
  permissao: string;
  risco: "leitura" | "interna" | "externa";
  idempotente: boolean;
  executar: (
    ctx: ContextoExecucao,
    opcoes: { signal: AbortSignal; chaveIdempotencia: string; resultados: Record<string, unknown> },
  ) => Promise<unknown>;
}
export interface FluxoOperacional {
  id: string;
  versao: number;
  nome: string;
  descricao: string;
  passos: { id: string; ferramenta: string }[];
  pendencia?: string;
}
export interface ExecucaoOperacional {
  id: string;
  empresaId: string;
  fluxoId: string;
  fluxoHash: string;
  contexto: ContextoExecucao;
  estado: EstadoExecucao;
  passo: number;
  tentativas: number;
  criadaEm: string;
  atualizadaEm: string;
  proximaEm: number;
  reserva?: { token: string; ate: number };
  aprovacao?: { passo: number; por: string };
  resultados: Record<string, unknown>;
  historico: { em: string; acao: string; ator: string; passo: number }[];
  erro?: string;
}
const hash = (v: unknown) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
export class MotorAutomacao {
  private repositorio: RepositorioRegistros;
  private fluxos: FluxoOperacional[];
  private ferramentas: Map<string, FerramentaOperacional>;
  private agora: () => number;
  private autorizar: (ctx: ContextoExecucao) => Promise<boolean> = async () => true;
  constructor(
    repo: RepositorioRegistros,
    fluxos: FluxoOperacional[],
    ferramentas: FerramentaOperacional[],
    agora = Date.now,
  ) {
    this.repositorio = repo;
    this.fluxos = fluxos;
    this.ferramentas = new Map(ferramentas.map((f) => [f.id, f]));
    this.agora = agora;
    if (this.ferramentas.size !== ferramentas.length || new Set(fluxos.map((f) => f.id)).size !== fluxos.length)
      throw Error("Identificador repetido.");
    for (const f of fluxos) {
      if (!f.passos.length || f.passos.length > 12 || new Set(f.passos.map((p) => p.id)).size !== f.passos.length)
        throw Error("Plano inválido.");
      for (const p of f.passos) if (!this.ferramentas.has(p.ferramenta)) throw Error("Ferramenta não registrada.");
    }
  }
  definirAutorizador(autorizar: (ctx: ContextoExecucao) => Promise<boolean>) {
    this.autorizar = autorizar;
  }
  get modo() {
    return this.repositorio.modo;
  }
  catalogo() {
    return this.fluxos.map((f) => ({
      ...f,
      passos: f.passos.map((p) => ({
        ...p,
        risco: this.ferramentas.get(p.ferramenta)!.risco,
        permissao: this.ferramentas.get(p.ferramenta)!.permissao,
      })),
    }));
  }
  private mudar(j: ExecucaoOperacional, evento: string, ator: string) {
    const [proximo] = transition(maquina, maquina.resolveState({ value: j.estado }), { type: evento });
    if (proximo.value === j.estado) throw Error("Transição não permitida.");
    j.estado = proximo.value as EstadoExecucao;
    j.atualizadaEm = new Date(this.agora()).toISOString();
    j.historico.push({ em: j.atualizadaEm, acao: evento, ator, passo: j.passo });
  }
  private async salvar(tx: TransacaoRegistros, j: ExecucaoOperacional) {
    await tx.salvar("execucao", j.id, j.empresaId, j);
  }
  async enfileirar(ctx: ContextoExecucao, fluxoId: string, chave: string) {
    z.string().min(1).max(180).parse(chave);
    const fluxo = this.fluxos.find((f) => f.id === fluxoId);
    if (!fluxo) throw Error("Fluxo não disponível.");
    if (fluxo.pendencia) throw Error(fluxo.pendencia);
    for (const p of fluxo.passos)
      if (!ctx.permissoes.includes(this.ferramentas.get(p.ferramenta)!.permissao))
        throw Error("Permissão insuficiente para o plano.");
    const id = hash([ctx.tenantId, ctx.empresaId, fluxo.id, chave]),
      fluxoHash = hash(fluxo);
    return this.repositorio.transacao(ctx.tenantId, async (tx) => {
      const anterior = await tx.obter<ExecucaoOperacional>("execucao", id);
      if (anterior) {
        if (anterior.fluxoHash !== fluxoHash) throw Error("Chave já usada com outra versão do plano.");
        return anterior;
      }
      const em = new Date(this.agora()).toISOString();
      const j: ExecucaoOperacional = {
        id,
        empresaId: ctx.empresaId,
        fluxoId,
        fluxoHash,
        contexto: structuredClone(ctx),
        estado: "enfileirada",
        passo: 0,
        tentativas: 0,
        criadaEm: em,
        atualizadaEm: em,
        proximaEm: 0,
        resultados: {},
        historico: [{ em, acao: "ENFILEIRAR", ator: ctx.ator, passo: 0 }],
      };
      await this.salvar(tx, j);
      return j;
    });
  }
  async listar(tenant: string, empresa: string) {
    return this.repositorio.transacao(tenant, async (tx) =>
      (await tx.listar<ExecucaoOperacional>("execucao", empresa))
        .sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))
        .slice(0, 100),
    );
  }
  async obter(tenant: string, empresa: string, id: string) {
    return this.repositorio.transacao(tenant, async (tx) => {
      const j = await tx.obter<ExecucaoOperacional>("execucao", id);
      return j?.empresaId === empresa ? j : null;
    });
  }
  async pausada(tenant: string, empresa: string) {
    return this.repositorio.transacao(
      tenant,
      async (tx) => (await tx.obter<{ pausada: boolean }>("controle", empresa))?.pausada ?? false,
    );
  }
  async pausar(tenant: string, empresa: string, pausada: boolean, ator: string) {
    await this.repositorio.transacao(tenant, async (tx) => {
      await tx.salvar("controle", empresa, empresa, { pausada, ator, em: new Date(this.agora()).toISOString() });
    });
  }
  async cancelar(tenant: string, empresa: string, id: string, ator: string) {
    return this.repositorio.transacao(tenant, async (tx) => {
      const j = await tx.obter<ExecucaoOperacional>("execucao", id);
      if (!j || j.empresaId !== empresa) throw Error("Execução não encontrada.");
      this.mudar(j, "CANCELAR", ator);
      j.reserva = undefined;
      await this.salvar(tx, j);
      return j;
    });
  }
  async aprovar(tenant: string, empresa: string, id: string, ator: string) {
    return this.repositorio.transacao(tenant, async (tx) => {
      const j = await tx.obter<ExecucaoOperacional>("execucao", id);
      if (!j || j.empresaId !== empresa) throw Error("Execução não encontrada.");
      this.mudar(j, "APROVAR", ator);
      j.aprovacao = { passo: j.passo, por: ator };
      await this.salvar(tx, j);
      return j;
    });
  }
  async processarUma(tenant: string, empresa: string) {
    const reservado = await this.repositorio.transacao(tenant, async (tx) => {
      if ((await tx.obter<{ pausada: boolean }>("controle", empresa))?.pausada) return null;
      const jobs = (await tx.listar<ExecucaoOperacional>("execucao", empresa)).sort((a, b) =>
        a.criadaEm.localeCompare(b.criadaEm),
      );
      for (const j of jobs) {
        const fluxo = this.fluxos.find((f) => f.id === j.fluxoId);
        const passo = fluxo?.passos[j.passo];
        const ferramenta = passo ? this.ferramentas.get(passo.ferramenta) : undefined;
        if (j.estado === "executando" && j.reserva && j.reserva.ate <= this.agora()) {
          this.mudar(j, ferramenta?.idempotente ? "REPETIR" : "INCERTO", "recuperacao");
          j.reserva = undefined;
          j.proximaEm = this.agora();
          if (j.tentativas >= 3 && ferramenta?.idempotente) {
            this.mudar(j, "RESERVAR", "recuperacao");
            this.mudar(j, "FALHAR", "recuperacao");
          }
          await this.salvar(tx, j);
        }
        if (!["enfileirada", "aguardando_tentativa"].includes(j.estado) || j.proximaEm > this.agora()) continue;
        this.mudar(j, "RESERVAR", "executor");
        if (
          !fluxo ||
          hash(fluxo) !== j.fluxoHash ||
          !passo ||
          !ferramenta ||
          !j.contexto.permissoes.includes(ferramenta.permissao)
        ) {
          this.mudar(j, "FALHAR", "executor");
          j.erro = "Plano ou permissão mudou; crie uma nova execução.";
          await this.salvar(tx, j);
          continue;
        }
        if (ferramenta.risco === "externa" && j.aprovacao?.passo !== j.passo) {
          this.mudar(j, "REVISAR", "executor");
          await this.salvar(tx, j);
          continue;
        }
        j.tentativas++;
        j.reserva = { token: randomUUID(), ate: this.agora() + 60_000 };
        await this.salvar(tx, j);
        return { j, passo };
      }
      return null;
    });
    if (!reservado) return null;
    const { j, passo } = reservado;
    if (!(await this.autorizar(j.contexto)))
      return this.repositorio.transacao(tenant, async (tx) => {
        const atual = await tx.obter<ExecucaoOperacional>("execucao", j.id);
        if (!atual || atual.reserva?.token !== j.reserva?.token) return atual;
        this.mudar(atual, "FALHAR", "autorizacao");
        atual.reserva = undefined;
        atual.erro = "O responsável não possui mais as permissões do plano.";
        await this.salvar(tx, atual);
        return atual;
      });
    const ferramenta = this.ferramentas.get(passo.ferramenta)!;
    const token = j.reserva!.token;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let resultado: unknown,
      erro = false;
    try {
      resultado = await Promise.race([
        ferramenta.executar(structuredClone(j.contexto), {
          signal: controller.signal,
          chaveIdempotencia: `${j.id}:${passo.id}`,
          resultados: structuredClone(j.resultados),
        }),
        new Promise((_, reject) => {
          timer = setTimeout(() => {
            controller.abort();
            reject(Error("Tempo excedido"));
          }, 25_000);
        }),
      ]);
      if (JSON.stringify(resultado ?? null).length > 200_000) throw Error("Resultado fora do limite");
    } catch {
      erro = true;
    } finally {
      if (timer) clearTimeout(timer);
    }
    return this.repositorio.transacao(tenant, async (tx) => {
      const atual = await tx.obter<ExecucaoOperacional>("execucao", j.id);
      if (atual?.estado !== "executando" || atual.reserva?.token !== token) return atual;
      atual.reserva = undefined;
      if (erro) {
        atual.erro = "Etapa não confirmou conclusão. Consulte o histórico e as dependências.";
        this.mudar(
          atual,
          !ferramenta.idempotente ? "INCERTO" : atual.tentativas >= 3 ? "FALHAR" : "REPETIR",
          "executor",
        );
        atual.proximaEm = this.agora() + 1000 * 2 ** atual.tentativas;
      } else {
        atual.resultados[passo.id] = resultado ?? null;
        atual.passo++;
        atual.tentativas = 0;
        atual.aprovacao = undefined;
        atual.erro = undefined;
        this.mudar(
          atual,
          atual.passo === this.fluxos.find((f) => f.id === j.fluxoId)!.passos.length ? "CONCLUIR" : "PROXIMO",
          "executor",
        );
      }
      await this.salvar(tx, atual);
      return atual;
    });
  }
}
