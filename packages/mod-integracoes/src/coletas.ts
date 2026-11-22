import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
export interface ColetorDefinido {
  id: string;
  nome: string;
  grupo: "mercado" | "leiloes" | "publica";
  executar?: (tenant: string, empresa: string) => Promise<number>;
  /** Fontes sem acesso/contrato homologado não podem ser habilitadas. */
  disponivel?: boolean;
  motivoIndisponivel?: string;
  habilitadoPorPadrao?: boolean;
  rotina?: string;
}
export class ErroColetaAdiada extends Error {
  readonly retomarEm: string;
  readonly recebidos: number;
  constructor(retomarEm: string, recebidos = 0) {
    super("Fonte solicitou aguardar antes de nova tentativa.");
    this.retomarEm = retomarEm;
    this.recebidos = recebidos;
  }
}
type Configuracao = { habilitado: boolean; alteradoEm: string; alteradoPor: string };
export type ExecucaoColeta = {
  id: string;
  fonte: string;
  estado: "executando" | "concluida" | "falha";
  iniciadaEm: string;
  concluidaEm?: string;
  recebidos?: number;
  detalhe?: string;
  posse?: string;
  retomarEm?: string;
};
export class ControleColetas {
  private repo: RepositorioRegistros;
  private catalogo: ColetorDefinido[];
  private agora: () => Date;
  private execucoesMercado?: (t: string, e: string) => Promise<ExecucaoColeta[]>;
  constructor(
    repo: RepositorioRegistros,
    catalogo: ColetorDefinido[],
    agora = () => new Date(),
    execucoesMercado?: (t: string, e: string) => Promise<ExecucaoColeta[]>,
  ) {
    this.repo = repo;
    this.catalogo = catalogo;
    this.agora = agora;
    this.execucoesMercado = execucoesMercado;
  }
  private exigir(id: string) {
    const c = this.catalogo.find((c) => c.id === id);
    if (!c) throw Error("Agente de coleta não encontrado.");
    return c;
  }
  async habilitado(tenant: string, empresa: string, id: string) {
    const coletor = this.exigir(id);
    if (coletor.disponivel === false) return false;
    return this.repo.transacao(
      tenant,
      async (tx) =>
        (await tx.obter<Configuracao>("coletor_config", `${empresa}:${id}`))?.habilitado ??
        coletor.habilitadoPorPadrao ??
        true,
    );
  }
  /** Uma aquisição de conexão para o catálogo; evita uma transação concorrente por fonte. */
  async habilitados(tenant: string, empresa: string): Promise<ReadonlyMap<string, boolean>> {
    return this.repo.transacao(tenant, async (tx) => {
      const estados = new Map<string, boolean>();
      for (const coletor of this.catalogo) {
        const cfg =
          coletor.disponivel === false
            ? null
            : await tx.obter<Configuracao>("coletor_config", `${empresa}:${coletor.id}`);
        estados.set(
          coletor.id,
          coletor.disponivel !== false && (cfg?.habilitado ?? coletor.habilitadoPorPadrao ?? true),
        );
      }
      return estados;
    });
  }
  async alterar(tenant: string, empresa: string, id: string, habilitado: boolean, ator: string, confirmado: boolean) {
    const coletor = this.exigir(id);
    if (habilitado && coletor.disponivel === false) throw Error("Conexão pendente: fonte indisponível para coleta.");
    if (!confirmado) throw Error("Confirme a alteração antes de salvar.");
    return this.repo.transacao(tenant, async (tx) => {
      const chave = `${empresa}:${id}`,
        antes = await tx.obter<Configuracao>("coletor_config", chave);
      const c = { habilitado, alteradoEm: this.agora().toISOString(), alteradoPor: ator };
      await tx.salvar("coletor_config", chave, empresa, c);
      const auditoriaId = randomUUID();
      await tx.salvar("coletor_alteracao", `${empresa}:${auditoriaId}`, empresa, {
        id: auditoriaId,
        coletor: id,
        anterior: antes?.habilitado ?? coletor.habilitadoPorPadrao ?? true,
        ...c,
      });
      return c;
    });
  }
  async habilitarTodas(tenant: string, empresa: string, ator: string) {
    return this.repo.transacao(tenant, async (tx) => {
      const alterados: string[] = [];
      const agoraStr = this.agora().toISOString();
      for (const coletor of this.catalogo) {
        if (coletor.disponivel !== false) {
          const chave = `${empresa}:${coletor.id}`;
          const c = { habilitado: true, alteradoEm: agoraStr, alteradoPor: ator };
          await tx.salvar("coletor_config", chave, empresa, c);
          alterados.push(coletor.id);
        }
      }
      return alterados;
    });
  }
  async listar(tenant: string, empresa: string) {
    const mercado = (await this.execucoesMercado?.(tenant, empresa)) ?? [];
    return this.repo.transacao(tenant, async (tx) => {
      const execucoes = [
        ...mercado,
        ...(await tx.listar<ExecucaoColeta>("radar_execucao", empresa)),
        ...(await tx.listar<ExecucaoColeta>("coletor_execucao", empresa)),
      ];
      return Promise.all(
        this.catalogo.map(async (c) => {
          const cfg = await tx.obter<Configuracao>("coletor_config", `${empresa}:${c.id}`, empresa);
          const execucoesFonte = execucoes
            .filter((e) => e.fonte === c.id)
            .sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm));
          const ultimaExecucao = execucoesFonte[0] ?? null;
          const ultimaColetaValida =
            execucoesFonte.find((e) => e.estado === "concluida" && (e.recebidos ?? 0) > 0) ?? null;
          const referencia = ultimaColetaValida?.concluidaEm ?? ultimaColetaValida?.iniciadaEm;
          const idade = referencia ? this.agora().getTime() - Date.parse(referencia) : NaN;
          const dadosDesatualizados = !Number.isFinite(idade) || idade < 0 || idade > 36 * 60 * 60 * 1000;
          const saude =
            c.disponivel === false || (cfg?.habilitado ?? c.habilitadoPorPadrao ?? true) === false
              ? ("desabilitada" as const)
              : !ultimaExecucao
                ? ("sem_execucao" as const)
                : ultimaExecucao.estado === "falha"
                  ? ("falha" as const)
                  : ultimaExecucao.estado === "executando"
                    ? this.agora().getTime() - Date.parse(ultimaExecucao.iniciadaEm) > 600_000
                      ? ("desatualizada" as const)
                      : ("executando" as const)
                    : dadosDesatualizados || (ultimaExecucao.recebidos ?? 0) === 0
                      ? ("desatualizada" as const)
                      : ("atualizada" as const);
          return {
            id: c.id,
            nome: c.nome,
            grupo: c.grupo,
            habilitado: c.disponivel !== false && (cfg?.habilitado ?? c.habilitadoPorPadrao ?? true),
            disponivel: c.disponivel !== false,
            motivoIndisponivel: c.motivoIndisponivel ?? null,
            alteradoEm: cfg?.alteradoEm ?? null,
            alteradoPor: cfg?.alteradoPor ?? null,
            ultimaExecucao,
            ultimaColetaValida,
            dadosDesatualizados,
            saude,
            rotina:
              c.disponivel === false
                ? "Sem execução enquanto a conexão estiver pendente"
                : (c.rotina ?? "Agenda da instalação · America/Cuiaba"),
          };
        }),
      );
    });
  }
  async historico(tenant: string, empresa: string) {
    return this.repo.transacao(tenant, async (tx) =>
      (await tx.listar<Configuracao & { id: string; coletor: string; anterior: boolean }>("coletor_alteracao", empresa))
        .sort((a, b) => b.alteradoEm.localeCompare(a.alteradoEm))
        .slice(0, 50),
    );
  }
  async metricas(tenant: string, empresa: string) {
    const lista = await this.listar(tenant, empresa);
    const habilitados = lista.filter((c) => c.habilitado).length;
    const disponiveis = lista.filter((c) => c.disponivel).length;
    const atualizados = lista.filter((c) => c.saude === "atualizada").length;
    const totalRegistrosHoje = lista.reduce((acc, c) => acc + (c.ultimaExecucao?.recebidos ?? 0), 0);
    return {
      totalColetores: lista.length,
      habilitados,
      disponiveis,
      atualizados,
      totalRegistrosHoje,
      taxaSucessoPct: lista.length > 0 ? Math.round((atualizados / lista.length) * 100) : 100,
      agora: this.agora().toISOString(),
    };
  }
  async executarAdicionais(tenant: string, empresa: string, ids?: string[], forcado = false) {
    return Promise.all(
      this.catalogo
        .filter((c) => c.disponivel !== false && c.executar && (!ids || ids.includes(c.id)))
        .map(async (c) => {
          const dia = new Intl.DateTimeFormat("en-CA", {
              timeZone: "America/Cuiaba",
              year: "numeric",
              month: "2-digit",
              day: "2-digit",
            }).format(this.agora()),
            id = `${empresa}:${dia}:${c.id}`,
            posse = randomUUID();
          const iniciar = await this.repo.transacao(tenant, async (tx) => {
            const recuo = await tx.obter<{ retomarEm: string }>("coletor_recuo", `${empresa}:${c.id}`, empresa);
            if (recuo && Date.parse(recuo.retomarEm) > this.agora().getTime()) return false;
            if (
              !(
                (await tx.obter<Configuracao>("coletor_config", `${empresa}:${c.id}`, empresa))?.habilitado ??
                c.habilitadoPorPadrao ??
                true
              )
            )
              return false;
            const e = await tx.obter<ExecucaoColeta>("coletor_execucao", id, empresa);
            if (
              !forcado &&
              (e?.estado === "concluida" ||
                (e?.estado === "executando" && this.agora().getTime() - Date.parse(e.iniciadaEm) < 600_000))
            )
              return false;
            await tx.salvar("coletor_execucao", id, empresa, {
              id,
              fonte: c.id,
              estado: "executando",
              iniciadaEm: this.agora().toISOString(),
              posse,
            });
            return true;
          });
          if (!iniciar) return { id: c.id, executado: false };
          let retomarEm: string | undefined;
          let recebidos = 0,
            estado: "concluida" | "falha" = "concluida";
          try {
            recebidos = await c.executar!(tenant, empresa);
            if (!Number.isSafeInteger(recebidos) || recebidos < 0) {
              recebidos = 0;
              throw Error("Quantidade de registros inválida.");
            }
          } catch (erro) {
            estado = "falha";
            if (erro instanceof ErroColetaAdiada && Number.isSafeInteger(erro.recebidos) && erro.recebidos >= 0)
              recebidos = erro.recebidos;
            if (
              erro instanceof ErroColetaAdiada &&
              Number.isFinite(Date.parse(erro.retomarEm)) &&
              Date.parse(erro.retomarEm) > this.agora().getTime()
            )
              retomarEm = new Date(erro.retomarEm).toISOString();
          }
          await this.repo.transacao(tenant, async (tx) => {
            const atual = await tx.obter<ExecucaoColeta>("coletor_execucao", id, empresa);
            if (atual?.posse === posse) {
              if (retomarEm) await tx.salvar("coletor_recuo", `${empresa}:${c.id}`, empresa, { retomarEm });
              await tx.salvar("coletor_execucao", id, empresa, {
                ...atual,
                estado,
                recebidos,
                retomarEm,
                concluidaEm: this.agora().toISOString(),
                detalhe:
                  estado === "falha" ? "Fonte indisponível ou inválida. Dados anteriores preservados." : undefined,
              });
            }
          });
          return { id: c.id, executado: true, estado, recebidos };
        }),
    );
  }
}
