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
          const cfg = await tx.obter<Configuracao>("coletor_config", `${empresa}:${c.id}`);
          return {
            id: c.id,
            nome: c.nome,
            grupo: c.grupo,
            habilitado: c.disponivel !== false && (cfg?.habilitado ?? c.habilitadoPorPadrao ?? true),
            disponivel: c.disponivel !== false,
            motivoIndisponivel: c.motivoIndisponivel ?? null,
            alteradoEm: cfg?.alteradoEm ?? null,
            alteradoPor: cfg?.alteradoPor ?? null,
            ultimaExecucao:
              execucoes.filter((e) => e.fonte === c.id).sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm))[0] ??
              null,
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
  async executarAdicionais(tenant: string, empresa: string, ids?: string[]) {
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
            if (
              !(
                (await tx.obter<Configuracao>("coletor_config", `${empresa}:${c.id}`))?.habilitado ??
                c.habilitadoPorPadrao ??
                true
              )
            )
              return false;
            const e = await tx.obter<ExecucaoColeta>("coletor_execucao", id);
            if (
              e?.estado === "concluida" ||
              (e?.estado === "executando" && this.agora().getTime() - Date.parse(e.iniciadaEm) < 600_000)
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
          let recebidos = 0,
            estado: "concluida" | "falha" = "concluida";
          try {
            recebidos = await c.executar!(tenant, empresa);
          } catch {
            estado = "falha";
          }
          await this.repo.transacao(tenant, async (tx) => {
            const atual = await tx.obter<ExecucaoColeta>("coletor_execucao", id);
            if (atual?.posse === posse)
              await tx.salvar("coletor_execucao", id, empresa, {
                ...atual,
                estado,
                recebidos,
                concluidaEm: this.agora().toISOString(),
                detalhe:
                  estado === "falha" ? "Fonte indisponível ou inválida. Dados anteriores preservados." : undefined,
              });
          });
          return { id: c.id, executado: true, estado, recebidos };
        }),
    );
  }
}
