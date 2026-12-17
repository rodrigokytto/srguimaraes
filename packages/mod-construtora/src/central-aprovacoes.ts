/**
 * Central de Aprovações Unificada Cross-Business (Construtora, Imobiliária, Ótica, Financeiro e Jurídico).
 * Suporte a aprovações individuais e em lote (1 clique), biometria facial, métricas e eventos Transactional Outbox.
 */

import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import type { BarramentoEventos } from "@plataforma/modulo-sdk";
import { z } from "zod";
import { calcularHashSha256Canonico, normalizarTenantUuid } from "./repositorio-helper.ts";

export const businessAprovacaoSchema = z.enum(["construtora", "imobiliaria", "otica", "financeiro", "juridico"]);
export type BusinessAprovacao = z.infer<typeof businessAprovacaoSchema>;

export const urgenciaAprovacaoSchema = z.enum(["baixa", "media", "alta", "critica"]);
export type UrgenciaAprovacao = z.infer<typeof urgenciaAprovacaoSchema>;

export const statusAprovacaoSchema = z.enum(["pendente", "aprovado", "rejeitado"]);
export type StatusAprovacao = z.infer<typeof statusAprovacaoSchema>;

export const itemAprovacaoSchema = z.object({
  id: z.string(),
  business: businessAprovacaoSchema,
  tipo: z.string(), // ex: pedido_compra, medicao_obra, desconto_venda, comissao, ordem_otica, reembolso_campo, minuta_contrato
  titulo: z.string(),
  descricao: z.string(),
  obraOuImovel: z.string().optional(),
  solicitante: z.object({
    nome: z.string(),
    cargo: z.string(),
    departamento: z.string(),
    contato: z.string().optional(),
  }),
  valor: z.number(),
  urgencia: urgenciaAprovacaoSchema,
  dataSolicitacao: z.string(),
  prazoLimite: z.string(),
  status: statusAprovacaoSchema,
  aprovadoPor: z
    .object({
      nome: z.string(),
      /** Quem aprovou, pela sessão do servidor (o nome é só rótulo). */
      usuarioId: z.string().optional(),
      cargo: z.string(),
      data: z.string(),
      metodo: z.enum(["individual", "lote", "facial_whatsapp", "biometria_apple"]),
      comprovanteHashSha256: z.string().optional(),
    })
    .optional(),
  motivoRejeicao: z.string().optional(),
  anexos: z
    .array(
      z.object({
        nome: z.string(),
        tipo: z.string(),
        tamanhoMb: z.number(),
        hashSha256: z.string().optional(),
      }),
    )
    .optional(),
  parecerIa: z
    .object({
      recomendacao: z.enum(["aprovar", "revisar", "rejeitar"]),
      scoreRisco: z.number(), // 0 a 100
      justificativa: z.string(),
      economiaProjetada: z.number().optional(),
    })
    .optional(),
});
export type ItemAprovacao = z.infer<typeof itemAprovacaoSchema>;

export class CentralAprovacoesService {
  private static repo: RepositorioRegistros = new RegistrosMemoria();
  private static barramento: BarramentoEventos | null = null;
  /** Itens de exemplo só no modo demonstração (em produção a fila começa vazia). */
  private static demonstracao = false;

  static configurar(
    repo: RepositorioRegistros | null,
    barramento?: BarramentoEventos | null,
    opcoes: { demonstracao?: boolean } = {},
  ): void {
    if (repo) {
      CentralAprovacoesService.repo = repo;
    }
    CentralAprovacoesService.barramento = barramento ?? null;
    CentralAprovacoesService.demonstracao = opcoes.demonstracao === true;
  }

  /** IDs dos itens de exemplo antigos: gravados em produção antes desta correção, ficam ocultos (não apagados). */
  static readonly IDS_DEMONSTRACAO = new Set<string>([
    "APV-2026-0101",
    "APV-2026-0102",
    "APV-2026-0103",
    "APV-2026-0104",
    "APV-2026-0105",
    "APV-2026-0106",
    "APV-2026-0098",
  ]);

  private static ehDemonstracao(id: string) {
    return !CentralAprovacoesService.demonstracao && CentralAprovacoesService.IDS_DEMONSTRACAO.has(id);
  }

  static async popularDemonstracao(tenantId: string): Promise<ItemAprovacao[]> {
    const tUuid = normalizarTenantUuid(tenantId);
    const existentes = await CentralAprovacoesService.repo.transacao(tUuid, async (tx) =>
      tx.listar<ItemAprovacao>("central_aprovacao_item"),
    );
    if (!CentralAprovacoesService.demonstracao) {
      return existentes.filter((i) => !CentralAprovacoesService.IDS_DEMONSTRACAO.has(i.id));
    }
    if (existentes.length > 0) return existentes;

    const itensIniciais: ItemAprovacao[] = [
      {
        id: "APV-2026-0101",
        business: "construtora",
        tipo: "pedido_compra",
        titulo: "Compra 100x Cimento Votoran CP II 50kg",
        descricao: "Aquisição com fornecedor regional de Tangará da Serra com entrega em 24h e frete zerado.",
        obraOuImovel: "Residencial Tarumã - Casa 12",
        solicitante: {
          nome: "Eng. Ricardo Silveira",
          cargo: "Engenheiro Residente",
          departamento: "Obras Tangará",
          contato: "(65) 99812-4401",
        },
        valor: 4100.0,
        urgencia: "alta",
        dataSolicitacao: new Date(Date.now() - 3600000 * 4).toISOString(),
        prazoLimite: new Date(Date.now() + 3600000 * 20).toISOString(),
        status: "pendente",
        anexos: [
          {
            nome: "cotacao_votoran_tangara.pdf",
            tipo: "application/pdf",
            tamanhoMb: 2.4,
            hashSha256: calcularHashSha256Canonico("cotacao_votoran_tangara.pdf:APV-2026-0101"),
          },
          {
            nome: "laudo_qualidade_concreto.pdf",
            tipo: "application/pdf",
            tamanhoMb: 5.1,
            hashSha256: calcularHashSha256Canonico("laudo_qualidade_concreto.pdf:APV-2026-0101"),
          },
        ],
        parecerIa: {
          recomendacao: "aprovar",
          scoreRisco: 96,
          justificativa:
            "Menor TCO regional, frete grátis, score 100 do fornecedor e economia de R$ 640 vs compras interestaduais.",
          economiaProjetada: 640.0,
        },
      },
      {
        id: "APV-2026-0102",
        business: "construtora",
        tipo: "medicao_obra",
        titulo: "Medição #04 - Estrutura e Ferragem Gerdau (50m³)",
        descricao: "Liberação de parcela quinzenal para empreiteiro de armação e concretagem de vigas.",
        obraOuImovel: "Jardim São Paulo - Lote 08",
        solicitante: {
          nome: "Mestre Arnaldo Fontes",
          cargo: "Mestre de Obras",
          departamento: "Construção Civil",
        },
        valor: 14850.0,
        urgencia: "critica",
        dataSolicitacao: new Date(Date.now() - 3600000 * 8).toISOString(),
        prazoLimite: new Date(Date.now() + 3600000 * 12).toISOString(),
        status: "pendente",
        anexos: [
          { nome: "folha_medicao_04_fotos.pdf", tipo: "application/pdf", tamanhoMb: 18.2, hashSha256: "a1c2d3e4f5..." },
        ],
        parecerIa: {
          recomendacao: "aprovar",
          scoreRisco: 92,
          justificativa:
            "Conformidade fotográfica validada por VLM com 98% de avanço físico verificado segundo cronograma BIM.",
          economiaProjetada: 0,
        },
      },
      {
        id: "APV-2026-0103",
        business: "imobiliaria",
        tipo: "desconto_venda",
        titulo: "Proposta de Compra com 6.5% Desconto à Vista",
        descricao: "Cliente propõe pagamento em dinheiro à vista com abatimento especial de R$ 35.000.",
        obraOuImovel: "Edifício Solar do Pantanal - Apto 802",
        solicitante: {
          nome: "Mariana Lemos",
          cargo: "Corretora Sênior",
          departamento: "Vendas Guimaraes",
          contato: "(65) 99654-1122",
        },
        valor: 485000.0,
        urgencia: "alta",
        dataSolicitacao: new Date(Date.now() - 3600000 * 2).toISOString(),
        prazoLimite: new Date(Date.now() + 3600000 * 18).toISOString(),
        status: "pendente",
        anexos: [
          { nome: "proposta_assinada_cliente.pdf", tipo: "application/pdf", tamanhoMb: 3.1, hashSha256: "b4d5e6f7..." },
          { nome: "comprovante_recursos_banco.pdf", tipo: "application/pdf", tamanhoMb: 1.8 },
        ],
        parecerIa: {
          recomendacao: "aprovar",
          scoreRisco: 88,
          justificativa:
            "Valor do m² permanece 4.2% acima da média de liquidez de Tangará da Serra. Margem líquida do grupo preservada em 22.8%.",
        },
      },
      {
        id: "APV-2026-0104",
        business: "imobiliaria",
        tipo: "comissao",
        titulo: "Adiantamento de Comissão de Fechamento de Venda",
        descricao: "Liberação de comissão de 50% após assinatura e sinal de contrato de promessa de compra e venda.",
        obraOuImovel: "Residencial Manacá - Casa 03",
        solicitante: {
          nome: "Carlos Eduardo Mendes",
          cargo: "Corretor Associado",
          departamento: "Comercial",
        },
        valor: 12200.0,
        urgencia: "media",
        dataSolicitacao: new Date(Date.now() - 3600000 * 14).toISOString(),
        prazoLimite: new Date(Date.now() + 3600000 * 36).toISOString(),
        status: "pendente",
        parecerIa: {
          recomendacao: "aprovar",
          scoreRisco: 95,
          justificativa: "Sinal de 20% compensado na conta da empresa. Liberação contratualmente prevista.",
        },
      },
      {
        id: "APV-2026-0105",
        business: "otica",
        tipo: "ordem_otica",
        titulo: "Pedido Laboratorial Zeiss Lentes Multifocais Premium",
        descricao: "Pedido de lote especial de lentes digitais de alta precisão para clientes de Tangará e região.",
        obraOuImovel: "Ótica Matriz - Tangará da Serra",
        solicitante: {
          nome: "Amanda Peixoto",
          cargo: "Gerente de Loja & Optometria",
          departamento: "Ótica Guimarães",
        },
        valor: 6890.0,
        urgencia: "media",
        dataSolicitacao: new Date(Date.now() - 3600000 * 6).toISOString(),
        prazoLimite: new Date(Date.now() + 3600000 * 24).toISOString(),
        status: "pendente",
        parecerIa: {
          recomendacao: "aprovar",
          scoreRisco: 94,
          justificativa: "Giro de estoque médio de 7 dias com margem bruta de 62%.",
        },
      },
      {
        id: "APV-2026-0106",
        business: "financeiro",
        tipo: "reembolso_campo",
        titulo: "Reembolso Combustível & Pedágios Equipe de Campo",
        descricao: "Deslocamento de engenharia e corretores entre Tangará da Serra, Barra do Bugres e Cuiabá.",
        obraOuImovel: "Operações Regionais MT",
        solicitante: {
          nome: "Juliana Rocha",
          cargo: "Supervisora Administrativa",
          departamento: "Financeiro & Operações",
        },
        valor: 1845.5,
        urgencia: "baixa",
        dataSolicitacao: new Date(Date.now() - 3600000 * 24).toISOString(),
        prazoLimite: new Date(Date.now() + 3600000 * 48).toISOString(),
        status: "pendente",
        anexos: [{ nome: "comprovantes_nfe_combustivel.pdf", tipo: "application/pdf", tamanhoMb: 4.8 }],
        parecerIa: {
          recomendacao: "aprovar",
          scoreRisco: 99,
          justificativa: "Notas fiscais conferidas eletronicamente com chaves SEFAZ-MT válidas.",
        },
      },
      {
        id: "APV-2026-0098",
        business: "juridico",
        tipo: "minuta_contrato",
        titulo: "Minuta de Compra e Venda - Residencial Manacá C-03",
        descricao: "Contrato padrão Código Civil com cláusula resolutiva expressa e garantia de alienação fiduciária.",
        obraOuImovel: "Residencial Manacá",
        solicitante: {
          nome: "Dra. Patrícia Alencar",
          cargo: "Advogada Corporativa",
          departamento: "Jurídico",
        },
        valor: 620000.0,
        urgencia: "alta",
        dataSolicitacao: new Date(Date.now() - 3600000 * 48).toISOString(),
        prazoLimite: new Date(Date.now() - 3600000 * 12).toISOString(),
        status: "aprovado",
        aprovadoPor: {
          nome: "Rodrigo Gonçalves",
          cargo: "Diretor Geral",
          data: new Date(Date.now() - 3600000 * 10).toISOString(),
          metodo: "biometria_apple",
          comprovanteHashSha256: calcularHashSha256Canonico("APV-2026-0098:Rodrigo Gonçalves:aprovado"),
        },
      },
    ];

    await CentralAprovacoesService.repo.transacao(tUuid, async (tx) => {
      for (const item of itensIniciais) {
        await tx.salvar("central_aprovacao_item", item.id, null, item);
      }
    });
    return itensIniciais;
  }

  static async listar(
    tenantId: string,
    filtro?: {
      business?: BusinessAprovacao;
      urgencia?: UrgenciaAprovacao;
      status?: StatusAprovacao;
      busca?: string;
    },
  ): Promise<ItemAprovacao[]> {
    let itens = await CentralAprovacoesService.popularDemonstracao(tenantId);

    if (filtro?.status) {
      itens = itens.filter((i) => i.status === filtro.status);
    }
    if (filtro?.business) {
      itens = itens.filter((i) => i.business === filtro.business);
    }
    if (filtro?.urgencia) {
      itens = itens.filter((i) => i.urgencia === filtro.urgencia);
    }
    if (filtro?.busca) {
      const termo = filtro.busca.toLowerCase();
      itens = itens.filter(
        (i) =>
          i.titulo.toLowerCase().includes(termo) ||
          i.descricao.toLowerCase().includes(termo) ||
          (i.obraOuImovel && i.obraOuImovel.toLowerCase().includes(termo)) ||
          i.solicitante.nome.toLowerCase().includes(termo),
      );
    }

    return itens;
  }

  static async aprovarIndividual(
    tenantId: string,
    id: string,
    autor: {
      nome: string;
      usuarioId?: string;
      cargo: string;
      metodo?: "individual" | "lote" | "facial_whatsapp" | "biometria_apple";
    },
  ): Promise<ItemAprovacao> {
    await CentralAprovacoesService.popularDemonstracao(tenantId);
    const tUuid = normalizarTenantUuid(tenantId);
    const item = await CentralAprovacoesService.repo.transacao(tUuid, async (tx) =>
      tx.obter<ItemAprovacao>("central_aprovacao_item", id),
    );
    if (!item || CentralAprovacoesService.ehDemonstracao(id)) {
      throw new Error(`Item de aprovação ${id} não encontrado.`);
    }
    if (item.status !== "pendente") {
      throw new Error(`Item de aprovação ${id} não está pendente.`);
    }

    const dataAprovacao = new Date().toISOString();
    item.status = "aprovado";
    item.aprovadoPor = {
      nome: autor.nome,
      usuarioId: autor.usuarioId,
      cargo: autor.cargo,
      data: dataAprovacao,
      metodo: autor.metodo ?? "individual",
      comprovanteHashSha256: calcularHashSha256Canonico({
        tenantId,
        id: item.id,
        valor: item.valor,
        autor: autor.nome,
        usuarioId: autor.usuarioId ?? null,
        cargo: autor.cargo,
        metodo: autor.metodo ?? "individual",
        dataAprovacao,
      }),
    };
    await CentralAprovacoesService.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("central_aprovacao_item", item.id, null, item);
    });

    // Publicar evento no Transactional Outbox
    if (CentralAprovacoesService.barramento) {
      await CentralAprovacoesService.barramento.publicar("aprovacao.concluida", tenantId, {
        id: item.id,
        business: item.business,
        tipo: item.tipo,
        valor: item.valor,
        aprovadoPor: item.aprovadoPor,
      });
    }

    return item;
  }

  static async aprovarEmLote(
    tenantId: string,
    ids: string[],
    autor: {
      nome: string;
      usuarioId?: string;
      cargo: string;
      metodo?: "individual" | "lote" | "facial_whatsapp" | "biometria_apple";
    },
  ): Promise<{ aprovados: ItemAprovacao[]; totalValor: number; quantidade: number }> {
    await CentralAprovacoesService.popularDemonstracao(tenantId);
    const tUuid = normalizarTenantUuid(tenantId);
    const aprovados: ItemAprovacao[] = [];
    let totalValor = 0;

    await CentralAprovacoesService.repo.transacao(tUuid, async (tx) => {
      for (const id of ids) {
        const item = await tx.obter<ItemAprovacao>("central_aprovacao_item", id);
        if (item && item.status === "pendente" && !CentralAprovacoesService.ehDemonstracao(id)) {
          const dataAprovacao = new Date().toISOString();
          item.status = "aprovado";
          item.aprovadoPor = {
            nome: autor.nome,
            usuarioId: autor.usuarioId,
            cargo: autor.cargo,
            data: dataAprovacao,
            metodo: autor.metodo ?? "lote",
            comprovanteHashSha256: calcularHashSha256Canonico({
              tenantId,
              id: item.id,
              valor: item.valor,
              autor: autor.nome,
              usuarioId: autor.usuarioId ?? null,
              metodo: autor.metodo ?? "lote",
              dataAprovacao,
            }),
          };
          await tx.salvar("central_aprovacao_item", item.id, null, item);
          aprovados.push(item);
          totalValor += item.valor;
        }
      }
    });

    // Publicar evento em lote no Outbox
    if (CentralAprovacoesService.barramento && aprovados.length > 0) {
      await CentralAprovacoesService.barramento.publicar("aprovacao.em_lote_concluida", tenantId, {
        quantidade: aprovados.length,
        totalValor,
        ids: aprovados.map((a) => a.id),
        autor,
      });
    }

    return {
      aprovados,
      totalValor,
      quantidade: aprovados.length,
    };
  }

  static async rejeitar(
    tenantId: string,
    id: string,
    motivo: string,
    autor: { nome: string; usuarioId?: string; cargo: string },
  ): Promise<ItemAprovacao> {
    await CentralAprovacoesService.popularDemonstracao(tenantId);
    const tUuid = normalizarTenantUuid(tenantId);
    const item = await CentralAprovacoesService.repo.transacao(tUuid, async (tx) =>
      tx.obter<ItemAprovacao>("central_aprovacao_item", id),
    );
    if (!item || CentralAprovacoesService.ehDemonstracao(id)) {
      throw new Error(`Item de aprovação ${id} não encontrado.`);
    }

    item.status = "rejeitado";
    item.motivoRejeicao = motivo;
    await CentralAprovacoesService.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("central_aprovacao_item", item.id, null, item);
    });

    if (CentralAprovacoesService.barramento) {
      await CentralAprovacoesService.barramento.publicar("aprovacao.rejeitada", tenantId, {
        id: item.id,
        business: item.business,
        motivo,
        rejeitadoPor: autor,
      });
    }

    return item;
  }

  static async obterMetricas(tenantId: string): Promise<{
    pendentesQtd: number;
    pendentesValorTotal: number;
    aprovadosHojeQtd: number;
    aprovadosHojeValorTotal: number;
    tempoMedioMinutos: number | null;
    porBusiness: Record<BusinessAprovacao, { qtd: number; valor: number }>;
  }> {
    const itens = await CentralAprovacoesService.listar(tenantId);

    const pendentes = itens.filter((i) => i.status === "pendente");
    const hoje = new Date().toISOString().slice(0, 10);
    const aprovados = itens.filter((i) => i.status === "aprovado" && (i.aprovadoPor?.data ?? "").slice(0, 10) === hoje);
    // Tempo médio real entre o pedido e a aprovação (antes: 4,2 minutos fixos).
    const tempos = itens
      .filter((i) => i.status === "aprovado" && i.aprovadoPor?.data)
      .map((i) => (Date.parse(i.aprovadoPor?.data ?? "") - Date.parse(i.dataSolicitacao)) / 60000)
      .filter((m) => Number.isFinite(m) && m >= 0);
    const tempoMedio = tempos.length ? Math.round((tempos.reduce((a, b) => a + b, 0) / tempos.length) * 10) / 10 : null;

    const porBusiness: Record<BusinessAprovacao, { qtd: number; valor: number }> = {
      construtora: { qtd: 0, valor: 0 },
      imobiliaria: { qtd: 0, valor: 0 },
      otica: { qtd: 0, valor: 0 },
      financeiro: { qtd: 0, valor: 0 },
      juridico: { qtd: 0, valor: 0 },
    };

    for (const item of pendentes) {
      porBusiness[item.business].qtd += 1;
      porBusiness[item.business].valor += item.valor;
    }

    return {
      pendentesQtd: pendentes.length,
      pendentesValorTotal: pendentes.reduce((acc, curr) => acc + curr.valor, 0),
      aprovadosHojeQtd: aprovados.length,
      aprovadosHojeValorTotal: aprovados.reduce((acc, curr) => acc + curr.valor, 0),
      tempoMedioMinutos: tempoMedio,
      porBusiness,
    };
  }
}
