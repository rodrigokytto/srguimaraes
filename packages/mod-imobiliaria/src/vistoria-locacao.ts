import { createHash, randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";

export const TIPOS_VISTORIA = ["entrada", "saida", "periodica"] as const;
export type TipoVistoria = (typeof TIPOS_VISTORIA)[number];

export const ESTADOS_CONSERVACAO = ["novo", "bom", "regular", "danificado"] as const;
export type EstadoConservacao = (typeof ESTADOS_CONSERVACAO)[number];

export const fotoComodoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  descricao: z.string().trim().min(2),
  url: z.string().trim().min(5),
  sha256: z.string().optional(),
});
export type FotoComodo = z.infer<typeof fotoComodoSchema>;

export const comodoVistoriaSchema = z.object({
  nome: z.string().trim().min(2),
  estadoGeral: z.enum(ESTADOS_CONSERVACAO),
  pintura: z.string().trim().default("Sem avarias ou manchas visíveis"),
  piso: z.string().trim().default("Em perfeito estado"),
  portasJanelas: z.string().trim().default("Fechando e travando normalmente"),
  eletricaHidraulica: z.string().trim().default("Interruptores, tomadas e torneiras funcionando"),
  observacoes: z.string().trim().optional(),
  fotos: z.array(fotoComodoSchema).default([]),
});
export type ComodoVistoria = z.infer<typeof comodoVistoriaSchema>;

export const medidoresSchema = z.object({
  aguaLeitura: z.number().nonnegative().optional(),
  energiaLeitura: z.number().nonnegative().optional(),
  gasLeitura: z.number().nonnegative().optional(),
});
export type MedidoresLeitura = z.infer<typeof medidoresSchema>;

export const chaveEntregueSchema = z.object({
  tipo: z.enum(["porta_principal", "portao", "quarto", "garagem", "outro"]),
  quantidade: z.number().int().positive(),
  observacao: z.string().trim().optional(),
});
export type ChaveEntregue = z.infer<typeof chaveEntregueSchema>;

export const assinaturaParteVistoriaSchema = z.object({
  papel: z.enum(["vistoriador", "locador", "locatario"]),
  nome: z.string().trim().min(2),
  cpfMascarado: z.string().trim().optional(),
  assinadoEm: z.string(),
  hashSha256: z.string(),
  ipOrigem: z.string().optional(),
});
export type AssinaturaParteVistoria = z.infer<typeof assinaturaParteVistoriaSchema>;

export const vistoriaLocacaoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  tenantId: z.string(),
  contratoId: z.string().trim().min(1),
  imovelId: z.string().trim().min(1),
  tipo: z.enum(TIPOS_VISTORIA),
  dataVistoria: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  vistoriador: z.object({
    nome: z.string().trim().min(2),
    cargo: z.string().trim().default("Vistoriador Imobiliário"),
    creci: z.string().trim().optional(),
  }),
  locadorNome: z.string().trim().min(2),
  locatarioNome: z.string().trim().min(2),
  comodos: z.array(comodoVistoriaSchema).min(1),
  medidores: medidoresSchema.default({}),
  chaves: z.array(chaveEntregueSchema).default([]),
  status: z.enum(["rascunho", "aguardando_assinatura", "assinado"]).default("rascunho"),
  assinaturas: z.array(assinaturaParteVistoriaSchema).default([]),
  sha256Laudo: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type VistoriaLocacao = z.infer<typeof vistoriaLocacaoSchema>;

export const entradaCriarVistoria = z.object({
  contratoId: z.string().trim().min(1),
  imovelId: z.string().trim().min(1),
  tipo: z.enum(TIPOS_VISTORIA),
  dataVistoria: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  vistoriador: z.object({
    nome: z.string().trim().min(2),
    cargo: z.string().trim().default("Vistoriador Imobiliário").optional(),
    creci: z.string().trim().optional(),
  }),
  locadorNome: z.string().trim().min(2),
  locatarioNome: z.string().trim().min(2),
  comodos: z.array(comodoVistoriaSchema).min(1),
  medidores: medidoresSchema.optional(),
  chaves: z.array(chaveEntregueSchema).optional(),
});
export type EntradaCriarVistoria = z.infer<typeof entradaCriarVistoria>;

export interface DivergenciaComodo {
  comodo: string;
  estadoEntrada: EstadoConservacao;
  estadoSaida: EstadoConservacao;
  gravidade: "leve" | "moderada" | "critica";
  detalhes: string;
}

export interface ComparativoVistoriaEntradaSaida {
  contratoId: string;
  imovelId: string;
  vistoriaEntradaId: string;
  vistoriaSaidaId: string;
  conformidadeGeral: "perfeita" | "avarias_leves" | "avarias_significativas";
  divergenciasComodos: DivergenciaComodo[];
  diferencaConsumo: {
    aguaM3?: number;
    energiaKwh?: number;
  };
  chavesDevolvidasCorretamente: boolean;
  resumoLaudo: string;
  hashComparativo: string;
}

// biome-ignore lint/complexity/noStaticOnlyClass: serviço singleton com repositório estático
export class ServicoVistoriasLocacao {
  private static repositorio: RepositorioRegistros = new RegistrosMemoria();
  private static barramento: BarramentoEventos | null = null;

  static configurar(repo: RepositorioRegistros | null, barramento: BarramentoEventos | null) {
    if (repo) {
      ServicoVistoriasLocacao.repositorio = repo;
    }
    ServicoVistoriasLocacao.barramento = barramento;
  }

  static calcularHashLaudo(dados: Omit<VistoriaLocacao, "assinaturas" | "sha256Laudo">): string {
    const json = JSON.stringify({
      contratoId: dados.contratoId,
      imovelId: dados.imovelId,
      tipo: dados.tipo,
      dataVistoria: dados.dataVistoria,
      vistoriador: dados.vistoriador,
      comodos: dados.comodos,
      medidores: dados.medidores,
      chaves: dados.chaves,
    });
    return createHash("sha256").update(json).digest("hex");
  }

  static async criar(tenantId: string, entrada: EntradaCriarVistoria): Promise<VistoriaLocacao> {
    const agora = new Date().toISOString();
    const id = randomUUID();

    const dadosBase = {
      id,
      tenantId,
      contratoId: entrada.contratoId,
      imovelId: entrada.imovelId,
      tipo: entrada.tipo,
      dataVistoria: entrada.dataVistoria,
      vistoriador: {
        nome: entrada.vistoriador.nome,
        cargo: entrada.vistoriador.cargo || "Vistoriador Imobiliário",
        creci: entrada.vistoriador.creci,
      },
      locadorNome: entrada.locadorNome,
      locatarioNome: entrada.locatarioNome,
      comodos: entrada.comodos,
      medidores: entrada.medidores || {},
      chaves: entrada.chaves || [],
      status: "aguardando_assinatura" as const,
      assinaturas: [],
      criadoEm: agora,
      atualizadoEm: agora,
    };

    const sha256 = ServicoVistoriasLocacao.calcularHashLaudo(dadosBase);
    const vistoria: VistoriaLocacao = {
      ...dadosBase,
      sha256Laudo: sha256,
    };

    await ServicoVistoriasLocacao.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("imobiliaria_vistoria", vistoria.id, null, vistoria);
    });

    if (ServicoVistoriasLocacao.barramento) {
      try {
        await ServicoVistoriasLocacao.barramento.publicar("imobiliaria.vistoria.criada", tenantId, {
          vistoriaId: vistoria.id,
          contratoId: vistoria.contratoId,
          tipo: vistoria.tipo,
          sha256Laudo: sha256,
        });
      } catch (err) {
        console.warn(`[VistoriasLocacao] Erro ao emitir evento: ${(err as Error).message}`);
      }
    }

    return vistoria;
  }

  static async assinarParte(
    tenantId: string,
    id: string,
    parte: {
      papel: "vistoriador" | "locador" | "locatario";
      nome: string;
      cpfMascarado?: string;
      ipOrigem?: string;
    },
  ): Promise<VistoriaLocacao> {
    const vistoria = await ServicoVistoriasLocacao.obterPorId(tenantId, id);
    if (!vistoria) {
      throw new Error(`Laudo de vistoria ${id} não encontrado.`);
    }

    const agora = new Date().toISOString();
    const hashAssinatura = createHash("sha256")
      .update(`${vistoria.sha256Laudo}:${parte.papel}:${parte.nome}:${agora}`)
      .digest("hex");

    const novaAssinatura: AssinaturaParteVistoria = {
      papel: parte.papel,
      nome: parte.nome,
      cpfMascarado: parte.cpfMascarado,
      assinadoEm: agora,
      hashSha256: hashAssinatura,
      ipOrigem: parte.ipOrigem || "127.0.0.1",
    };

    const assinaturas = [...vistoria.assinaturas.filter((a) => a.papel !== parte.papel), novaAssinatura];
    const todosAssinaram = ["vistoriador", "locatario"].every((p) => assinaturas.some((a) => a.papel === p));

    const atualizada: VistoriaLocacao = {
      ...vistoria,
      assinaturas,
      status: todosAssinaram ? "assinado" : "aguardando_assinatura",
      atualizadoEm: agora,
    };

    await ServicoVistoriasLocacao.repositorio.transacao(tenantId, async (tx) => {
      await tx.salvar("imobiliaria_vistoria", atualizada.id, null, atualizada);
    });

    return atualizada;
  }

  static async obterPorId(tenantId: string, id: string): Promise<VistoriaLocacao | undefined> {
    const res = await ServicoVistoriasLocacao.repositorio.transacao(tenantId, async (tx) =>
      tx.obter<VistoriaLocacao>("imobiliaria_vistoria", id),
    );
    return res ?? undefined;
  }

  static async listarPorContrato(tenantId: string, contratoId: string): Promise<VistoriaLocacao[]> {
    const lista = await ServicoVistoriasLocacao.repositorio.transacao(tenantId, async (tx) =>
      tx.listar<VistoriaLocacao>("imobiliaria_vistoria"),
    );
    return lista
      .filter((v) => v.contratoId === contratoId)
      .sort((a, b) => b.dataVistoria.localeCompare(a.dataVistoria));
  }

  static compararEntradaSaida(entrada: VistoriaLocacao, saida: VistoriaLocacao): ComparativoVistoriaEntradaSaida {
    if (entrada.imovelId !== saida.imovelId) {
      throw new Error("Não é possível comparar vistorias de imóveis diferentes.");
    }

    const mapaEntrada = new Map(entrada.comodos.map((c) => [c.nome.toLowerCase().trim(), c]));
    const divergencias: DivergenciaComodo[] = [];

    const pontuacaoEstado: Record<EstadoConservacao, number> = {
      novo: 4,
      bom: 3,
      regular: 2,
      danificado: 1,
    };

    for (const cSaida of saida.comodos) {
      const cEntrada = mapaEntrada.get(cSaida.nome.toLowerCase().trim());
      if (!cEntrada) continue;

      const notaEntrada = pontuacaoEstado[cEntrada.estadoGeral];
      const notaSaida = pontuacaoEstado[cSaida.estadoGeral];

      if (notaSaida < notaEntrada) {
        const delta = notaEntrada - notaSaida;
        const gravidade =
          delta >= 2 ? "critica" : delta === 1 && cSaida.estadoGeral === "regular" ? "moderada" : "leve";
        divergencias.push({
          comodo: cSaida.nome,
          estadoEntrada: cEntrada.estadoGeral,
          estadoSaida: cSaida.estadoGeral,
          gravidade,
          detalhes: `Comodo passou de ${cEntrada.estadoGeral} para ${cSaida.estadoGeral}. Observação saída: ${cSaida.observacoes || "Nenhuma observação registrada."}`,
        });
      }
    }

    let diffAgua: number | undefined;
    if (entrada.medidores.aguaLeitura !== undefined && saida.medidores.aguaLeitura !== undefined) {
      diffAgua = Math.max(0, saida.medidores.aguaLeitura - entrada.medidores.aguaLeitura);
    }

    let diffEnergia: number | undefined;
    if (entrada.medidores.energiaLeitura !== undefined && saida.medidores.energiaLeitura !== undefined) {
      diffEnergia = Math.max(0, saida.medidores.energiaLeitura - entrada.medidores.energiaLeitura);
    }

    const totalChavesEntrada = entrada.chaves.reduce((s, c) => s + c.quantidade, 0);
    const totalChavesSaida = saida.chaves.reduce((s, c) => s + c.quantidade, 0);
    const chavesOk = totalChavesSaida >= totalChavesEntrada;

    const conformidade: ComparativoVistoriaEntradaSaida["conformidadeGeral"] = divergencias.some(
      (d) => d.gravidade === "critica",
    )
      ? "avarias_significativas"
      : divergencias.length > 0
        ? "avarias_leves"
        : "perfeita";

    const resumoLaudo = `Comparativo entre Vistoria de Entrada (${entrada.dataVistoria}) e Saída (${saida.dataVistoria}): ${divergencias.length} divergência(s) apurada(s). Chaves: ${chavesOk ? "Devolvidas integralmente" : "Pendência de devolução"}.`;
    const hash = createHash("sha256")
      .update(`${entrada.sha256Laudo}:${saida.sha256Laudo}:${conformidade}:${divergencias.length}`)
      .digest("hex");

    return {
      contratoId: entrada.contratoId,
      imovelId: entrada.imovelId,
      vistoriaEntradaId: entrada.id,
      vistoriaSaidaId: saida.id,
      conformidadeGeral: conformidade,
      divergenciasComodos: divergencias,
      diferencaConsumo: {
        aguaM3: diffAgua,
        energiaKwh: diffEnergia,
      },
      chavesDevolvidasCorretamente: chavesOk,
      resumoLaudo,
      hashComparativo: hash,
    };
  }
}
