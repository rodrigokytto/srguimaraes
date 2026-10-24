import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
export interface ColetorDefinido {
  id: string;
  nome: string;
  grupo: "mercado" | "leiloes" | "publica";
  executar?: (tenant: string, empresa: string) => Promise<number>;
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
    this.exigir(id);
    return this.repo.transacao(
      tenant,
      async (tx) => (await tx.obter<Configuracao>("coletor_config", `${empresa}:${id}`))?.habilitado ?? true,
    );
  }
  async alterar(tenant: string, empresa: string, id: string, habilitado: boolean, ator: string, confirmado: boolean) {
    this.exigir(id);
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
        anterior: antes?.habilitado ?? true,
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
          const execucoesFonte = execucoes
            .filter((e) => e.fonte === c.id)
            .sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm));
          const ultimaExecucao = execucoesFonte[0] ?? null;
          const ultimaColetaValida = execucoesFonte.find((e) => e.estado === "concluida") ?? null;
          const referencia = ultimaColetaValida?.concluidaEm ?? ultimaColetaValida?.iniciadaEm;
          const idade = referencia ? this.agora().getTime() - Date.parse(referencia) : NaN;
          const dadosDesatualizados = !Number.isFinite(idade) || idade < 0 || idade > 36 * 60 * 60 * 1000;
          const saude =
            cfg?.habilitado === false
              ? ("desabilitada" as const)
              : !ultimaExecucao
                ? ("sem_execucao" as const)
                : ultimaExecucao.estado === "falha"
                  ? ("falha" as const)
                  : ultimaExecucao.estado === "executando"
                    ? this.agora().getTime() - Date.parse(ultimaExecucao.iniciadaEm) > 600_000
                      ? ("desatualizada" as const)
                      : ("executando" as const)
                    : dadosDesatualizados
                      ? ("desatualizada" as const)
                      : ("atualizada" as const);
          return {
            id: c.id,
            nome: c.nome,
            grupo: c.grupo,
            habilitado: cfg?.habilitado ?? true,
            alteradoEm: cfg?.alteradoEm ?? null,
            alteradoPor: cfg?.alteradoPor ?? null,
            ultimaExecucao,
            ultimaColetaValida,
            dadosDesatualizados,
            saude,
            rotina: "Conforme agenda externa · America/Cuiaba",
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
        .filter((c) => c.executar && (!ids || ids.includes(c.id)))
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
            if ((await tx.obter<Configuracao>("coletor_config", `${empresa}:${c.id}`))?.habilitado === false)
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
            if (!Number.isSafeInteger(recebidos) || recebidos < 0) {
              recebidos = 0;
              throw Error("Quantidade de registros inválida.");
            }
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
