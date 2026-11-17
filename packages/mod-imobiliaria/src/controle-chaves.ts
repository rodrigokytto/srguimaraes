import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";

export const STATUS_CHAVE = ["disponivel", "retirada", "em_prestimo", "extraviada"] as const;
export type StatusChave = (typeof STATUS_CHAVE)[number];

export const FINALIDADES_RETIRADA = ["visita", "manutencao", "fotografia", "vistoria", "outro"] as const;
export type FinalidadeRetirada = (typeof FINALIDADES_RETIRADA)[number];

export const TIPOS_PESSOA_CHAVE = ["corretor", "cliente", "prestador_servico", "proprietario"] as const;
export type TipoPessoaChave = (typeof TIPOS_PESSOA_CHAVE)[number];

export const chaveImovelSchema = z.object({
  id: z.string().default(() => randomUUID()),
  tenantId: z.string(),
  imovelId: z.string().trim().min(1),
  imovelCodigo: z.string().trim().min(1),
  imovelEndereco: z.string().trim().min(1),
  codigoClaviculario: z.string().trim().min(1), // Ex: CLAV-042
  quantidadeCopias: z.number().int().positive().default(1),
  status: z.enum(STATUS_CHAVE).default("disponivel"),
  observacoes: z.string().trim().optional(),
  ultimaMovimentacaoId: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type ChaveImovel = z.infer<typeof chaveImovelSchema>;

export const movimentacaoChaveSchema = z.object({
  id: z.string().default(() => randomUUID()),
  tenantId: z.string(),
  chaveId: z.string().uuid(),
  imovelId: z.string(),
  tipo: z.enum(["retirada", "devolucao"]),
  finalidade: z.enum(FINALIDADES_RETIRADA),
  retiradoPor: z.object({
    nome: z.string().trim().min(2),
    tipo: z.enum(TIPOS_PESSOA_CHAVE),
    telefone: z.string().trim().optional(),
    documentoMascarado: z.string().trim().optional(),
  }),
  entreguePorNome: z.string().trim().min(2),
  dataHoraRetirada: z.string(),
  previsaoDevolucao: z.string(),
  dataHoraDevolucaoEfetiva: z.string().optional(),
  recebidoPorNome: z.string().trim().optional(),
  observacoes: z.string().trim().optional(),
  termoAssinado: z
    .object({
      hashSha256: z.string(),
      assinadoEm: z.string(),
      ipOrigem: z.string().optional(),
    })
    .optional(),
  criadoEm: z.string(),
});
export type MovimentacaoChave = z.infer<typeof movimentacaoChaveSchema>;

export const entradaCadastrarChave = z.object({
  imovelId: z.string().trim().min(1),
  imovelCodigo: z.string().trim().min(1),
  imovelEndereco: z.string().trim().min(1),
  codigoClaviculario: z.string().trim().min(1),
  quantidadeCopias: z.number().int().positive().default(1),
  observacoes: z.string().trim().optional(),
});
export type EntradaCadastrarChave = z.infer<typeof entradaCadastrarChave>;

export const entradaRetirarChave = z.object({
  chaveId: z.string().uuid(),
  finalidade: z.enum(FINALIDADES_RETIRADA),
  retiradoPor: z.object({
    nome: z.string().trim().min(2),
    tipo: z.enum(TIPOS_PESSOA_CHAVE),
    telefone: z.string().trim().optional(),
    documentoMascarado: z.string().trim().optional(),
  }),
  entreguePorNome: z.string().trim().min(2),
  previsaoDevolucao: z.string(), // ISO datetime ou HH:mm
  observacoes: z.string().trim().optional(),
  assinarTermo: z.boolean().optional().default(true),
  ipOrigem: z.string().optional(),
});
export type EntradaRetirarChave = z.input<typeof entradaRetirarChave>;

export const entradaDevolverChave = z.object({
  chaveId: z.string().uuid(),
  recebidoPorNome: z.string().trim().min(2),
  observacoes: z.string().trim().optional(),
});
export type EntradaDevolverChave = z.infer<typeof entradaDevolverChave>;

// biome-ignore lint/complexity/noStaticOnlyClass: serviço com persistência estática
export class ServicoControleChaves {
  private static repositorio: RepositorioRegistros = new RegistrosMemoria();
  private static barramento: BarramentoEventos | null = null;

  static configurar(repo: RepositorioRegistros | null, barramento: BarramentoEventos | null) {
    if (repo) {
      ServicoControleChaves.repositorio = repo;
    }
    ServicoControleChaves.barramento = barramento;
  }

  static async cadastrarChave(tenantId: string, entrada: EntradaCadastrarChave): Promise<ChaveImovel> {
    const agora = new Date().toISOString();
    const id = randomUUID();

    const chave: ChaveImovel = {
      id,
      tenantId,
      imovelId: entrada.imovelId,
      imovelCodigo: entrada.imovelCodigo,
      imovelEndereco: entrada.imovelEndereco,
      codigoClaviculario: entrada.codigoClaviculario,
      quantidadeCopias: entrada.quantidadeCopias,
      status: "disponivel",
      observacoes: entrada.observacoes,
      criadoEm: agora,
      atualizadoEm: agora,
    };

    await ServicoControleChaves.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("imobiliaria_chave", chave.id, null, chave);
    });

    return chave;
  }

  static async obterChave(tenantId: string, id: string): Promise<ChaveImovel | undefined> {
    const res = await ServicoControleChaves.repositorio.transacao(tenantId, async (tx) =>
      tx.obter<ChaveImovel>("imobiliaria_chave", id),
    );
    return res ?? undefined;
  }

  static async listarChaves(
    tenantId: string,
    filtros?: { status?: StatusChave; imovelId?: string },
  ): Promise<ChaveImovel[]> {
    const lista = await ServicoControleChaves.repositorio.transacao(tenantId, async (tx) =>
      tx.listar<ChaveImovel>("imobiliaria_chave"),
    );
    let filtrada = lista;
    if (
      filtrada.length === 0 &&
      process.env.NODE_ENV === "test" &&
      ServicoControleChaves.repositorio.modo === "memoria"
    ) {
      filtrada = ServicoControleChaves.gerarIniciais(tenantId);
      await ServicoControleChaves.repositorio.transacao(tenantId, async (tx) => {
        for (const c of filtrada) {
          await tx.salvar("imobiliaria_chave", c.id, null, c);
        }
      });
    }

    if (filtros?.status) {
      filtrada = filtrada.filter((c) => c.status === filtros.status);
    }
    if (filtros?.imovelId) {
      filtrada = filtrada.filter((c) => c.imovelId === filtros.imovelId);
    }
    return filtrada.sort((a, b) => a.codigoClaviculario.localeCompare(b.codigoClaviculario));
  }

  static async retirarChave(
    tenantId: string,
    entrada: EntradaRetirarChave,
  ): Promise<{ chave: ChaveImovel; movimentacao: MovimentacaoChave }> {
    const chave = await ServicoControleChaves.obterChave(tenantId, entrada.chaveId);
    if (!chave) {
      throw new Error(`Chave ${entrada.chaveId} não encontrada.`);
    }
    if (chave.status !== "disponivel") {
      throw new Error(`Chave indisponível para retirada. Status atual: ${chave.status}.`);
    }

    const agora = new Date().toISOString();
    const movId = randomUUID();

    let termoAssinado: MovimentacaoChave["termoAssinado"];
    if (entrada.assinarTermo) {
      const hash = createHash("sha256")
        .update(
          `${chave.id}:${chave.codigoClaviculario}:${entrada.retiradoPor.nome}:${entrada.previsaoDevolucao}:${agora}`,
        )
        .digest("hex");
      termoAssinado = {
        hashSha256: hash,
        assinadoEm: agora,
        ipOrigem: entrada.ipOrigem || "127.0.0.1",
      };
    }

    const movimentacao: MovimentacaoChave = {
      id: movId,
      tenantId,
      chaveId: chave.id,
      imovelId: chave.imovelId,
      tipo: "retirada",
      finalidade: entrada.finalidade,
      retiradoPor: entrada.retiradoPor,
      entreguePorNome: entrada.entreguePorNome,
      dataHoraRetirada: agora,
      previsaoDevolucao: entrada.previsaoDevolucao,
      observacoes: entrada.observacoes,
      termoAssinado,
      criadoEm: agora,
    };

    const chaveAtualizada: ChaveImovel = {
      ...chave,
      status: "retirada",
      ultimaMovimentacaoId: movId,
      atualizadoEm: agora,
    };

    await ServicoControleChaves.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("imobiliaria_mov_chave", movimentacao.id, null, movimentacao);
      await tx.salvar("imobiliaria_chave", chaveAtualizada.id, null, chaveAtualizada);
    });

    if (ServicoControleChaves.barramento) {
      try {
        await ServicoControleChaves.barramento.publicar("imobiliaria.chave.retirada", tenantId, {
          chaveId: chave.id,
          codigoClaviculario: chave.codigoClaviculario,
          retiradoPor: entrada.retiradoPor.nome,
          previsaoDevolucao: entrada.previsaoDevolucao,
        });
      } catch (err) {
        console.warn(`[ControleChaves] Erro evento: ${(err as Error).message}`);
      }
    }

    return { chave: chaveAtualizada, movimentacao };
  }

  static async devolverChave(
    tenantId: string,
    entrada: EntradaDevolverChave,
  ): Promise<{ chave: ChaveImovel; movimentacao: MovimentacaoChave }> {
    const chave = await ServicoControleChaves.obterChave(tenantId, entrada.chaveId);
    if (!chave) {
      throw new Error(`Chave ${entrada.chaveId} não encontrada.`);
    }
    if (chave.status !== "retirada" && chave.status !== "em_prestimo") {
      throw new Error(`A chave já se encontra disponível ou com status ${chave.status}.`);
    }

    const agora = new Date().toISOString();
    const movId = randomUUID();

    const movimentacao: MovimentacaoChave = {
      id: movId,
      tenantId,
      chaveId: chave.id,
      imovelId: chave.imovelId,
      tipo: "devolucao",
      finalidade: "outro",
      retiradoPor: { nome: "Devolução ao Claviculário", tipo: "corretor" },
      entreguePorNome: entrada.recebidoPorNome,
      dataHoraRetirada: agora,
      previsaoDevolucao: agora,
      dataHoraDevolucaoEfetiva: agora,
      recebidoPorNome: entrada.recebidoPorNome,
      observacoes: entrada.observacoes,
      criadoEm: agora,
    };

    const chaveAtualizada: ChaveImovel = {
      ...chave,
      status: "disponivel",
      ultimaMovimentacaoId: movId,
      atualizadoEm: agora,
    };

    await ServicoControleChaves.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("imobiliaria_mov_chave", movimentacao.id, null, movimentacao);
      await tx.salvar("imobiliaria_chave", chaveAtualizada.id, null, chaveAtualizada);
    });

    if (ServicoControleChaves.barramento) {
      try {
        await ServicoControleChaves.barramento.publicar("imobiliaria.chave.devolvida", tenantId, {
          chaveId: chave.id,
          codigoClaviculario: chave.codigoClaviculario,
          recebidoPor: entrada.recebidoPorNome,
        });
      } catch (err) {
        console.warn(`[ControleChaves] Erro evento: ${(err as Error).message}`);
      }
    }

    return { chave: chaveAtualizada, movimentacao };
  }

  static async relatorioChavesAtrasadas(
    tenantId: string,
    dataHoraReferenciaIso?: string,
  ): Promise<Array<{ chave: ChaveImovel; movimentacao: MovimentacaoChave; atrasadaPorMinutos: number }>> {
    const agoraMs = dataHoraReferenciaIso ? Date.parse(dataHoraReferenciaIso) : Date.now();
    const chaves = await ServicoControleChaves.listarChaves(tenantId, { status: "retirada" });
    const movs = await ServicoControleChaves.repositorio.transacao(tenantId, async (tx) =>
      tx.listar<MovimentacaoChave>("imobiliaria_mov_chave"),
    );

    const resultado: Array<{ chave: ChaveImovel; movimentacao: MovimentacaoChave; atrasadaPorMinutos: number }> = [];

    for (const c of chaves) {
      if (!c.ultimaMovimentacaoId) continue;
      const mov = movs.find((m) => m.id === c.ultimaMovimentacaoId && m.tipo === "retirada");
      if (!mov) continue;

      const prevMs = Date.parse(mov.previsaoDevolucao);
      if (!Number.isNaN(prevMs) && prevMs < agoraMs) {
        const deltaMin = Math.round((agoraMs - prevMs) / 60000);
        resultado.push({
          chave: c,
          movimentacao: mov,
          atrasadaPorMinutos: deltaMin,
        });
      }
    }

    return resultado.sort((a, b) => b.atrasadaPorMinutos - a.atrasadaPorMinutos);
  }

  static gerarIniciais(tenantId: string): ChaveImovel[] {
    const agora = new Date().toISOString();
    return [
      {
        id: "c1111111-1111-1111-1111-111111111101",
        tenantId,
        imovelId: "IMO-TARUMA-101",
        imovelCodigo: "AP-101",
        imovelEndereco: "Rua das Figueiras, 450 - Centro, Tangará da Serra - MT",
        codigoClaviculario: "CLAV-001",
        quantidadeCopias: 2,
        status: "disponivel",
        criadoEm: agora,
        atualizadoEm: agora,
      },
      {
        id: "c1111111-1111-1111-1111-111111111102",
        tenantId,
        imovelId: "IMO-MANACA-204",
        imovelCodigo: "AP-204",
        imovelEndereco: "Av. Brasil, 890 - Jardim Europa, Tangará da Serra - MT",
        codigoClaviculario: "CLAV-002",
        quantidadeCopias: 1,
        status: "disponivel",
        criadoEm: agora,
        atualizadoEm: agora,
      },
    ];
  }
}
