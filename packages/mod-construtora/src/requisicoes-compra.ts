import { randomUUID } from "node:crypto";
import type { RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { UNIDADES_SUPRIMENTO } from "./pedidos-compra.ts";

export const PRIORIDADES_REQUISICAO = ["baixa", "normal", "urgente", "parada_obra"] as const;
export type PrioridadeRequisicao = (typeof PRIORIDADES_REQUISICAO)[number];

export const STATUS_REQUISICAO_COMPRA = [
  "aberta",
  "em_cotacao",
  "cotada",
  "aprovada",
  "convertida_pedido",
  "cancelada",
] as const;
export type StatusRequisicaoCompra = (typeof STATUS_REQUISICAO_COMPRA)[number];

export const itemRequisicaoSchema = z.object({
  id: z.string().default(() => randomUUID()),
  descricao: z.string().trim().min(2),
  categoria: z.string().trim().default("Estrutural"),
  quantidade: z.number().positive(),
  unidade: z.enum(UNIDADES_SUPRIMENTO),
  precoAlvoUnitarioCentavos: z.number().int().nonnegative().optional(),
  especificacaoTecnica: z.string().optional(),
});
export type ItemRequisicao = z.infer<typeof itemRequisicaoSchema>;

export const requisicaoCompraSchema = z.object({
  id: z.string().default(() => randomUUID()),
  numero: z.string().trim().min(3),
  tenantId: z.string(),
  empresaId: z.string(),
  obraId: z.string(),
  obraNome: z.string().trim().min(1),
  cepDestino: z.string().trim().default("78300000"),
  solicitanteNome: z.string().trim().min(2),
  solicitanteCargo: z.string().trim().default("Mestre de Obras"),
  prioridade: z.enum(PRIORIDADES_REQUISICAO).default("normal"),
  dataNecessidadeCanteiro: z.string(),
  itens: z.array(itemRequisicaoSchema).min(1),
  estimativaTotalCentavos: z.number().int().nonnegative(),
  status: z.enum(STATUS_REQUISICAO_COMPRA).default("aberta"),
  pedidoCompraGeradoId: z.string().optional(),
  pedidoCompraNumero: z.string().optional(),
  justificativa: z.string().optional(),
  criadoEm: z.string(),
  atualizadoEm: z.string(),
});
export type RequisicaoCompra = z.infer<typeof requisicaoCompraSchema>;

export const entradaCriarRequisicao = z.object({
  obraId: z.string().trim().min(1),
  obraNome: z.string().trim().min(1),
  cepDestino: z.string().trim().default("78300000"),
  solicitanteNome: z.string().trim().min(2),
  solicitanteCargo: z.string().trim().default("Mestre de Obras"),
  prioridade: z.enum(PRIORIDADES_REQUISICAO).default("normal"),
  dataNecessidadeCanteiro: z.string(),
  itens: z
    .array(
      z.object({
        descricao: z.string().trim().min(2),
        categoria: z.string().trim().default("Estrutural"),
        quantidade: z.number().positive(),
        unidade: z.enum(UNIDADES_SUPRIMENTO),
        precoAlvoUnitarioCentavos: z.number().int().nonnegative().optional(),
        especificacaoTecnica: z.string().optional(),
      }),
    )
    .min(1),
  justificativa: z.string().optional(),
});
export type EntradaCriarRequisicao = z.infer<typeof entradaCriarRequisicao>;

// biome-ignore lint/complexity/noStaticOnlyClass: repositório de persistência em memória
export class RepositorioRequisicoesCompra {
  private static repo: RepositorioRegistros | null = null;
  private static requisicoes = new Map<string, RequisicaoCompra[]>();

  static configurarRepositorio(repo: RepositorioRegistros | null) {
    RepositorioRequisicoesCompra.repo = repo;
  }

  public static listar(tenantId: string): RequisicaoCompra[] {
    const lista = RepositorioRequisicoesCompra.requisicoes.get(tenantId);
    if (RepositorioRequisicoesCompra.repo) {
      RepositorioRequisicoesCompra.repo
        .transacao(tenantId, async (tx) => tx.listar<RequisicaoCompra>("compras_requisicao"))
        .then((doBanco) => {
          if (doBanco && doBanco.length > 0) {
            RepositorioRequisicoesCompra.requisicoes.set(tenantId, doBanco);
          }
        })
        .catch(() => {});
    }
    if ((!lista || lista.length === 0) && process.env.NODE_ENV === "test") {
      const iniciais = RepositorioRequisicoesCompra.gerarIniciais(tenantId);
      RepositorioRequisicoesCompra.requisicoes.set(tenantId, iniciais);
      if (RepositorioRequisicoesCompra.repo) {
        RepositorioRequisicoesCompra.repo
          .transacao(tenantId, async (tx) => {
            for (const item of iniciais) {
              await tx.salvar("compras_requisicao", item.id, item.empresaId, item);
            }
          })
          .catch(() => {});
      }
      return iniciais;
    }
    return lista ?? [];
  }

  public static obterPorId(tenantId: string, id: string): RequisicaoCompra | undefined {
    const lista = RepositorioRequisicoesCompra.listar(tenantId);
    return lista.find((r) => r.id === id);
  }

  public static criar(tenantId: string, empresaId: string, entrada: EntradaCriarRequisicao): RequisicaoCompra {
    const lista = RepositorioRequisicoesCompra.listar(tenantId);
    const contador = lista.length + 1;
    const numero = `RC-2026-${String(contador).padStart(4, "0")}`;
    const agora = new Date().toISOString();

    let estimativaTotalCentavos = 0;
    const itens: ItemRequisicao[] = entrada.itens.map((item) => {
      const preco = item.precoAlvoUnitarioCentavos || 4000;
      estimativaTotalCentavos += preco * item.quantidade;
      return {
        id: randomUUID(),
        descricao: item.descricao,
        categoria: item.categoria,
        quantidade: item.quantidade,
        unidade: item.unidade,
        precoAlvoUnitarioCentavos: item.precoAlvoUnitarioCentavos,
        especificacaoTecnica: item.especificacaoTecnica,
      };
    });

    const nova: RequisicaoCompra = {
      id: randomUUID(),
      numero,
      tenantId,
      empresaId,
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      cepDestino: entrada.cepDestino || "78300000",
      solicitanteNome: entrada.solicitanteNome,
      solicitanteCargo: entrada.solicitanteCargo,
      prioridade: entrada.prioridade,
      dataNecessidadeCanteiro: entrada.dataNecessidadeCanteiro,
      itens,
      estimativaTotalCentavos,
      status: "aberta",
      justificativa: entrada.justificativa,
      criadoEm: agora,
      atualizadoEm: agora,
    };

    lista.unshift(nova);
    RepositorioRequisicoesCompra.requisicoes.set(tenantId, lista);
    if (RepositorioRequisicoesCompra.repo) {
      RepositorioRequisicoesCompra.repo
        .transacao(tenantId, async (tx) => {
          await tx.salvar("compras_requisicao", nova.id, empresaId, nova);
        })
        .catch(() => {});
    }
    return nova;
  }

  public static atualizarStatus(
    tenantId: string,
    id: string,
    novoStatus: StatusRequisicaoCompra,
    vinculoPedido?: { pedidoId: string; pedidoNumero: string },
  ): RequisicaoCompra | undefined {
    const lista = RepositorioRequisicoesCompra.listar(tenantId);
    const index = lista.findIndex((r) => r.id === id);
    const req = lista[index];
    if (!req) return undefined;

    const atualizada: RequisicaoCompra = {
      ...req,
      status: novoStatus,
      ...(vinculoPedido
        ? {
            pedidoCompraGeradoId: vinculoPedido.pedidoId,
            pedidoCompraNumero: vinculoPedido.pedidoNumero,
          }
        : {}),
      atualizadoEm: new Date().toISOString(),
    };

    lista[index] = atualizada;
    RepositorioRequisicoesCompra.requisicoes.set(tenantId, lista);
    if (RepositorioRequisicoesCompra.repo) {
      RepositorioRequisicoesCompra.repo
        .transacao(tenantId, async (tx) => {
          await tx.salvar("compras_requisicao", atualizada.id, atualizada.empresaId, atualizada);
        })
        .catch(() => {});
    }
    return atualizada;
  }

  private static gerarIniciais(tenantId: string): RequisicaoCompra[] {
    const agora = new Date();
    const dataIso = agora.toISOString();
    const nec1 = new Date(agora.getTime() + 3 * 86400000).toISOString().slice(0, 10);
    const nec2 = new Date(agora.getTime() + 5 * 86400000).toISOString().slice(0, 10);
    const nec3 = new Date(agora.getTime() + 7 * 86400000).toISOString().slice(0, 10);

    return [
      {
        id: "REQ-2026-0001",
        numero: "RC-2026-0081",
        tenantId,
        empresaId: "empresa-casanova",
        obraId: "obra-taruma-01",
        obraNome: "Residencial Tarumã - Casa 12",
        cepDestino: "78300000",
        solicitanteNome: "Sebastião Morais",
        solicitanteCargo: "Mestre de Obras",
        prioridade: "urgente",
        dataNecessidadeCanteiro: nec1,
        itens: [
          {
            id: randomUUID(),
            descricao: "Cimento CP II 50kg Votoran",
            categoria: "Estrutural",
            quantidade: 60,
            unidade: "saco",
            precoAlvoUnitarioCentavos: 4100,
            especificacaoTecnica: "Cimento Portland composto com pozolana ou escória, norma NBR 16697",
          },
        ],
        estimativaTotalCentavos: 246000,
        status: "aberta",
        justificativa: "Início da concretagem da laje do segundo pavimento agendada para o final de semana.",
        criadoEm: dataIso,
        atualizadoEm: dataIso,
      },
      {
        id: "req-02",
        numero: "RC-2026-0082",
        tenantId,
        empresaId: "empresa-casanova",
        obraId: "obra-sao-paulo-04",
        obraNome: "Jardim São Paulo - Lote 08",
        cepDestino: "78300000",
        solicitanteNome: "Eng. Marcos Vinícius",
        solicitanteCargo: "Engenheiro Residente",
        prioridade: "normal",
        dataNecessidadeCanteiro: nec2,
        itens: [
          {
            id: randomUUID(),
            descricao: "Aço CA-50 10mm Barra 12m Gerdau",
            categoria: "Estrutural",
            quantidade: 45,
            unidade: "barra",
            precoAlvoUnitarioCentavos: 5800,
            especificacaoTecnica: "Barra nervurada de alta resistência soldável CA-50 conforme NBR 7480",
          },
        ],
        estimativaTotalCentavos: 261000,
        status: "aberta",
        justificativa: "Armação das vigas e pilares da fundação da casa modelo.",
        criadoEm: dataIso,
        atualizadoEm: dataIso,
      },
      {
        id: "req-03",
        numero: "RC-2026-0083",
        tenantId,
        empresaId: "empresa-casanova",
        obraId: "obra-manaca-03",
        obraNome: "Residencial Manacá - Casa 03",
        cepDestino: "78300000",
        solicitanteNome: "Antônio Carlos",
        solicitanteCargo: "Encarregado de Acabamento",
        prioridade: "normal",
        dataNecessidadeCanteiro: nec3,
        itens: [
          {
            id: randomUUID(),
            descricao: "Porcelanato 84x84 Esmaltado Retificado Acetinado",
            categoria: "Acabamento",
            quantidade: 120,
            unidade: "m2",
            precoAlvoUnitarioCentavos: 7200,
            especificacaoTecnica: "Acabamento acetinado, junta mínima de 1.5mm, classe de uso comercial leve",
          },
        ],
        estimativaTotalCentavos: 864000,
        status: "aberta",
        justificativa: "Revestimento das áreas comuns e banheiros da suíte master.",
        criadoEm: dataIso,
        atualizadoEm: dataIso,
      },
    ];
  }
}
