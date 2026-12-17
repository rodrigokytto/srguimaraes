import { randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { UNIDADES_SUPRIMENTO } from "./pedidos-compra.ts";
import { normalizarEmpresaUuid, normalizarTenantUuid, reservarNumeroCompra } from "./repositorio-helper.ts";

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
  private static repo: RepositorioRegistros = new RegistrosMemoria();

  static configurarRepositorio(repo: RepositorioRegistros | null) {
    if (repo) {
      RepositorioRequisicoesCompra.repo = repo;
    }
  }

  public static async listar(tenantId: string): Promise<RequisicaoCompra[]> {
    const tUuid = normalizarTenantUuid(tenantId);
    const doBanco = await RepositorioRequisicoesCompra.repo.transacao(tUuid, async (tx) =>
      tx.listar<RequisicaoCompra>("compras_requisicao"),
    );
    if (doBanco.length > 0) {
      return doBanco.sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
    }
    if (process.env.NODE_ENV !== "test" || RepositorioRequisicoesCompra.repo.modo !== "memoria") return [];
    const iniciais = RepositorioRequisicoesCompra.gerarIniciais(tenantId);
    await RepositorioRequisicoesCompra.repo.transacao(tUuid, async (tx) => {
      for (const item of iniciais) {
        await tx.salvar("compras_requisicao", item.id, normalizarEmpresaUuid(item.empresaId), item);
      }
    });
    return iniciais;
  }

  public static async obterPorId(tenantId: string, id: string): Promise<RequisicaoCompra | undefined> {
    const lista = await RepositorioRequisicoesCompra.listar(tenantId);
    return lista.find((r) => r.id === id);
  }

  public static async criar(
    tenantId: string,
    empresaId: string,
    entrada: EntradaCriarRequisicao,
  ): Promise<RequisicaoCompra> {
    if (process.env.NODE_ENV === "test" && RepositorioRequisicoesCompra.repo.modo === "memoria") {
      await RepositorioRequisicoesCompra.listar(tenantId);
    }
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

    return RepositorioRequisicoesCompra.repo.transacao(normalizarTenantUuid(tenantId), async (tx) => {
      const nova: RequisicaoCompra = {
        id: randomUUID(),
        numero: await reservarNumeroCompra(tx, "compras_requisicao", agora.slice(0, 4)),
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
      const eUuid = normalizarEmpresaUuid(empresaId);
      await tx.salvar("compras_requisicao", nova.id, eUuid, nova);
      return nova;
    });
  }

  public static async atualizarStatus(
    tenantId: string,
    id: string,
    novoStatus: StatusRequisicaoCompra,
    vinculoPedido?: { pedidoId: string; pedidoNumero: string },
  ): Promise<RequisicaoCompra | undefined> {
    if (process.env.NODE_ENV === "test" && RepositorioRequisicoesCompra.repo.modo === "memoria") {
      await RepositorioRequisicoesCompra.listar(tenantId);
    }
    return RepositorioRequisicoesCompra.repo.transacao(normalizarTenantUuid(tenantId), async (tx) => {
      const registro = await tx.obterRegistro<RequisicaoCompra>("compras_requisicao", id);
      if (!registro) return undefined;
      const req = registro.valor;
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
      await tx.salvar("compras_requisicao", id, registro.empresaId, atualizada);
      return atualizada;
    });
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
        empresaId: "empresa-guimaraes",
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
        empresaId: "empresa-guimaraes",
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
        empresaId: "empresa-guimaraes",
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
