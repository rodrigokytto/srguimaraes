/**
 * Módulo de Integração com Marketplaces Nacionais e Empresas Regionais de Mato Grosso.
 * Plataforma Guimarães / Guimarães Construtora & Engenharia.
 * Gerencia catálogos de fornecedores, disparo automático de RFQs e recepção de cotações.
 */

import { randomUUID } from "node:crypto";
import { RegistrosMemoria, type RepositorioRegistros } from "@plataforma/db";
import { z } from "zod";
import { normalizarTenantUuid } from "./repositorio-helper.ts";

export type TipoCanalCotacao = "marketplace" | "empresa_regional";

export interface CanalFornecedorInfo {
  id: string;
  nome: string;
  tipo: TipoCanalCotacao;
  canal: string;
  localidade: string;
  cnpj?: string;
  especialidades: string[];
  slaMedioDiasTga: number;
  tipoFretePadrao: "CIF" | "FOB";
  seloVerificacao: string;
  condicaoFaturamento: string;
}

export const CANAIS_MARKETPLACE_INTEGRADOS: CanalFornecedorInfo[] = [
  {
    id: "mkt-mercadolivre",
    nome: "Mercado Livre Oficial (Lojas Certificadas & Envio FULL)",
    tipo: "marketplace",
    canal: "mercadolivre",
    localidade: "Centros de Distribuição Brasil & MT",
    especialidades: ["Ferramentas", "Elétrica", "Hidráulica", "Ferragens", "Cimento e Argamassas"],
    slaMedioDiasTga: 3,
    tipoFretePadrao: "CIF",
    seloVerificacao: "MercadoLíder Platinum / Loja Oficial",
    condicaoFaturamento: "Cartão Corporativo, Boleto à vista ou Mercado Pago PJ",
  },
  {
    id: "mkt-hiperliga",
    nome: "Hiperliga Atacado da Construção Civil",
    tipo: "marketplace",
    canal: "hiperliga",
    localidade: "Hub Regional Centro-Oeste",
    especialidades: ["Cargas Fechadas de Cimento", "Cal", "Aço CA-50", "Argamassas Industriais"],
    slaMedioDiasTga: 5,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Distribuidor Atacadista Homologado",
    condicaoFaturamento: "Boleto Faturado 14/28 dias ou PIX com 3% desc.",
  },
  {
    id: "mkt-telhanorte",
    nome: "Telhanorte Corporativo B2B",
    tipo: "marketplace",
    canal: "telhanorte",
    localidade: "Hub Logístico São Paulo / Centro-Oeste",
    especialidades: ["Cabos Elétricos", "Disjuntores", "Metais Sanitários", "Porcelanatos"],
    slaMedioDiasTga: 4,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Canal Corporativo Saint-Gobain",
    condicaoFaturamento: "Faturamento 28 dias PJ após aprovação cadastral",
  },
  {
    id: "mkt-magalu",
    nome: "Magalu Empresas Marketplace Pro",
    tipo: "marketplace",
    canal: "magalu",
    localidade: "CD Logístico MT / GO",
    especialidades: ["Eletrodomésticos", "Iluminação LED", "Impermeabilizantes", "Tubos e Conexões"],
    slaMedioDiasTga: 4,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Magalu Empresas Verificado",
    condicaoFaturamento: "Boleto PJ 21 dias ou Cartão Corporativo",
  },
  {
    id: "mkt-leroymerlin",
    nome: "Leroy Merlin Pro B2B",
    tipo: "marketplace",
    canal: "leroymerlin",
    localidade: "CD Centro-Oeste",
    especialidades: ["Pisos Retificados", "Louças", "Tintas", "Portas e Esquadrias"],
    slaMedioDiasTga: 5,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Canal Pro Construtor",
    condicaoFaturamento: "Faturamento Faturado 30 dias",
  },
];

export const EMPRESAS_REGIONAIS_TANGARA_MT: CanalFornecedorInfo[] = [
  {
    id: "reg-distribuidora-tangara",
    nome: "Distribuidora Regional Tangará de Materiais",
    tipo: "empresa_regional",
    canal: "distribuidor_local",
    localidade: "Tangará da Serra - MT (Distrito Industrial)",
    cnpj: "03.456.789/0001-88",
    especialidades: ["Cimento Votoran", "Aço Gerdau", "Areia & Brita", "Tijolos Cerâmicos"],
    slaMedioDiasTga: 1,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Parceiro Regional Homologado Guimarães",
    condicaoFaturamento: "Faturamento Quinzenal 15/30 dias",
  },
  {
    id: "reg-usina-parecis",
    nome: "Usina Regional Parecis de Concreto & Argamassa",
    tipo: "empresa_regional",
    canal: "usina_parecis",
    localidade: "Tangará da Serra - MT (Rodovia MT-358)",
    cnpj: "18.234.567/0001-98",
    especialidades: ["Concreto Usinado FCK 25/30", "Argamassa Estabilizada", "Pedra Britada"],
    slaMedioDiasTga: 1,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Usina Certificada ABNT NBR 7212",
    condicaoFaturamento: "Medição Semanal com Faturamento 10 dias",
  },
  {
    id: "reg-aco-metais-mt",
    nome: "Aço & Metais Centro-Oeste / Distribuidor Gerdau",
    tipo: "empresa_regional",
    canal: "aco_ferro_mt",
    localidade: "Cuiabá & Polo Tangará da Serra - MT",
    cnpj: "07.891.234/0001-15",
    especialidades: ["Aço CA-50 e CA-60", "Malha Pop", "Corte e Dobra sob Medida", "Treliças"],
    slaMedioDiasTga: 2,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Distribuidor Credenciado Gerdau MT",
    condicaoFaturamento: "Boleto Bancário 28 dias faturado",
  },
  {
    id: "reg-madeireira-guapore",
    nome: "Madeireira & Acabamentos Guaporé",
    tipo: "empresa_regional",
    canal: "madeireira_guapore",
    localidade: "Tangará da Serra - MT (Av. Brasil)",
    cnpj: "04.567.890/0001-79",
    especialidades: ["Tábuas para Caixaria", "Vigas e Caibros", "Compensado Resinado", "Portas"],
    slaMedioDiasTga: 1,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Madeira Certificada com DOF / IBAMA",
    condicaoFaturamento: "Faturamento 30 dias com desconto antecipado",
  },
  {
    id: "reg-tintometria-tangara",
    nome: "Casa das Tintas & Tintometria Tangará",
    tipo: "empresa_regional",
    canal: "tintometria_tangara",
    localidade: "Tangará da Serra - MT (Centro)",
    cnpj: "09.123.456/0001-13",
    especialidades: ["Tintas Acrílicas Suvinil / Coral", "Massa Corrida", "Seladores", "Texturas"],
    slaMedioDiasTga: 1,
    tipoFretePadrao: "CIF",
    seloVerificacao: "Tintometria Oficial Autorizada",
    condicaoFaturamento: "Faturamento 28 dias faturado",
  },
];

export const TODOS_FORNECEDORES_CATALOGO: CanalFornecedorInfo[] = [
  ...CANAIS_MARKETPLACE_INTEGRADOS,
  ...EMPRESAS_REGIONAIS_TANGARA_MT,
];

export interface ItemRfq {
  id: string;
  descricao: string;
  categoria: string;
  quantidade: number;
  unidade: string;
  especificacaoTecnica?: string;
  normaAbnt?: string;
}

export type StatusRfq = "aberta" | "enviada_parceiros" | "respostas_recebidas" | "adjudicada" | "cancelada";

export interface SolicitacaoCotacaoRfq {
  id: string;
  numero: string;
  tenantId: string;
  empresaId: string;
  obraId: string;
  obraNome: string;
  cepDestino: string;
  cidadeUf: string;
  dataAbertura: string;
  dataLimiteResposta: string;
  prioridade: "baixa" | "normal" | "urgente" | "parada_obra";
  status: StatusRfq;
  itens: ItemRfq[];
  canaisNotificados: string[];
  totalPropostasRecebidas: number;
  propostaVencedoraId?: string;
  pedidoCompraGeradoId?: string;
  observacoes?: string;
}

export const rfqCriarSchema = z.object({
  obraId: z.string().min(1),
  obraNome: z.string().min(1),
  cepDestino: z.string().default("78300000"),
  cidadeUf: z.string().default("Tangará da Serra - MT"),
  prioridade: z.enum(["baixa", "normal", "urgente", "parada_obra"]).default("normal"),
  dataLimiteDias: z.number().int().min(1).max(30).default(3),
  canaisDestino: z
    .array(z.string())
    .min(1)
    .default(["mercadolivre", "distribuidor_local", "hiperliga", "usina_parecis"]),
  itens: z
    .array(
      z.object({
        descricao: z.string().min(2),
        categoria: z.string().default("geral"),
        quantidade: z.number().positive(),
        unidade: z.string().default("un"),
        especificacaoTecnica: z.string().optional(),
        normaAbnt: z.string().optional(),
      }),
    )
    .min(1),
  observacoes: z.string().optional(),
});

export type EntradaCriarRfq = z.infer<typeof rfqCriarSchema>;

// biome-ignore lint/complexity/noStaticOnlyClass: repositorio em memoria de RFQs
export class RepositorioCotacoesRfq {
  private static repo: RepositorioRegistros = new RegistrosMemoria();
  private static contadorNumero = 40;

  static configurarRepositorio(repo: RepositorioRegistros | null) {
    if (repo) {
      RepositorioCotacoesRfq.repo = repo;
    }
  }

  static async listar(tenantId: string): Promise<SolicitacaoCotacaoRfq[]> {
    const tUuid = normalizarTenantUuid(tenantId);
    const doBanco = await RepositorioCotacoesRfq.repo.transacao(tUuid, async (tx) =>
      tx.listar<SolicitacaoCotacaoRfq>("compras_rfq"),
    );
    if (doBanco.length > 0) {
      return doBanco;
    }
    if (process.env.NODE_ENV !== "test" || RepositorioCotacoesRfq.repo.modo !== "memoria") return [];
    const iniciais = RepositorioCotacoesRfq.gerarExemplosIniciais(tenantId, "empresa-guimaraes-01");
    await RepositorioCotacoesRfq.repo.transacao(tUuid, async (tx) => {
      for (const item of iniciais) {
        await tx.salvar("compras_rfq", item.id, item.empresaId, item);
      }
    });
    return iniciais;
  }

  static async obterPorId(tenantId: string, id: string): Promise<SolicitacaoCotacaoRfq | undefined> {
    const lista = await RepositorioCotacoesRfq.listar(tenantId);
    return lista.find((r) => r.id === id);
  }

  static async criarRfq(tenantId: string, empresaId: string, entrada: EntradaCriarRfq): Promise<SolicitacaoCotacaoRfq> {
    await RepositorioCotacoesRfq.listar(tenantId);
    RepositorioCotacoesRfq.contadorNumero += 1;
    const ano = new Date().getFullYear();
    const numFormatado = `RFQ-${ano}-${String(RepositorioCotacoesRfq.contadorNumero).padStart(4, "0")}`;

    const agora = new Date();
    const dias = Number.isFinite(entrada.dataLimiteDias) && entrada.dataLimiteDias > 0 ? entrada.dataLimiteDias : 3;
    const limite = new Date(agora.getTime() + dias * 24 * 60 * 60 * 1000);

    const novaRfq: SolicitacaoCotacaoRfq = {
      id: `rfq-${randomUUID().slice(0, 12)}`,
      numero: numFormatado,
      tenantId,
      empresaId,
      obraId: entrada.obraId,
      obraNome: entrada.obraNome,
      cepDestino: entrada.cepDestino || "78300000",
      cidadeUf: entrada.cidadeUf || "Tangará da Serra - MT",
      dataAbertura: agora.toISOString().split("T")[0] ?? "2026-11-09",
      dataLimiteResposta: limite.toISOString().split("T")[0] ?? "2026-11-12",
      prioridade: entrada.prioridade,
      status: "aberta",
      itens: entrada.itens.map((it, idx) => ({
        id: `item-rfq-${idx + 1}`,
        descricao: it.descricao,
        categoria: it.categoria,
        quantidade: it.quantidade,
        unidade: it.unidade,
        especificacaoTecnica: it.especificacaoTecnica,
        normaAbnt: it.normaAbnt,
      })),
      canaisNotificados: [],
      totalPropostasRecebidas: 0,
      observacoes: entrada.observacoes,
    };

    const tUuid = normalizarTenantUuid(tenantId);
    await RepositorioCotacoesRfq.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("compras_rfq", novaRfq.id, empresaId, novaRfq);
    });
    return novaRfq;
  }

  static async atualizarStatus(
    tenantId: string,
    id: string,
    status: StatusRfq,
    propostaVencedoraId?: string,
    pedidoCompraGeradoId?: string,
  ): Promise<SolicitacaoCotacaoRfq> {
    const rfq = await RepositorioCotacoesRfq.obterPorId(tenantId, id);
    if (!rfq) {
      throw new Error(`RFQ ${id} não encontrada para o tenant ${tenantId}`);
    }
    rfq.status = status;
    if (propostaVencedoraId) rfq.propostaVencedoraId = propostaVencedoraId;
    if (pedidoCompraGeradoId) rfq.pedidoCompraGeradoId = pedidoCompraGeradoId;
    const tUuid = normalizarTenantUuid(tenantId);
    await RepositorioCotacoesRfq.repo.transacao(tUuid, async (tx) => {
      await tx.salvar("compras_rfq", rfq.id, rfq.empresaId, rfq);
    });
    return rfq;
  }

  static async incrementarRespostas(tenantId: string, id: string): Promise<void> {
    const rfq = await RepositorioCotacoesRfq.obterPorId(tenantId, id);
    if (rfq) {
      rfq.totalPropostasRecebidas += 1;
      if (rfq.status === "enviada_parceiros") {
        rfq.status = "respostas_recebidas";
      }
      const tUuid = normalizarTenantUuid(tenantId);
      await RepositorioCotacoesRfq.repo.transacao(tUuid, async (tx) => {
        await tx.salvar("compras_rfq", rfq.id, rfq.empresaId, rfq);
      });
    }
  }

  private static gerarExemplosIniciais(tenantId: string, empresaId: string): SolicitacaoCotacaoRfq[] {
    const exemplos: SolicitacaoCotacaoRfq[] = [
      {
        id: "RFQ-2026-0001",
        numero: "RFQ-2026-0041",
        tenantId,
        empresaId,
        obraId: "obra-taruma-12",
        obraNome: "Residencial Tarumã - Casa 12 (Tangará da Serra)",
        cepDestino: "78300000",
        cidadeUf: "Tangará da Serra - MT",
        dataAbertura: "2026-11-08",
        dataLimiteResposta: "2026-11-10",
        prioridade: "urgente",
        status: "respostas_recebidas",
        itens: [
          {
            id: "it-1",
            descricao: "Cimento Portland CP II-Z-32 50kg Votoran",
            categoria: "alvenaria",
            quantidade: 120,
            unidade: "saco",
            especificacaoTecnica: "Cimento Portland composto com pozolana, classe 32 MPa",
            normaAbnt: "NBR 16697",
          },
          {
            id: "it-2",
            descricao: "Cal Hidratada CH-I Itaú 20kg",
            categoria: "alvenaria",
            quantidade: 80,
            unidade: "saco",
            especificacaoTecnica: "Cal para argamassas e rebocos",
            normaAbnt: "NBR 7175",
          },
        ],
        canaisNotificados: ["distribuidor_local", "mercadolivre", "hiperliga", "usina_parecis"],
        totalPropostasRecebidas: 3,
        observacoes: "Entrega expressa com agendamento de descarregamento no canteiro.",
      },
      {
        id: "RFQ-2026-0002",
        numero: "RFQ-2026-0042",
        tenantId,
        empresaId,
        obraId: "obra-jardim-sp-08",
        obraNome: "Jardim São Paulo - Lote 08 (Tangará da Serra)",
        cepDestino: "78300000",
        cidadeUf: "Tangará da Serra - MT",
        dataAbertura: "2026-11-09",
        dataLimiteResposta: "2026-11-11",
        prioridade: "normal",
        status: "respostas_recebidas",
        itens: [
          {
            id: "it-3",
            descricao: 'Aço CA-50 10mm (3/8") Barra 12m Gerdau',
            categoria: "estrutural",
            quantidade: 60,
            unidade: "barra",
            especificacaoTecnica: "Barra nervurada de aço laminado a quente",
            normaAbnt: "NBR 7480",
          },
          {
            id: "it-4",
            descricao: "Aço CA-60 4.2mm Rolo / Barra Gerdau",
            categoria: "estrutural",
            quantidade: 40,
            unidade: "barra",
            especificacaoTecnica: "Estribos e armações secundárias",
            normaAbnt: "NBR 7480",
          },
        ],
        canaisNotificados: ["distribuidor_local", "aco_ferro_mt", "mercadolivre", "hiperliga"],
        totalPropostasRecebidas: 3,
        observacoes: "Necessário laudo de usina e certificado de rastreabilidade Gerdau.",
      },
    ];

    return exemplos;
  }
}
